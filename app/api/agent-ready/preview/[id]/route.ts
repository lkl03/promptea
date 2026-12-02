// app/api/agent-ready/preview/[id]/route.ts
//
// v1.9.2 — GET → { html } the audited page as a document the "person" view can
// draw in a fully sandboxed frame (lib/agentReady/preview.ts), for a saved audit
// of a site that does not allow framing.
//
// A fresh scan already carries this render in its own response, at no cost. This
// route is for an audit opened later (a shared link, a reload), and it is the one
// place where opening a page makes our servers fetch another site, so:
//
//   - only for a saved session: the id (128 random bits) is the credential, and
//     the URL comes from the session, never from the request;
//   - only for this site's own page: the browser's Sec-Fetch-Site must say
//     same-origin (crawlers and other sites are refused);
//   - the HTML travels as a JSON string and is drawn by the page with srcdoc in a
//     frame with every sandbox restriction. It is never served as a page from
//     this origin, so it cannot be opened as one;
//   - one field-masked read of the session (under 1 KB), one request to the site
//     through safeFetch (the scan's SSRF defences, byte and time limits), and both
//     behind per-client and per-host limits;
//   - the render is kept for 10 minutes per instance and 15 in the browser, so a
//     page left open, or opened by several people, does not fetch the site again.

import { json } from "@/lib/agentReady/http";
import { FETCH_LIMITS, safeFetch } from "@/lib/agentReady/net/safeFetch";
import { humanViewMode, renderableHtml } from "@/lib/agentReady/preview";
import { isSessionId } from "@/lib/agentReady/session";
import { getAuditStore } from "@/lib/agentReady/store";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 15;

const clientLimiter = createRateLimiter({ limit: 12, windowMs: 60_000 });
const hostLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX = 40;
const cache = new Map<string, { at: number; html: string }>();

function remember(key: string, html: string, now: number): void {
  cache.delete(key);
  cache.set(key, { at: now, html });
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
}

const rendered = (html: string) => json({ html }, 200, { "cache-control": "private, max-age=900" });

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isSessionId(id)) return json({ error: "not_found" }, 404);
  if (req.headers.get("sec-fetch-site") !== "same-origin") return json({ error: "forbidden" }, 403);

  const gate = clientLimiter.check(clientKey(req.headers));
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });

  let target: { pageUrl: string; frameable: boolean; words: number } | null = null;
  try {
    const peek = await getAuditStore().peek(id);
    target = peek ? peek.audit : null;
  } catch {
    return json({ error: "unavailable" }, 503);
  }
  // Nothing to draw: unknown or expired, a site the page frames live, or an app shell.
  if (!target || humanViewMode(target) !== "render") return json({ error: "not_found" }, 404);

  const now = Date.now();
  const hit = cache.get(target.pageUrl);
  if (hit && now - hit.at < CACHE_TTL_MS) return rendered(hit.html);

  let host: string;
  try {
    host = new URL(target.pageUrl).hostname;
  } catch {
    return json({ error: "not_found" }, 404);
  }
  const hostGate = hostLimiter.check(host);
  if (!hostGate.allowed) return json({ error: "target_busy", retryAfter: hostGate.retryAfterSec }, 429, { "Retry-After": String(hostGate.retryAfterSec) });

  try {
    const res = await safeFetch(target.pageUrl, { accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", maxBytes: FETCH_LIMITS.maxBytes });
    const type = (res.headers["content-type"] ?? "").toLowerCase();
    const isHtml = type.includes("html") || /^\s*</.test(res.body.slice(0, 200));
    if (res.status < 200 || res.status >= 400 || !isHtml) return json({ error: "unavailable" }, 502);
    const html = renderableHtml(res.body, res.url);
    remember(target.pageUrl, html, now);
    return rendered(html);
  } catch {
    return json({ error: "unavailable" }, 502);
  }
}
