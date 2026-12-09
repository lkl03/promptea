#!/usr/bin/env node
// scripts/release/scroll-end.mjs — v1.9.1. Does the page end where the footer ends?
//
//   node scripts/release/scroll-end.mjs --base=http://localhost:3000
//        [--routes=/en,/es/agent-ready] [--themes=pureglass] [--widths=375,768,1280,1920]
//        [--wait=2500] [--verbose]
//   (Git Bash on Windows rewrites arguments that start with "/": prefix the
//    command with MSYS_NO_PATHCONV=1 when passing --routes.)
//
// For every route × theme × width it loads the page as a first-time visitor,
// scrolls to the very bottom (so lazy content and the newsletter prompts are in
// place) and compares the height of the document with the bottom edge of the
// site footer. Anything scrollable below the footer is a failure: the script
// prints the elements that stretch the document and exits with code 1.
import puppeteer from "puppeteer-core";

const a = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = (a.base ?? "http://localhost:3000").replace(/\/$/, "");
const list = (v, d) => (v ? String(v).split(",").map((s) => s.trim()).filter(Boolean) : d);
const ROUTES = list(a.routes, [
  "/en", "/es", "/pt", "/zh",
  "/en/analyzer", "/en/best-ai", "/en/flow", "/en/agent-ready", "/en/benchmarks",
  "/en/blog", "/en/how-it-works", "/en/prompts", "/en/guides", "/en/models",
  "/en/glossary", "/en/library", "/en/about", "/en/methodology", "/en/changelog", "/en/privacy",
]);
// v2.0.0: Pure Glass is the only theme (forced, dark); aqua/metro/glass are retired.
const THEMES = list(a.themes, ["pureglass"]);
const WIDTHS = list(a.widths, ["375", "768", "1280", "1920"]).map(Number);
const WAIT = Number(a.wait ?? 2500);
const TOLERANCE = 1; // px: sub-pixel rounding only

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
let failures = 0;
let checked = 0;

for (const route of ROUTES) {
  for (const theme of THEMES) {
    for (const w of WIDTHS) {
      const page = await browser.newPage();
      const mobile = w < 600;
      await page.setViewport({ width: w, height: mobile ? 812 : 900, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
      await page.evaluateOnNewDocument((t) => { try { localStorage.setItem("theme", t); } catch {} }, theme);
      let result;
      try {
        await page.goto(BASE + route, { waitUntil: "networkidle2", timeout: 60000 });
        // Walk down the page so anything revealed on scroll is laid out, then settle at the end.
        await page.evaluate(async () => {
          const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
          for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, document.documentElement.scrollHeight);
        });
        await sleep(WAIT);
        result = await page.evaluate((tolerance) => {
          const doc = document.documentElement;
          const footers = [...document.querySelectorAll("body footer")].filter((f) => !f.closest("article, section, aside, dialog"));
          const footer = footers[footers.length - 1] ?? null;
          if (!footer) return { error: "no <footer> found" };
          const abs = (el) => el.getBoundingClientRect().bottom + window.scrollY;
          const footerBottom = abs(footer);
          const docHeight = Math.max(doc.scrollHeight, document.body.scrollHeight);
          // A page shorter than the viewport cannot scroll: the gap under its footer is
          // just the rest of the screen (body has min-height: 100dvh), not extra scroll.
          const scrollable = docHeight > window.innerHeight + tolerance;
          const excess = scrollable ? Math.round((docHeight - footerBottom) * 10) / 10 : 0;
          const culprits = [];
          if (excess > tolerance) {
            const fixedOrInside = (el) => {
              for (let n = el; n && n !== document.body; n = n.parentElement) {
                const cs = getComputedStyle(n);
                if (cs.position === "fixed") return true;
              }
              return false;
            };
            // Content inside a scroll box that ends above the footer does not stretch the page,
            // unless it escapes the box: an absolutely positioned node whose containing block
            // is outside the box is not clipped by it (the v1.9.1 bug: .sr-only in the X feed).
            const clipped = (el) => {
              for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
                if (!/(auto|scroll|hidden|clip)/.test(getComputedStyle(box).overflowY)) continue;
                if (box.getBoundingClientRect().bottom + window.scrollY > footerBottom + tolerance) continue;
                let escapes = false;
                for (let k = el; k && k !== box; k = k.parentElement) {
                  if (getComputedStyle(k).position !== "absolute") continue;
                  const cb = k.offsetParent;
                  if (!cb || !(cb === box || box.contains(cb))) escapes = true;
                }
                if (!escapes) return true;
              }
              return false;
            };
            for (const el of document.querySelectorAll("body *")) {
              if (footer.contains(el)) continue;
              const r = el.getBoundingClientRect();
              if (r.width === 0 && r.height === 0) continue;
              const bottom = r.bottom + window.scrollY;
              if (bottom <= footerBottom + tolerance) continue;
              if (fixedOrInside(el)) continue;
              if (clipped(el)) continue;
              // Keep the deepest offenders only.
              if ([...el.children].some((c) => c.getBoundingClientRect().bottom + window.scrollY > footerBottom + tolerance)) continue;
              const cs = getComputedStyle(el);
              culprits.push({
                over: bottom - footerBottom,
                text:
                  `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${String(el.className?.baseVal ?? el.className).slice(0, 80)} ` +
                  `pos=${cs.position} bottom=+${Math.round(bottom - footerBottom)}px h=${Math.round(r.height)}`,
              });
            }
            // The ones that reach furthest down are the ones that set the document's height.
            culprits.sort((x, y) => y.over - x.over);
          }
          const bodyCs = getComputedStyle(document.body);
          return {
            excess,
            docHeight,
            footerBottom: Math.round(footerBottom),
            bodyBottom: Math.round(abs(document.body)),
            bodyMinHeight: bodyCs.minHeight,
            viewport: window.innerHeight,
            culprits: culprits.slice(0, 8).map((c) => c.text),
          };
        }, TOLERANCE);
      } catch (e) {
        result = { error: String(e?.message ?? e) };
      }
      await page.close();
      checked += 1;
      const tag = `${route} · ${theme} · ${w}px`;
      if (result.error) {
        failures += 1;
        console.log(`FAIL ${tag} — ${result.error}`);
      } else if (result.excess > TOLERANCE) {
        failures += 1;
        console.log(`FAIL ${tag} — ${result.excess}px below the footer (document ${result.docHeight}, footer ends at ${result.footerBottom}, body ends at ${result.bodyBottom})`);
        for (const c of result.culprits) console.log(`       ${c}`);
      } else if (a.verbose !== undefined) {
        console.log(`ok   ${tag} — document ${result.docHeight}, footer ends at ${result.footerBottom}`);
      }
    }
  }
}

await browser.close();
console.log(`\nscroll-end: ${checked - failures}/${checked} pages end at the footer${failures ? ` — ${failures} FAILED` : ""}`);
process.exit(failures ? 1 : 0);
