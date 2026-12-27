// lib/social/server.ts
//
// v1.8.7 — server-only wiring of the X feed: which source, its credentials from
// the environment, and the cache. Pages call getXFeed(); it never throws: any
// failure shows the last good posts, or an empty feed (the card then shows its
// call to action to the profile).
//
// Sources, in order (lib/social/feed.ts has the contract):
//   1. Buffer   BUFFER_API_KEY (secret, server-only) — the posts Promptea sent
//               through Buffer. Optional BUFFER_ORGANIZATION_ID (otherwise the
//               account's first organization, looked up once a week) and
//               BUFFER_X_CHANNEL_ID (otherwise every sent post whose service is X).
//   2. the last good Buffer posts, up to LAST_GOOD_WINDOWS back (v2.1.6).
//   3. oEmbed   X_FEED_POST_URLS — a hand-kept list of post URLs, read through
//               X's public oEmbed JSON (no key). Used when Buffer is not
//               configured, or when it fails and there are no last good posts.
//   4. none     no source: the card shows the call to action.
// Development only: X_FEED_DEV_FIXTURE=1 shows clearly fictitious posts.
//
// Cache (v2.1.6): the day is cut into fixed windows of FEED_REVALIDATE_SECONDS
// and each window has ONE entry in the Next.js data cache, shared by every page,
// language and route (lib/cache/stable.ts explains why they used to have two).
// The entry holds what Buffer answered, a failure included, so a 429 is not
// retried until the next window. Older entries stay readable: that is where the
// last good posts come from, with no other storage and no other request. The
// first visit of a window waits for Buffer (at most BUFFER_TIMEOUT_MS).
//
// Every request to Buffer leaves one "[x-feed]" or "[x-schedule]" log line, so
// the lines can be counted against the quota. Credentials are read inside the
// cached functions and never become part of a cache key, a log line or the page.

import "server-only";

import { cache } from "react";
import { stableCache } from "@/lib/cache/stable";
import { editorialDate } from "@/lib/blog/dates";
import { evaluateXSchedule, isScheduleCheckDay, type XScheduleStatus } from "@/lib/ops/xSchedule";
import { emptyFeed, feedWindow, FEED_REVALIDATE_SECONDS, LAST_GOOD_WINDOWS, type XFeedFailure, type XFeedResult } from "./feed";
import { fetchBufferPosts, fetchOrganizationId, fetchScheduledTimes, isBufferId } from "./sources/buffer";
import { fetchOembedPosts, parsePostUrlList } from "./sources/oembed";
import { devFixtureFeed } from "./dev-fixture";
import { getXLinks } from "./links";

const log = (event: string, meta: Record<string, unknown>, scope = "x-feed") => console.log(`[${scope}] ${event}`, meta);

const DAY_SECONDS = 24 * 60 * 60;
const apiKey = () => process.env.BUFFER_API_KEY ?? "";
const channelId = () => process.env.BUFFER_X_CHANNEL_ID?.trim() || null;

// ---------------------------------------------------------------------------
// The organization
// ---------------------------------------------------------------------------

/** Looked up at most once a week (it never changes). Never call it inside another cached function. */
const bufferOrganization = stableCache(
  async (): Promise<string> => {
    const r = await fetchOrganizationId({ apiKey: apiKey() });
    if (!r.ok) {
      log("organization_lookup_failed", { reason: r.reason });
      throw new Error(r.reason); // not cached; the window that asked stores the failure
    }
    log("organization_lookup_ok", {});
    return r.id;
  },
  ["x-feed", "buffer-organization", "v2"],
  { revalidate: 7 * DAY_SECONDS, tags: ["x-feed"] }
);

type Organization = { ok: true; id: string } | { ok: false; reason: XFeedFailure };
class NeedsOrganization extends Error {}
let lookedUp: Organization | null = null;

/** The organization, for use inside a cached function: configured, already looked up, or a request to look it up. */
function organization(): Organization {
  const configured = process.env.BUFFER_ORGANIZATION_ID?.trim();
  if (isBufferId(configured)) return { ok: true, id: configured };
  if (lookedUp) return lookedUp;
  throw new NeedsOrganization();
}

/** Runs a cached read; only when it misses AND the organization is unknown, looks it up first (outside, where its cache works). */
async function withOrganization<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (err) {
    if (!(err instanceof NeedsOrganization)) throw err;
  }
  try {
    lookedUp = { ok: true, id: await bufferOrganization() };
  } catch (err) {
    const reason = (err as Error)?.message as XFeedFailure;
    lookedUp = { ok: false, reason: reason === "unauthorized" || reason === "rate_limited" || reason === "timeout" ? reason : "upstream_error" };
  }
  try {
    return await read();
  } finally {
    if (!lookedUp?.ok) lookedUp = null; // a failure lasts one window, not the life of the instance
  }
}

/** A request already went out: whatever breaks after it is a stored failure too. An exception would not be cached, and every visit would call Buffer again. */
const settled = <T>(request: Promise<T>) => request.catch(() => ({ ok: false as const, reason: "invalid_response" as const }));

// ---------------------------------------------------------------------------
// The feed
// ---------------------------------------------------------------------------

