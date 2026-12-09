#!/usr/bin/env node
// scripts/seo-check.mjs — `npm run seo:check`
//
// Audits a RUNNING Promptea server the way a crawler sees it. Start one first:
//
//   npm run build && npm start            # then, in another terminal:
//   npm run seo:check                     # BASE_URL=http://localhost:3000 by default
//   BASE_URL=https://promptea.me npm run seo:check
//   npm run seo:check -- --quick          # key pages only instead of every sitemap URL
//
// What it checks
//   robots.txt      one rule group per AI crawler, the shared Disallow repeated, sitemap line
//   sitemap.xml     every URL answers 200 without redirecting, no duplicates, real <lastmod>,
//                   es/en/pt-BR+pt/zh-Hans+zh-CN+zh/x-default alternates that point back at the page (es/en/x-default
//                   for content that has no Portuguese version: AI Daily, untranslated guides)
//   llms.txt        (root, /es, /en, /pt, /zh) and llms-full.txt: 200, text/plain, expected sections,
//                   every same-site link resolves, every .md link is text/markdown
//   markdown twins  title, source URL, language, canonical Link header
//   pages           one <h1>, one <title>, one canonical equal to the page, reciprocal hreflang
//                   + x-default, Open Graph / Twitter tags with an image, no duplicated tags,
//                   no noindex, and the JSON-LD (valid, @ids resolved, dates real, FAQ/HowTo/
//                   DefinedTerm/Article/Dataset/Breadcrumb claims visible on the page)
//
// Exit code 0 when everything passes, 1 on any failure (warnings do not fail the run).
//
// Not covered, by nature: Google's Rich Results Test / Schema Markup Validator and Search
// Console need the public internet and a verified property. See docs/seo-proposals.md.

import { createHash as skillHash } from "node:crypto";
import { parseHead, visibleText } from "./seo/html.mjs";
import { isIsoDate, validateLd } from "./seo/ld.mjs";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const QUICK = process.argv.includes("--quick");
const VERBOSE = process.argv.includes("--verbose");
const CONCURRENCY = Number(process.env.SEO_CHECK_CONCURRENCY || 8);
const TIMEOUT_MS = Number(process.env.SEO_CHECK_TIMEOUT_MS || 30000);

// The AI crawler tokens robots.txt must name explicitly (lib/seo/crawlers.ts is the policy;
// this list is the contract the check holds it to).
const EXPECTED_CRAWLERS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot",
  "Claude-SearchBot", "Claude-User", "ClaudeBot",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot-Extended", "CCBot", "Meta-ExternalAgent",
  // v1.8.6
  "meta-webindexer", "meta-externalfetcher", "ExaSearchBot", "ElevenlabsCrawler",
  "PetalBot", "Baiduspider", "YisouSpider", "Bytespider",
];

// Keep equal to lib/domain.ts LANGS and lib/seo/site.ts HREFLANG.
const LOCALES = ["es", "en", "pt", "zh"];
const LOCALE_ALT = LOCALES.join("|");
const HREFLANG = { es: ["es"], en: ["en"], pt: ["pt-BR", "pt"], zh: ["zh-Hans", "zh-CN", "zh"] };
/** The hreflang keys of a page that exists in these locales (+ x-default), sorted and joined. */
const hreflangKeys = (locales) => [...locales.flatMap((l) => HREFLANG[l]), "x-default"].sort().join(",");
/** hreflang of a page that exists in every locale / only in the content languages (es, en). */
const HREFLANG_ALL = hreflangKeys(LOCALES);
const HREFLANG_CONTENT = hreflangKeys(["es", "en"]);
/**
 * v1.8.7: a guide exists in es and en, plus pt and/or zh once translated, so a page may
 * carry any of these sets. Each one maps back to its locales.
 */
const HREFLANG_SETS = new Map(
  [["es", "en"], ["es", "en", "pt"], ["es", "en", "zh"], ["es", "en", "pt", "zh"]].map((ls) => [hreflangKeys(ls), ls]),
);
const HTML_LANG = { es: "es", en: "en", pt: "pt-BR", zh: "zh-CN" };
const LANGUAGE_LINE = { es: "Idioma: Español", en: "Language: English", pt: "Idioma: Português", zh: "语言：简体中文" };
/** Words of visible text: Latin by spaces, Chinese by characters (~1.7 per word). */
const visibleWords = (text) => {
  const han = (text.match(/\p{Script=Han}/gu) ?? []).length;
  return text.replace(/\p{Script=Han}/gu, " ").split(/\s+/).filter(Boolean).length + Math.round(han / 1.7);
};
/** Keep equal to LLMS_FULL_TOTAL_BYTES / 1024 in lib/seo/llms.ts (test-enforced). */
const LLMS_FULL_MAX_KB = 400;
/**
 * <title> length above which a page fails (the brand suffix included). Editorial
 * headlines used as titles are clamped by clampTitle() (lib/seo/metadata.ts); 27
 * hand-written guide titles sit between 91 and 120 characters (listed in
 * docs/release/v1.8.1/qa-report.md), so the hard limit stays at 120 for now.
 */
const TITLE_MAX_LENGTH = 120;
const SINGLE_META = [
  "description", "og:title", "og:description", "og:url", "og:type", "og:site_name", "og:locale", "og:image",
  "twitter:card", "twitter:title", "twitter:description", "twitter:image",
];

// ---------------------------------------------------------------------------
// tiny test harness
// ---------------------------------------------------------------------------

const results = []; // { group, name, ok, detail?, warn? }
let currentGroup = "";
function group(name) {
  currentGroup = name;
  console.log(`\n== ${name}`);
}
function record(name, ok, detail = "") {
  results.push({ group: currentGroup, name, ok, detail });
  if (!ok) console.log(`  ✗ ${name}${detail ? `\n      ${String(detail).split("\n").join("\n      ")}` : ""}`);
  else if (VERBOSE) console.log(`  ✓ ${name}`);
}
function warn(name, detail = "") {
  results.push({ group: currentGroup, name, ok: true, warn: true, detail });
  console.log(`  ! ${name}${detail ? ` — ${detail}` : ""}`);
}
function summaryOfGroup(g) {
  const rs = results.filter((r) => r.group === g);
  const failed = rs.filter((r) => !r.ok).length;
  const warned = rs.filter((r) => r.warn).length;
  console.log(`  ${failed === 0 ? "✓" : "✗"} ${g}: ${rs.length - failed - warned} passed${failed ? `, ${failed} FAILED` : ""}${warned ? `, ${warned} warning(s)` : ""}`);
}

