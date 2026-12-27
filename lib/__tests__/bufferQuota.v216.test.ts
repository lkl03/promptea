// v2.1.6 — Buffer's quota: one request per 6 h window for the whole site, the last
// good posts when Buffer fails, and the daily "are there tweets?" check.
//
// next/cache is the REAL one here, over an in-memory store: the bug was in how
// Next.js builds the cache key, so a mock would hide it. Buffer is always simulated.

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("server-only", () => ({}));
// Next's server sets this global when it starts; next/cache needs it.
await vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks");
  (globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;
});

import { feedWindow, FEED_REVALIDATE_SECONDS, LAST_GOOD_WINDOWS } from "@/lib/social/feed";
import { BUFFER_API_URL, fetchScheduledTimes, scheduledQuery } from "@/lib/social/sources/buffer";
import { evaluateXSchedule, isScheduleCheckDay, xScheduleNotice } from "@/lib/ops/xSchedule";

const ORG = "a".repeat(24);
const CHANNEL = "b".repeat(24);
const KEY = "buffer-key-never-logged";
const HOUR = 3_600_000;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Entry = { value: unknown; at: number; revalidate: number };
const store = new Map<string, Entry>();
const g = globalThis as unknown as { __incrementalCache?: unknown };

const sent = (id: string) => ({ node: { id, status: "sent", channelService: "twitter", text: `Post ${id}`, sentAt: "2026-12-20T12:00:00Z", externalLink: `https://x.com/1/status/${id}` } });
const scheduled = (dueAt: unknown, extra = {}) => ({ node: { id: "s", status: "scheduled", channelService: "twitter", dueAt, ...extra } });
const posts = (...edges: unknown[]) => json(200, { data: { posts: { edges } } });

/** What the simulated Buffer answers to each kind of query. */
const buffer = { feed: () => posts(sent("1234567890")), schedule: () => posts(), org: () => json(200, { data: { account: { organizations: [{ id: ORG }] } } }) };
const calls = { feed: 0, schedule: 0, org: 0 };
let logs: string[] = [];

/** A fresh copy of the module: another server instance (its memory is empty, the data cache is shared). */
const instance = async () => {
  vi.resetModules();
  return import("@/lib/social/server");
};