/** One entry per window. Asking for a past window only reads: if nothing was stored it throws, it never calls Buffer. */
const bufferWindow = stableCache(
  async (handle: string | null, window: number): Promise<XFeedResult> => {
    if (window !== feedWindow(Date.now())) throw new Error("window_not_stored");
    const org = organization();
    if (!org.ok) return emptyFeed("buffer", org.reason);
    const r = await settled(fetchBufferPosts({ apiKey: apiKey() }, { organizationId: org.id, channelId: channelId(), handle }));
    if (!r.ok) {
      log("buffer_failed", { reason: r.reason });
      return emptyFeed("buffer", r.reason);
    }
    log("buffer_ok", { posts: r.posts.length });
    return { source: "buffer", posts: r.posts, reason: null, fetchedAt: new Date().toISOString() };
  },
  ["x-feed", "buffer-window", "v1"],
  // Kept one window longer than the oldest one lastGood() asks for, so it never goes stale while in use.
  { revalidate: (LAST_GOOD_WINDOWS + 1) * FEED_REVALIDATE_SECONDS, tags: ["x-feed"] }
);

// Visits that arrive together at the start of a window share one request (per instance).
let inFlight: { key: string; read: Promise<XFeedResult> } | null = null;

function currentWindow(handle: string | null, window: number): Promise<XFeedResult> {
  const key = `${window}:${handle}`;
  if (inFlight?.key === key) return inFlight.read;
  const read = withOrganization(() => bufferWindow(handle, window)).finally(() => {
    if (inFlight?.read === read) inFlight = null;
  });
  inFlight = { key, read };
  return read;
}

// The walk back is done once per window and instance, not on every visit of an outage.
let lastGoodMemo: { key: string; feed: XFeedResult | null } | null = null;

/** The newest stored window that has posts, or null. Cache reads only. */
async function lastGood(handle: string | null, window: number): Promise<XFeedResult | null> {
  const key = `${window}:${handle}`;
  if (lastGoodMemo?.key === key) return lastGoodMemo.feed;
  let feed: XFeedResult | null = null;
  for (let back = 1; back <= LAST_GOOD_WINDOWS && !feed; back++) {
    const stored = await bufferWindow(handle, window - back).catch(() => null);
    if (stored?.posts.length) feed = stored;
  }
  lastGoodMemo = { key, feed };
  return feed;
}

const oembedFeed = stableCache(
  async (ids: string[], handle: string | null): Promise<XFeedResult> => {
    const r = await fetchOembedPosts({}, ids, handle);
    if (!r.ok) {
      log("oembed_failed", { reason: r.reason });
      return emptyFeed("oembed", r.reason);
    }
    return { source: "oembed", posts: r.posts, reason: null, fetchedAt: new Date().toISOString() };
  },
  ["x-feed", "oembed", "v2"],
  { revalidate: FEED_REVALIDATE_SECONDS, tags: ["x-feed"] }
);

/** The feed for the card. Deduplicated per request; cached across requests (see above). */
export const getXFeed = cache(async (): Promise<XFeedResult> => {
  const { handle } = getXLinks();
  if (process.env.NODE_ENV === "development" && process.env.X_FEED_DEV_FIXTURE === "1") return devFixtureFeed(handle);

  const hasBuffer = Boolean(process.env.BUFFER_API_KEY?.trim());
  const ids = parsePostUrlList(process.env.X_FEED_POST_URLS);
  try {
    if (hasBuffer) {
      const window = feedWindow(Date.now());
      const now = await currentWindow(handle, window);
      if (now.posts.length) return now;
      const good = now.reason ? await lastGood(handle, window) : null;
      if (good) return { ...good, reason: now.reason };
      if (!ids.length) return now;
    }
    if (ids.length) return await oembedFeed(ids, handle);
  } catch (err) {
    log("unexpected", { name: (err as Error)?.name ?? "Error" });
    return emptyFeed(hasBuffer ? "buffer" : "oembed", "upstream_error");
  }
  return emptyFeed("none", "not_configured");
});

// ---------------------------------------------------------------------------
// The schedule (v2.1.6): are there tweets queued for the next 48 hours?
// ---------------------------------------------------------------------------

/** One entry per editorial day, failures included: the check costs one request a day, however often the route is called. */
const scheduleOfDay = stableCache(
  async (day: string): Promise<XScheduleStatus> => {
    const now = new Date();
    const org = organization();
    if (!org.ok) return evaluateXSchedule(org, now);
    const r = await settled(fetchScheduledTimes({ apiKey: apiKey() }, { organizationId: org.id, channelId: channelId() }));
    if (r.ok) log("buffer_ok", { day, scheduled: r.dueAt.length }, "x-schedule");
    else log("buffer_failed", { day, reason: r.reason }, "x-schedule");
    return evaluateXSchedule(r, now);
  },
  ["x-schedule", "day", "v1"],
  { revalidate: 2 * DAY_SECONDS, tags: ["x-schedule"] }
);

/** For the daily alert (lib/ops/xSchedule.ts). Read-only, never throws; Sundays are not checked and cost nothing. */
export async function readXSchedule(now = new Date()): Promise<XScheduleStatus> {
  if (!isScheduleCheckDay(now)) return { state: "not_checked" };
  if (!apiKey().trim()) return { state: "unknown", reason: "not_configured" };
  try {
    return await withOrganization(() => scheduleOfDay(editorialDate(now)));
  } catch (err) {
    log("unexpected", { name: (err as Error)?.name ?? "Error" }, "x-schedule");
    return { state: "unknown", reason: "upstream_error" };
  }
}
