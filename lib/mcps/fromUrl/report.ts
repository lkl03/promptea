// lib/mcps/fromUrl/report.ts
//
// v2.2.0 — "MCP from a URL": from what a site answered (inspect.ts fetched it,
// under the rules in that file) to what the Lab shows: which sources the site
// has, which tools a server can offer from them, and what it cannot do.
//
// Deterministic and pure: no network, no AI. The tools proposed here already
// work (each carries a binding, lib/mcps/creator/binding.ts); nothing is
// proposed that the generated server would not be able to answer.
//
// What goes into a tool's name or description is ours (the copy below) or was
// rebuilt and screened (openapi.ts). The page's own title is returned for the
// screen only, never for the generated code.

import type { Lang } from "@/lib/domain";
import { sameSite, siteHost, type ToolBinding } from "@/lib/mcps/creator/binding";
import { htmlToText, parseFeed, parseSitemap, robotsAllows, type Robots } from "@/lib/mcps/creator/runtime/parse";
import { packageName, type CreatorTool } from "@/lib/mcps/creator/spec";
import { cleanText } from "@/lib/mcps/schema";
import { readOpenApi, type ApiSkips } from "./openapi";

export type Probe = {
  url: string;
  /** The address that answered, after redirects. */
  finalUrl: string;
  status: number;
  contentType: string;
  body: string;
  truncated: boolean;
  /** Not fetched: robots.txt does not allow it. */
  robotsBlocked?: boolean;
  /** Not fetched or failed: a safeFetch code or "network". */
  error?: string;
};

export type SiteMaterial = {
  requestedUrl: string;
  /** The page that answered and its site. */
  pageUrl: string;
  origin: string;
  robots: Robots;
  page: Probe;
  sitemap: Probe | null;
  feed: Probe | null;
  guide: Probe | null;
  openapi: Probe | null;
  mcpCard: Probe | null;
  requests: number;
};

export const BLOCKERS = ["robots", "robots_unreachable", "login", "blocked", "not_found", "server_error", "unsupported", "js_only", "nothing"] as const;
export type Blocker = (typeof BLOCKERS)[number];

export const SOURCE_IDS = ["page", "sitemap", "feed", "guide", "api", "mcp"] as const;
export type SourceId = (typeof SOURCE_IDS)[number];
export type SourceState = "found" | "missing" | "blocked" | "limited";
/** `note` is a code the page has copy for; `count` is pages, items or operations. */
export type ReportSource = { id: SourceId; state: SourceState; url?: string; count?: number; note?: string };

export type ProposedTool = CreatorTool & { binding: ToolBinding; source: SourceId; recommended: boolean };

export type SiteReport =
  | {
      ok: true;
      site: { origin: string; host: string; pageUrl: string; title: string };
      kind: "html" | "js" | "feed" | "api" | "sitemap" | "text";
      sources: ReportSource[];
      tools: ProposedTool[];
      name: string;
      description: string;
      apiSkips: ApiSkips | null;
      requests: number;
    }
  | { ok: false; blocker: Blocker; host: string; status?: number; sources?: ReportSource[]; requests: number };

