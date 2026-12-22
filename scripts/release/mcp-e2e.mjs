#!/usr/bin/env node
// scripts/release/mcp-e2e.mjs
//
// v2.1.0 — end-to-end checks of the MCP Hub (listing, detail, submit form,
// creator) with a real Chrome, against a LOCAL `next start` that this script
// launches itself with:
//
//   MCP_STORE=memory                     submissions live in the server's memory
//   FIREBASE_SERVICE_ACCOUNT_BASE64=""   no Firestore at all, even if .env.local has a key
//   ANTHROPIC_API_KEY=""                 no paid AI call: the real suggest route answers "no_ai"
//   MCP_REVIEW_SECRET=<random>           so the moderation and re-check APIs can be exercised
//   MCP_CHECKS_ORIGIN=<fixture server>   the automatic checks read a local GitHub/npm/OSV, never the real ones
//
// Next never overrides a variable that is already set (even to ""), so .env.local
// cannot bring Firestore or a provider key back. The AI path of the creator is
// tested with an intercepted response, never a real call.
//
//   npm run build
//   node scripts/release/mcp-e2e.mjs [--port=3124] [--json=out.json] [--shots=docs/release/v2.1.1/shots]
//
// --shots also saves desktop (1440) and mobile (375) screenshots in EN and ES.

import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const PORT = Number(args.port ?? 3124);
const BASE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SECRET = randomBytes(24).toString("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const ok = (group, name, pass, detail = "") => {
  results.push({ group, name, pass: Boolean(pass), detail });
  console.log(`${pass ? "ok  " : "FAIL"} [${group}] ${name}${detail ? " — " + detail : ""}`);
};

const RUN = Date.now().toString(36).slice(-5);
const REPO = `e2e-org/e2e-weather-mcp-${RUN}`;
const FIXTURE_NAME = `Weather Forecast MCP ${RUN}`;
const FIXTURE = {
  "README.md": `# ${FIXTURE_NAME}\n\n` + "Forecasts and weather alerts for any city, from a public weather API. Read-only.\n\n## Tools\n\n- `get_forecast` — the forecast for a city\n- `get_alerts` — active alerts for a region\n",
  "package.json": JSON.stringify({ name: "e2e-weather-mcp", description: "Forecasts and alerts for any city.", license: "MIT", bin: { "e2e-weather-mcp": "dist/index.js" }, keywords: ["mcp", "weather"] }),
  LICENSE: "MIT License\n\nCopyright (c) 2026 e2e-org\n\nPermission is hereby granted, free of charge, to any person obtaining a copy...",
};

// ── what the automatic checks read (v2.1.4) ───────────────────────────────
let malware = false;
const upstream = createServer((req, res) => {
  const path = (req.url ?? "").split("?")[0];
  const send = (body) => res.writeHead(200).end(body);
  const file = path.startsWith(`/raw.githubusercontent.com/${REPO}/HEAD/`) ? FIXTURE[path.split("/").pop()] : undefined;
  if (file) return send(file);
  if (path === "/registry.npmjs.org/e2e-weather-mcp/latest") return send(JSON.stringify({ version: "1.0.0", repository: { url: `git+https://github.com/${REPO}.git` } }));
  if (path === "/api.osv.dev/v1/query") return send(JSON.stringify(malware ? { vulns: [{ id: "MAL-0000-E2E" }] } : {}));
  res.writeHead(404).end();
});
await new Promise((r) => upstream.listen(PORT + 1, "127.0.0.1", r));
upstream.unref();

// ── server ────────────────────────────────────────────────────────────────
const env = {
  ...process.env,
  NODE_ENV: "production",
  MCP_STORE: "memory",
  FIREBASE_SERVICE_ACCOUNT_BASE64: "",
  FIREBASE_PROJECT_ID: "",
  ANTHROPIC_API_KEY: "",
  GROQ_API_KEY: "",
  MCP_REVIEW_SECRET: SECRET,
  MCP_CHECKS_ORIGIN: `http://127.0.0.1:${PORT + 1}`,
  AI_BUDGET_STORE: "memory",
  NEXT_TELEMETRY_DISABLED: "1",
};
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: ["ignore", "pipe", "pipe"] });
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));
function stopServer() {
  if (server.exitCode !== null) return;
  if (process.platform === "win32") {
    try {
      execFileSync("taskkill", ["/T", "/F", "/PID", String(server.pid)], { stdio: "ignore" });
    } catch {
      // already gone
    }
  } else server.kill("SIGTERM");
}
process.on("exit", stopServer);

