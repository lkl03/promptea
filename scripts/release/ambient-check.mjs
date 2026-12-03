#!/usr/bin/env node
// scripts/release/ambient-check.mjs
//
// v1.8.1 — is the ambient background visibly moving, and is it cheap?
// v2.0.0: Pure Glass is the only theme (forced, dark). Its ambient layer is two
// canvases — the grey mesh (.pg-backdrop) and the bubbles (.pg-bubbles) — so
// motion is measured as pixel change on a sampled grid of each canvas instead
// of CSS blob positions. With a real Chrome it measures over a few seconds:
//   - the share of sampled canvas pixels that changed (mesh and bubbles) —
//     "perceptible" means at least MIN_CHANGED_PCT of the samples changed;
//   - frames per second (requestAnimationFrame), long tasks, layout and
//     style-recalculation counts, main-thread task time (CDP Performance
//     metrics) and layout shift — the animation must cost no layout work;
//   - that prefers-reduced-motion freezes both canvases.
// It also saves two screenshots taken --gap ms apart (default 4000).
//
//   node scripts/release/ambient-check.mjs --base=http://localhost:3182 [--out=dir] [--gap=4000] [--route=/en]

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const BASE = (args.base ?? "http://localhost:3182").replace(/\/+$/, "");
const GAP = Number(args.gap ?? 4000);
// v2.0.0: --route=/en/about measures another page (default: the home). Git Bash: prefix MSYS_NO_PATHCONV=1.
const ROUTE = args.route ?? "/en";
const OUT = args.out ?? null;
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const MIN_CHANGED_PCT = 1; // % of the sampled canvas pixels that changed in GAP ms
const W = 1440;
const H = 900;

const CASES = [
  { theme: "pureglass", scheme: "dark", expectMotion: true },
  { theme: "pureglass", scheme: "dark", reduce: true, expectMotion: false },
];

// A 48 × 30 grid of RGBA samples per ambient canvas (copied through a small canvas,
// so the page's own contexts are never read back or touched).
const read = () =>
  [".pg-backdrop", ".pg-bubbles"].map((sel) => {
    const c = document.querySelector(sel);
    if (!c || !c.width || !c.height || getComputedStyle(c).display === "none") return { sel, samples: null };
    const probe = document.createElement("canvas");
    probe.width = 48;
    probe.height = 30;
    const ctx = probe.getContext("2d");
    ctx.drawImage(c, 0, 0, probe.width, probe.height);
    return { sel, samples: Array.from(ctx.getImageData(0, 0, probe.width, probe.height).data) };
  });

if (OUT) await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const findings = [];