// ---------------------------------------------------------------------------
// http
// ---------------------------------------------------------------------------

/**
 * Requests that only answered after a retry. v1.8.3: two production runs of
 * ~1,100 requests each lost exactly one request at the transport level (status
 * 0: reset connection / timeout) on a different, otherwise healthy URL each
 * time (a blog markdown twin, then a static model page; both answered 200 in
 * 0.2 s on every later attempt). A transport error is the network's, not the
 * page's, so it is retried; an HTTP status — 404, 500, a redirect — never is.
 * Retried URLs are reported as a warning so real flakiness stays visible.
 */
const retried = [];
const TRANSPORT_RETRIES = Number(process.env.SEO_CHECK_RETRIES || 2);

async function get(path, init = {}) {
  const url = path.startsWith("http") ? path : `${BASE}${path}`;
  let error = "";
  for (let attempt = 0; attempt <= TRANSPORT_RETRIES; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 750 * attempt));
    try {
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "user-agent": "promptea-seo-check/1.0" }, ...init });
      const body = init.method === "HEAD" ? "" : await res.text();
      if (attempt > 0) retried.push(`${url} (attempt ${attempt + 1}; first error: ${error})`);
      return { url, status: res.status, headers: res.headers, body };
    } catch (e) {
      const cause = e?.cause?.code || e?.cause?.message;
      error ||= `${e?.name ?? "Error"}: ${e?.message ?? String(e)}${cause ? ` [${cause}]` : ""}`;
    }
  }
  return { url, status: 0, headers: new Headers(), body: "", error };
}

async function pool(items, fn, n = CONCURRENCY) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}

const mime = (r) => (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
const pathOf = (u) => new URL(u).pathname + new URL(u).search;

// ---------------------------------------------------------------------------
// robots.txt
// ---------------------------------------------------------------------------

function parseRobots(txt) {
  const groups = [];
  let cur = null;
  let sitemap = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) {
      cur = null;
      continue;
    }
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === "user-agent") {
      if (!cur) groups.push((cur = { agents: [], allow: [], disallow: [] }));
      cur.agents.push(m[2]);
    } else if (k === "allow" && cur) cur.allow.push(m[2]);
    else if (k === "disallow" && cur) cur.disallow.push(m[2]);
    else if (k === "sitemap") sitemap.push(m[2]);
  }
  return { groups, sitemap };
}

async function checkRobots() {
  group("robots.txt");
  const r = await get("/robots.txt");
  record("GET /robots.txt answers 200", r.status === 200, `status ${r.status}${r.error ? ` (${r.error})` : ""}`);
  record("served as text/plain", mime(r) === "text/plain", mime(r));
  if (r.status !== 200) return;
  const { groups, sitemap } = parseRobots(r.body);
  const star = groups.find((g) => g.agents.includes("*"));
  record("has a catch-all group", !!star);
  record("catch-all allows the site", !!star && star.allow.includes("/"));
  const shared = star?.disallow ?? [];
  record("catch-all keeps /_next/ out", shared.includes("/_next/"), `disallow: ${shared.join(", ")}`);
  for (const bot of EXPECTED_CRAWLERS) {
    const g = groups.find((x) => x.agents.some((a) => a.toLowerCase() === bot.toLowerCase()));
    record(`${bot} has its own rule`, !!g);
    if (g) {
      const blocked = g.disallow.includes("/");
      const allowed = g.allow.includes("/");
      record(`${bot}: explicit allow or block`, blocked || allowed);
      if (allowed) record(`${bot}: repeats the shared Disallow (its own group ignores *)`, shared.every((p) => g.disallow.includes(p)), `has: ${g.disallow.join(", ")}`);
    }
  }
  record("declares a Sitemap", sitemap.length >= 1);
  record("Sitemap URL is absolute and ends in /sitemap.xml", sitemap.every((s) => /^https?:\/\/.+\/sitemap\.xml$/.test(s)), sitemap.join(", "));
  summaryOfGroup("robots.txt");
}

// ---------------------------------------------------------------------------
// sitemap.xml
// ---------------------------------------------------------------------------

function parseSitemap(xml) {
  const urls = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const block = m[1];
    const loc = /<loc>([\s\S]*?)<\/loc>/.exec(block)?.[1]?.trim();
    const lastmod = /<lastmod>([\s\S]*?)<\/lastmod>/.exec(block)?.[1]?.trim();
    const alts = {};
    for (const a of block.matchAll(/<xhtml:link\b[^>]*>/g)) {
      const hl = /hreflang="([^"]+)"/.exec(a[0])?.[1];
      const href = /href="([^"]+)"/.exec(a[0])?.[1];
      if (hl && href) alts[hl] = href.replace(/&amp;/g, "&");
    }
    if (loc) urls.push({ loc: loc.replace(/&amp;/g, "&"), lastmod, alts });
  }
  return urls;
}