for (let i = 0; i < 60; i++) {
  if (server.exitCode !== null) break;
  try {
    const r = await fetch(`${BASE}/es/mcps`, { redirect: "manual" });
    if (r.status < 500) break;
  } catch {
    // not up yet
  }
  await sleep(500);
}
if (server.exitCode !== null) {
  console.error("next start exited:\n" + serverLog);
  process.exit(2);
}

// ── browser ───────────────────────────────────────────────────────────────
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
// A visitor's user agent: the public routes skip anything that says "Headless".
const UA = (await browser.userAgent()).replace("HeadlessChrome", "Chrome");
await browser.defaultBrowserContext().overridePermissions(BASE, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"]);

async function newPage({ w = 1440, h = 900 } = {}) {
  const p = await browser.newPage();
  await p.setUserAgent(UA);
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 600, hasTouch: w < 600 });
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  return p;
}
async function open(p, path) {
  const res = await p.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
  await sleep(500);
  return res;
}
const text = (p, sel) => p.$eval(sel, (el) => (el.textContent ?? "").trim()).catch(() => null);
const count = (p, sel) => p.$$eval(sel, (els) => els.length);
const attr = (p, sel, name) => p.$eval(sel, (el, n) => el.getAttribute(n), name).catch(() => null);
const activeMatches = (p, sel) => p.evaluate((s) => Boolean(document.activeElement?.matches(s)), sel);
async function clickText(p, selector, label) {
  const handles = await p.$$(selector);
  for (const h of handles) {
    const t = await h.evaluate((el) => (el.textContent ?? "").trim());
    if (t === label || t.startsWith(label)) {
      await h.click();
      return true;
    }
  }
  return false;
}
async function waitFor(fn, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return true;
    await sleep(150);
  }
  return false;
}
async function setValue(p, sel, value) {
  await p.$eval(sel, (el) => el.focus());
  await p.$eval(sel, (el) => {
    el.select?.();
  });
  await p.keyboard.down("Control");
  await p.keyboard.press("A");
  await p.keyboard.up("Control");
  await p.keyboard.press("Backspace");
  if (value) await p.type(sel, value);
}
// clientWidth, not innerWidth: on an emulated phone innerWidth grows with the overflow and hides it.
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

// The copy the checks look for (same text the components render).
const COPY = {
  es: { emptyTitle: "Ningún MCP coincide", errValidation: "Revisá los campos marcados.", errDuplicate: "Ese repositorio ya fue enviado o ya está en el directorio.", errRate: "Llegaste al límite de envíos por ahora. Probá más tarde.", sentTitle: "¡Listo! Ya está publicado", example: "Ver un ejemplo", manual: "Las escribo yo", suggest: "Sugerir bloques con IA", generate: "Generar el proyecto", download: "Descargar .zip", noAi: "Las sugerencias con IA no están disponibles ahora.", rate: "Demasiados pedidos seguidos.", suggested: "La IA sumó 2 bloques", readRepo: "Leer el repositorio", send: "Publicar", sendAnother: "Enviar otro" },
  en: { emptyTitle: "No MCP matches", example: "See an example", generate: "Generate the project", download: "Download .zip" },
};