type T = Record<Lang, string>;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/** The words of the proposed tools. Tool descriptions are read by the model, so they say what the tool does and its limits. */
export const TOOL_COPY = {
  serverDescription: {
    es: "Lee el sitio {host}: {parts}. Solo lectura.",
    en: "Reads the website {host}: {parts}. Read-only.",
    pt: "Lê o site {host}: {parts}. Somente leitura.",
    zh: "读取网站 {host}：{parts}。只读。",
  },
  parts: {
    page: { es: "sus páginas", en: "its pages", pt: "as páginas", zh: "页面" },
    sitemap: { es: "la lista de páginas", en: "the list of pages", pt: "a lista de páginas", zh: "页面列表" },
    feed: { es: "las novedades", en: "the latest posts", pt: "as novidades", zh: "最新内容" },
    guide: { es: "su guía para IA", en: "its guide for AI", pt: "o guia para IA", zh: "面向AI的指南" },
    api: { es: "su API pública", en: "its public API", pt: "a API pública", zh: "公开API" },
    mcp: { es: "", en: "", pt: "", zh: "" },
  } satisfies Record<SourceId, T>,
  readPage: {
    es: "Lee una página de {host} y devuelve su texto principal. Pasá la ruta (por ejemplo /precios) o una dirección completa del mismo sitio. Las páginas largas vienen en partes: usá offset.",
    en: "Reads a page of {host} and returns its main text. Give the path (for example /pricing) or a full address of the same site. Long pages come in parts: use offset.",
    pt: "Lê uma página de {host} e devolve o texto principal. Informe o caminho (por exemplo /precos) ou um endereço completo do mesmo site. Páginas longas vêm em partes: use offset.",
    zh: "读取 {host} 的一个页面并返回正文。传入路径（例如 /pricing）或同一网站的完整地址。长页面分段返回：使用 offset。",
  },
  listPages: {
    es: "Lista las páginas de {host} según su sitemap. Podés filtrar por un fragmento de la dirección (por ejemplo /blog/).",
    en: "Lists the pages of {host} from its sitemap. You can filter by a piece of the address (for example /blog/).",
    pt: "Lista as páginas de {host} a partir do sitemap. Você pode filtrar por um trecho do endereço (por exemplo /blog/).",
    zh: "根据站点地图列出 {host} 的页面。可以按地址片段筛选（例如 /blog/）。",
  },
  searchPages: {
    es: "Busca páginas de {host} por palabras en su dirección (según el sitemap). No busca dentro del texto: después leé la página que elijas.",
    en: "Finds pages of {host} by words in their address (from the sitemap). It does not search inside the text: read the page you pick afterwards.",
    pt: "Busca páginas de {host} por palavras no endereço (a partir do sitemap). Não busca dentro do texto: depois leia a página escolhida.",
    zh: "按地址中的词语查找 {host} 的页面（基于站点地图）。它不搜索正文：选定后再读取该页面。",
  },
  latestPosts: {
    es: "Devuelve las últimas publicaciones del feed de {host}: título, fecha, enlace y resumen. Opcional: solo las que mencionan ciertas palabras.",
    en: "Returns the latest items of {host}'s feed: title, date, link and summary. Optionally only those that mention certain words.",
    pt: "Devolve as últimas publicações do feed de {host}: título, data, link e resumo. Opcional: apenas as que mencionam certas palavras.",
    zh: "返回 {host} 订阅源的最新条目：标题、日期、链接和摘要。可选：只返回提到特定词语的条目。",
  },
  siteGuide: {
    es: "Devuelve el llms.txt de {host}: la guía que el propio sitio publica para la IA, con qué es y dónde está su contenido principal.",
    en: "Returns {host}'s llms.txt: the guide the site itself publishes for AI, with what it is and where its main content lives.",
    pt: "Devolve o llms.txt de {host}: o guia que o próprio site publica para a IA, com o que ele é e onde está o conteúdo principal.",
    zh: "返回 {host} 的 llms.txt：网站自己为AI发布的指南，说明它是什么以及主要内容在哪里。",
  },
  p: {
    path: { es: "Ruta o dirección completa en {host}, por ejemplo /precios", en: "Path or full address on {host}, for example /pricing", pt: "Caminho ou endereço completo em {host}, por exemplo /precos", zh: "{host} 上的路径或完整地址，例如 /pricing" },
    offset: { es: "Desde qué carácter seguir, para textos largos", en: "Character to continue from, for long texts", pt: "A partir de qual caractere continuar, para textos longos", zh: "从第几个字符继续，用于长文本" },
    includeLinks: { es: "Conservar los enlaces de la página en el texto", en: "Keep the page's links in the text", pt: "Manter os links da página no texto", zh: "在文本中保留页面的链接" },
    filter: { es: "Texto que debe estar en la dirección, por ejemplo /blog/", en: "Text the address must contain, for example /blog/", pt: "Texto que o endereço deve conter, por exemplo /blog/", zh: "地址中必须包含的文字，例如 /blog/" },
    limitPages: { es: "Cuántas, de 1 a 200 (50 si no se indica)", en: "How many, 1 to 200 (50 by default)", pt: "Quantas, de 1 a 200 (50 por padrão)", zh: "返回多少条，1 到 200（默认 50）" },
    limitShort: { es: "Cuántos, de 1 a 50 (10 si no se indica)", en: "How many, 1 to 50 (10 by default)", pt: "Quantos, de 1 a 50 (10 por padrão)", zh: "返回多少条，1 到 50（默认 10）" },
    query: { es: "Palabras a buscar", en: "Words to look for", pt: "Palavras a buscar", zh: "要查找的词语" },
    queryPosts: { es: "Solo las publicaciones que mencionan estas palabras", en: "Only items that mention these words", pt: "Apenas as publicações que mencionam estas palavras", zh: "只返回提到这些词语的条目" },
  },
} as const;

