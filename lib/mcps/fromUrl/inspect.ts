// lib/mcps/fromUrl/inspect.ts
//
// v2.2.0 — "MCP from a URL": what Promptea's server fetches when someone pastes
// an address in the MCP Lab. It looks at the page and at the files a site
// publishes about itself (robots.txt, sitemap, feed, llms.txt, OpenAPI, MCP
// server card), and hands them to report.ts, which decides what a generated
// server can offer.
//
// The address is written by anyone, so:
//   - every request goes through safeFetch (lib/agentReady/net): public
//     addresses only, the socket pinned to the checked address, a size cap and
//     a deadline per request;
//   - robots.txt of each host is read BEFORE anything else on it and obeyed;
//     when it cannot be read (5xx, no answer), nothing else is fetched there;
//   - redirects of the page are followed here, one by one, so robots.txt is
//     checked on every hop; the files a site publishes about itself are only
//     read from the site (a redirect to another site is not followed);
//   - a fixed budget of requests and of total time;
//   - GET only, no cookies, no credentials, no JavaScript. A page that asks
//     for a login or blocks automated clients is reported as such (report.ts),
//     never worked around.
//
// Nothing is stored and no AI is involved.

import "server-only";

import { SafeFetchError, parsePublicUrl, safeFetch, type SafeFetchOptions, type SafeResponse } from "@/lib/agentReady/net/safeFetch";
import { sameSite } from "@/lib/mcps/creator/binding";
import { CLOSED_ROBOTS, EMPTY_ROBOTS, parseRobots, robotsAllows, type Robots } from "@/lib/mcps/creator/runtime/parse";
import { pageBlocker, type Probe, type SiteMaterial } from "./report";

export const LAB_USER_AGENT = "PrompteaMcpLab/1.0 (+https://www.promptea.me/en/mcps/new)";
export const LAB_ROBOTS_TOKEN = "PrompteaMcpLab";

export const INSPECT_LIMITS = {
  maxRequests: 16,
  totalMs: 30_000,
  maxRedirects: 4,
  robotsBytes: 500_000,
  smallBytes: 400_000,
} as const;

export type Fetcher = (url: string, opts: SafeFetchOptions) => Promise<SafeResponse>;
export type InspectDeps = { fetch?: Fetcher; now?: () => number };

export type InspectFailure = { ok: false; code: SafeFetchError["code"] | "budget" };
export type InspectResult = { ok: true; material: SiteMaterial } | InspectFailure;

