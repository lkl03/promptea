// Renders the v2 wordmark (light ink) and the mint mascot as transparent PNGs
// for the share images, straight from the live components.
import puppeteer from "puppeteer-core";
// Run with the dev server on :3050:  node scripts/brand/build-og-assets.mjs
// Then crop both PNGs to their content (the route sizes assume 1400x264 and 493x378).
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 6 });
await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await p.goto("http://localhost:3050/es", { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 1500));
await p.addStyleTag({
  content:
    "html,body{background:transparent!important}body>*{visibility:hidden!important}.og-keep,.og-keep *{visibility:visible!important}*{animation:none!important;transition:none!important}.pg-backdrop,.pg-bubbles,.pg-motif,.cur{display:none!important}",
});
const info = await p.evaluate(() => {
  const logos = Array.from(document.querySelectorAll("main .brand-mascot"));
  const m = logos[0];
  const root = m ? m.parentElement : null;
  if (!root) return null;
  root.classList.add("og-keep");
  let n = root;
  while (n && n !== document.body) {
    n.style.setProperty("visibility", "visible", "important");
    n.style.setProperty("background", "transparent", "important");
    n.style.setProperty("box-shadow", "none", "important");
    n = n.parentElement;
  }
  const kids = Array.from(root.children).map((c) => c.className && c.className.baseVal !== undefined ? c.className.baseVal : String(c.className));
  root.children[0].setAttribute("data-og", "word");
  m.setAttribute("data-og", "mascot");
  return kids;
});
console.log("children:", JSON.stringify(info));
const word = await p.$('[data-og="word"]');
const masc = await p.$('[data-og="mascot"]');
await word.screenshot({ path: "public/brand/wordmark-og.png", omitBackground: true });
await masc.screenshot({ path: "public/brand/mascot-og.png", omitBackground: true });
await b.close();