const isHtmlBody = (body: string) => /^\s*(?:<!doctype html|<html\b)/i.test(body.slice(0, 600)) || /<html\b|<body\b/i.test(body.slice(0, 3000));
const answered = (p: Probe | null): p is Probe => !!p && !p.error && !p.robotsBlocked && p.status >= 200 && p.status < 300 && p.body.trim().length > 0;

const LOGIN_PATH = /(?:^|[/._-])(?:log-?in|sign-?in|signin|sso|auth|authorize|oauth|session|account\/login|accounts?\/sign)(?:$|[/._?-])/i;

/** Why a page cannot be read by a client without a login or a browser, or null. */
export function pageBlocker(page: Probe, requestedUrl: string): { blocker: Blocker; status?: number } | null {
  if (page.robotsBlocked) return { blocker: "robots" };
  if (page.error) return { blocker: page.error === "robots_unreachable" ? "robots_unreachable" : "server_error" };
  const s = page.status;
  const body = page.body.slice(0, 200_000);
  const challenge = /cf-mitigated|just a moment|attention required|captcha|are you a (?:human|robot)|verify you are human|access denied|bot detection|unusual traffic/i.test(body.slice(0, 20_000));
  if (s === 401 || s === 407) return { blocker: "login", status: s };
  if (s === 403 || s === 429 || (s === 503 && challenge)) return { blocker: "blocked", status: s };
  if (s === 404 || s === 410) return { blocker: "not_found", status: s };
  if (s < 200 || s >= 300) return { blocker: "server_error", status: s };
  if (isHtmlBody(body)) {
    let movedToLogin = false;
    try {
      const from = new URL(requestedUrl);
      const to = new URL(page.finalUrl);
      movedToLogin = LOGIN_PATH.test(to.pathname) && !LOGIN_PATH.test(from.pathname);
      // Sent to another site's sign-in (an identity provider).
      if (!movedToLogin && !sameSite(to.hostname, from.hostname) && !sameSite(from.hostname, to.hostname) && /type\s*=\s*["']?password/i.test(body)) movedToLogin = true;
    } catch {
      /* keep false */
    }
    const text = htmlToText(body, page.finalUrl);
    const passwordForm = /<input\b[^>]*type\s*=\s*["']?password/i.test(body);
    if (movedToLogin || (passwordForm && text.words < 150)) return { blocker: "login", status: s };
    if (challenge && text.words < 80) return { blocker: "blocked", status: s };
  }
  return null;
}

function tool(name: string, description: string, source: SourceId, binding: ToolBinding, params: CreatorTool["params"], kind: CreatorTool["kind"], recommended = true): ProposedTool {
  return { name, description, readOnly: true, kind, params, binding, source, recommended };
}

/** The report the Lab shows, in `lang`. */
export function buildReport(m: SiteMaterial, lang: Lang): SiteReport {
  const host = siteHost(m.origin) ?? "";
  const blocked = pageBlocker(m.page, m.requestedUrl);
  if (blocked || !host) return { ok: false, blocker: blocked?.blocker ?? "unsupported", status: blocked?.status, host, requests: m.requests };

  const v = { host };
  const c = TOOL_COPY;
  const sources: ReportSource[] = [];
  const tools: ProposedTool[] = [];
  const pagePath = (() => {
    try {
      const u = new URL(m.pageUrl);
      return u.pathname + u.search;
    } catch {
      return "/";
    }
  })();

  // ── the page itself ──────────────────────────────────────────────────────
  const type = m.page.contentType;
  const body = m.page.body;
  const html = isHtmlBody(body) || type === "text/html" || type === "application/xhtml+xml";
  const pageFeed = !html ? parseFeed(body, m.pageUrl, 5) : null;
  const pageMap = !html ? parseSitemap(body, 5) : null;
  const pageApi = !html && body.trimStart().startsWith("{") ? readOpenApi(body, m.pageUrl, host) : null;
  const isText = type.startsWith("text/") || /json|xml/.test(type) || type === "";
  let kind: Extract<SiteReport, { ok: true }>["kind"] = "html";
  let title = "";
  if (html) {
    const text = htmlToText(body, m.pageUrl);
    title = cleanText(text.title).slice(0, 120);
    if (text.needsJavaScript || text.words < 5) {
      kind = "js";
      sources.push({ id: "page", state: "limited", url: m.pageUrl, count: text.words, note: text.needsJavaScript ? "js" : "empty" });
    } else {
      sources.push({ id: "page", state: "found", url: m.pageUrl, count: text.words });
    }
  } else if (pageFeed && pageFeed.kind !== "none") {
    kind = "feed";
    sources.push({ id: "page", state: "limited", url: m.pageUrl, note: "is_feed" });
  } else if (pageApi && (pageApi.ok || pageApi.reason !== "not_openapi")) {
    kind = "api";
    sources.push({ id: "page", state: "limited", url: m.pageUrl, note: "is_api" });
  } else if (pageMap && pageMap.kind !== "none") {
    kind = "sitemap";
    sources.push({ id: "page", state: "limited", url: m.pageUrl, note: "is_sitemap" });
  } else if (isText) {
    kind = "text";
    sources.push({ id: "page", state: "found", url: m.pageUrl });
  } else {
    return { ok: false, blocker: "unsupported", host, requests: m.requests };
  }
  // A site's pages can be read when the one that was given has text; a page drawn with JavaScript is offered, but not picked.
  if (kind === "html" || kind === "js" || kind === "text") {
    tools.push(
      tool(
        "read_page",
        fill(c.readPage[lang], v),
        "page",
        { type: "read_page" },
        [
          { name: "path", type: "string", required: true, description: fill(c.p.path[lang], v) },
          { name: "offset", type: "integer", required: false, description: c.p.offset[lang] },
          { name: "includeLinks", type: "boolean", required: false, description: c.p.includeLinks[lang] },
        ],
        "fetch_page",
        kind !== "js",
      ),
    );
  }

  const sourceOf = (id: SourceId, p: Probe | null): ReportSource | null => {
    if (!p) return { id, state: "missing" };
    if (p.robotsBlocked) return { id, state: "blocked", url: p.url, note: "robots" };
    if (!answered(p)) return { id, state: "missing" };
    return null;
  };
  const onSite = (url: string) => sameSite(siteHost(url) ?? "", host);

  // ── sitemap ──────────────────────────────────────────────────────────────
  const mapProbe = kind === "sitemap" ? m.page : m.sitemap;
  const mapMiss = sourceOf("sitemap", mapProbe);
  const map = !mapMiss && mapProbe ? parseSitemap(mapProbe.body, 3000) : null;
  if (mapMiss) sources.push(mapMiss);
  else if (!map || map.kind === "none" || map.entries.length === 0 || !onSite(mapProbe!.finalUrl)) sources.push({ id: "sitemap", state: "missing" });
  else {
    const url = mapProbe!.finalUrl;
    sources.push({ id: "sitemap", state: "found", url, count: map.entries.length, note: map.kind === "index" ? "index" : mapProbe!.truncated ? "truncated" : undefined });
    tools.push(
      tool("list_pages", fill(c.listPages[lang], v), "sitemap", { type: "list_pages", sitemap: url }, [
        { name: "filter", type: "string", required: false, description: c.p.filter[lang] },
        { name: "limit", type: "integer", required: false, description: c.p.limitPages[lang] },
      ], "search"),
      tool("search_pages", fill(c.searchPages[lang], v), "sitemap", { type: "search_pages", sitemap: url }, [
        { name: "query", type: "string", required: true, description: c.p.query[lang] },
        { name: "limit", type: "integer", required: false, description: c.p.limitShort[lang] },
      ], "search"),
    );
  }

  // ── feed ─────────────────────────────────────────────────────────────────
  const feedProbe = kind === "feed" ? m.page : m.feed;
  const feedMiss = sourceOf("feed", feedProbe);
  const feed = !feedMiss && feedProbe ? parseFeed(feedProbe.body, feedProbe.finalUrl, 100) : null;
  if (feedMiss) sources.push(feedMiss);
  else if (!feed || feed.kind === "none" || !onSite(feedProbe!.finalUrl)) sources.push({ id: "feed", state: "missing" });
  else {
    sources.push({ id: "feed", state: "found", url: feedProbe!.finalUrl, count: feed.items.length });
    tools.push(
      tool("latest_posts", fill(c.latestPosts[lang], v), "feed", { type: "latest_posts", feed: feedProbe!.finalUrl }, [
        { name: "limit", type: "integer", required: false, description: c.p.limitShort[lang] },
        { name: "query", type: "string", required: false, description: c.p.queryPosts[lang] },
      ], "search"),
    );
  }

  // ── llms.txt ─────────────────────────────────────────────────────────────
  const guideMiss = sourceOf("guide", m.guide);
  if (guideMiss) sources.push(guideMiss);
  else if (isHtmlBody(m.guide!.body) || m.guide!.body.trim().length < 40 || !onSite(m.guide!.finalUrl)) sources.push({ id: "guide", state: "missing" });
  else {
    sources.push({ id: "guide", state: "found", url: m.guide!.finalUrl, count: m.guide!.body.length });
    tools.push(tool("get_site_guide", fill(c.siteGuide[lang], v), "guide", { type: "site_guide", url: m.guide!.finalUrl }, [{ name: "offset", type: "integer", required: false, description: c.p.offset[lang] }], "read_file"));
  }

  // ── API ──────────────────────────────────────────────────────────────────
  let apiSkips: ApiSkips | null = null;
  const apiProbe = kind === "api" ? m.page : m.openapi;
  const apiMiss = sourceOf("api", apiProbe);
  if (apiMiss) sources.push(apiMiss);
  else {
    const api = kind === "api" && pageApi ? pageApi : readOpenApi(apiProbe!.body, apiProbe!.finalUrl, host);
    if (api.ok) {
      // robots.txt is obeyed for the API too: an operation it does not allow is not offered.
      const allowed = api.tools.filter((t) => {
        if (t.binding?.type !== "api_get") return false;
        const base = new URL(t.binding.baseUrl);
        return base.host !== new URL(m.origin).host || robotsAllows(m.robots, "*", base.pathname.replace(/\/$/, "") + t.binding.path.replace(/\{[^{}]+\}/g, "x"));
      });
      apiSkips = api.skipped;
      if (allowed.length === 0) sources.push({ id: "api", state: "blocked", url: apiProbe!.finalUrl, note: "robots" });
      else {
        sources.push({ id: "api", state: allowed.length < api.operations ? "limited" : "found", url: apiProbe!.finalUrl, count: allowed.length, note: allowed.length < api.operations ? "partial" : undefined });
        for (const t of allowed) tools.push({ ...t, binding: t.binding!, source: "api", recommended: true });
      }
    } else if (api.reason === "not_openapi") sources.push({ id: "api", state: "missing" });
    else {
      apiSkips = api.skipped ?? null;
      sources.push({ id: "api", state: "limited", url: apiProbe!.finalUrl, note: api.reason });
    }
  }

  // ── an MCP server of its own ─────────────────────────────────────────────
  let hasMcp = false;
  if (answered(m.mcpCard)) {
    try {
      const card = JSON.parse(m.mcpCard.body) as Record<string, unknown>;
      hasMcp = typeof card === "object" && card !== null && (typeof card.name === "string" || Array.isArray(card.remotes) || typeof card.serverInfo === "object");
    } catch {
      /* not a card */
    }
  }
  sources.push(hasMcp ? { id: "mcp", state: "found", url: m.mcpCard!.finalUrl } : { id: "mcp", state: "missing" });

  // The page that was given must be allowed for a generic crawler too: that is what the server will be.
  if (!robotsAllows(m.robots, "*", pagePath)) {
    const i = tools.findIndex((t) => t.source === "page");
    if (i >= 0) tools.splice(i, 1);
    const page = sources.find((s) => s.id === "page");
    if (page) Object.assign(page, { state: "blocked", note: "robots" });
  }

  const usable = tools.filter((t) => t.recommended);
  // A list of addresses is of no use to a server that cannot read what is at them.
  if (!usable.some((t) => t.source !== "sitemap")) return { ok: false, blocker: kind === "js" ? "js_only" : "nothing", host, sources, requests: m.requests };

  const parts = Array.from(new Set(usable.map((t) => t.source)))
    .map((id) => c.parts[id][lang])
    .filter(Boolean)
    .join(lang === "zh" ? "、" : ", ");
  const base = packageName(host.replace(/^www\./, "").replace(/\.[a-z]{2,}(\.[a-z]{2})?$/, "")) || "site";
  return {
    ok: true,
    site: { origin: m.origin, host, pageUrl: m.pageUrl, title },
    kind,
    sources,
    tools,
    name: packageName(`${base.slice(0, 34)}-mcp`) || "site-mcp",
    description: fill(c.serverDescription[lang], { host, parts }),
    apiSkips,
    requests: m.requests,
  };
}
