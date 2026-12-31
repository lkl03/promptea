// lib/mcps/creator/runtime/parse.ts
//
// v2.2.0 — the parsers of a server generated from a URL: robots.txt, HTML to
// text, sitemaps and feeds. This file is used twice, unchanged:
//   - Promptea's own analysis of the URL (lib/mcps/fromUrl) imports it;
//   - every generated project gets it as src/parse.ts
//     (scripts/gen-mcp-runtime.mjs copies it into sources.generated.ts).
// So it must stay self-contained: no imports, no Node APIs, nothing from the
// rest of this repository.
//
// Everything parsed here was written by a third party. The results are data.

/* ── robots.txt (RFC 9309) ───────────────────────────────────────────────── */

export type RobotsRule = { allow: boolean; pattern: string };
export type RobotsGroup = { agents: string[]; rules: RobotsRule[]; crawlDelay: number | null };
export type Robots = { groups: RobotsGroup[]; sitemaps: string[] };

export const EMPTY_ROBOTS: Robots = { groups: [], sitemaps: [] };
/** What RFC 9309 asks for when robots.txt cannot be reached (a 5xx or no answer): assume nothing is allowed. */
export const CLOSED_ROBOTS: Robots = { groups: [{ agents: ["*"], rules: [{ allow: false, pattern: "/" }], crawlDelay: null }], sitemaps: [] };

export function parseRobots(body: string): Robots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let cur: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of body.split(/\r?\n/).slice(0, 5000)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = (m[1] ?? "").toLowerCase();
    const value = (m[2] ?? "").trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [], crawlDelay: null };
        groups.push(cur);
      }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "sitemap") {
      if (value) sitemaps.push(value);
    } else if (!cur) {
      continue;
    } else if (key === "allow" || key === "disallow") {
      // An empty Disallow means "nothing is disallowed": no rule.
      if (value) cur.rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) cur.crawlDelay = n;
    }
  }
  return { groups, sitemaps };
}

/** The groups that govern a crawler: the ones that name it, otherwise the `*` ones. */
function groupsFor(robots: Robots, token: string): RobotsGroup[] {
  const t = token.toLowerCase();
  const own = robots.groups.filter((g) => g.agents.some((a) => a !== "*" && a.length >= 3 && (a === t || t.startsWith(a))));
  return own.length > 0 ? own : robots.groups.filter((g) => g.agents.includes("*"));
}

/** How many characters of the pattern matched, or -1. `*` is any run of characters, a final `$` anchors the end. */
function matchLength(pattern: string, path: string): number {
  if (!pattern.startsWith("/") && !pattern.startsWith("*")) return -1;
  const anchored = pattern.endsWith("$");
  const core = anchored ? pattern.slice(0, -1) : pattern;
  const source = core
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  let re: RegExp;
  try {
    re = new RegExp("^" + source + (anchored ? "$" : ""));
  } catch {
    return -1;
  }
  return re.test(path) ? pattern.length : -1;
}

/**
 * May a crawler with this product token fetch this path (path plus query)?
 * The longest matching rule wins and Allow wins a tie; no matching rule means yes.
 */
export function robotsAllows(robots: Robots, token: string, pathAndQuery: string): boolean {
  const path = pathAndQuery.startsWith("/") ? pathAndQuery : "/" + pathAndQuery;
  if (path === "/robots.txt") return true;
  let best = -1;
  let allow = true;
  for (const group of groupsFor(robots, token)) {
    for (const rule of group.rules) {
      const n = matchLength(rule.pattern, path);
      if (n < 0) continue;
      if (n > best || (n === best && rule.allow)) {
        best = n;
        allow = rule.allow;
      }
    }
  }
  return allow;
}

/** The Crawl-delay that applies to this crawler, in seconds, or 0. */
export function robotsCrawlDelay(robots: Robots, token: string): number {
  let delay = 0;
  for (const group of groupsFor(robots, token)) if (group.crawlDelay !== null) delay = Math.max(delay, group.crawlDelay);
  return delay;
}

