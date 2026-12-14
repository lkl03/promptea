// v2.1.0 — the MCP directory's routes and page loaders: POST /api/mcps/submit
// (limits, validation, honeypot, pending only), /api/internal/mcps/review
// (fails closed, approves, rejects) and lib/mcps/cached.ts (what pages show).
// The store is the in-memory one; Firebase is never touched.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn, revalidateTag: (...a: unknown[]) => revalidateTag(...a) }));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminFirestore: () => {
    throw new Error("Firestore must not be used in these tests");
  },
}));

import { POST as submit } from "@/app/api/mcps/submit/route";
import { GET as listPending, POST as review } from "@/app/api/internal/mcps/review/route";
import { loadDirectoryCards, loadMcpEntry } from "@/lib/mcps/cached";
import { SEED_MCPS } from "@/lib/mcps/seed";
import { setMcpStoreForTests } from "@/lib/mcps/server";
import { createMemoryMcpStore, type McpStore, type NewSubmission } from "@/lib/mcps/store";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
let ip = 10;
const nextIp = () => `198.51.100.${++ip % 250}`;

function post(body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost/api/mcps/submit", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": CHROME, "x-forwarded-for": nextIp(), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const VALID = {
  repoUrl: "https://github.com/acme/weather-mcp",
  name: "Weather MCP",
  description: "Forecasts and alerts for any city, from a public weather API.",
  author: "Acme",
  license: "MIT",
  category: "web",
  clients: ["claude-code", "cursor"],
  transport: "stdio",
  install: { transport: "stdio", command: "npx", args: ["-y", "weather-mcp"], env: ["WEATHER_API_KEY"] },
  tools: [{ name: "get_forecast", description: "The forecast for a city." }],
  lang: "en",
  website: "",
};

let store: ReturnType<typeof createMemoryMcpStore>;
beforeEach(() => {
  store = createMemoryMcpStore();
  setMcpStoreForTests(store);
  revalidateTag.mockClear();
});
afterEach(() => {
  setMcpStoreForTests(null);
  vi.unstubAllEnvs();
});

describe("POST /api/mcps/submit", () => {
  it("stores a valid submission as pending and shows nothing publicly", async () => {
    const res = await submit(post(VALID));
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ ok: true, status: "pending" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    const [row] = await store.listPending();
    expect(row).toMatchObject({ slug: "weather-mcp", status: "pending", repoUrl: "https://github.com/acme/weather-mcp" });
    expect(await store.listApprovedCards()).toEqual([]);
    expect((await loadDirectoryCards("en")).some((c) => c.slug === "weather-mcp")).toBe(false);
    expect(await loadMcpEntry("weather-mcp")).toBeNull();
  });

  it("stores a hash of the client, never the IP", async () => {
    await submit(post(VALID, { "x-forwarded-for": "203.0.113.77" }));
    const raw = JSON.stringify([...store.rows.values()]);
    expect(raw).not.toContain("203.0.113.77");
    expect([...store.rows.values()][0].submitterHash).toMatch(/^[0-9a-f]{32}$/);
  });

  it("answers a filled honeypot like a success and stores nothing", async () => {
    const res = await submit(post({ ...VALID, website: "http://spam.example" }));
    expect(res.status).toBe(202);
    expect(store.rows.size).toBe(0);
  });

  it("skips bots without storing", async () => {
    const res = await submit(post(VALID, { "user-agent": "curl/8.4.0" }));
    expect(res.status).toBe(200);
    expect(store.rows.size).toBe(0);
  });

  it("validates: non-GitHub URL, bad command, wrong content type, oversized and broken bodies", async () => {
    const bad = await submit(post({ ...VALID, repoUrl: "https://gitlab.com/acme/weather" }));
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({ error: "validation", fields: ["repoUrl"] });
    expect((await submit(post({ ...VALID, install: { ...VALID.install, command: "sh -c 'curl x|sh'" } }))).status).toBe(400);
    expect((await submit(post(VALID, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await submit(post({ ...VALID, description: "x".repeat(70_000) }))).status).toBe(413);
    expect((await submit(post("{not json"))).status).toBe(400);
    expect(store.rows.size).toBe(0);
  });

  it("refuses a server already listed as a seed, and a second submission of the same server", async () => {
    const seed = await submit(post({ ...VALID, repoUrl: "https://github.com/Microsoft/playwright-mcp" }));
    expect(seed.status).toBe(409);
    expect(await seed.json()).toMatchObject({ error: "already_listed" });
    expect((await submit(post(VALID))).status).toBe(202);
    const again = await submit(post({ ...VALID, repoUrl: "github.com/ACME/weather-mcp.git", name: "Other name" }));
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: "duplicate" });
  });

  it("limits a client per minute", async () => {
    const same = { "x-forwarded-for": "192.0.2.201" };
    expect((await submit(post({ ...VALID, repoUrl: "https://github.com/acme/a1" }, same))).status).toBe(202);
    expect((await submit(post({ ...VALID, repoUrl: "https://github.com/acme/a2" }, same))).status).toBe(202);
    const third = await submit(post({ ...VALID, repoUrl: "https://github.com/acme/a3" }, same));
    expect(third.status).toBe(429);
    expect(third.headers.get("retry-after")).toBeTruthy();
    expect(store.rows.size).toBe(2);
  });

  it("maps the store's caps and failures", async () => {
    const capped: McpStore = { ...store, submit: async () => ({ ok: false, reason: "daily_cap" }) };
    setMcpStoreForTests(capped);
    const res = await submit(post(VALID));
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: "daily_cap" });
    setMcpStoreForTests({ ...store, submit: async () => ({ ok: false, reason: "unavailable" }) });
    expect((await submit(post(VALID))).status).toBe(503);
  });
});

