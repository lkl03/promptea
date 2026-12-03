#!/usr/bin/env node
// scripts/release/agent-ready-report.mjs — v1.9.1. The executive report, end to end, in a real Chrome.
//
//   node scripts/release/agent-ready-report.mjs --base=http://localhost:3050 --out=docs/release/v1.9.1/report
//        [--site=wikipedia.org] [--langs=es,en,pt,zh]
//
// Runs ONE scan against a LOCAL server, opens the report of that audit in each
// language, and for each one: waits for the summary, checks the sheet (the
// score, the summary, the plan, the 21 checks, who wrote the summary), checks
// what the print rules leave on paper (no site bar, no footer, no toolbar; ink
// on white even under the dark Pure Glass theme), and saves the PDF the browser would save plus
// a screenshot. Exit code 1 when a check fails. Local servers only.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const a = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = (a.base ?? "http://localhost:3050").replace(/\/$/, "");
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) {
  console.error("agent-ready-report: local servers only (a scan writes a session).");
  process.exit(2);
}
const OUT = a.out ?? "docs/release/v1.9.1/report";
const SITE = a.site ?? "wikipedia.org";
const LANGS = (a.langs ?? "es,en,pt,zh").split(",");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0;
let passed = 0;
const record = (name, ok, detail = "") => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
};

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });

async function open(path, theme = "pureglass") {
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
  await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 });
  return page;
}

// One scan.
let sessionId = null;
let score = null;
{
  const page = await open(`/${LANGS[0]}/agent-ready`);
  const input = await page.waitForSelector(".ar-stage input", { timeout: 15000 });
  await input.type(SITE);
  await page.keyboard.press("Enter");
  await page.waitForSelector("#ar-score[data-level]", { timeout: 90000 });
  await sleep(1800);
  sessionId = new URL(page.url()).searchParams.get("s");
  score = await page.evaluate(() => document.querySelector("#ar-score .ar-ring-number")?.textContent);
  const cta = await page.evaluate(() => [...document.querySelectorAll("#ar-score button")].some((b) => b.classList.contains("btn-primary")));
  record("the result offers the report as its main action", cta);
  await page.close();
}
record("the audit was saved", Boolean(sessionId));

if (sessionId) {
  for (const lang of LANGS) {
    // v2.0.0: Pure Glass (dark, the only theme) for all of them: the paper must still be ink on white.
    const theme = "pureglass";
    const page = await open(`/${lang}/agent-ready/report?s=${sessionId}`, theme);
    await page.waitForSelector(".ar-report[aria-busy=false]", { timeout: 60000 });
    await sleep(500);
    const sheet = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const text = q(".ar-report")?.innerText ?? "";
      return {
        number: q(".ar-report .ar-ring-number")?.textContent,
        headline: q(".ar-report-headline")?.textContent ?? "",
        blocks: document.querySelectorAll(".ar-report-block").length,
        segments: document.querySelectorAll(".ar-report .ar-ring-seg[data-status]").length,
        checkRows: [...document.querySelectorAll(".ar-report-table")].pop()?.querySelectorAll("tbody tr").length,
        source: q(".ar-report-foot")?.textContent ?? "",
        unfilled: /\{\w+\}|undefined|NaN/.test(text),
        saveEnabled: !q(".ar-report-bar button")?.disabled,
        robots: q('meta[name="robots"]')?.getAttribute("content"),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    record(`${lang}: the sheet shows the audit's score (${score})`, sheet.number === score, `sheet says ${sheet.number}`);
    record(`${lang}: summary, plan and the 21 checks are on the sheet`, sheet.headline.length > 5 && sheet.blocks >= 6 && sheet.segments === 21 && sheet.checkRows === 21, JSON.stringify(sheet));
    record(`${lang}: the sheet says who wrote the summary, and nothing is left unfilled`, sheet.source.length > 20 && !sheet.unfilled, sheet.source.slice(0, 80));
    record(`${lang}: "Save as PDF" is enabled, the page is noindex and does not overflow`, sheet.saveEnabled && /noindex/.test(sheet.robots ?? "") && sheet.overflow <= 0, JSON.stringify({ robots: sheet.robots, overflow: sheet.overflow }));
    await page.screenshot({ path: join(OUT, `report-${lang}-${theme}.webp`), fullPage: true });

    await page.emulateMediaType("print");
    // The body's colour is transitioned (200 ms): measure it once it has settled.
    await sleep(600);
    const paper = await page.evaluate(() => {
      const shown = (el) => el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().height > 0;
      const report = document.querySelector(".ar-report");
      const cs = getComputedStyle(report);
      return {
        bar: shown(document.querySelector(".ar-report-bar")),
        outside: [...document.body.children].filter((el) => el.tagName !== "MAIN" && el.tagName !== "SCRIPT" && shown(el)).map((el) => el.tagName.toLowerCase()),
        background: cs.backgroundColor,
        color: cs.color,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
      };
    });
    record(`${lang} (${theme}): only the sheet prints, as ink on white`, !paper.bar && paper.outside.length === 0 && paper.background === "rgb(255, 255, 255)" && paper.color === "rgb(17, 17, 17)" && paper.bodyBackground === "rgb(255, 255, 255)", JSON.stringify(paper));
    // What the paper looks like, as an image (A4 at 96 dpi is 794 px wide).
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
    await sleep(300);
    await page.screenshot({ path: join(OUT, `report-${lang}-paper.webp`), fullPage: true });
    await page.pdf({ path: join(OUT, `report-${lang}.pdf`), format: "A4", printBackground: true, preferCSSPageSize: true });
    await page.close();
  }

  // An audit that is gone.
  const gone = await open(`/${LANGS[0]}/agent-ready/report?s=AAAAAAAAAAAAAAAAAAAAAA`);
  await sleep(1500);
  record("an unknown audit says so and offers the way back", await gone.evaluate(() => Boolean(document.querySelector("[role=alert]")) && Boolean(document.querySelector("main a.btn"))));
  await gone.close();
}

await browser.close();
console.log(`\nagent-ready-report: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
