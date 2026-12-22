// lib/mcps/filter.ts
//
// v2.1.0 — search, filters and pages of the MCP listing. Pure: the listing
// gets every approved card once (cached server-side) and filters in the
// browser, so typing in the search box costs no request at all.

import { compatLevel, isCategory, isClient, isTransport, MCP_COMPAT_LEVELS, type McpCard, type McpCategory, type McpClient, type McpTransport } from "./types";

export const PAGE_SIZE = 12;

export const MCP_SOURCE_FILTERS = ["verified", "community"] as const;
export type McpSourceFilter = (typeof MCP_SOURCE_FILTERS)[number];

export type McpQuery = {
  q: string;
  category: McpCategory | null;
  transport: McpTransport | null;
  client: McpClient | null;
  /** v2.1.4: hand-checked by Promptea, or published by the community. */
  source: McpSourceFilter | null;
  page: number;
};

export const EMPTY_QUERY: McpQuery = { q: "", category: null, transport: null, client: null, source: null, page: 1 };

/** Lower case, no accents, single spaces: "Café-MCP" → "cafe mcp". */
export function fold(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9㐀-鿿]+/g, " ")
    .trim();
}

function haystack(c: McpCard): string {
  return fold([c.name, c.description, c.author, c.slug, ...c.toolNames].join(" "));
}

/** Every word of the query must appear somewhere in the card. */
export function matches(c: McpCard, q: string): boolean {
  const words = fold(q).split(" ").filter(Boolean);
  if (!words.length) return true;
  const hay = haystack(c);
  return words.every((w) => hay.includes(w));
}

export function filterCards(cards: readonly McpCard[], query: McpQuery): McpCard[] {
  const out = cards.filter(
    (c) =>
      (!query.category || c.category === query.category) &&
      (!query.transport || c.transport === query.transport) &&
      (!query.client || c.clients.includes(query.client)) &&
      (!query.source || c.verified === (query.source === "verified")) &&
      matches(c, query.q),
  );
  // With a client chosen, the best-supported servers come first (tested, documented, config); ties keep their order.
  const client = query.client;
  if (!client) return out;
  const rank = (c: McpCard) => MCP_COMPAT_LEVELS.indexOf(compatLevel(c, client) ?? "config");
  return out
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rank(b.c) - rank(a.c) || a.i - b.i)
    .map((x) => x.c);
}

/** Verified first, then by name. */
export function sortCards(cards: readonly McpCard[]): McpCard[] {
  return [...cards].sort((a, b) => Number(b.verified) - Number(a.verified) || a.name.localeCompare(b.name, "en"));
}

/**
 * v2.1.2 — other verified servers for the foot of a detail page: same category
 * first, then the same transport, each group in the directory's order.
 */
export function relatedCards(cards: readonly McpCard[], of: Pick<McpCard, "slug" | "category" | "transport">, max = 3): McpCard[] {
  const others = cards.filter((c) => c.verified && c.slug !== of.slug);
  const score = (c: McpCard) => Number(c.category === of.category) * 2 + Number(c.transport === of.transport);
  return others
    .map((c, i) => ({ c, i }))
    .filter((x) => x.c.category === of.category || x.c.transport === of.transport)
    .sort((a, b) => score(b.c) - score(a.c) || a.i - b.i)
    .slice(0, max)
    .map((x) => x.c);
}

/** v2.1.4 — the newest community entries, for the section on the listing page. */
export function latestCommunity(cards: readonly McpCard[], max = 6): McpCard[] {
  return cards
    .filter((c) => !c.verified)
    .sort((a, b) => (b.approvedAt ?? "").localeCompare(a.approvedAt ?? "") || a.name.localeCompare(b.name, "en"))
    .slice(0, max);
}

export type Page<T> = { items: T[]; page: number; pages: number; total: number };

export function paginate<T>(items: readonly T[], page: number, size = PAGE_SIZE): Page<T> {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages, total: items.length };
}

/** The query from the URL (?q=&category=&transport=&client=&page=); unknown values are dropped. */
export function queryFromParams(params: URLSearchParams | Record<string, string | string[] | undefined>): McpQuery {
  const get = (k: string): string | undefined => {
    if (params instanceof URLSearchParams) return params.get(k) ?? undefined;
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const category = get("category");
  const transport = get("transport");
  const client = get("client");
  const source = get("source");
  const page = Number(get("page"));
  return {
    q: (get("q") ?? "").slice(0, 100),
    category: isCategory(category) ? category : null,
    transport: isTransport(transport) ? transport : null,
    client: isClient(client) ? client : null,
    source: source === "verified" || source === "community" ? source : null,
    page: Number.isInteger(page) && page > 1 ? Math.min(page, 1000) : 1,
  };
}

/** The URL search string of a query ("" when it is the default). */
export function queryToSearch(query: McpQuery): string {
  const p = new URLSearchParams();
  if (query.q.trim()) p.set("q", query.q.trim());
  if (query.category) p.set("category", query.category);
  if (query.transport) p.set("transport", query.transport);
  if (query.client) p.set("client", query.client);
  if (query.source) p.set("source", query.source);
  if (query.page > 1) p.set("page", String(query.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function isFiltered(query: McpQuery): boolean {
  return Boolean(query.q.trim() || query.category || query.transport || query.client || query.source);
}