async function checkSitemap() {
  group("sitemap.xml");
  const r = await get("/sitemap.xml");
  record("GET /sitemap.xml answers 200", r.status === 200, `status ${r.status}`);
  record("served as XML", /xml/.test(mime(r)), mime(r));
  if (r.status !== 200) return { urls: [], origin: BASE };
  const urls = parseSitemap(r.body);
  record("lists URLs", urls.length > 0, `${urls.length} urls`);
  const origin = urls[0] ? new URL(urls[0].loc).origin : BASE;
  const locs = urls.map((u) => u.loc);
  const dup = locs.filter((l, i) => locs.indexOf(l) !== i);
  record("no duplicate URLs", dup.length === 0, dup.slice(0, 5).join("\n"));
  record("all URLs share one origin", urls.every((u) => new URL(u.loc).origin === origin));
  const badDate = urls.filter((u) => !u.lastmod || !isIsoDate(u.lastmod));
  record("every URL has a valid <lastmod>", badDate.length === 0, badDate.slice(0, 5).map((u) => `${u.loc} → ${u.lastmod}`).join("\n"));
  const epoch = urls.filter((u) => u.lastmod && new Date(u.lastmod).getTime() < new Date("2025-01-01").getTime());
  record("no placeholder/epoch <lastmod>", epoch.length === 0, epoch.slice(0, 5).map((u) => u.loc).join("\n"));
  const future = urls.filter((u) => u.lastmod && new Date(u.lastmod).getTime() > Date.now() + 36e5 * 24);
  record("no <lastmod> in the future", future.length === 0, future.slice(0, 5).map((u) => u.loc).join("\n"));
  const distinct = new Set(urls.map((u) => (u.lastmod || "").slice(0, 10)));
  if (urls.length > 20 && distinct.size <= 2) warn("<lastmod> barely varies", `${distinct.size} distinct day(s) across ${urls.length} URLs — crawlers learn to ignore it`);

  for (const u of urls) {
    const keys = Object.keys(u.alts).sort().join(",");
    const locs = HREFLANG_SETS.get(keys);
    if (!locs) {
      record(`alternates of ${pathOf(u.loc)}`, false, `got hreflang: ${keys || "(none)"}`);
      continue;
    }
    if (locs.includes("pt") && u.alts.pt !== u.alts["pt-BR"]) record(`pt and pt-BR of ${pathOf(u.loc)} are the same page`, false, `${u.alts.pt} vs ${u.alts["pt-BR"]}`);
    if (locs.includes("zh") && !(u.alts["zh-Hans"] === u.alts.zh && u.alts["zh-CN"] === u.alts.zh)) record(`zh, zh-CN and zh-Hans of ${pathOf(u.loc)} are the same page`, false, `${u.alts.zh} vs ${u.alts["zh-CN"]} vs ${u.alts["zh-Hans"]}`);
    // A Portuguese or Chinese URL is only listed for content that exists in that language.
    for (const l of ["pt", "zh"]) if (pathOf(u.loc).startsWith(`/${l}`) && !locs.includes(l)) record(`${pathOf(u.loc)} is listed without a ${l} alternate`, false);
    if (!Object.values(u.alts).includes(u.loc)) record(`alternates of ${pathOf(u.loc)} include itself`, false, JSON.stringify(u.alts));
    if (u.alts["x-default"] !== u.alts.en) record(`x-default of ${pathOf(u.loc)} equals the en page`, false, `${u.alts["x-default"]} vs ${u.alts.en}`);
  }
  const byLoc = new Map(urls.map((u) => [u.loc, u]));
  const nonRecip = urls.filter((u) => Object.values(u.alts).some((alt) => !byLoc.get(alt) || !Object.values(byLoc.get(alt).alts).includes(u.loc)));
  const ptCount = urls.filter((u) => pathOf(u.loc) === "/pt" || pathOf(u.loc).startsWith("/pt/")).length;
  record("the sitemap lists Portuguese pages", ptCount > 20, `${ptCount} /pt URL(s)`);
  record("no /pt/blog URL is listed (AI Daily has no Portuguese edition)", !urls.some((u) => pathOf(u.loc).startsWith("/pt/blog")));
  const zhCount = urls.filter((u) => pathOf(u.loc) === "/zh" || pathOf(u.loc).startsWith("/zh/")).length;
  record("the sitemap lists Chinese pages", zhCount > 20, `${zhCount} /zh URL(s)`);
  // v1.8.8: AI Daily stories the routines wrote in Chinese are pages of their own
  // (listed, with es/en/zh alternates); the weekly digest has no Chinese edition.
  record("no /zh/blog/weekly URL is listed (the digest has no Chinese edition)", !urls.some((u) => pathOf(u.loc) === "/zh/blog/weekly" || pathOf(u.loc).startsWith("/zh/blog/weekly/")));
  const zhStories = urls.filter((u) => pathOf(u.loc).startsWith("/zh/blog/"));
  record("every listed /zh/blog page names its es and en originals", zhStories.every((u) => u.alts.es && u.alts.en), `${zhStories.length} /zh/blog URL(s)`);
  record("alternates are reciprocal (each counterpart lists this URL back)", nonRecip.length === 0, nonRecip.slice(0, 5).map((u) => u.loc).join("\n"));

  // Every URL answers 200 directly.
  const probes = await pool(urls, async (u) => {
    const res = await get(u.loc.replace(origin, BASE), { method: "HEAD" });
    return { loc: u.loc, status: res.status, location: res.headers.get("location") };
  });
  const redirected = probes.filter((p) => p.status >= 300 && p.status < 400);
  const broken = probes.filter((p) => p.status < 200 || p.status >= 400);
  record("no sitemap URL redirects", redirected.length === 0, redirected.slice(0, 8).map((p) => `${p.status} ${p.loc} → ${p.location}`).join("\n"));
  record("every sitemap URL answers 200", broken.length === 0, broken.slice(0, 8).map((p) => `${p.status} ${p.loc}`).join("\n"));
  summaryOfGroup("sitemap.xml");
  return { urls, origin };
}

// ---------------------------------------------------------------------------
// llms.txt, llms-full.txt, markdown twins
// ---------------------------------------------------------------------------