// ── 1. pages, metadata and 404 ────────────────────────────────────────────
{
  const p = await newPage();
  for (const lang of ["es", "en"]) {
    for (const path of [`/${lang}/mcps`, `/${lang}/mcps/promptea`, `/${lang}/mcps/submit`, `/${lang}/mcps/new`]) {
      const res = await open(p, path);
      const meta = await p.evaluate(() => ({
        lang: document.documentElement.lang,
        h1: document.querySelector("h1")?.textContent?.trim() ?? "",
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
        ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute("content") ?? "",
        ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? "",
        alternates: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
        robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
        ids: [...document.querySelectorAll("[id]")].map((e) => e.id),
        unlabeled: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
          .filter((el) => el.closest("[aria-hidden=true]") === null)
          .filter((el) => !(el.labels?.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")))
          .map((el) => el.id || el.name || el.tagName),
      }));
      const dupes = meta.ids.filter((id, i) => meta.ids.indexOf(id) !== i);
      ok("pages", `${path} → 200`, res?.status() === 200, String(res?.status()));
      ok("pages", `${path} html lang`, meta.lang.startsWith(lang), meta.lang);
      ok("pages", `${path} one h1`, meta.h1.length > 0 && (await count(p, "h1")) === 1, meta.h1);
      ok("pages", `${path} description fits a search snippet`, meta.description.length >= 50 && meta.description.length <= 160 && !/\s$/.test(meta.description), `${meta.description.length} chars`);
      ok("pages", `${path} canonical`, meta.canonical.endsWith(path), meta.canonical);
      ok("pages", `${path} Open Graph`, Boolean(meta.ogImage && meta.ogTitle), meta.ogImage);
      ok("pages", `${path} hreflang`, meta.alternates >= 4, String(meta.alternates));
      // The form has nothing to rank for: it stays out of the index, like other forms.
      const wantIndex = !path.endsWith("/submit");
      ok("pages", `${path} ${wantIndex ? "indexable" : "kept out of the index"}`, /noindex/.test(meta.robots) !== wantIndex, meta.robots || "(no robots meta)");
      ok("a11y", `${path} every field has a label`, meta.unlabeled.length === 0, meta.unlabeled.join(", "));
      ok("a11y", `${path} unique ids`, dupes.length === 0, dupes.join(", "));
    }
  }
  const missing = await open(p, "/es/mcps/no-such-mcp-e2e");
  ok("pages", "unknown slug → 404", missing?.status() === 404, String(missing?.status()));
  const reserved = await open(p, "/es/mcps/NOT_A_SLUG");
  ok("pages", "malformed slug → 404", reserved?.status() === 404, String(reserved?.status()));
  await p.close();
}

// ── 2. listing ────────────────────────────────────────────────────────────
{
  const p = await newPage();
  await open(p, "/es/mcps");
  const total = await count(p, ".mcp-directory .mcp-card");
  const names = await p.$$eval(".mcp-directory .mcp-card .rs-card-title", (els) => els.map((e) => e.textContent?.trim()));
  ok("listing", "lists the seeds", total >= 8, `${total} cards: ${names.join(", ")}`);
  ok("listing", "links to the creator and the form", (await count(p, 'a[href="/es/mcps/new"]')) >= 1 && (await count(p, 'a[href="/es/mcps/submit"]')) >= 1);
  await p.type('input[type="search"]', "zz-no-match-zz");
  const empty = await waitFor(async () => (await text(p, ".mcp-empty-title")) === COPY.es.emptyTitle);
  ok("listing", "empty state for a search with no match", empty && (await count(p, ".mcp-directory .mcp-card")) === 0);
  ok("listing", "the search goes to the URL", p.url().includes("q=zz-no-match-zz"), p.url());
  ok("listing", "empty state offers the form", (await count(p, '.mcp-empty a[href="/es/mcps/submit"], a.btn[href="/es/mcps/submit"]')) >= 1);
  await setValue(p, 'input[type="search"]', "");
  ok("listing", "clearing the search brings every card back", await waitFor(async () => (await count(p, ".mcp-directory .mcp-card")) === total));
  const firstSelect = await p.$(".mcp-filters select");
  const option = firstSelect ? await firstSelect.evaluate((s) => [...s.options].find((x) => x.value)?.value ?? null) : null;
  if (firstSelect && option) {
    await firstSelect.select(option);
    await sleep(300);
    const filtered = await count(p, ".mcp-directory .mcp-card");
    ok("listing", "a category filter narrows the list and goes to the URL", filtered <= total && p.url().includes(option), `${filtered} cards, ${p.url()}`);
  }
  await open(p, "/es/mcps?q=promptea");
  const restored = await p.$eval('input[type="search"]', (el) => el.value);
  const hits = await count(p, ".mcp-directory .mcp-card");
  ok("listing", "a shared filtered URL restores the view", restored === "promptea" && hits >= 1 && hits < total, `${hits} cards`);
  const status = await attr(p, ".mcp-count", "aria-live");
  ok("a11y", "the result count is announced", status === "polite");
  await p.close();
}

// ── 3. detail ─────────────────────────────────────────────────────────────
{
  const p = await newPage();
  await open(p, "/es/mcps/promptea");
  const tabs = await count(p, '[role="tab"]');
  ok("detail", "install tabs per client", tabs >= 3, `${tabs} tabs`);
  await p.focus('[role="tab"][aria-selected="true"]');
  await p.keyboard.press("ArrowRight");
  await sleep(150);
  const sel = await p.$$eval('[role="tab"]', (els) => els.findIndex((e) => e.getAttribute("aria-selected") === "true"));
  const panelShown = await p.$$eval('[role="tabpanel"]', (els) => els.filter((e) => !e.hidden).length);
  ok("detail", "arrow keys move between tabs", sel === 1 && panelShown === 1, `selected ${sel}`);
  ok("a11y", "the selected tab has focus after the arrow key", await activeMatches(p, '[role="tab"][aria-selected="true"]'));
  await p.bringToFront();
  await p.click('[role="tabpanel"]:not([hidden]) .rs-copy');
  const copied = await waitFor(async () => (await attr(p, '[role="tabpanel"]:not([hidden]) .rs-copy', "data-copied")) !== null, 3000);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ""));
  ok("detail", "copy puts the config on the clipboard", copied && clip.length > 10, `${await text(p, "[role=tabpanel]:not([hidden]) .rs-copy")} | ${clip.slice(0, 60).replace(/\s+/g, " ")}`);
  await p.close();
}