const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeEach(() => {
  store.clear();
  calls.feed = calls.schedule = calls.org = 0;
  buffer.feed = () => posts(sent("1234567890"));
  buffer.schedule = () => posts();
  buffer.org = () => json(200, { data: { account: { organizations: [{ id: ORG }] } } });
  logs = [];
  vi.useFakeTimers({ toFake: ["Date"] });
  at("2026-12-22T00:10:00Z"); // Monday 21:10 in Buenos Aires
  g.__incrementalCache = {
    isOnDemandRevalidate: false,
    generateSimpleCacheKey: async (k: string) => k,
    get: async (k: string) => {
      const e = store.get(k);
      return e ? { value: e.value, isStale: Date.now() - e.at > e.revalidate * 1000 } : null;
    },
    set: async (k: string, value: { revalidate: number }) => void store.set(k, { value, at: Date.now(), revalidate: value.revalidate }),
  };
  vi.stubEnv("BUFFER_API_KEY", KEY);
  vi.stubEnv("BUFFER_ORGANIZATION_ID", ORG);
  vi.stubEnv("BUFFER_X_CHANNEL_ID", CHANNEL);
  vi.stubEnv("X_FEED_POST_URLS", "");
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe(BUFFER_API_URL);
    const q = String(init.body);
    expect(q).not.toMatch(/mutation/i);
    const kind = q.includes("PrompteaXSchedule") ? "schedule" : q.includes("PrompteaFeedOrganizations") ? "org" : "feed";
    calls[kind]++;
    return buffer[kind]();
  }));
  for (const m of ["log", "error", "warn"] as const) vi.spyOn(console, m).mockImplementation((...a) => void logs.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")));
});
afterEach(() => {
  for (const l of logs) {
    expect(l).not.toContain(KEY);
    expect(l).not.toContain("Post 1234567890"); // no response bodies either
  }
  delete g.__incrementalCache;
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("one cache entry, whatever the bundle", () => {
  test("two compiled copies of the same function share the entry; plain unstable_cache does not", async () => {
    const { stableCache } = await import("@/lib/cache/stable");
    const { unstable_cache } = await import("next/cache");
    let runs = 0;
    // The same function with other local names: what the bundler emits for a page and for a route.
    const copyA = async (a: string) => { runs++; return `v:${a}`; };
    const copyB = async (e: string) => { runs++; const t = `v:${e}`; return t; };

    await unstable_cache(copyA, ["k"], { revalidate: 60 })("x");
    await unstable_cache(copyB, ["k"], { revalidate: 60 })("x");
    expect(runs).toBe(2); // the bug

    runs = 0;
    expect(await stableCache(copyA, ["k"], { revalidate: 60 })("x")).toBe("v:x");
    expect(await stableCache(copyB, ["k"], { revalidate: 60 })("x")).toBe("v:x");
    expect(runs).toBe(1);
    await stableCache(copyB, ["k"], { revalidate: 60 })("y"); // the arguments are still part of the key
    await stableCache(copyB, ["other"], { revalidate: 60 })("x");
    expect(runs).toBe(3);
  });

  test("everything that calls Buffer from a cache goes through stableCache", () => {
    const src = readFileSync(join(__dirname, "..", "social", "server.ts"), "utf8");
    expect(src).not.toMatch(/from "next\/cache"/);
    expect(src).toMatch(/from "@\/lib\/cache\/stable"/);
  });
});

describe("the 6 h window", () => {
  test("a day of visits every 10 minutes, each on another instance, is 4 requests", async () => {
    expect(FEED_REVALIDATE_SECONDS).toBe(21_600);
    const start = Date.parse("2026-12-22T00:00:00Z");
    for (let t = start; t < start + 24 * HOUR; t += HOUR / 6) {
      vi.setSystemTime(t);
      const { getXFeed } = await instance();
      expect((await getXFeed()).posts).toHaveLength(1);
    }
    expect(calls).toEqual({ feed: 4, schedule: 0, org: 0 });
  });

  test("the route's literals match the constant", () => {
    const route = readFileSync(join(__dirname, "..", "..", "app", "api", "x-feed", "route.ts"), "utf8");
    expect(route).toContain(`export const revalidate = ${FEED_REVALIDATE_SECONDS};`);
    expect(route).toContain(`s-maxage=${FEED_REVALIDATE_SECONDS}`);
  });

  test("visits that arrive together share one request", async () => {
    const { getXFeed } = await instance();
    await Promise.all(Array.from({ length: 8 }, () => getXFeed()));
    expect(calls.feed).toBe(1);
  });

  test("without BUFFER_ORGANIZATION_ID the organization is looked up once a week, not with every refresh", async () => {
    vi.stubEnv("BUFFER_ORGANIZATION_ID", "");
    const start = Date.now();
    for (let w = 0; w < 24; w++) {
      vi.setSystemTime(start + w * FEED_REVALIDATE_SECONDS * 1000);
      expect((await (await instance()).getXFeed()).posts).toHaveLength(1);
    }
    expect(calls).toEqual({ feed: 24, schedule: 0, org: 1 });
  });

  test("a failed organization lookup is not retried until the next window", async () => {
    vi.stubEnv("BUFFER_ORGANIZATION_ID", "");
    buffer.org = () => json(429, {});
    for (let i = 0; i < 5; i++) expect(await (await instance()).getXFeed()).toMatchObject({ posts: [], reason: "rate_limited" });
    expect(calls).toEqual({ feed: 0, schedule: 0, org: 1 });
  });
});

describe("Buffer answers 429", () => {
  test("the last good posts stay up, with one request per window and no retry on each visit", async () => {
    const good = await (await instance()).getXFeed();
    buffer.feed = () => json(429, {});
    const start = Date.now();
    for (let w = 1; w <= 8; w++) {
      vi.setSystemTime(start + w * FEED_REVALIDATE_SECONDS * 1000);
      for (let visit = 0; visit < 3; visit++) {
        const feed = await (await instance()).getXFeed();
        expect(feed.posts).toEqual(good.posts);
        expect(feed.reason).toBe("rate_limited");
        expect(feed.fetchedAt).toBe(good.fetchedAt);
      }
    }
    expect(calls.feed).toBe(1 + 8);

    // Buffer comes back: the next window has fresh posts again.
    buffer.feed = () => posts(sent("9999999999"));
    vi.setSystemTime(start + 9 * FEED_REVALIDATE_SECONDS * 1000);
    expect(await (await instance()).getXFeed()).toMatchObject({ reason: null, posts: [{ id: "9999999999" }] });
  });

  test("looking for older posts never calls Buffer; past 7 days the card goes back to its call to action", async () => {
    await (await instance()).getXFeed();
    buffer.feed = () => json(429, {});
    vi.setSystemTime(Date.now() + (LAST_GOOD_WINDOWS + 1) * FEED_REVALIDATE_SECONDS * 1000);
    expect(await (await instance()).getXFeed()).toMatchObject({ source: "buffer", posts: [], reason: "rate_limited" });
    expect(calls.feed).toBe(2);
  });

  test("an answer that breaks our code is a stored failure too: one request, not one per visit", async () => {
    const broken = () => ({ status: 200, ok: true, json: async () => ({ data: { get posts() { throw new TypeError("boom"); } } }) }) as unknown as Response;
    buffer.feed = broken;
    for (let i = 0; i < 4; i++) expect(await (await instance()).getXFeed()).toMatchObject({ posts: [], reason: "invalid_response" });
    expect(calls.feed).toBe(1);
    at("2026-12-22T16:00:00Z");
    buffer.schedule = broken;
    for (let i = 0; i < 4; i++) expect(await (await instance()).readXSchedule()).toEqual({ state: "unknown", reason: "invalid_response" });
    expect(calls.schedule).toBe(1);
  });

  test("windows are fixed, so every page and route agrees on them", () => {
    const w = feedWindow(Date.parse("2026-12-22T06:00:00Z"));
    expect(feedWindow(Date.parse("2026-12-22T11:59:59Z"))).toBe(w);
    expect(feedWindow(Date.parse("2026-12-22T12:00:00Z"))).toBe(w + 1);
  });
});

describe("tweets scheduled for the next 48 hours", () => {
  const CRON = "2026-12-22T16:00:00Z"; // Tuesday, 13:00 in Buenos Aires

  test("a week with tweets: ok, with how many and when the next one goes out", async () => {
    at(CRON);
    buffer.schedule = () => posts(scheduled("2026-12-23T15:37:00.000Z"), scheduled("2026-12-24T12:26:00.000Z"), scheduled("2026-12-25T17:08:00.000Z"));
    expect(await (await instance()).readXSchedule()).toEqual({ state: "ok", scheduled: 2, nextAt: "2026-12-23T15:37:00.000Z" });
  });

  test("a week without tweets: empty (nothing at all, only later, or only on another network)", async () => {
    at(CRON);
    expect(await (await instance()).readXSchedule()).toEqual({ state: "empty" });
    const now = new Date();
    expect(evaluateXSchedule({ ok: true, dueAt: ["2026-12-24T16:00:01.000Z", "2026-12-22T15:59:00.000Z"] }, now)).toEqual({ state: "empty" });
    const other = await fetchScheduledTimes({ apiKey: "k", fetchImpl: (async () => posts(scheduled("2026-12-23T15:00:00Z", { channelService: "linkedin" }))) as unknown as typeof fetch }, { organizationId: ORG });
    expect(other).toEqual({ ok: true, dueAt: [] });
  });

  test("Buffer down, 429 or unreadable: unknown, never empty, never a throw", async () => {
    at(CRON);
    const cases: Array<[() => Response, string]> = [
      [() => json(429, {}), "rate_limited"],
      [() => json(401, {}), "unauthorized"],
      [() => json(503, {}), "upstream_error"],
      [() => { throw new TypeError("fetch failed"); }, "upstream_error"],
      [() => json(200, { data: { posts: null } }), "invalid_response"],
      [() => posts(scheduled(null)), "invalid_response"],
      [() => posts({ node: null }), "invalid_response"],
    ];
    for (const [answer, reason] of cases) {
      store.clear();
      buffer.schedule = answer;
      expect(await (await instance()).readXSchedule(), reason).toEqual({ state: "unknown", reason });
    }
    vi.stubEnv("BUFFER_API_KEY", "");
    expect(await (await instance()).readXSchedule()).toEqual({ state: "unknown", reason: "not_configured" });
  });

  test("one request a day, a failure included", async () => {
    at(CRON);
    buffer.schedule = () => json(429, {});
    for (let i = 0; i < 4; i++) await (await instance()).readXSchedule();
    expect(calls.schedule).toBe(1);
    at("2026-12-23T16:00:00Z");
    await (await instance()).readXSchedule();
    expect(calls).toEqual({ feed: 0, schedule: 2, org: 0 });
  });

  test("Sunday is not checked and makes no request", async () => {
    at("2026-12-27T16:00:00Z");
    expect(await (await instance()).readXSchedule()).toEqual({ state: "not_checked" });
    expect(calls).toEqual({ feed: 0, schedule: 0, org: 0 });
    // The day is Buenos Aires': Monday 01:00 UTC is still Sunday there.
    expect(isScheduleCheckDay(new Date("2026-12-28T01:00:00Z"))).toBe(false);
    expect(isScheduleCheckDay(new Date("2026-12-28T16:00:00Z"))).toBe(true);
    expect(isScheduleCheckDay(new Date("2026-12-26T16:00:00Z"))).toBe(true);
  });

  test("the query is read-only and asks only for dates", () => {
    expect(scheduledQuery(true)).toMatch(/^query .*status: \[scheduled\], channelIds: \$channels.*field: dueAt, direction: asc/);
    expect(scheduledQuery(true)).not.toMatch(/\btext\b/);
  });

  test("the two notices are different sentences", () => {
    expect(xScheduleNotice({ state: "empty" })?.text).toContain("no tiene ningún post programado");
    const unknown = xScheduleNotice({ state: "unknown", reason: "rate_limited" });
    expect(unknown?.subject).toBe("no se pudo revisar Buffer");
    expect(unknown?.text).toMatch(/^No se pudo revisar Buffer \(respondió 429/);
    expect(unknown?.subject + unknown!.text).not.toMatch(/no hay tweets|sin tweets/);
    expect(xScheduleNotice({ state: "not_checked" })).toBeNull();
  });
});