const contentType = (res: SafeResponse) => (res.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();

/** The href of the first <link> whose rel and (optionally) type match. */
function linkHref(html: string, rel: RegExp, type?: RegExp): string | null {
  for (const m of html.slice(0, 300_000).matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const attr = (name: string) => new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
    const relValue = attr("rel");
    if (!relValue || !rel.test(relValue[1] ?? relValue[2] ?? relValue[3] ?? "")) continue;
    if (type) {
      const typeValue = attr("type");
      if (!typeValue || !type.test(typeValue[1] ?? typeValue[2] ?? typeValue[3] ?? "")) continue;
    }
    const href = attr("href");
    const value = href ? (href[1] ?? href[2] ?? href[3] ?? "").trim() : "";
    if (value) return value.replace(/&amp;/g, "&");
  }
  return null;
}

export async function inspectSite(input: string, deps: InspectDeps = {}): Promise<InspectResult> {
  const fetcher = deps.fetch ?? safeFetch;
  const now = deps.now ?? Date.now;
  const started = now();
  let requests = 0;

  let first: URL;
  try {
    first = parsePublicUrl(input.trim());
  } catch (err) {
    return { ok: false, code: err instanceof SafeFetchError ? err.code : "invalid_url" };
  }

  type RobotsState = { robots: Robots; reachable: boolean; error?: SafeFetchError["code"] | "budget" };
  const robotsByOrigin = new Map<string, RobotsState>();

  /** One vetted GET, inside the budget. Null when the budget is spent. */
  async function get(url: string, opts: SafeFetchOptions): Promise<SafeResponse | SafeFetchError | null> {
    if (requests >= INSPECT_LIMITS.maxRequests || now() - started > INSPECT_LIMITS.totalMs) return null;
    requests += 1;
    try {
      return await fetcher(url, { ...opts, userAgent: LAB_USER_AGENT });
    } catch (err) {
      return err instanceof SafeFetchError ? err : new SafeFetchError("network");
    }
  }

  async function robotsFor(url: URL): Promise<RobotsState> {
    const cached = robotsByOrigin.get(url.origin);
    if (cached) return cached;
    const res = await get(`${url.origin}/robots.txt`, { accept: "text/plain, */*;q=0.1", maxBytes: INSPECT_LIMITS.robotsBytes });
    let value: RobotsState;
    if (res === null) value = { robots: CLOSED_ROBOTS, reachable: false, error: "budget" };
    else if (res instanceof SafeFetchError) value = { robots: CLOSED_ROBOTS, reachable: false, error: res.code };
    else if (res) {
      if (res.status >= 200 && res.status < 300) value = { robots: /^\s*</.test(res.body.slice(0, 200)) ? EMPTY_ROBOTS : parseRobots(res.body), reachable: true };
      else if (res.status >= 400 && res.status < 500) value = { robots: EMPTY_ROBOTS, reachable: true };
      else value = { robots: CLOSED_ROBOTS, reachable: false };
    } else {
      value = { robots: CLOSED_ROBOTS, reachable: false };
    }
    robotsByOrigin.set(url.origin, value);
    return value;
  }

  /** May this address be fetched, by this analysis and by the server that would be generated (which reads the `*` rules)? */
  const allowed = (robots: Robots, url: URL) => {
    const path = url.pathname + url.search;
    return robotsAllows(robots, LAB_ROBOTS_TOKEN, path) && robotsAllows(robots, "*", path);
  };

  const failed = (url: string, error: string): Probe => ({ url, finalUrl: url, status: 0, contentType: "", body: "", truncated: false, error });
  const asProbe = (url: string, res: SafeResponse): Probe => ({ url, finalUrl: res.url, status: res.status, contentType: contentType(res), body: res.body, truncated: res.truncated });

  // ── the page, hop by hop ──────────────────────────────────────────────────
  let pageUrl = first;
  let page: Probe | null = null;
  for (let hop = 0; hop <= INSPECT_LIMITS.maxRedirects; hop++) {
    const { robots, reachable, error } = await robotsFor(pageUrl);
    if (!reachable) {
      // The host itself refused or did not answer: that is the address's problem, not a robots.txt rule.
      if (error && hop === 0) return { ok: false, code: error };
      page = failed(pageUrl.toString(), error ?? "robots_unreachable");
      break;
    }
    if (!allowed(robots, pageUrl)) {
      page = { ...failed(pageUrl.toString(), ""), error: undefined, robotsBlocked: true };
      break;
    }
    const res = await get(pageUrl.toString(), { redirect: "manual", accept: "text/html,application/xhtml+xml;q=0.9,application/json;q=0.8,*/*;q=0.5" });
    if (res === null) return { ok: false, code: "budget" };
    if (res instanceof SafeFetchError) {
      if (hop === 0) return { ok: false, code: res.code };
      page = failed(pageUrl.toString(), res.code);
      break;
    }
    const location = res.headers.location;
    if (res.status >= 300 && res.status < 400 && location) {
      let next: URL;
      try {
        next = parsePublicUrl(new URL(location, pageUrl).toString());
      } catch (err) {
        page = failed(pageUrl.toString(), err instanceof SafeFetchError ? err.code : "bad_redirect");
        break;
      }
      if (pageUrl.protocol === "https:" && next.protocol === "http:") {
        page = failed(pageUrl.toString(), "bad_redirect");
        break;
      }
      if (hop === INSPECT_LIMITS.maxRedirects) {
        page = failed(pageUrl.toString(), "too_many_redirects");
        break;
      }
      pageUrl = next;
      continue;
    }
    page = asProbe(first.toString(), res);
    break;
  }
  if (!page) page = failed(pageUrl.toString(), "too_many_redirects");

  const site = pageUrl;
  const origin = site.origin;
  const siteRobots = (robotsByOrigin.get(origin) ?? { robots: EMPTY_ROBOTS }).robots;
  const material: SiteMaterial = {
    requestedUrl: first.toString(),
    pageUrl: pageUrl.toString(),
    origin,
    robots: siteRobots,
    page: { ...page, finalUrl: pageUrl.toString() },
    sitemap: null,
    feed: null,
    guide: null,
    openapi: null,
    mcpCard: null,
    requests,
  };
  // A page that did not answer with content: nothing else is asked of the site.
  if (page.error || page.robotsBlocked || page.status < 200 || page.status >= 300) return { ok: true, material: { ...material, requests } };
  // A login or a block: there will be no server, so the site is asked for nothing else.
  if (pageBlocker(material.page, material.requestedUrl)) return { ok: true, material: { ...material, requests } };

  /** A file the site publishes about itself: same site only, robots.txt first, redirects only inside the site. */
  async function probe(target: string, accept: string, maxBytes: number = INSPECT_LIMITS.smallBytes): Promise<Probe | null> {
    let url: URL;
    try {
      url = parsePublicUrl(new URL(target, site).toString());
    } catch {
      return null;
    }
    if (!sameSite(url.hostname, site.hostname)) return null;
    for (let hop = 0; hop <= 2; hop++) {
      const { robots, reachable } = await robotsFor(url);
      if (!reachable) return failed(url.toString(), "robots_unreachable");
      if (!allowed(robots, url)) return { ...failed(url.toString(), ""), error: undefined, robotsBlocked: true };
      const res = await get(url.toString(), { redirect: "manual", accept, maxBytes });
      if (res === null) return null;
      if (res instanceof SafeFetchError) return failed(url.toString(), res.code);
      const location = res.headers.location;
      if (res.status >= 300 && res.status < 400 && location) {
        let next: URL;
        try {
          next = parsePublicUrl(new URL(location, url).toString());
        } catch {
          return failed(url.toString(), "bad_redirect");
        }
        if (!sameSite(next.hostname, site.hostname) || (url.protocol === "https:" && next.protocol === "http:")) return failed(url.toString(), "bad_redirect");
        url = next;
        continue;
      }
      return asProbe(target, res);
    }
    return failed(url.toString(), "too_many_redirects");
  }

  const good = (p: Probe | null) => !!p && !p.error && !p.robotsBlocked && p.status >= 200 && p.status < 300 && p.body.trim().length > 0;
  /** The first candidate that answers with something `accepts` recognises; else the first one robots.txt refused; else null. */
  async function firstOf(candidates: string[], accept: string, accepts: (p: Probe) => boolean, maxBytes?: number): Promise<Probe | null> {
    let blocked: Probe | null = null;
    const seen = new Set<string>();
    for (const c of candidates) {
      let key: string;
      try {
        key = new URL(c, site).toString();
      } catch {
        continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      const p = await probe(key, accept, maxBytes);
      if (p && good(p) && accepts(p)) return p;
      if (p?.robotsBlocked && !blocked) blocked = p;
    }
    return blocked;
  }

  const html = page.body;
  const notHtml = (p: Probe) => !/^\s*(?:<!doctype html|<html\b)/i.test(p.body.slice(0, 300));

  // Sequential on purpose: one site, a few small files, no burst.
  material.sitemap = await firstOf(
    [...siteRobots.sitemaps.slice(0, 1), "/sitemap.xml", "/sitemap_index.xml"],
    "application/xml, text/xml, text/plain;q=0.8, */*;q=0.1",
    (p) => /<(?:urlset|sitemapindex)\b/i.test(p.body.slice(0, 5000)) || (notHtml(p) && /^\s*https?:\/\//i.test(p.body)),
    1_500_000,
  );
  const feedLink = linkHref(html, /\balternate\b/i, /rss|atom|feed\+json/i);
  material.feed = await firstOf(
    feedLink ? [feedLink] : ["/feed.xml", "/rss.xml", "/feed"],
    "application/rss+xml, application/atom+xml, application/feed+json, application/xml;q=0.9, */*;q=0.1",
    (p) => /<(?:rss|feed|rdf:RDF)\b/i.test(p.body.slice(0, 5000)) || (/json/.test(p.contentType) && /"items"\s*:/.test(p.body.slice(0, 20_000))),
    1_000_000,
  );
  material.guide = await firstOf(["/llms.txt"], "text/markdown, text/plain, */*;q=0.1", (p) => notHtml(p));
  // Where the API's description is: the page's own <link rel="service-desc">, else the site's API catalog (RFC 9727), else the usual places.
  let apiLink = linkHref(html, /\bservice-desc\b/i);
  if (!apiLink) {
    const catalog = await probe("/.well-known/api-catalog", "application/linkset+json, application/json");
    if (catalog && good(catalog)) {
      try {
        const doc = JSON.parse(catalog.body) as { linkset?: Array<Record<string, unknown>> };
        for (const entry of Array.isArray(doc.linkset) ? doc.linkset.slice(0, 20) : []) {
          const desc = entry["service-desc"];
          const href = Array.isArray(desc) && desc[0] && typeof (desc[0] as { href?: unknown }).href === "string" ? (desc[0] as { href: string }).href : "";
          if (href) {
            apiLink = href;
            break;
          }
        }
      } catch {
        /* not a linkset */
      }
    }
  }
  material.openapi = await firstOf(
    apiLink ? [apiLink, "/openapi.json"] : ["/openapi.json", "/swagger.json"],
    "application/openapi+json, application/json, */*;q=0.1",
    (p) => /"(?:openapi|swagger)"\s*:/.test(p.body.slice(0, 5000)) || /^\s*(?:openapi|swagger)\s*:/m.test(p.body.slice(0, 2000)),
    1_500_000,
  );
  material.mcpCard = await firstOf(["/.well-known/mcp/server-card.json"], "application/json", (p) => p.body.trimStart().startsWith("{"));

  return { ok: true, material: { ...material, requests } };
}