// ── 3b. copy without clipboard access says so ───────────────────────────
{
  const p = await newPage();
  await open(p, "/en/mcps/promptea");
  await p.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) }, configurable: true });
  });
  await p.click('[role="tabpanel"]:not([hidden]) .rs-copy');
  await sleep(300);
  const label = await text(p, '[role="tabpanel"]:not([hidden]) .rs-copy');
  const announced = await p.$$eval('[role="tabpanel"]:not([hidden]) [role="status"]', (els) => els.map((e) => e.textContent).join(" "));
  ok("detail", "a copy that fails says so", label === "Couldn't copy" && announced.includes("Couldn't copy"), `${label} / ${announced}`);
  await p.close();
}

// ── 4. submit form (memory store), automatic checks and moderation ──────────────────────────
// One name per run: `next start` keeps its data cache and regenerated pages on
// disk (.next/cache, .next/server), so an entry approved by an earlier run can
// still be listed. A fresh name keeps this run's checks about this run.
let approvedSlug = null;
{
  const p = await newPage();
  await p.setRequestInterception(true);
  p.on("request", (req) => {
    const url = req.url();
    if (url.startsWith("https://raw.githubusercontent.com/")) {
      const file = url.split("/").pop();
      if (url.includes(`/${REPO}/`) && FIXTURE[file]) return req.respond({ status: 200, contentType: "text/plain", body: FIXTURE[file], headers: { "access-control-allow-origin": "*" } });
      return req.respond({ status: 404, body: "", headers: { "access-control-allow-origin": "*" } });
    }
    return req.continue();
  });
  await open(p, "/es/mcps/submit");
  await p.click('form.mcp-form button[type="submit"]');
  await sleep(300);
  ok("submit", "an empty form shows the error summary", (await text(p, ".mcp-error")) === COPY.es.errValidation);
  ok("a11y", "the error summary takes focus", await activeMatches(p, ".mcp-error"));
  ok("submit", "required fields are marked invalid", (await count(p, 'form.mcp-form [aria-invalid="true"]')) >= 3, `${await count(p, 'form.mcp-form [aria-invalid="true"]')} fields`);

  const urlInput = 'input[type="url"]';
  await p.type(urlInput, "https://gitlab.com/someone/thing");
  await clickText(p, "button", COPY.es.readRepo);
  await sleep(300);
  ok("submit", "a non-GitHub URL is refused before any request", (await attr(p, urlInput, "aria-invalid")) === "true");

  await setValue(p, urlInput, `https://github.com/${REPO}`);
  await clickText(p, "button", COPY.es.readRepo);
  const read = await waitFor(async () => /README/.test((await text(p, ".mcp-note")) ?? ""));
  const values = await p.$$eval("form.mcp-form input.field", (els) => els.map((e) => e.value));
  ok("submit", "reading the repository fills the form (in the browser)", read && values.includes(FIXTURE_NAME), (await text(p, ".mcp-note")) ?? "");
  ok("submit", "the install command comes from package.json", values.some((v) => v.startsWith("npx")));

  malware = true;
  await p.click('form.mcp-form button[type="submit"]');
  const refused = await waitFor(async () => (await count(p, ".mcp-error .mcp-check-list li")) === 1);
  ok("checks", "a package with a malware report is refused, and the form says why", refused && /OSV/.test((await text(p, ".mcp-error")) ?? ""), (await text(p, ".mcp-error")) ?? "");
  ok("a11y", "the reasons take focus", await activeMatches(p, ".mcp-error"));
  malware = false;
  await p.click('form.mcp-form button[type="submit"]');
  const sent = await waitFor(async () => (await text(p, ".mcp-sent .mcp-empty-title")) === COPY.es.sentTitle);
  ok("checks", "the same one, clean, is published at once", sent, (await text(p, ".mcp-error")) ?? "");
  ok("a11y", "the confirmation takes focus", await activeMatches(p, ".mcp-sent"));
  approvedSlug = ((await attr(p, ".mcp-sent a.btn-primary", "href")) ?? "").split("/").pop() || null;
  ok("submit", "the confirmation links to its page", Boolean(approvedSlug), approvedSlug ?? "");

  await clickText(p, "button", COPY.es.sendAnother);
  await sleep(300);
  await p.type(urlInput, `https://github.com/${REPO}`);
  await clickText(p, "button", COPY.es.readRepo);
  await waitFor(async () => /README/.test((await text(p, ".mcp-note")) ?? ""));
  await p.click('form.mcp-form button[type="submit"]');
  ok("submit", "the same repository twice is refused", await waitFor(async () => (await text(p, ".mcp-error")) === COPY.es.errDuplicate), (await text(p, ".mcp-error")) ?? "");
  await p.click('form.mcp-form button[type="submit"]');
  ok("submit", "too many sends in a minute are rate limited", await waitFor(async () => (await text(p, ".mcp-error")) === COPY.es.errRate), (await text(p, ".mcp-error")) ?? "");
  await p.close();

  const inSection = async () => {
    for (let i = 0; i < 4; i++) {
      const sec = (await (await fetch(`${BASE}/es/mcps`)).text()).match(/<section id="community"[\s\S]*?<\/section>/)?.[0] ?? "";
      if (sec.includes(approvedSlug)) return true;
      await sleep(600);
    }
    return false;
  };
  ok("community", "it shows in the community section", await inSection());
  const dp = await newPage();
  const res = await open(dp, `/es/mcps/${approvedSlug}`);
  ok("community", "its page renders", res?.status() === 200 && (await text(dp, "h1")) === FIXTURE_NAME, `${res?.status()} ${await text(dp, "h1")}`);
  ok("community", "it is not marked verified, says so, and can be reported", (await count(dp, ".mcp-verified")) === 0 && (await count(dp, ".mcp-notice")) === 1 && (await count(dp, 'a.mcp-report[href*="/issues/new"]')) === 1);
  ok("community", "the author is the repository's owner", ((await text(dp, ".mcp-facts")) ?? "").includes("e2e-org"));
  await open(dp, "/es/mcps?source=community");
  ok("community", "the source filter shows only the community's", await waitFor(async () => (await count(dp, ".mcp-directory .mcp-card")) >= 1 && (await count(dp, ".mcp-directory .mcp-verified")) === 0), `${await count(dp, ".mcp-directory .mcp-card")} cards`);
  await dp.close();

  const recheck = (token) => fetch(`${BASE}/api/internal/mcps/recheck`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  ok("moderation", "the review and re-check APIs need the secret", (await fetch(`${BASE}/api/internal/mcps/review`)).status === 401 && (await recheck()).status === 401);
  malware = true;
  const off = await (await recheck(SECRET)).json();
  ok("moderation", "the daily check takes off an entry that becomes unsafe", off.removed?.[0]?.slug === approvedSlug && (await fetch(`${BASE}/es/mcps/${approvedSlug}`)).status === 404, JSON.stringify(off));
  malware = false;
  const on = await (await recheck(SECRET)).json();
  ok("moderation", "and brings it back when it passes again", on.listed?.[0] === approvedSlug && (await inSection()), JSON.stringify(on));
}

// ── 5. creator ────────────────────────────────────────────────────────────
const AI_FIXTURE = {
  source: "ai",
  model: "fixture",
  name: "notes-mcp",
  description: "Search and read notes from a folder.",
  env: ["NOTES_DIR"],
  tools: [
    { name: "search_notes", description: "Find notes that mention a word.", readOnly: true, params: [{ name: "query", type: "string", required: true, description: "The word to look for." }] },
    { name: "read_note", description: "Read one note.", readOnly: true, params: [{ name: "path", type: "string", required: true, description: "The note's path." }] },
  ],
};
const cards = (p) => p.$$eval(".lab-card-name", (els) => els.map((e) => (e.textContent ?? "").trim()));
const openIdea = (p) => p.$eval("details.lab-idea", (d) => { d.open = true; });
const labTab = async (p, label) => { await clickText(p, ".lab-tab", label); await sleep(250); };
const IDEA = "Un servidor que consulta el clima de una ciudad y avisa si hay alertas.";
{
  const p = await newPage();
  let mode = "real";
  let suggestCalls = 0;
  let writes = 0;
  await p.setRequestInterception(true);
  p.on("request", (req) => {
    if (req.method() !== "GET" && req.url().startsWith(BASE) && !req.url().includes("/_vercel/")) writes++;
    if (req.url().endsWith("/api/mcps/suggest")) {
      suggestCalls++;
      if (mode === "ai") return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify(AI_FIXTURE) });
      if (mode === "rate") return req.respond({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "rate_limited" }), headers: { "retry-after": "60" } });
    }
    return req.continue();
  });

  // Blocks: click, keyboard reorder, blocked download
  await open(p, "/es/mcps/new");
  ok("lab", "starts with an empty canvas and nine blocks", (await cards(p)).length === 0 && (await count(p, ".lab-tile")) === 9);
  await p.click(".lab-download");
  await sleep(400);
  ok("lab", "downloading an empty canvas lists what is missing", (await count(p, ".lab-issues li")) === 3, `${await count(p, ".lab-issues li")} issues`);
  ok("a11y", "…and moves focus to the first missing field", await activeMatches(p, "#lab-name"));
  await p.$eval('.lab-tile[data-kind="read_file"]', (e) => e.click());
  await p.$eval('.lab-tile[data-kind="call_api"]', (e) => e.click());
  await sleep(300);
  ok("lab", "clicking a block adds it to the canvas", (await cards(p)).join(",") === "read_file,call_api", (await cards(p)).join(","));
  await p.focus(".lab-card .lab-grip");
  await p.keyboard.press("Space");
  await sleep(200);
  await p.keyboard.press("ArrowDown");
  await sleep(300);
  await p.keyboard.press("Space");
  await sleep(500);
  ok("a11y", "blocks reorder with the keyboard", (await cards(p)).join(",") === "call_api,read_file", (await cards(p)).join(","));
  ok("lab", "adding and moving blocks sends nothing to the server", writes === 0, `${writes} requests`);

  // v2.1.3: on a tablet the palette must not slide over the preview below it
  const tablet = await newPage({ w: 834, h: 1194 });
  await open(tablet, "/es/mcps/new");
  await tablet.$eval(".lab-idea", (e) => (e.open = true));
  await tablet.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await sleep(400);
  const gapPx = await tablet.evaluate(() => Math.round(document.querySelector(".lab-preview-col").getBoundingClientRect().top - document.querySelector(".lab-palette").getBoundingClientRect().bottom));
  ok("lab", "on a tablet the palette stays above the preview", gapPx >= 0, `${gapPx} px`);
  await tablet.close();

  // AI suggestions
  await open(p, "/es/mcps/new");
  await openIdea(p);
  await p.type("#lab-idea", "corto");
  await clickText(p, "button", COPY.es.suggest);
  await sleep(300);
  ok("creator", "too short an idea is marked and sends nothing", (await attr(p, "#lab-idea", "aria-invalid")) === "true" && suggestCalls === 0);

  await setValue(p, "#lab-idea", IDEA);
  await clickText(p, "button", COPY.es.suggest);
  const manual = await waitFor(async () => ((await text(p, ".lab-notice")) ?? "").length > 0);
  ok("creator", "without an AI key it says so and the canvas stays yours", manual && ((await text(p, ".lab-notice")) ?? "").startsWith(COPY.es.noAi) && (await cards(p)).length === 0, (await text(p, ".lab-notice")) ?? "");

  mode = "ai";
  await open(p, "/es/mcps/new");
  await openIdea(p);
  await p.type("#lab-idea", IDEA);
  await clickText(p, "button", COPY.es.suggest);
  await waitFor(async () => (await cards(p)).length === 2);
  ok("creator", "AI suggestions land as blocks (intercepted response)", (await cards(p)).join(",") === "search_notes,read_note" && ((await text(p, ".lab-notice")) ?? "").startsWith(COPY.es.suggested), (await cards(p)).join(","));

  mode = "rate";
  await open(p, "/es/mcps/new");
  await openIdea(p);
  await p.type("#lab-idea", IDEA);
  await clickText(p, "button", COPY.es.suggest);
  await sleep(600);
  ok("creator", "a 429 adds nothing and says why", (await cards(p)).length === 0 && ((await text(p, ".lab-notice")) ?? "").startsWith(COPY.es.rate), (await text(p, ".lab-notice")) ?? "");

  // Example → validation → preview → zip
  await open(p, "/es/mcps/new");
  writes = 0;
  await openIdea(p);
  await clickText(p, "button", COPY.es.example);
  await waitFor(async () => (await cards(p)).length === 2);
  ok("creator", "the example loads two blocks", (await cards(p)).join(",") === "get_forecast,get_alerts", (await cards(p)).join(","));
  await p.$eval(".lab-card .lab-edit", (e) => e.click());
  await sleep(300);
  const firstTool = '.lab-card input[id$="-name"]';
  const original = await p.$eval(firstTool, (el) => el.value);
  await setValue(p, firstTool, "");
  await p.click(".lab-download");
  await sleep(400);
  ok("creator", "an empty tool name stops the download", (await attr(p, firstTool, "aria-invalid")) === "true" && (await count(p, ".lab-issues li")) === 1);
  ok("a11y", "the field to fix takes focus", await activeMatches(p, firstTool));
  await p.type(firstTool, original);
  await sleep(300);
  await labTab(p, "Código");
  const files = await count(p, ".mcc-file");
  await labTab(p, "Prompt");
  const prompt = (await text(p, ".mcc-prompt")) ?? "";
  ok("creator", "the Code tab lists the generated files", files === 11, `${files} files`);
  ok("creator", "and the Prompt tab has the prompt to finish it in Claude Code", prompt.includes("get_forecast") && prompt.includes("get_alerts") && prompt.length > 300, `${prompt.length} chars`);

  const dir = await mkdtemp(join(tmpdir(), "mcp-e2e-"));
  const cdp = await browser.target().createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dir, eventsEnabled: true });
  await p.click(".lab-download");
  let zip = null;
  await waitFor(async () => {
    const names = await readdir(dir);
    const done = names.find((n) => n.endsWith(".zip"));
    if (done) zip = await readFile(join(dir, done));
    return Boolean(zip);
  }, 10000);
  if (zip) {
    const sig = zip.subarray(0, 4).toString("hex");
    const names = [];
    for (let i = zip.indexOf("PK\x01\x02", 0, "latin1"); i !== -1; i = zip.indexOf("PK\x01\x02", i + 4, "latin1")) {
      const len = zip.readUInt16LE(i + 28);
      names.push(zip.subarray(i + 46, i + 46 + len).toString("utf8"));
    }
    const allUnder = names.length > 0 && names.every((n) => n.startsWith("weather-mcp/"));
    ok("creator", "the zip downloads, built in the browser", sig === "504b0304" && names.length === 11 && allUnder, `${zip.length} bytes, ${names.length} entries`);
  } else ok("creator", "the zip downloads, built in the browser", false, "no file");
  await rm(dir, { recursive: true, force: true });
  ok("creator", "the example, generating and downloading send nothing to the server", writes === 0, `${writes} requests`);
  ok("creator", "only the three suggest clicks reached the suggest route", suggestCalls === 3, `${suggestCalls} calls`);
  ok("lab", "after the download it shows the next steps", (await count(p, ".lab-next li")) >= 3, `${await count(p, ".lab-next li")} steps`);
  await p.close();

  // English
  const en = await newPage();
  await open(en, "/en/mcps/new");
  await openIdea(en);
  await clickText(en, "button", COPY.en.example);
  await waitFor(async () => (await cards(en)).length === 2);
  await labTab(en, "Prompt");
  const enPrompt = (await text(en, ".mcc-prompt")) ?? "";
  ok("creator", "English: the example ends with an English prompt", /^Finish/.test(enPrompt), enPrompt.slice(0, 50));
  await en.close();
}