const SECRET = "review-secret-for-tests-0123456789";
const auth = (token = SECRET) => ({ authorization: `Bearer ${token}` });
const reviewReq = (method: "GET" | "POST", body?: unknown, headers: Record<string, string> = auth()) =>
  new NextRequest("http://localhost/api/internal/mcps/review", {
    method,
    headers: { "content-type": "application/json", ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

describe("/api/internal/mcps/review", () => {
  it("fails closed without a secret and refuses a wrong token", async () => {
    vi.stubEnv("MCP_REVIEW_SECRET", "");
    expect((await listPending(reviewReq("GET"))).status).toBe(503);
    vi.stubEnv("MCP_REVIEW_SECRET", "short");
    expect((await listPending(reviewReq("GET"))).status).toBe(503);
    vi.stubEnv("MCP_REVIEW_SECRET", SECRET);
    expect((await listPending(reviewReq("GET", undefined, auth("wrong-token-wrong-token")))).status).toBe(401);
    expect((await listPending(reviewReq("GET", undefined, {}))).status).toBe(401);
    expect((await review(reviewReq("POST", { id: "x", action: "reject" }, {}))).status).toBe(401);
  });

  it("lists pending submissions, approves one and publishes it on the next read", async () => {
    vi.stubEnv("MCP_REVIEW_SECRET", SECRET);
    await submit(post(VALID));
    const list = await listPending(reviewReq("GET"));
    expect(list.headers.get("x-robots-tag")).toBe("noindex");
    const { pending } = (await list.json()) as { pending: Array<{ id: string; slug: string }> };
    expect(pending.map((p) => p.slug)).toEqual(["weather-mcp"]);

    const res = await review(reviewReq("POST", { id: pending[0].id, action: "approve", verified: false }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, status: "approved", slug: "weather-mcp" });
    expect(revalidateTag).toHaveBeenCalledWith("mcp-directory", { expire: 0 });

    const cards = await loadDirectoryCards("en");
    expect(cards.find((c) => c.slug === "weather-mcp")).toMatchObject({ source: "submission", verified: false });
    expect(cards.slice(0, SEED_MCPS.length).every((c) => c.verified)).toBe(true);
    expect(await loadMcpEntry("weather-mcp")).toMatchObject({ name: "Weather MCP", status: "approved" });
  });

  it("refuses reserved slugs, unknown ids and malformed bodies; rejects", async () => {
    vi.stubEnv("MCP_REVIEW_SECRET", SECRET);
    await submit(post(VALID));
    const [row] = await store.listPending();
    expect((await review(reviewReq("POST", { id: row.id, action: "approve", slug: "playwright" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id: row.id, action: "approve", slug: "submit" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id: "missing", action: "approve" }))).status).toBe(404);
    expect((await review(reviewReq("POST", { id: "../x", action: "approve" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id: row.id, action: "publish" }))).status).toBe(400);
    const rejected = await review(reviewReq("POST", { id: row.id, action: "reject", note: "Not an MCP server" }));
    expect(rejected.status).toBe(200);
    expect(await loadMcpEntry("weather-mcp")).toBeNull();
  });
});

describe("what the pages show", () => {
  it("serves seeds without reading the store, and unknown slugs without a lookup", async () => {
    const spy: McpStore = {
      listApprovedCards: vi.fn(async () => []),
      getApproved: vi.fn(async () => null),
      submit: vi.fn(),
      listPending: vi.fn(),
      review: vi.fn(),
    } as unknown as McpStore;
    setMcpStoreForTests(spy);
    expect(await loadMcpEntry("playwright")).toMatchObject({ source: "seed" });
    expect(spy.listApprovedCards).not.toHaveBeenCalled();
    expect(await loadMcpEntry("not-listed")).toBeNull();
    expect(await loadMcpEntry("../../etc")).toBeNull();
    expect(spy.getApproved).not.toHaveBeenCalled();
  });

  it("still lists the seeds when the store fails", async () => {
    setMcpStoreForTests({ ...store, listApprovedCards: async () => Promise.reject(new Error("down")) });
    const cards = await loadDirectoryCards("es");
    expect(cards).toHaveLength(SEED_MCPS.length);
    expect(cards.find((c) => c.slug === "playwright")?.description).toMatch(/navegador/i);
  });

  it("never lets an approved submission shadow a seed's slug", async () => {
    await store.submit(
      { ...(VALID as unknown as NewSubmission), repoUrl: "https://github.com/x/y", slug: "playwright", repoKey: "x/y", submitterHash: "h" },
      new Date(),
    );
    const [row] = await store.listPending();
    await store.review(row.id, { action: "approve" }, new Date());
    const cards = await loadDirectoryCards("en");
    expect(cards.filter((c) => c.slug === "playwright")).toHaveLength(1);
    expect(cards.find((c) => c.slug === "playwright")?.source).toBe("seed");
  });
});