async function checkLlms(origin) {
  group("llms.txt / llms-full.txt");
  const targets = [
    ["/llms.txt", "en", false],
    ["/es/llms.txt", "es", false],
    ["/en/llms.txt", "en", false],
    ["/pt/llms.txt", "pt", false],
    ["/zh/llms.txt", "zh", false],
    ["/llms-full.txt", "en", true],
    ["/es/llms-full.txt", "es", true],
    ["/en/llms-full.txt", "en", true],
    ["/pt/llms-full.txt", "pt", true],
    ["/zh/llms-full.txt", "zh", true],
  ];
  const linkSet = new Set();
  for (const [path, lang, full] of targets) {
    const r = await get(path);
    record(`GET ${path} answers 200`, r.status === 200, `status ${r.status}`);
    if (r.status !== 200) continue;
    record(`${path} is text/plain`, mime(r) === "text/plain", mime(r));
    record(`${path} starts with the product heading`, full ? r.body.startsWith("# Promptea — full text") : r.body.startsWith("# Promptea\n"));
    // /pt lists a guide only once it is translated, so "Guias de prompting" is not required there.
    const expected = lang === "es"
      ? full ? ["Guías de prompting", "Glosario", "Prompts por modelo", "Cómo citar"] : ["## Herramientas", "## Guías de prompting", "## Glosario", "## Prompts por modelo", "### Cómo citar", "## Optional"]
      : lang === "pt"
        ? full ? ["Glossário", "Prompts por modelo", "Como citar"] : ["## Ferramentas", "## Glossário", "## Prompts por modelo", "### Como citar", "## AI Daily", "## Optional"]
      : lang === "zh"
        ? full ? ["术语表", "按模型分类的提示词", "如何引用"] : ["## 工具", "## 提示词指南", "## 术语表", "## 按模型分类的提示词", "### 如何引用", "## AI Daily", "## Optional"]
        : full ? ["Prompting guides", "Glossary", "Prompts by model", "How to cite"] : ["## Tools", "## Prompting guides", "## Glossary", "## Prompts by model", "### How to cite", "## Optional"];
    for (const s of expected) record(`${path} has "${s}"`, r.body.includes(s));
    record(`${path} has no template leftovers`, !/\[object Object\]|\bundefined\b/.test(r.body.replace(/null(\/|%2F)undefined/g, "")));
    if (!full) {
      const links = [...r.body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]);
      record(`${path} links are absolute and unique`, new Set(links).size === links.length, `${links.length - new Set(links).size} duplicate link(s)`);
      for (const l of links) linkSet.add(l);
    } else {
      const kb = Math.round(Buffer.byteLength(r.body) / 1024);
      // Ceiling and its criterion: LLMS_FULL_TOTAL_BYTES in lib/seo/llms.ts (≈100–110 k tokens,
      // a single fetch into a 200 k-token context). Above it the file is rejected, not warned about.
      record(`${path} is within the ${LLMS_FULL_MAX_KB} KB ceiling (${kb} KB)`, kb <= LLMS_FULL_MAX_KB, `${kb} KB`);
    }
  }

  const same = [...linkSet].filter((l) => new URL(l).origin === origin);
  const probes = await pool(same, async (l) => {
    const res = await get(l.replace(origin, BASE), { method: "HEAD" });
    return { l, status: res.status, type: mime(res) };
  });
  const bad = probes.filter((p) => p.status !== 200);
  record(`every same-site link in llms.txt resolves (${same.length} checked)`, bad.length === 0, bad.slice(0, 10).map((p) => `${p.status} ${p.l}`).join("\n"));
  const wrongMd = probes.filter((p) => p.l.endsWith(".md") && p.status === 200 && p.type !== "text/markdown");
  record("every .md link is served as text/markdown", wrongMd.length === 0, wrongMd.slice(0, 5).map((p) => `${p.type} ${p.l}`).join("\n"));
  summaryOfGroup("llms.txt / llms-full.txt");

  const md = same.filter((l) => l.endsWith(".md"));
  group("markdown twins");
  const twins = await pool(md, async (l) => ({ l, r: await get(l.replace(origin, BASE)) }));
  for (const { l, r } of twins) {
    const html = l.replace(/\.md$/, "");
    const lang = new URL(l).pathname.split("/")[1].replace(/\.md$/, "");
    const problems = [];
    if (r.status !== 200) problems.push(`status ${r.status}`);
    else {
      if (mime(r) !== "text/markdown") problems.push(`content-type ${mime(r)}`);
      if (!r.body.startsWith("# ")) problems.push("does not start with a heading");
      if (!r.body.includes(html)) problems.push("does not name its HTML page as the source");
      if (!r.body.includes(LANGUAGE_LINE[lang] ?? LANGUAGE_LINE.en)) problems.push("language line missing");
      if (/<\/?(div|span|script|style)\b/i.test(r.body)) problems.push("contains HTML");
      const link = r.headers.get("link") || "";
      if (!link.includes(`<${html}>`) || !/rel="canonical"/.test(link)) problems.push(`Link header: ${link || "(none)"}`);
    }
    record(`twin ${pathOf(l)}`, problems.length === 0, problems.join("; "));
  }
  // A twin that does not exist must 404, not render something.
  for (const p of ["/en/guides/this-guide-does-not-exist.md", "/en/not-a-section.md", "/fr/about.md"]) {
    const r = await get(p);
    record(`unknown twin ${p} is a 404`, r.status === 404, `status ${r.status}`);
  }
  summaryOfGroup("markdown twins");
}

// ---------------------------------------------------------------------------
// agents (v1.9.0): markdown negotiation, Link headers, Content Signals, API catalog
// ---------------------------------------------------------------------------

const variesOnAccept = (r) => (r.headers.get("vary") || "").split(",").some((v) => v.trim().toLowerCase() === "accept");