// ── 5b. v2.1.1: "What is an MCP?" dialog and the client filter ─────────────
{
  const p = await newPage();
  let writes = 0;
  p.on("request", (req) => {
    if (req.method() !== "GET" && req.url().startsWith(BASE) && !req.url().includes("/_vercel/")) writes++;
  });
  await open(p, "/es/mcps");
  await p.focus(".mcx-open");
  await p.keyboard.press("Enter");
  await sleep(500);
  ok("explainer", "the what-is-mcp dialog opens from the keyboard", await p.$eval(".mcx-dialog", (d) => d.open));
  ok("a11y", "focus moves inside the dialog", await p.evaluate(() => Boolean(document.activeElement?.closest(".mcx-dialog"))));
  const before = (await text(p, ".mcx-step-title")) ?? "";
  await clickText(p, ".mcx-controls button", "Siguiente");
  await sleep(300);
  const after = (await text(p, ".mcx-step-title")) ?? "";
  ok("explainer", "Next shows the following step", before !== after && after.length > 0, `${before} → ${after}`);
  await p.keyboard.press("Escape");
  await sleep(300);
  ok("a11y", "Escape closes it and focus returns to the button", !(await p.$eval(".mcx-dialog", (d) => d.open)) && (await activeMatches(p, ".mcx-open")));

  const total = (await text(p, ".mcp-count")) ?? "";
  const selects = await p.$$("select.mcp-select");
  await selects[2].select("chatgpt");
  await sleep(300);
  const remote = await p.$$eval(".mcp-directory .mcp-card .mcp-chip[data-kind=transport]", (els) => els.map((e) => (e.textContent ?? "").trim()));
  ok("filter", "ChatGPT lists only remote servers", remote.length > 0 && remote.every((t) => t === "HTTP"), `${remote.length} cards`);
  ok("filter", "each card says how sure the directory is for that client", (await count(p, ".mcp-card .mcp-compat")) === remote.length && (await count(p, ".mcp-compat-legend .mcp-compat")) === 3);
  ok("filter", "the choice is in the URL", (await p.evaluate(() => window.location.search)).includes("client=chatgpt"));
  await selects[2].select("");
  await sleep(300);
  ok("filter", "clearing the client brings every server back", ((await text(p, ".mcp-count")) ?? "") === total && (await count(p, ".mcp-compat-legend")) === 0, total);
  ok("explainer", "the dialog and the filter send nothing to the server", writes === 0, `${writes} requests`);

  await open(p, "/es/mcps/microsoft-learn");
  const tabs = await p.$$eval(".mcp-tab", (els) => els.map((e) => (e.textContent ?? "").trim()));
  ok("detail", "a remote server has a tab for Gemini CLI and ChatGPT", tabs.includes("Gemini CLI") && tabs.includes("ChatGPT"), tabs.join(", "));
  await open(p, "/es/mcps/git");
  const local = await p.$$eval(".mcp-tab", (els) => els.map((e) => (e.textContent ?? "").trim()));
  ok("detail", "a local server has no ChatGPT tab", local.includes("Gemini CLI") && !local.includes("ChatGPT"), local.join(", "));
  await p.close();
}