for (const c of CASES) {
  const label = `${c.theme}/${c.scheme}${c.reduce ? " (reduced motion)" : ""}`;
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([
    { name: "prefers-color-scheme", value: c.scheme },
    { name: "prefers-reduced-motion", value: c.reduce ? "reduce" : "no-preference" },
  ]);
  await page.evaluateOnNewDocument((t) => {
    try {
      localStorage.setItem("theme", t);
      // Keep the newsletter card out of the measurement window.
      localStorage.setItem("promptea:newsletter-nudges", JSON.stringify({ subscribed: true }));
    } catch {}
    window.__cls = 0;
    window.__long = 0;
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => {
        window.__long += l.getEntries().length;
      }).observe({ type: "longtask" });
    } catch {}
  }, c.theme);
  // v1.8.7: the X feed is server-rendered markup now (no third-party widget to keep
  // out of the measuring window, as v1.8.3–v1.8.6 had to).
  const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(BASE);
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    // Read-only against anything that is not local: no telemetry or other writes leave the browser.
    return LOCAL || r.method() === "GET" ? r.continue() : r.abort();
  });
  await page.goto(`${BASE}${ROUTE}`, { waitUntil: "networkidle2", timeout: 60_000 });
  await new Promise((r) => setTimeout(r, 1500)); // let hydration settle
  const cdp = await page.createCDPSession();
  await cdp.send("Performance.enable");
  const metrics = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));

  const before = await page.evaluate(read);
  const m0 = await metrics();
  await page.evaluate(() => {
    window.__frames = 0;
    window.__cls = 0;
    window.__long = 0;
    const tick = () => {
      window.__frames++;
      window.__raf = requestAnimationFrame(tick);
    };
    window.__raf = requestAnimationFrame(tick);
  });
  if (OUT) await page.screenshot({ path: join(OUT, `ambient__${c.theme}-${c.scheme}${c.reduce ? "-reduced" : ""}__t0.jpg`), type: "jpeg", quality: 70 });
  await new Promise((r) => setTimeout(r, GAP));
  if (OUT) await page.screenshot({ path: join(OUT, `ambient__${c.theme}-${c.scheme}${c.reduce ? "-reduced" : ""}__t1.jpg`), type: "jpeg", quality: 70 });
  const after = await page.evaluate(read);
  const m1 = await metrics();
  const runtime = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf);
    return { frames: window.__frames, cls: window.__cls, long: window.__long };
  });

  const changes = before.map((b, i) => {
    const a = after[i];
    if (!b.samples || !a.samples) return { sel: b.sel, pct: null };
    let changed = 0;
    for (let k = 0; k < b.samples.length; k += 4) {
      const d = Math.abs(a.samples[k] - b.samples[k]) + Math.abs(a.samples[k + 1] - b.samples[k + 1]) + Math.abs(a.samples[k + 2] - b.samples[k + 2]) + Math.abs(a.samples[k + 3] - b.samples[k + 3]);
      if (d > 2) changed++;
    }
    return { sel: b.sel, pct: (changed / (b.samples.length / 4)) * 100 };
  });
  const missing = changes.filter((c) => c.pct === null).map((c) => c.sel);
  const maxPct = Math.max(0, ...changes.map((c) => c.pct ?? 0));
  const fps = runtime.frames / (GAP / 1000);
  const layouts = m1.LayoutCount - m0.LayoutCount;
  const recalcs = m1.RecalcStyleCount - m0.RecalcStyleCount;
  const taskMs = Math.round((m1.TaskDuration - m0.TaskDuration) * 1000);

  console.log(
    `${label}: changed pixels in ${GAP} ms: ${changes.map((c) => `${c.sel} ${c.pct === null ? "missing" : c.pct.toFixed(1) + "%"}`).join(", ")}` +
      ` | fps=${fps.toFixed(0)} longtasks=${runtime.long} layouts=${layouts} recalcs=${recalcs} main-thread=${taskMs} ms cls=${runtime.cls.toFixed(4)}`
  );

  if (missing.length) findings.push(`${label}: ambient canvas missing or not drawn: ${missing.join(", ")}`);
  if (c.expectMotion && maxPct < MIN_CHANGED_PCT) findings.push(`${label}: background barely moves (${maxPct.toFixed(2)}% of the samples changed in ${GAP} ms)`);
  if (!c.expectMotion && maxPct > 0) findings.push(`${label}: background should be static but ${maxPct.toFixed(1)}% of the samples changed`);
  if (runtime.cls > 0.001) findings.push(`${label}: layout shift ${runtime.cls.toFixed(4)} while idle`);
  if (layouts > 2) findings.push(`${label}: ${layouts} layouts while idle (the animation must not trigger layout)`);
  if (runtime.long > 0) findings.push(`${label}: ${runtime.long} long task(s) while idle`);
  // Headless Chrome is throttled to the display rate; anything well under it means dropped frames.
  if (fps < 45) findings.push(`${label}: ${fps.toFixed(0)} fps while idle`);
  await page.close();
}
await browser.close();
if (findings.length) {
  console.log(`\n${findings.length} finding(s):`);
  for (const f of findings) console.log(" - " + f);
  process.exit(1);
}
console.log("\nno findings");