/* ── text ────────────────────────────────────────────────────────────────── */

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  trade: "™",
  reg: "®",
  middot: "·",
  bull: "•",
  euro: "€",
  deg: "°",
  copy: "©",
  laquo: "«",
  raquo: "»",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e.startsWith("#")) {
      const hex = e.charAt(1).toLowerCase() === "x";
      const code = hex ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const stripTags = (s: string) => s.replace(/<[^>]+>/g, " ");
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const cdata = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");

/** Plain text of a fragment of markup: no tags, entities decoded, one line. */
export function plain(fragment: string): string {
  return oneLine(decodeEntities(stripTags(cdata(fragment))));
}

export function countWords(text: string): number {
  const cjk = (text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) ?? []).length;
  const latin = (text.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, " ").match(/[\p{L}\p{N}]+/gu) ?? []).length;
  return latin + Math.round(cjk / 1.7);
}

/** A window of a long text and where the next one starts (null at the end). */
export function clip(text: string, offset: number, max: number): { text: string; total: number; nextOffset: number | null } {
  const start = Math.max(0, Math.min(Math.floor(offset) || 0, text.length));
  const end = Math.min(text.length, start + max);
  return { text: text.slice(start, end), total: text.length, nextOffset: end < text.length ? end : null };
}

/* ── HTML to text ────────────────────────────────────────────────────────── */

const INVISIBLE = ["script", "style", "noscript", "template", "svg", "iframe", "canvas", "head", "select", "button"];
const CHROME = ["nav", "header", "footer", "aside", "form"];

function dropElements(html: string, names: readonly string[]): string {
  let out = html;
  for (const name of names) out = out.replace(new RegExp("<" + name + "\\b[^>]*>[\\s\\S]*?</" + name + "\\s*>", "gi"), " ");
  return out;
}

function attr(tag: string, name: string): string {
  const m = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'>]+))", "i").exec(tag);
  return decodeEntities(m ? (m[1] ?? m[2] ?? m[3] ?? "") : "");
}