async function checkAgents() {
  group("agents");
  const robots = await get("/robots.txt");
  const signals = [...robots.body.matchAll(/^Content-Signal:\s*(.+)$/gim)].map((m) => m[1].trim());
  const groups = (robots.body.match(/^User-Agent:/gim) || []).length;
  record("robots.txt declares Content-Signal in every group", signals.length > 0 && signals.length === groups, `${signals.length} signal line(s) for ${groups} group(s)`);
  record("Content-Signal names search, ai-input and ai-train", signals.every((s) => /\bsearch=(yes|no)\b/.test(s) && /\bai-input=(yes|no)\b/.test(s) && /\bai-train=(yes|no)\b/.test(s)), signals[0] || "(none)");

  const NEGOTIATED = ["/en", "/es/about", "/pt/methodology", "/es/agents", "/zh/benchmarks", "/en/analyzer", "/es/best-ai", "/zh/flow", "/pt/agent-ready", "/en/guides/prompt-chaining", "/pt/models/claude"];
  for (const p of NEGOTIATED) {
    const md = await get(p, { headers: { "user-agent": "promptea-seo-check/1.0", accept: "text/markdown, text/html;q=0.8" } });
    const problems = [];
    if (md.status !== 200) problems.push(`status ${md.status}`);
    if (mime(md) !== "text/markdown") problems.push(`content-type ${mime(md)}`);
    if (!variesOnAccept(md)) problems.push(`Vary: ${md.headers.get("vary") || "(none)"}`);
    if (md.status === 200 && !md.body.startsWith("# ")) problems.push("body is not markdown");
    record(`Accept: text/markdown on ${p} returns the twin`, problems.length === 0, problems.join("; "));

    const html = await get(p, { headers: { "user-agent": "promptea-seo-check/1.0", accept: "text/html,application/xhtml+xml,*/*;q=0.8" } });
    const link = html.headers.get("link") || "";
    const hp = [];
    if (mime(html) !== "text/html") hp.push(`content-type ${mime(html)}`);
    if (!link.includes(`<${p}.md>; rel="alternate"; type="text/markdown"`)) hp.push("Link has no markdown alternate");
    if (!/rel="api-catalog"/.test(link) || !/rel="describedby"/.test(link)) hp.push("Link has no api-catalog/describedby");
    if (!new RegExp(`</${p.split("/")[1]}/agents>; rel="service-doc"`).test(link)) hp.push("Link has no service-doc (the page for agents)");
    record(`browser Accept on ${p} still returns HTML, with its Link headers`, hp.length === 0, hp.join("; "));
  }
  const optOut = await get("/en/about?format=html", { headers: { accept: "text/markdown" } });
  record("?format=html opts out of negotiation", mime(optOut) === "text/html", mime(optOut));
  // v1.9.1 — section indexes under /blog look like story slugs; before, a markdown request for them got a 404.
  for (const p of ["/en/changelog", "/pt/blog", "/zh/guides/prompt-chaining", "/en/blog/tech", "/es/blog/weekly"]) {
    const r = await get(p, { headers: { accept: "text/markdown" } });
    record(`${p} (no twin in this language) answers HTML even when markdown is asked for`, r.status === 200 && mime(r) === "text/html", `status ${r.status}, ${mime(r)}`);
  }

  // v1.9.1 — the AI Daily index has a twin where it is a page of its own.
  for (const lang of ["en", "es"]) {
    const r = await get(`/${lang}/blog`, { headers: { accept: "text/markdown" } });
    record(`Accept: text/markdown on /${lang}/blog returns the index twin`, r.status === 200 && mime(r) === "text/markdown" && r.body.startsWith("# "), `status ${r.status}, ${mime(r)}`);
  }

  // v1.9.1 — the MCP Server Card at the well-known path, with the shape scanners validate.
  {
    const r = await get("/.well-known/mcp/server-card.json");
    let card = null;
    try { card = JSON.parse(r.body); } catch {}
    const problems = [];
    if (r.status !== 200) problems.push(`status ${r.status}`);
    if (!/application\/json/.test(r.headers.get("content-type") || "")) problems.push(`content-type ${r.headers.get("content-type")}`);
    if (!card?.serverInfo?.name || !card?.serverInfo?.version) problems.push("no serverInfo name/version");
    if (!card?.transport?.endpoint) problems.push("no transport endpoint");
    if (!card?.capabilities) problems.push("no capabilities");
    if (typeof card?.name !== "string" || !Array.isArray(card?.remotes)) problems.push("SEP-2127 fields missing");
    record("GET /.well-known/mcp/server-card.json is a server card", problems.length === 0, problems.join("; "));
  }

  // v1.9.1 — Agent Skills index (discovery RFC v0.2.0) and the files it lists; WebMCP on the home.
  {
    const r = await get("/.well-known/agent-skills/index.json");
    let index = null;
    try { index = JSON.parse(r.body); } catch {}
    const skills = Array.isArray(index?.skills) ? index.skills : [];
    const okIndex = r.status === 200 && /schemas\.agentskills\.io\/discovery\/0\.2\.0/.test(index?.$schema || "") && skills.length > 0 && skills.every((s) => s.name && s.type === "skill-md" && s.description && s.url && /^sha256:[0-9a-f]{64}$/.test(s.digest || ""));
    record("GET /.well-known/agent-skills/index.json is a v0.2.0 skills index", okIndex, `status ${r.status}, ${skills.length} skill(s)`);
    for (const s of skills) {
      const f = await get(new URL(s.url).pathname);
      const digest = "sha256:" + skillHash("sha256").update(f.body, "utf8").digest("hex");
      record(`skill ${s.name}: SKILL.md is served and matches its digest`, f.status === 200 && mime(f) === "text/markdown" && f.body.startsWith("---\nname: ") && digest === s.digest, `status ${f.status}, ${mime(f)}, digest ${digest === s.digest ? "ok" : "differs"}`);
    }
    const home = await get("/en", { headers: { accept: "text/html" } });
    record("the home form declares a WebMCP tool (toolname)", /<form[^>]*\btoolname="analyze_prompt"[^>]*\btooldescription="/.test(home.body), "no <form toolname> in /en");
  }

  const cat = await get("/.well-known/api-catalog");
  let linkset = null;
  try { linkset = JSON.parse(cat.body).linkset; } catch {}
  record("GET /.well-known/api-catalog is a linkset", cat.status === 200 && /application\/linkset\+json/.test(cat.headers.get("content-type") || "") && Array.isArray(linkset) && linkset.length > 0, `status ${cat.status}, ${cat.headers.get("content-type")}`);
  const desc = linkset?.[0]?.["service-desc"]?.[0]?.href;
  if (desc) {
    const api = await get(new URL(desc).pathname);
    let doc = null;
    try { doc = JSON.parse(api.body); } catch {}
    record("the catalog's service-desc is an OpenAPI 3.1 document", api.status === 200 && doc?.openapi?.startsWith("3.1") && !!doc.paths, `status ${api.status}`);
    for (const path of Object.keys(doc?.paths ?? {})) {
      const r = await get(path, { method: "HEAD" });
      record(`documented endpoint ${path} answers 200`, r.status === 200, `status ${r.status}`);
    }
  }

  // MCP discovery (v1.9.0): the AI catalog at both paths, and the server card it points at.
  const catalogs = [];
  for (const p of ["/.well-known/ard.json", "/.well-known/ai-catalog.json"]) {
    const r = await get(p);
    let doc = null;
    try { doc = JSON.parse(r.body); } catch {}
    catalogs.push(r.body);
    record(`GET ${p} is an AI catalog`, r.status === 200 && /application\/ai-catalog\+json/.test(r.headers.get("content-type") || "") && doc?.specVersion === "1.0" && Array.isArray(doc?.entries) && doc.entries.length > 0, `status ${r.status}, ${r.headers.get("content-type")}`);
    const entry = doc?.entries?.find((e) => e.type === "application/mcp-server-card+json");
    record(`${p} lists the MCP server card`, !!entry && /^urn:air:[^:]+:.+/.test(entry.identifier) && !!entry.displayName, entry ? entry.identifier : "(no entry)");
    if (p.endsWith("ard.json") && entry?.url) {
      const card = await get(new URL(entry.url).pathname);
      let c = null;
      try { c = JSON.parse(card.body); } catch {}
      const problems = [];
      if (card.status !== 200) problems.push(`status ${card.status}`);
      if (!/application\/mcp-server-card\+json/.test(card.headers.get("content-type") || "")) problems.push(`content-type ${card.headers.get("content-type")}`);
      if (card.headers.get("access-control-allow-origin") !== "*") problems.push("no CORS");
      if (!/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/.test(c?.name || "")) problems.push(`name ${c?.name}`);
      if (!c?.version || !c?.description || c.description.length > 100) problems.push("version/description");
      if (c?.remotes?.[0]?.type !== "streamable-http" || !c?.remotes?.[0]?.url) problems.push("remotes");
      record("the server card follows the SEP-2127 schema", problems.length === 0, problems.join("; "));
    }
  }
  record("ard.json and ai-catalog.json are the same document", catalogs[0] === catalogs[1] && catalogs[0] !== "");
  const mcpBad = await get("/api/mcp/not-a-session", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  record("the MCP endpoint 404s a malformed session id", mcpBad.status === 404, `status ${mcpBad.status}`);
  summaryOfGroup("agents");
}

// ---------------------------------------------------------------------------
// pages: head tags, headings, JSON-LD
// ---------------------------------------------------------------------------

// v1.8.3: + /sources (every locale) and /blog/tech (the Tech section of AI Daily).
const KEY_PATHS = ["", "/how-it-works", "/about", "/methodology", "/agents", "/sources", "/benchmarks", "/guides", "/models", "/glossary", "/blog", "/blog/tech", "/blog/weekly", "/analyzer", "/best-ai", "/flow", "/agent-ready"];

function pickKeyPages(urls, origin) {
  const picks = new Set();
  for (const l of LOCALES) {
    for (const p of KEY_PATHS) picks.add(`${origin}/${l}${p}`);
    for (const section of ["guides", "models", "glossary", "landing"]) {
      const first = urls.find((u) => new URL(u.loc).pathname.startsWith(`/${l}/${section}/`));
      if (first) picks.add(first.loc);
    }
    const article = urls.find((u) => new RegExp(`^/(${LOCALE_ALT})/blog/(?!weekly|tech$)[^/]+$`).test(new URL(u.loc).pathname) && new URL(u.loc).pathname !== `/${l}/blog`);
    if (article && new URL(article.loc).pathname.startsWith(`/${l}/`)) picks.add(article.loc);
  }
  return [...picks].filter((u) => urls.some((x) => x.loc === u));
}

function checkPage(loc, origin, res, sitemapEntry) {
  const path = pathOf(loc);
  const problems = [];
  if (res.status !== 200) return { problems: [`status ${res.status}`], head: null };
  if (mime(res) !== "text/html") problems.push(`content-type ${mime(res)}`);
  const html = res.body;
  const head = parseHead(html);

  if (head.h1.length !== 1) problems.push(`${head.h1.length} <h1> (want exactly 1): ${head.h1.join(" | ").slice(0, 120)}`);
  if (head.titles.length !== 1) problems.push(`${head.titles.length} <title>`);
  else if (head.titles[0].length < 10 || head.titles[0].length > TITLE_MAX_LENGTH) problems.push(`title length ${head.titles[0].length} (max ${TITLE_MAX_LENGTH})`);
  if (head.canonicals.length !== 1) problems.push(`${head.canonicals.length} canonical link(s)`);
  else if (head.canonicals[0] !== loc) problems.push(`canonical ${head.canonicals[0]} ≠ ${loc}`);

  const keys = Object.keys(head.hreflang).sort().join(",");
  const pageLocs = HREFLANG_SETS.get(keys);
  if (!pageLocs || head.hreflangCount !== keys.split(",").length) problems.push(`hreflang: ${keys || "(none)"} (${head.hreflangCount} tags)`);
  else {
    // Only a guide (translated per language) and AI Daily (es/en) may skip a locale.
    if (!/^\/[a-z]{2}\/(?:guides\/[^/]+|blog(?:\/.*)?)$/.test(new URL(loc).pathname) && keys !== HREFLANG_ALL) problems.push(`hreflang misses a locale: ${keys}`);
    if (!Object.values(head.hreflang).includes(loc)) problems.push("hreflang does not include the page itself");
    if (head.hreflang["x-default"] !== head.hreflang.en) problems.push("x-default is not the en page");
    if (pageLocs.includes("pt") && head.hreflang.pt !== head.hreflang["pt-BR"]) problems.push("pt and pt-BR point at different pages");
    if (pageLocs.includes("zh") && !(head.hreflang["zh-Hans"] === head.hreflang.zh && head.hreflang["zh-CN"] === head.hreflang.zh)) problems.push("zh, zh-CN and zh-Hans point at different pages");
    if (sitemapEntry && Object.keys(sitemapEntry.alts).sort().join(",") !== keys) problems.push(`hreflang set differs from the sitemap's (${Object.keys(sitemapEntry.alts).sort().join(",")})`);
    else if (sitemapEntry && !Object.keys(head.hreflang).every((k) => sitemapEntry.alts[k] === head.hreflang[k])) {
      problems.push("hreflang differs from the sitemap's alternates");
    }
  }

  for (const k of SINGLE_META) {
    const n = head.count(k);
    if (n !== 1) problems.push(`<meta ${k}> x${n} (want 1)`);
  }
  if (head.count("robots") > 1) problems.push(`<meta robots> x${head.count("robots")}`);
  if (/noindex/i.test(head.first("robots") || "")) problems.push("page is noindex");
  const desc = head.first("description") || "";
  // v1.8.7: a Chinese character is about two Latin ones wide in a search result (and says
  // as much as a short word), so it counts double against the 50–320 range.
  const descWidth = desc.length + (desc.match(/\p{Script=Han}/gu) ?? []).length;
  if (descWidth < 50 || descWidth > 320) problems.push(`meta description length ${desc.length} (width ${descWidth})`);
  if (head.first("og:url") && head.first("og:url") !== loc) problems.push(`og:url ${head.first("og:url")} ≠ canonical`);
  if (head.first("og:image") && !/^https?:\/\//.test(head.first("og:image"))) problems.push("og:image is not absolute");
  if (head.first("twitter:image") && !/^https?:\/\//.test(head.first("twitter:image"))) problems.push("twitter:image is not absolute");
  if (head.first("twitter:card") && head.first("twitter:card") !== "summary_large_image") problems.push(`twitter:card ${head.first("twitter:card")}`);
  const lang = /<html[^>]*\blang="([^"]+)"/i.exec(html)?.[1];
  // pt-BR for /pt, zh-CN for /zh; es and en as they are.
  if (lang !== (HTML_LANG[path.split("/")[1]] ?? path.split("/")[1])) problems.push(`<html lang="${lang}"> ≠ /${path.split("/")[1]}`);
  const dup = head.metas.filter((m) => m.key === "og:locale").length;
  if (dup !== 1) problems.push(`og:locale x${dup}`);

  const ld = validateLd(html, { url: loc });
  for (const e of ld.errors) problems.push(`JSON-LD: ${e}`);
  if (visibleWords(visibleText(html)) < 60) problems.push("fewer than 60 words of server-rendered text");
  // v1.8.1: the HowTo + FAQ moved with their text from the home page to /how-it-works.
  const types = ld.types || [];
  if (new RegExp(`^/(${LOCALE_ALT})/how-it-works$`).test(path)) {
    for (const t of ["HowTo", "FAQPage", "BreadcrumbList"]) if (!types.includes(t)) problems.push(`JSON-LD: /how-it-works must carry ${t}`);
  }
  if (new RegExp(`^/(${LOCALE_ALT})$`).test(path)) {
    for (const t of ["HowTo", "FAQPage"]) if (types.includes(t)) problems.push(`JSON-LD: the home page no longer prints the ${t} text, so it must not claim it`);
    if (!new RegExp(`href="/(${LOCALE_ALT})/how-it-works"`).test(html)) problems.push("the home page does not link to /how-it-works");
  }
  return { problems, head, types: ld.types };
}

async function checkPages(urls, origin) {
  group(QUICK ? "pages (key pages)" : "pages (every sitemap URL)");
  const targets = QUICK ? pickKeyPages(urls, origin) : urls.map((u) => u.loc);
  const byLoc = new Map(urls.map((u) => [u.loc, u]));
  const heads = new Map();
  const typesBy = {};
  await pool(targets, async (loc) => {
    const res = await get(loc.replace(origin, BASE));
    const { problems, head, types } = checkPage(loc, origin, res, byLoc.get(loc));
    if (head) heads.set(loc, head);
    const section = new URL(loc).pathname.split("/").slice(2, 3)[0] || "home";
    (typesBy[section] ||= new Set()).add((types || []).filter((t) => !["Organization", "ImageObject", "WebSite", "SoftwareApplication"].includes(t)).sort().join("+") || "(none)");
    record(`${pathOf(loc)}`, problems.length === 0, problems.join("\n"));
  });
  // Reciprocal hreflang across the pages actually fetched.
  const nonRecip = [];
  for (const [loc, head] of heads) {
    for (const l of Object.keys(head.hreflang)) {
      const other = head.hreflang[l];
      const oh = other && heads.get(other);
      if (oh && !Object.values(oh.hreflang).includes(loc)) nonRecip.push(`${loc} ↔ ${other}`);
    }
  }
  record("hreflang is reciprocal between rendered pages", nonRecip.length === 0, nonRecip.slice(0, 6).join("\n"));
  const noLd = Object.entries(typesBy).filter(([, v]) => v.size === 1 && v.has("(none)"));
  record("every section emits page-level JSON-LD", noLd.length === 0, noLd.map(([k]) => k).join(", "));
  if (VERBOSE) for (const [k, v] of Object.entries(typesBy)) console.log(`    ${k}: ${[...v].join(" | ")}`);

  // The 404 page must not be indexable as a real page.
  const nf = await get("/en/this-page-does-not-exist");
  record("unknown page answers 404", nf.status === 404, `status ${nf.status}`);
  summaryOfGroup(QUICK ? "pages (key pages)" : "pages (every sitemap URL)");
}

// ---------------------------------------------------------------------------
// proxy: the entry point and the language fallback x-default relies on
// ---------------------------------------------------------------------------

async function checkEntry() {
  group("language entry (proxy)");
  const root = await get("/", { headers: { "accept-language": "de-DE,de;q=0.9", "user-agent": "promptea-seo-check/1.0" } });
  const loc = root.headers.get("location") || "";
  record("/ redirects a visitor with an unsupported language to /en (what x-default advertises)", root.status >= 300 && root.status < 400 && /\/en\/?$/.test(loc), `status ${root.status} → ${loc || "(none)"}`);
  const es = await get("/", { headers: { "accept-language": "es-AR,es;q=0.9", "user-agent": "promptea-seo-check/1.0" } });
  record("/ redirects a Spanish-speaking visitor to /es", es.status >= 300 && es.status < 400 && /\/es\/?$/.test(es.headers.get("location") || ""), `status ${es.status} → ${es.headers.get("location") || "(none)"}`);
  const en = await get("/", { headers: { "accept-language": "en-US,en;q=0.9", "user-agent": "promptea-seo-check/1.0" } });
  record("/ redirects an English-speaking visitor to /en", en.status >= 300 && en.status < 400 && /\/en\/?$/.test(en.headers.get("location") || ""), `status ${en.status} → ${en.headers.get("location") || "(none)"}`);
  for (const accept of ["pt-BR,pt;q=0.9,en;q=0.8", "pt-PT,pt;q=0.9"]) {
    const pt = await get("/", { headers: { "accept-language": accept, "user-agent": "promptea-seo-check/1.0" } });
    record(`/ redirects a Portuguese-speaking visitor (${accept.split(",")[0]}) to /pt`, pt.status >= 300 && pt.status < 400 && /\/pt\/?$/.test(pt.headers.get("location") || ""), `status ${pt.status} → ${pt.headers.get("location") || "(none)"}`);
  }
  // v1.8.7: Simplified Chinese → /zh; Traditional Chinese is never sent to /zh.
  for (const [accept, want] of [["zh-CN,zh;q=0.9,en;q=0.8", "zh"], ["zh-Hans", "zh"], ["zh-SG,zh;q=0.9", "zh"], ["zh-TW,zh;q=0.9", "en"], ["zh-HK", "en"]]) {
    const zh = await get("/", { headers: { "accept-language": accept, "user-agent": "promptea-seo-check/1.0" } });
    const where = zh.headers.get("location") || "";
    record(`/ sends ${accept.split(",")[0]} to /${want}`, zh.status >= 300 && zh.status < 400 && new RegExp(`/${want}/?$`).test(where), `status ${zh.status} → ${where || "(none)"}`);
  }
  summaryOfGroup("language entry (proxy)");
}

// ---------------------------------------------------------------------------
// /pt views of content that has no Portuguese version (v1.8.2)
// ---------------------------------------------------------------------------

/**
 * AI Daily, the weekly digest and any guide not translated yet are shown under
 * /pt in English. Those pages must say so: canonical → the English original,
 * hreflang only for the languages the content exists in, a visible notice, and
 * no entry in the sitemap (checked above).
 */
async function checkPortugueseViews(origin, urls, ui = "pt") {
  const title = `/${ui} views of content without a ${ui === "zh" ? "Chinese" : "Portuguese"} version`;
  group(title);
  const listed = new Set(urls.map((u) => pathOf(u.loc)));
  // v1.8.8: under /zh an AI Daily index is a page of its own (listed) once one of
  // its stories has Chinese text; only the ones still in English are views.
  const views = [[`/${ui}/blog`, "/en/blog"], [`/${ui}/blog/tech`, "/en/blog/tech"], [`/${ui}/blog/weekly`, "/en/blog/weekly"]].filter(([p]) => !listed.has(p));
  const enGuide = urls.map((u) => pathOf(u.loc)).find((p) => p.startsWith("/en/guides/") && !listed.has(p.replace("/en/", `/${ui}/`)));
  if (enGuide) views.push([enGuide.replace("/en/", `/${ui}/`), enGuide]);
  else console.log(`    (every guide is translated to ${ui}: no guide view to check)`);

  for (const [path, original] of views) {
    const r = await get(path);
    const problems = [];
    if (r.status !== 200) problems.push(`status ${r.status}`);
    else {
      const head = parseHead(r.body);
      if (head.canonicals[0] !== `${origin}${original}`) problems.push(`canonical ${head.canonicals[0]} ≠ ${origin}${original}`);
      const keys = Object.keys(head.hreflang).sort().join(",");
      // A view announces the same locales as its original (v1.8.7: a guide may exist in
      // es+en, es+en+pt, es+en+zh or all four; AI Daily in es+en).
      const originalEntry = urls.find((u) => u.loc === `${origin}${original}`);
      const want = originalEntry ? Object.keys(originalEntry.alts).sort().join(",") : HREFLANG_CONTENT;
      if (keys !== want) problems.push(`hreflang: ${keys} (the original has ${want})`);
      if (!/data-content-lang-notice/.test(r.body)) problems.push("no visible notice that the content is in English");
      if (!new RegExp(`<html[^>]*\\blang="${HTML_LANG[ui]}"`, "i").test(r.body)) problems.push(`<html lang> is not ${HTML_LANG[ui]}`);
      if (head.first("og:locale") !== "en_US") problems.push(`og:locale ${head.first("og:locale")} (the content is English)`);
    }
    record(`${path} is a view of ${original}`, problems.length === 0, problems.join("\n"));
  }
  const feed = await get(`/${ui}/blog/feed.xml`);
  record(`/${ui}/blog/feed.xml redirects to the English feed`, feed.status === 308 && /\/en\/blog\/feed\.xml$/.test(feed.headers.get("location") || ""), `status ${feed.status} → ${feed.headers.get("location") || "(none)"}`);
  const techFeed = await get(`/${ui}/blog/tech/feed.xml`);
  record(`/${ui}/blog/tech/feed.xml redirects to the English Tech feed`, techFeed.status === 308 && /\/en\/blog\/tech\/feed\.xml$/.test(techFeed.headers.get("location") || ""), `status ${techFeed.status} → ${techFeed.headers.get("location") || "(none)"}`);
  summaryOfGroup(title);
}

// ---------------------------------------------------------------------------

async function main() {
  console.log(`seo:check against ${BASE}${QUICK ? " (quick)" : ""}`);
  const probe = await get("/robots.txt");
  if (probe.status === 0) {
    console.error(`\nCannot reach ${BASE} (${probe.error}). Start the server first: npm run build && npm start`);
    process.exit(2);
  }
  await checkRobots();
  const { urls, origin } = await checkSitemap();
  await checkLlms(origin);
  await checkAgents();
  if (urls.length > 0) await checkPages(urls, origin);
  await checkEntry();
  if (urls.length > 0) {
    await checkPortugueseViews(origin, urls, "pt");
    await checkPortugueseViews(origin, urls, "zh");
  }

  if (retried.length) {
    group("transport");
    warn(`${retried.length} request(s) only answered after a retry`, `\n      ${retried.slice(0, 10).join("\n      ")}`);
  }

  const failed = results.filter((r) => !r.ok);
  const warned = results.filter((r) => r.warn);
  const passed = results.length - failed.length - warned.length;
  console.log(`\n${"=".repeat(60)}\nseo:check — ${passed} passed, ${failed.length} failed, ${warned.length} warning(s)  [${results.length} checks]`);
  if (failed.length) {
    console.log("\nFailures:");
    for (const f of failed) console.log(`  - [${f.group}] ${f.name}${f.detail ? `: ${String(f.detail).split("\n")[0]}` : ""}`);
  }
  console.log(failed.length ? "\nRESULT: FAIL" : "\nRESULT: PASS");
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
