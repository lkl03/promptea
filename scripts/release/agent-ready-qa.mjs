#!/usr/bin/env node
// scripts/release/agent-ready-qa.mjs — v1.9.1. The non-negotiables of /[lang]/agent-ready, checked in a real Chrome.
//
//   node scripts/release/agent-ready-qa.mjs --base=http://localhost:3050 [--site=wikipedia.org] [--lang=es]
//
// Runs ONE real scan against a LOCAL server (development mode without Firestore
// credentials keeps the session in memory), then reopens that saved audit in
// every theme × width. It fails (exit 1) when:
//   - the scan → result transition, or opening a saved audit, shifts layout (CLS > 0.01);
//   - the page overflows horizontally at 375, 768, 1280 or 1920 px, in any theme;
//   - something that must work from the keyboard does not: the ring (arrows, Enter →
//     the finding's card), the lens (arrow keys, Home / End, the three presets), a
//     card's "add to plan" and its details;
//   - under prefers-reduced-motion an animation still runs in the stage, or a state is
//     not shown at once (the score, the lens at its resting position).
// Local servers only: a scan writes a session.
import puppeteer from "puppeteer-core";

const a = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = (a.base ?? "http://localhost:3050").replace(/\/$/, "");
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) {
  console.error("agent-ready-qa: local servers only (a scan writes a session).");
  process.exit(2);
}
const SITE = a.site ?? "wikipedia.org";
const LANG = a.lang ?? "es";
// v2.0.0: Pure Glass is the only theme (forced, dark); aqua/metro/glass are retired.
const THEMES = ["pureglass"];
const WIDTHS = [375, 768, 1280, 1920];
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0;
let passed = 0;
const record = (name, ok, detail = "") => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
};

/** Layout shifts not caused by input, summed, from the moment this is installed. */
const CLS_SCRIPT = () => {
  window.__cls = 0;
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__cls += e.value;
      window.__shifts.push({ value: Math.round(e.value * 10000) / 10000, nodes: (e.sources ?? []).map((s) => (s.node?.className ? String(s.node.className).slice(0, 50) : s.node?.nodeName)).slice(0, 3) });
    }
  }).observe({ type: "layout-shift", buffered: true });
};

async function open(browser, { theme, width, reduce = false, path }) {
  const page = await browser.newPage();
  const mobile = width < 600;
  await page.setUserAgent(UA);
  await page.setViewport({ width, height: mobile ? 812 : 900, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.emulateMediaFeatures([
    { name: "prefers-color-scheme", value: "dark" },
    { name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" },
  ]);
  await page.evaluateOnNewDocument((t) => {
    try {
      localStorage.setItem("theme", t);
      // The newsletter prompts are not what is under test, and they cover the stage on a phone.
      localStorage.setItem("promptea:newsletter:dismissed", String(Date.now()));
    } catch {}
  }, theme);
  await page.evaluateOnNewDocument(CLS_SCRIPT);
  await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 });
  return page;
}

const walk = (page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });

// ── 1. One scan: the canvas, the scan, the result. CLS across the whole journey. ──
let sessionId = null;
{
  const page = await open(browser, { theme: "pureglass", width: 1280, path: `/${LANG}/agent-ready` });
  await sleep(600);
  const input = await page.waitForSelector(".ar-stage input", { timeout: 15000 });
  await input.type(SITE);
  await page.keyboard.press("Enter");
  // Input excludes shifts for 500 ms; everything after that is the page's own doing.
  await page.waitForSelector("#ar-score[aria-busy=true]", { timeout: 15000 });
  const ringDuringScan = await page.$("#ar-score .ar-ring");
  await page.waitForSelector("#ar-score[data-level]", { timeout: 90000 });
  const sameRing = await page.evaluate((el) => el === document.querySelector("#ar-score .ar-ring"), ringDuringScan);
  record("the ring that fills during the scan is the one that shows the score (not remounted)", sameRing);
  await sleep(3000);
  const cls = await page.evaluate(() => ({ cls: window.__cls, shifts: window.__shifts }));
  record("canvas → scan → result shifts no layout (CLS ≤ 0.01)", cls.cls <= 0.01, `CLS ${cls.cls.toFixed(4)} ${JSON.stringify(cls.shifts.slice(0, 4))}`);
  sessionId = new URL(page.url()).searchParams.get("s");
  record("the audit was saved and is addressable (?s=)", Boolean(sessionId));
  await page.close();
}

