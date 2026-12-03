#!/usr/bin/env node
// scripts/release/agent-ready-shots.mjs — v1.9.1. Before/after evidence of /[lang]/agent-ready.
//
//   node scripts/release/agent-ready-shots.mjs --base=http://localhost:3050 --out=docs/release/v1.9.1/shots/agent-ready/before
//        [--site=promptea.me] [--lang=es] [--themes=pureglass] [--widths=1280,375] [--reduce]
//
// Runs ONE real scan per theme × width against a LOCAL server (development mode
// without Firestore credentials keeps the session in memory) and saves the three
// states of the section: the canvas, the scan in progress and the full result.
// It refuses to run against anything that is not localhost: a scan writes a session.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const a = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = (a.base ?? "http://localhost:3050").replace(/\/$/, "");
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) {
  console.error("agent-ready-shots: local servers only (a scan writes a session).");
  process.exit(2);
}
const OUT = a.out ?? "docs/release/v1.9.1/shots/agent-ready/after";
const SITE = a.site ?? "promptea.me";
const LANG = a.lang ?? "es";
// v2.0.0: Pure Glass is the only theme (forced, dark); aqua/metro/glass are retired.
const THEMES = (a.themes ?? "pureglass").split(",");
const WIDTHS = (a.widths ?? "1280,375").split(",").map(Number);
// The scan route turns automation user agents away; this is a review tool on localhost.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });

for (const theme of THEMES) {
  for (const w of WIDTHS) {
    const page = await browser.newPage();
    const mobile = w < 600;
    await page.setUserAgent(UA);
    await page.setViewport({ width: w, height: mobile ? 812 : 900, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }, ...(a.reduce !== undefined ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [])]);
    await page.evaluateOnNewDocument((t) => {
      try {
        localStorage.setItem("theme", t);
      } catch {}
    }, theme);
    const name = (state) => join(OUT, `${state}-${theme}-${w}.webp`);
    try {
      await page.goto(`${BASE}/${LANG}/agent-ready`, { waitUntil: "networkidle2", timeout: 60000 });
      await sleep(900);
      await page.screenshot({ path: name("1-canvas"), fullPage: true });

      const input = await page.waitForSelector(".ar-stage input[type=text], .ar-stage input[type=url]", { timeout: 15000 });
      await input.click({ clickCount: 3 });
      await input.type(SITE);
      await page.keyboard.press("Enter");
      await page.waitForSelector(".ar-stage [aria-busy=true]", { timeout: 15000 });
      await sleep(1400);
      await page.screenshot({ path: name("2-scanning"), fullPage: true });

      await page.waitForFunction(() => new URL(location.href).searchParams.has("s") || document.querySelector(".ar-stage [data-level]"), { timeout: 90000 });
      await sleep(2600);
      await page.screenshot({ path: name("3-result-fold") });
      // Walk the result once so what appears on first sight (the lens, the live frame) is in place.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 350));
        }
        window.scrollTo(0, 0);
      });
      await sleep(2500);
      await page.screenshot({ path: name("3-result"), fullPage: true });
      const readers = await page.$("#ar-readers, .ar-split");
      if (readers) {
        await readers.evaluate((el) => el.scrollIntoView({ block: "center" }));
        await sleep(900);
        await page.screenshot({ path: name("4-readers") });
      }
      for (const [n, sel] of [["5-findings", "#ar-findings"], ["6-agent", "#ar-agent"]]) {
        const el = await page.$(sel);
        if (!el) continue;
        await el.evaluate((node) => node.scrollIntoView({ block: "start" }));
        await sleep(700);
        await page.screenshot({ path: name(n) });
      }
      console.log(`ok   ${theme} ${w}`);
    } catch (e) {
      console.log(`FAIL ${theme} ${w} — ${String(e?.message ?? e)}`);
    }
    await page.close();
  }
}
await browser.close();