// ── 6. mobile (375) ───────────────────────────────────────────────────────
{
  const p = await newPage({ w: 375, h: 812 });
  for (const path of ["/es/mcps", "/es/mcps/promptea", "/es/mcps/submit", "/en/mcps", "/en/mcps/new"]) {
    await open(p, path);
    ok("mobile", `${path} has no sideways scroll`, await noOverflow(p));
  }
  await open(p, "/es/mcps/new");
  await p.$eval('.lab-tile[data-kind="search"]', (e) => e.click());
  await sleep(300);
  ok("mobile", "a tapped block lands on the canvas", (await cards(p)).length === 1);
  await openIdea(p);
  await clickText(p, "button", COPY.es.example);
  await waitFor(async () => (await cards(p)).length === 3);
  await p.$eval(".lab-card .lab-edit", (e) => e.click());
  await sleep(300);
  ok("mobile", "the lab with blocks and an open editor has no sideways scroll", await noOverflow(p));
  await labTab(p, "Código");
  ok("mobile", "the Code tab has no sideways scroll", await noOverflow(p));
  const small = await p.$$eval("main button, main a.btn, main [role=tab]", (els) =>
    els
      .filter((e) => e.offsetParent !== null)
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.height > 0 && r.height < 32).length,
  );
  ok("mobile", "creator buttons are at least 32 px tall", small === 0, `${small} smaller`);
  await p.close();
}

