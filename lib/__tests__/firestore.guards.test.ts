// v1.9.2 — guard rails against the November 2026 kind of bill: code that touches
// Firestore on every request with nothing in front of it.
//
// Structural checks over the source (they fail the build the day someone adds such
// a path) plus the behaviour of the gate the public write endpoints share.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const telemetry = vi.hoisted(() => ({ upsertAnalysisEvent: vi.fn(async () => {}), setFeedback: vi.fn(async () => {}), recordMatchEvent: vi.fn(async () => {}) }));
vi.mock("@/lib/telemetry/server", () => telemetry);

import { POST as feedbackPost } from "@/app/api/feedback/route";
import { POST as telemetryPost } from "@/app/api/telemetry/route";
import { SESSION_POLL } from "@/components/agentReady/AgentReadyStage";
import { PUBLIC_WRITE_LIMITS, gatePublicWrite, publicWriteLimiter } from "@/lib/publicWrite";

const ROOT = join(__dirname, "..", "..");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}
const rel = (f: string) => relative(ROOT, f).split(sep).join("/");
const source = (f: string) => readFileSync(f, "utf8");

describe("full AI Daily documents are never read by a page", () => {
  // listAllPublishedArticles downloads every story whole (~22 KB each, three bodies, sources).
  // Pages, layouts and components list stories through lib/blog/cached.ts (field-masked rows in
  // the shared data cache). Only these server modules may read them whole, and each is cached
  // or runs rarely: the SEO loaders (ISR + per-instance memo), the feeds (CDN), the weekly
  // newsletter (once a week, behind its HMAC secret).
  const ALLOWED = new Set(["lib/blog/server.ts", "lib/seo/dynamic.ts", "lib/blog/feedRoute.ts", "app/api/internal/newsletter/run/route.ts", "lib/newsletter/generate.ts"]);

  it("only the allow-listed modules import listAllPublishedArticles", () => {
    const users = [...walk(join(ROOT, "app")), ...walk(join(ROOT, "components")), ...walk(join(ROOT, "lib"))]
      .filter((f) => !rel(f).startsWith("lib/__tests__/"))
      .filter((f) => /\blistAllPublishedArticles\b/.test(source(f)))
      .map(rel);
    expect(users.filter((f) => !ALLOWED.has(f))).toEqual([]);
  });
});

describe("every public API route that touches Firestore has something in front of it", () => {
  const FIRESTORE = /getAdminFirestore|@\/lib\/telemetry\/server|@\/lib\/agentReady\/store|@\/lib\/newsletter\/server|@\/lib\/blog\/server|@\/lib\/ai\/budgetStore|@\/lib\/ops\/server|@\/lib\/benchmarks\/server|@\/lib\/mcps\/(server|cached)/;
  // A limiter, a shared gate, a secret, a per-session cooldown, or a CDN/ISR-cached GET.
  const GUARD = /createRateLimiter|publicWriteLimiter|gatePublicWrite|hasBearer|timingSafeEqual|COOLDOWN_MS|rateBucket|export const revalidate/;

  it("has a rate limit, an auth check or a cache", () => {
    const routes = walk(join(ROOT, "app", "api")).filter((f) => /route\.tsx?$/.test(f));
    expect(routes.length).toBeGreaterThan(15);
    const bare = routes.filter((f) => FIRESTORE.test(source(f)) && !GUARD.test(source(f))).map(rel);
    expect(bare).toEqual([]);
  });
});

describe("an open Agent-Ready result follows its session cheaply and for a bounded time", () => {
  it("peeks (field mask), backs off to a minute and stops after a quiet spell", () => {
    expect(SESSION_POLL.firstMs).toBeGreaterThanOrEqual(5_000);
    expect(SESSION_POLL.maxMs).toBeGreaterThanOrEqual(60_000);
    expect(SESSION_POLL.growth).toBeGreaterThan(1);
    expect(SESSION_POLL.idleStopMs).toBeLessThanOrEqual(30 * 60_000);
    const stage = source(join(ROOT, "components", "agentReady", "AgentReadyStage.tsx"));
    expect(stage).toContain("?view=peek");
    expect(stage).not.toMatch(/setInterval\(/);
  });
});

let ip = 0;
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/140", "x-forwarded-for": `192.0.2.${++ip % 250}`, ...headers },
    body: JSON.stringify(body),
  });

describe("the public write gate", () => {
  beforeEach(() => {
    telemetry.upsertAnalysisEvent.mockClear();
    telemetry.setFeedback.mockClear();
  });

  it("answers bots 200 'skipped' and caps a client per minute", () => {
    const limiter = publicWriteLimiter(2);
    const bot = new Request("https://www.promptea.me/api/x", { method: "POST", headers: { "user-agent": "GPTBot/1.2" } });
    expect(gatePublicWrite(bot, limiter)?.status).toBe(200);
    const person = () => new Request("https://www.promptea.me/api/x", { method: "POST", headers: { "user-agent": "Mozilla/5.0 Chrome/140", "x-forwarded-for": "203.0.113.9" } });
    expect(gatePublicWrite(person(), limiter)).toBeNull();
    expect(gatePublicWrite(person(), limiter)).toBeNull();
    const refused = gatePublicWrite(person(), limiter);
    expect(refused?.status).toBe(429);
    expect(refused?.headers.get("retry-after")).toBeTruthy();
  });

  it("keeps a bot's telemetry and feedback out of Firestore", async () => {
    const bot = { "user-agent": "Bytespider" };
    expect(await (await telemetryPost(post("https://www.promptea.me/api/telemetry", { analysisId: "a".repeat(12) }, bot) as never)).json()).toMatchObject({ skipped: "bot" });
    expect(await (await feedbackPost(post("https://www.promptea.me/api/feedback", { analysisId: "a".repeat(12), helpful: "yes" }, bot) as never)).json()).toMatchObject({ skipped: "bot" });
    expect(telemetry.upsertAnalysisEvent).not.toHaveBeenCalled();
    expect(telemetry.setFeedback).not.toHaveBeenCalled();
  });

  it("stops a loop of feedback writes from one client", async () => {
    const statuses: number[] = [];
    for (let i = 0; i <= PUBLIC_WRITE_LIMITS.feedback; i++) {
      statuses.push((await feedbackPost(post("https://www.promptea.me/api/feedback", { analysisId: "b".repeat(12), helpful: "no" }, { "x-forwarded-for": "198.18.0.5" }) as never)).status);
    }
    expect(statuses.slice(0, PUBLIC_WRITE_LIMITS.feedback).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    expect(telemetry.setFeedback).toHaveBeenCalledTimes(PUBLIC_WRITE_LIMITS.feedback);
  });
});