if (sessionId) {
  const path = `/${LANG}/agent-ready?s=${sessionId}`;

  // ── 2. Every theme × width: no overflow, no shift when a saved audit opens. ──
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const page = await open(browser, { theme, width, path });
      await page.waitForSelector("#ar-score[data-level]", { timeout: 30000 });
      await sleep(1200);
      await walk(page);
      await sleep(900);
      const m = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [];
        for (const el of document.querySelectorAll(".ar-stage *")) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.right <= vw + 1) continue;
          let clipped = false;
          for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
            if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(n).overflowX)) clipped = true;
          }
          if (!clipped) wide.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).slice(0, 40)} right=${Math.round(r.right)}`);
        }
        return { overflow: document.documentElement.scrollWidth - vw, wide: wide.slice(0, 4), cls: window.__cls, shifts: window.__shifts.slice(0, 3) };
      });
      record(`${theme} ${width}px: no horizontal overflow`, m.overflow <= 0 && m.wide.length === 0, `overflow ${m.overflow}px ${m.wide.join(" | ")}`);
      record(`${theme} ${width}px: opening a saved audit shifts no layout (CLS ≤ 0.01)`, m.cls <= 0.01, `CLS ${m.cls.toFixed(4)} ${JSON.stringify(m.shifts)}`);
      await page.close();
    }
  }

  // ── 3. Keyboard. ──
  {
    const page = await open(browser, { theme: "pureglass", width: 1280, path });
    await page.waitForSelector("#ar-score[data-level]", { timeout: 30000 });
    await sleep(1500);

    // The ring: one tab stop, arrows move, Enter on an open check goes to its card.
    const ring = await page.evaluate(async () => {
      const segs = [...document.querySelectorAll("#ar-score .ar-ring-seg")];
      const stops = segs.filter((s) => s.getAttribute("tabindex") === "0").length;
      const labelled = segs.every((s) => (s.getAttribute("aria-label") ?? "").length > 5);
      segs.find((s) => s.getAttribute("tabindex") === "0")?.focus();
      return { count: segs.length, stops, labelled, first: document.activeElement?.getAttribute("aria-label") };
    });
    record("ring: 21 labelled segments and one tab stop", ring.count === 21 && ring.stops === 1 && ring.labelled, JSON.stringify(ring));
    await page.keyboard.press("ArrowRight");
    const second = await page.evaluate(() => ({ label: document.activeElement?.getAttribute("aria-label"), caption: document.querySelector(".ar-hero-caption")?.textContent }));
    record("ring: the arrow keys move between segments and the caption names the check", Boolean(second.label) && second.label !== ring.first && second.caption === second.label, JSON.stringify(second));
    // Find an open check with the keyboard, then Enter.
    let target = null;
    for (let i = 0; i < 21 && !target; i += 1) {
      target = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.classList.contains("ar-ring-seg") && el.getAttribute("data-status") !== "pass" ? el.getAttribute("aria-label") : null;
      });
      if (!target) await page.keyboard.press("ArrowRight");
    }
    if (target) {
      await page.keyboard.press("Enter");
      await sleep(900);
      const card = await page.evaluate(() => {
        const el = document.activeElement;
        const li = el?.closest(".ar-card");
        return { inCard: Boolean(li), expanded: el?.getAttribute("aria-expanded"), flash: li?.getAttribute("data-flash"), detailShown: li ? !li.querySelector(".ar-card-detail")?.hidden : false };
      });
      record("ring: Enter on an open check focuses its card, opened", card.inCard && card.detailShown, JSON.stringify(card));
    } else {
      record("ring: Enter on an open check focuses its card (no open check on this site: skipped)", true);
    }

    // The lens: a slider.
    await page.evaluate(() => document.querySelector("#ar-readers")?.scrollIntoView({ block: "center" }));
    await sleep(1400);
    const lens = async () => page.evaluate(() => Number(document.querySelector(".ar-lens-handle")?.getAttribute("aria-valuenow")));
    const resting = await lens();
    record("lens: rests at the middle once seen", resting === 50, `aria-valuenow ${resting}`);
    await page.focus(".ar-lens-handle");
    await page.keyboard.press("ArrowLeft");
    const left = await lens();
    await page.keyboard.press("End");
    const end = await lens();
    await page.keyboard.press("Home");
    const home = await lens();
    record("lens: ArrowLeft, End and Home move it (role=slider)", left === 45 && end === 100 && home === 0, `${left}/${end}/${home}`);
    const presets = await page.evaluate(async () => {
      const out = [];
      for (const b of document.querySelectorAll("#ar-readers [role=group] button")) {
        b.click();
        await new Promise((r) => setTimeout(r, 60));
        out.push(Number(document.querySelector(".ar-lens-handle").getAttribute("aria-valuenow")));
      }
      return out;
    });
    record("lens: the three presets set it to 100 / 50 / 0", presets.join() === "100,50,0", presets.join());
    const agentTabbable = await page.evaluate(() => document.querySelector(".ar-lens-agent-body")?.getAttribute("tabindex"));
    record("lens: the agent's text is reachable and scrollable from the keyboard", agentTabbable === "0", `tabindex ${agentTabbable}`);

    // The board: every move has a button; details open on demand.
    const board = await page.evaluate(async () => {
      const lanes = document.querySelectorAll("#ar-findings .ar-lane");
      if (lanes.length < 2) return { skipped: true };
      const before = lanes[1].querySelectorAll(".ar-card").length;
      const first = lanes[0].querySelector(".ar-card");
      if (!first) return { skipped: true };
      const more = first.querySelector(".ar-card-more");
      const wasHidden = first.querySelector(".ar-card-detail").hidden;
      more.click();
      await new Promise((r) => setTimeout(r, 80));
      const nowShown = !first.querySelector(".ar-card-detail").hidden && more.getAttribute("aria-expanded") === "true";
      first.querySelector(".ar-card-act").click();
      await new Promise((r) => setTimeout(r, 300));
      const after = document.querySelectorAll("#ar-findings .ar-lane")[1].querySelectorAll(".ar-card").length;
      const handles = [...document.querySelectorAll("#ar-findings .ar-handle")].every((h) => (h.getAttribute("aria-label") ?? "").length > 3 && h.getAttribute("role") === "button");
      return { before, after, wasHidden, nowShown, handles };
    });
    record("board: a card's details open on demand and its button adds it to the plan", board.skipped === true || (board.wasHidden && board.nowShown && board.after === board.before + 1 && board.handles), JSON.stringify(board));
    await page.close();
  }

  // ── 4. Reduced motion: every state is there at once, and nothing in the stage is animating. ──
  {
    const page = await open(browser, { theme: "pureglass", width: 1280, reduce: true, path });
    await page.waitForSelector("#ar-score[data-level]", { timeout: 30000 });
    await sleep(400);
    const early = await page.evaluate(() => ({ number: document.querySelector(".ar-ring-number")?.textContent, running: document.getAnimations().filter((x) => x.playState === "running" && x.effect?.target?.closest?.(".ar-stage")).length }));
    await page.evaluate(() => document.querySelector("#ar-readers")?.scrollIntoView({ block: "center" }));
    await sleep(250);
    const late = await page.evaluate(() => ({
      lens: document.querySelector(".ar-lens-handle")?.getAttribute("aria-valuenow"),
      agentLeft: Math.round(document.querySelector(".ar-lens-agent").getBoundingClientRect().left - document.querySelector(".ar-lens").getBoundingClientRect().left),
      half: Math.round(document.querySelector(".ar-lens").getBoundingClientRect().width / 2),
      running: document.getAnimations().filter((x) => x.playState === "running" && x.effect?.target?.closest?.(".ar-stage")).length,
      transitions: [...document.querySelectorAll(".ar-lens-agent, .ar-ring-seg, .ar-card, .ar-bar > span")].filter((el) => parseFloat(getComputedStyle(el).transitionDuration) > 0 || getComputedStyle(el).animationName !== "none").length,
    }));
    record("reduced motion: the score is final at once", /^\d+$/.test(early.number ?? "") && Number(early.number) > 0, `number "${early.number}"`);
    record("reduced motion: the lens is at its resting position without travelling", late.lens === "50" && Math.abs(late.agentLeft - late.half) <= 2, JSON.stringify(late));
    record("reduced motion: nothing in the stage animates", early.running === 0 && late.running === 0 && late.transitions === 0, JSON.stringify({ early: early.running, late: late.running, styled: late.transitions }));
    await page.close();
  }
}

await browser.close();
console.log(`\nagent-ready-qa: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
