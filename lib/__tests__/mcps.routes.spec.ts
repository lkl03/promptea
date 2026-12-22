// v2.1.0 — the MCP directory's routes and page loaders: POST /api/mcps/submit
// (limits, validation, honeypot, checks, published at once), /api/internal/mcps/review
// (fails closed, verifies, takes down), /api/internal/mcps/recheck (the daily job) and lib/mcps/cached.ts (what pages show).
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

const runChecks = vi.fn();
vi.mock("@/lib/mcps/runChecks", () => ({ runChecks: (...a: unknown[]) => runChecks(...a) }));

import { GET as recheck } from "@/app/api/internal/mcps/recheck/route";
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
  runChecks.mockReset().mockResolvedValue({ status: "pass" });
});
afterEach(() => {
  setMcpStoreForTests(null);
  vi.unstubAllEnvs();
});

describe("POST /api/mcps/submit", () => {
  it("publishes a submission that passes the checks, as community and by the repository's owner", async () => {
    const res = await submit(post({ ...VALID, author: "Microsoft", repoUrl: "https://github.com/acme/weather-mcp/tree/deadbeef/server" }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, status: "published", slug: "weather-mcp" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(revalidateTag).toHaveBeenCalledWith("mcp-directory", { expire: 0 });
    expect((await loadDirectoryCards("en")).find((c) => c.slug === "weather-mcp")).toMatchObject({ source: "submission", verified: false, author: "acme" });
    // The branch or commit typed is not kept: it could be a fork's.
    expect(await loadMcpEntry("weather-mcp")).toMatchObject({ repoUrl: "https://github.com/acme/weather-mcp/tree/HEAD/server" });
  });

  it("stores nothing when a check fails, says which, and lets the author try again", async () => {
    runChecks.mockResolvedValueOnce({ status: "fail", codes: ["package_not_in_repo"] });
    const res = await submit(post(VALID));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ ok: false, error: "checks_failed", checks: ["package_not_in_repo"] });
    runChecks.mockResolvedValueOnce({ status: "unavailable" });
    const down = await submit(post(VALID));
    expect(down.status).toBe(503);
    expect(await down.json()).toMatchObject({ error: "checks_unavailable" });
    expect(store.rows.size).toBe(0);
    expect((await submit(post(VALID))).status).toBe(201);
  });

  it("stores a hash of the client, never the IP", async () => {
    await submit(post(VALID, { "x-forwarded-for": "203.0.113.77" }));
    const raw = JSON.stringify([...store.rows.values()]);
    expect(raw).not.toContain("203.0.113.77");
    expect([...store.rows.values()][0].submitterHash).toMatch(/^[0-9a-f]{32}$/);
  });

  it("answers a filled honeypot like a success and stores nothing", async () => {
    const res = await submit(post({ ...VALID, website: "http://spam.example" }));
    expect(res.status).toBe(201);
    expect(runChecks).not.toHaveBeenCalled();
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
    expect((await submit(post(VALID))).status).toBe(201);
    const again = await submit(post({ ...VALID, repoUrl: "github.com/ACME/weather-mcp.git", name: "Other name" }));
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: "duplicate" });
    expect(runChecks).toHaveBeenCalledTimes(1);
  });

  it("limits a client per minute", async () => {
    const same = { "x-forwarded-for": "192.0.2.201" };
    for (const n of [1, 2, 3]) expect((await submit(post({ ...VALID, repoUrl: `https://github.com/acme/a${n}` }, same))).status).toBe(201);
    const fourth = await submit(post({ ...VALID, repoUrl: "https://github.com/acme/a4" }, same));
    expect(fourth.status).toBe(429);
    expect(fourth.headers.get("retry-after")).toBeTruthy();
    expect(store.rows.size).toBe(3);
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

  it("verifies an entry by hand, and takes a listed one down for good", async () => {
    vi.stubEnv("MCP_REVIEW_SECRET", SECRET);
    await submit(post(VALID));
    const [id] = [...store.rows.keys()];
    const res = await review(reviewReq("POST", { id, action: "approve", verified: true }));
    expect(await res.json()).toMatchObject({ ok: true, status: "approved", slug: "weather-mcp" });
    expect(await loadMcpEntry("weather-mcp")).toMatchObject({ verified: true });
    expect((await review(reviewReq("POST", { id, action: "reject", note: "spam" }))).status).toBe(200);
    expect(await loadMcpEntry("weather-mcp")).toBeNull();
    expect((await submit(post(VALID))).status).toBe(409);
  });

  it("refuses reserved slugs, unknown ids and malformed bodies", async () => {
    vi.stubEnv("MCP_REVIEW_SECRET", SECRET);
    await submit(post(VALID));
    const [id] = [...store.rows.keys()];
    expect((await review(reviewReq("POST", { id, action: "approve", slug: "playwright" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id, action: "approve", slug: "submit" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id: "missing", action: "approve" }))).status).toBe(404);
    expect((await review(reviewReq("POST", { id: "../x", action: "approve" }))).status).toBe(400);
    expect((await review(reviewReq("POST", { id, action: "publish" }))).status).toBe(400);
  });
});

describe("GET /api/internal/mcps/recheck", () => {
  const call = (token?: string) => recheck(new NextRequest("http://localhost/api/internal/mcps/recheck", { headers: token ? auth(token) : {} }));

  it("fails closed", async () => {
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("MCP_REVIEW_SECRET", "");
    expect((await call(SECRET)).status).toBe(503);
    vi.stubEnv("CRON_SECRET", SECRET);
    expect((await call()).status).toBe(401);
    expect((await call("wrong-token-wrong-token")).status).toBe(401);
  });

  it("lists what was waiting, takes off what stopped passing and leaves the rest when a service is down", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    const row = (n: string, status: "pending" | "approved") => ({ ...(VALID as unknown as NewSubmission), author: "Typed Name", name: n, slug: n, repoUrl: `https://github.com/Acme/${n}`, repoKey: `acme/${n}`, submitterHash: "h", id: n, status });
    store = createMemoryMcpStore([row("waiting", "pending"), row("bad", "approved"), row("flaky", "approved")]);
    setMcpStoreForTests(store);
    runChecks.mockImplementation(async (e: { name: string }) => (e.name === "bad" ? { status: "fail", codes: ["malware"] } : e.name === "flaky" ? { status: "unavailable" } : { status: "pass" }));
    const res = await call(SECRET);
    expect(await res.json()).toEqual({ ok: true, checked: 2, skipped: 1, listed: ["waiting"], removed: [{ slug: "bad", codes: ["malware"] }], held: [] });
    expect(revalidateTag).toHaveBeenCalledTimes(1);
    const listed = (await loadDirectoryCards("en")).filter((c) => c.source === "submission");
    expect(listed.map((c) => c.slug).sort()).toEqual(["flaky", "waiting"]);
    expect(listed.find((c) => c.slug === "waiting")?.author).toBe("Acme");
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
      { ...(VALID as unknown as NewSubmission), author: "x", repoUrl: "https://github.com/x/y", slug: "playwright", repoKey: "x/y", submitterHash: "h" },
      new Date(),
    );
    const cards = await loadDirectoryCards("en");
    expect(cards.filter((c) => c.slug === "playwright")).toHaveLength(1);
    expect(cards.find((c) => c.slug === "playwright")?.source).toBe("seed");
  });
});