// ── 7. screenshots ────────────────────────────────────────────────────────
if (args.shots) {
  await mkdir(args.shots, { recursive: true });
  const slug = approvedSlug;
  for (const lang of ["en", "es"]) {
    for (const [w, h] of [
      [1440, 900],
      [375, 812],
    ]) {
      const p = await newPage({ w, h });
      const shot = async (name, full = false) => p.screenshot({ path: join(args.shots, `${lang}-${w}-${name}.jpg`), type: "jpeg", quality: 78, fullPage: full });
      await open(p, `/${lang}/mcps`);
      await shot("directory");
      await p.evaluate(() => document.querySelector("#community")?.scrollIntoView({ block: "start", behavior: "instant" }));
      await sleep(200);
      await shot("community");
      await open(p, `/${lang}/mcps?q=zz-no-match-zz`);
      await p.evaluate(() => document.querySelector(".mcp-results-head")?.scrollIntoView({ block: "start" }));
      await sleep(200);
      await shot("directory-empty");
      await open(p, `/${lang}/mcps/promptea`);
      await shot("detail");
      if (slug && lang === "es") {
        await open(p, `/${lang}/mcps/${slug}`);
        await shot("detail-community");
      }
      await open(p, `/${lang}/mcps/submit`);
      await p.click('form.mcp-form button[type="submit"]');
      await sleep(400);
      await p.evaluate(() => window.scrollTo(0, 0));
      await sleep(150);
      await shot("submit-errors");
      await open(p, `/${lang}/mcps/new`);
      await shot("lab-1-empty");
      await openIdea(p);
      await clickText(p, "button", COPY[lang].example);
      await waitFor(async () => (await cards(p)).length === 2);
      await p.$eval(".lab-card .lab-edit", (e) => e.click());
      await sleep(300);
      await p.evaluate(() => window.scrollTo(0, 0));
      await sleep(150);
      await shot("lab-2-blocks", true);
      await labTab(p, lang === "es" ? "Código" : "Code");
      await p.evaluate(() => document.querySelector("#lab-preview")?.scrollIntoView({ block: "start" }));
      await sleep(200);
      await shot("lab-3-code");
      await p.close();
    }
  }
  console.log(`screenshots → ${args.shots}`);
}

await browser.close();
stopServer();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (args.json) await writeFile(args.json, JSON.stringify({ base: BASE, at: new Date().toISOString(), results }, null, 2));
process.exit(failed.length ? 1 : 0);