function innerOf(html: string, name: string): string[] {
  const out: string[] = [];
  const re = new RegExp("<" + name + "\\b[^>]*>([\\s\\S]*?)</" + name + "\\s*>", "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) out.push(m[1] ?? "");
  return out;
}

export type PageText = {
  title: string;
  description: string;
  /** Main text: headings as "#" lines, list items as "- " lines, one block per line. */
  text: string;
  words: number;
  /** True when the HTML carries scripts but almost no text: the page is drawn by JavaScript in a browser. */
  needsJavaScript: boolean;
};

function toLines(region: string, baseUrl: string, links: boolean): string {
  let s = region;
  s = s.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi, (_m, level: string, inner: string) => "\n\n" + "#".repeat(Number(level)) + " " + oneLine(stripTags(inner)) + "\n\n");
  s = s.replace(/<li\b[^>]*>/gi, "\n- ");
  if (links) {
    s = s.replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi, (_m, attrs: string, inner: string) => {
      const label = oneLine(stripTags(inner));
      const href = attr("<a " + attrs + ">", "href");
      if (!label || !href || href.startsWith("#") || /^(javascript|mailto|tel|data):/i.test(href)) return label;
      try {
        const url = new URL(href, baseUrl);
        if (url.protocol !== "http:" && url.protocol !== "https:") return label;
        // Brackets are swapped so the link text cannot close the link early.
        return "[" + label.replace(/[[\]]/g, " ") + "](" + url.toString().replace(/[()\s]/g, encodeURIComponent) + ")";
      } catch {
        return label;
      }
    });
  }
  s = s.replace(/<\/(p|div|section|article|main|li|ul|ol|tr|table|blockquote|pre|figure|figcaption|dd|dt|h[1-6])\s*>|<br\s*\/?>|<hr\s*\/?>/gi, "\n");
  s = s.replace(/<\/(td|th)\s*>/gi, " | ");
  return decodeEntities(stripTags(s))
    .split("\n")
    .map((line) => line.replace(/[ \t\u00a0\r\f\v]+/g, " ").trim())
    .filter((line, i, all) => line !== "" || (i > 0 && all[i - 1] !== ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Reads a document the way a client without JavaScript does: what the markup says, nothing rendered. */
export function htmlToText(html: string, baseUrl: string, opts: { links?: boolean } = {}): PageText {
  const title = plain(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1] ?? "").slice(0, 300);
  let description = "";
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = (attr(tag, "name") || attr(tag, "property")).toLowerCase();
    if (name === "description" || (name === "og:description" && !description)) {
      description = oneLine(attr(tag, "content")).slice(0, 500);
      if (name === "description") break;
    }
  }
  const hasScripts = /<script\b/i.test(html);
  const body = dropElements(html.replace(/<!--[\s\S]*?-->/g, " "), INVISIBLE);
  // The page's own main region when it has one with real content, otherwise the body without its chrome.
  const candidates = [...innerOf(body, "main"), ...innerOf(body, "article")].map((inner) => dropElements(inner, ["nav", "aside", "form"]));
  const best = candidates.sort((a, b) => b.length - a.length)[0];
  const links = opts.links === true;
  let text = best && plain(best).length >= 200 ? toLines(best, baseUrl, links) : "";
  if (!text) text = toLines(dropElements(body, CHROME), baseUrl, links);
  if (!text) text = toLines(body, baseUrl, links);
  const words = countWords(text);
  // Drawn in the browser: scripts and next to no text, or little text around an empty mount point or a "turn on JavaScript" notice.
  const emptyMount = /<div\b[^>]*\bid\s*=\s*["']?(?:root|app|__next|__nuxt|svelte|main-app)["']?[^>]*>\s*<\/div>/i.test(html);
  const asksForJs = /<noscript\b[^>]*>[\s\S]{0,600}?(?:javascript|enable\s+js)/i.test(html);
  return { title, description, text, words, needsJavaScript: hasScripts && (words < 12 || (words < 40 && (emptyMount || asksForJs))) };
}

/* ── sitemaps ────────────────────────────────────────────────────────────── */

export type SitemapEntry = { loc: string; lastmod: string };
export type SitemapDoc = { kind: "urlset" | "index" | "none"; entries: SitemapEntry[] };

export function parseSitemap(body: string, max = 5000): SitemapDoc {
  const xml = body.slice(0, 6_000_000);
  if (!xml.includes("<")) {
    // The plain-text form: one address per line.
    const entries = xml
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\/\S+$/i.test(l))
      .slice(0, max)
      .map((loc) => ({ loc, lastmod: "" }));
    return { kind: entries.length ? "urlset" : "none", entries };
  }
  const isIndex = /<sitemapindex\b/i.test(xml);
  if (!isIndex && !/<urlset\b/i.test(xml)) return { kind: "none", entries: [] };
  const entries: SitemapEntry[] = [];
  const re = isIndex ? /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap\s*>/gi : /<url\b[^>]*>([\s\S]*?)<\/url\s*>/gi;
  let m: RegExpExecArray | null;
  while (entries.length < max && (m = re.exec(xml))) {
    const inner = m[1] ?? "";
    const loc = plain(/<loc\b[^>]*>([\s\S]*?)<\/loc\s*>/i.exec(inner)?.[1] ?? "");
    if (!/^https?:\/\//i.test(loc)) continue;
    const lastmod = plain(/<lastmod\b[^>]*>([\s\S]*?)<\/lastmod\s*>/i.exec(inner)?.[1] ?? "").slice(0, 40);
    entries.push({ loc, lastmod });
  }
  return { kind: isIndex ? "index" : "urlset", entries };
}

/* ── feeds (RSS 2.0, Atom, JSON Feed) ────────────────────────────────────── */

export type FeedItem = { title: string; url: string; date: string; summary: string };
export type FeedDoc = { kind: "rss" | "atom" | "json" | "none"; title: string; items: FeedItem[] };

const firstTag = (xml: string, names: readonly string[]): string => {
  for (const name of names) {
    const m = new RegExp("<" + name + "\\b[^>]*>([\\s\\S]*?)</" + name + "\\s*>", "i").exec(xml);
    const once = m ? plain(m[1] ?? "") : "";
    // Feeds carry HTML as escaped text: once unescaped, its tags are still there.
    if (once) return /<[a-z!/]/i.test(once) ? plain(once) : once;
  }
  return "";
};

function absolute(href: string, baseUrl: string): string {
  try {
    const url = new URL(href, baseUrl);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export function parseFeed(body: string, baseUrl: string, max = 50): FeedDoc {
  const src = body.slice(0, 6_000_000);
  const head = src.slice(0, 2000).trimStart();
  if (head.startsWith("{")) {
    try {
      const doc = JSON.parse(src) as { version?: unknown; title?: unknown; items?: unknown };
      if (typeof doc.version === "string" && doc.version.includes("jsonfeed.org") && Array.isArray(doc.items)) {
        const items: FeedItem[] = [];
        for (const raw of doc.items.slice(0, max)) {
          const it = (raw ?? {}) as Record<string, unknown>;
          const url = absolute(String(it.url ?? it.external_url ?? ""), baseUrl);
          const title = oneLine(String(it.title ?? "")).slice(0, 300);
          if (!url && !title) continue;
          const summary = oneLine(String(it.summary ?? it.content_text ?? "") || plain(String(it.content_html ?? ""))).slice(0, 300);
          items.push({ title, url, date: String(it.date_published ?? it.date_modified ?? "").slice(0, 40), summary });
        }
        return { kind: "json", title: oneLine(String(doc.title ?? "")).slice(0, 300), items };
      }
    } catch {
      /* not JSON: fall through */
    }
    return { kind: "none", title: "", items: [] };
  }
  const isAtom = /<feed\b[^>]*>/i.test(head) || (/<feed\b/i.test(src) && !/<rss\b|<rdf:RDF\b/i.test(src));
  const isRss = /<rss\b|<rdf:RDF\b/i.test(src);
  if (!isAtom && !isRss) return { kind: "none", title: "", items: [] };
  const items: FeedItem[] = [];
  const re = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry\s*>/gi : /<item\b[^>]*>([\s\S]*?)<\/item\s*>/gi;
  let m: RegExpExecArray | null;
  while (items.length < max && (m = re.exec(src))) {
    const inner = m[1] ?? "";
    let href = "";
    if (isAtom) {
      const linkTags = inner.match(/<link\b[^>]*>/gi) ?? [];
      const alt = linkTags.find((t) => !attr(t, "rel") || attr(t, "rel") === "alternate") ?? linkTags[0] ?? "";
      href = attr(alt, "href");
    } else {
      href = firstTag(inner, ["link"]) || firstTag(inner, ["guid"]);
    }
    const title = firstTag(inner, ["title"]).slice(0, 300);
    const url = absolute(href, baseUrl);
    if (!url && !title) continue;
    items.push({
      title,
      url,
      date: firstTag(inner, isAtom ? ["updated", "published"] : ["pubDate", "dc:date"]).slice(0, 40),
      summary: firstTag(inner, isAtom ? ["summary", "content"] : ["description", "content:encoded"]).slice(0, 300),
    });
  }
  const firstItem = src.search(isAtom ? /<entry\b/i : /<item\b/i);
  const top = firstItem >= 0 ? src.slice(0, firstItem) : src;
  return { kind: isAtom ? "atom" : "rss", title: firstTag(top, ["title"]).slice(0, 300), items };
}

/* ── matching ────────────────────────────────────────────────────────────── */

/** Words of a query: lower case, two characters or more, at most eight. */
export function queryTokens(query: string): string[] {
  return Array.from(new Set(query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [])).slice(0, 8);
}

/** How many of the tokens appear in the text (one more when all of them do). 0 = no match. */
export function scoreText(text: string, tokens: readonly string[]): number {
  if (tokens.length === 0) return 0;
  const hay = text.toLowerCase();
  const hits = tokens.filter((t) => hay.includes(t)).length;
  return hits === tokens.length ? hits + 1 : hits;
}

/** An address as words: "/blog/prompt-caching-guide" becomes "blog prompt caching guide". */
export function urlWords(url: string): string {
  let path = url;
  try {
    const u = new URL(url);
    path = u.pathname + " " + u.search;
  } catch {
    /* keep the input */
  }
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep it encoded */
  }
  return path.replace(/[-_/+.=&?]+/g, " ").trim();
}
