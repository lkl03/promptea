// lib/__tests__/customize.v200.test.ts
//
// v2.0.0 (fourth pass) — the approved palette, the colour of hover and the
// Customize panel. Guards the contracts between the pieces: the palette is one
// list mirrored in CSS, preferences are validated and applied before paint by
// a script generated from the same lists, and the fallbacks hold without
// JavaScript.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { describe, expect, test } from "vitest";

import { MASCOT_TONES, PALETTE } from "@/lib/brand/palette";
import { pickTint, TINT_SELECTOR } from "@/components/motion/HoverTint";
import { ACCENT_IDS, DEFAULT_PREFS, FONT_IDS, MOTIF_IDS, PREFS_BOOT_SCRIPT, PREFS_KEY, parsePrefs, prefsAttributes } from "@/lib/prefs";
import { LOCALES } from "@/lib/seo/site";

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");

describe("the approved palette", () => {
  test("eight colours, mint first, mirrored one to one in tokens.css", () => {
    expect(PALETTE).toHaveLength(8);
    expect(PALETTE[0]).toEqual({ id: "mint", hex: "#a6f3c0" });
    expect(new Set(PALETTE.map((c) => c.hex)).size).toBe(8);
    const tokens = read("app", "styles", "tokens.css");
    PALETTE.forEach((c, i) => expect(tokens, c.id).toContain(`--pal-${i + 1}: ${c.hex};`));
    expect(tokens).not.toMatch(/--pal-9:/);
  });

  test("the wordmark's letters and the mascot's tones read the same tokens", () => {
    const brand = read("app", "styles", "brand.css");
    for (let i = 1; i <= 8; i++) expect(brand).toContain(`.wm-g:nth-child(8n + ${i}) { --wm-c: var(--pal-${i}); }`);
    expect(MASCOT_TONES).toBe(8);
    // Every tone is a table of plain colours (fifth pass: nothing derived in the
    // browser, the small mascots could paint black), the palette colour on the face.
    expect(brand).not.toMatch(/@property|oklch\(from [a-z(]/);
    PALETTE.forEach((c, i) => expect(brand).toContain(`${i ? `.mascot[data-tone="${i}"]` : ".mascot"} { --m-spark:`));
    for (const c of PALETTE) expect(brand).toContain(`--m-face2: ${c.hex};`);
    // One clock for every mascot on the page: the logos change together.
    const logo = read("components", "brand", "LogoMotion.tsx");
    expect(logo).toMatch(/const toned = new Set<HTMLElement>\(\)/);
    expect(logo).toMatch(/joinTones\(mascots\)/);
    expect(read("components", "brand", "Mascot.tsx")).toMatch(/<stop className="m-c-face2" offset="0\.42" stopColor="#a8f4c2" \/>/);
  });
});

describe("the colour of hover", () => {
  test("a random palette colour, never the one just used", () => {
    const hexes = PALETTE.map((c) => c.hex);
    for (const last of [null, ...hexes]) {
      for (let r = 0; r < 1; r += 0.07) {
        const c = pickTint(last, () => r);
        expect(hexes).toContain(c);
        expect(c).not.toBe(last);
      }
    }
    expect(pickTint(null, () => 0.999999)).toBe(hexes[7]);
  });

  test("every hover rule falls back to the accent when no colour was written", () => {
    const accent = read("app", "styles", "accent.css");
    const hover = accent.slice(accent.indexOf("/* ── Hover:"));
    expect(hover.match(/var\(--hc, var\(--mint\)\)/g)!.length).toBeGreaterThan(20);
    // A bare var(--hc) would be invalid without JavaScript.
    expect(accent).not.toMatch(/var\(--hc\)/);
    expect(read("app", "styles", "customize.css")).not.toMatch(/var\(--hc\)/);
    expect(TINT_SELECTOR.split(",")).toEqual(expect.arrayContaining(["a", "button", ".hub-node", ".hub-child"]));
  });

  test("it is mounted once, in the layout, and steps back when the visitor fixed an accent", () => {
    expect(read("app", "[lang]", "layout.tsx").match(/<HoverTint \/>/g)).toHaveLength(1);
    const src = read("components", "motion", "HoverTint.tsx");
    expect(src).toMatch(/readPrefs\(\)\.accent !== "palette"/);
    expect(src).toMatch(/\{ passive: true \}/);
  });
});

describe("preferences", () => {
  test("anything stored becomes valid preferences", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("not json")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"bubbles":false,"font":"serif","accent":"orange"}')).toEqual({ bubbles: false, motif: "bubbles", font: "serif", accent: "orange" });
    expect(parsePrefs('{"motif":"ripples"}').motif).toBe("ripples");
    expect(parsePrefs('{"motif":"confetti"}').motif).toBe("bubbles");
    expect(parsePrefs({ bubbles: "no", font: "comic", accent: "#fff" })).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('"<script>"')).toEqual(DEFAULT_PREFS);
  });

  test("the defaults write no attribute", () => {
    expect(prefsAttributes(DEFAULT_PREFS)).toEqual({ "data-bubbles": null, "data-motif": null, "data-font": null, "data-accent": null });
    expect(prefsAttributes({ bubbles: false, motif: "aurora", font: "mono", accent: "grey" })).toEqual({ "data-bubbles": "off", "data-motif": "aurora", "data-font": "mono", "data-accent": "grey" });
  });

  /** Runs the boot script against a fake <html> and storage; returns the attributes it set. */
  function boot(stored: string | null | Error): Record<string, string> {
    const attrs: Record<string, string> = {};
    const sandbox = {
      localStorage: {
        getItem: (k: string) => {
          if (stored instanceof Error) throw stored;
          return k === PREFS_KEY ? stored : null;
        },
      },
      document: { documentElement: { setAttribute: (n: string, v: string) => (attrs[n] = v) } },
    };
    vm.runInNewContext(PREFS_BOOT_SCRIPT, sandbox);
    return attrs;
  }

  test("the boot script applies exactly what prefsAttributes says, for every valid combination", () => {
    for (const font of FONT_IDS) {
      for (const accent of ACCENT_IDS) {
        for (const bubbles of [true, false]) {
          const p = { bubbles, motif: MOTIF_IDS[(FONT_IDS.indexOf(font) + ACCENT_IDS.indexOf(accent)) % MOTIF_IDS.length], font, accent };
          const want = Object.fromEntries(Object.entries(prefsAttributes(p)).filter(([, v]) => v !== null));
          expect(boot(JSON.stringify(p)), JSON.stringify(p)).toEqual(want);
        }
      }
    }
  });

  test("the boot script ignores junk and never throws", () => {
    expect(boot(null)).toEqual({});
    expect(boot("{{")).toEqual({});
    expect(boot('{"font":"serif\\" onload=\\"x","accent":"red","bubbles":0}')).toEqual({});
    expect(boot(new Error("storage denied"))).toEqual({});
  });

  test("customize.css has a rule for every font and every fixed accent", () => {
    const css = read("app", "styles", "customize.css");
    for (const id of FONT_IDS) if (id !== "default") expect(css, id).toContain(`html[data-font="${id}"] body`);
    for (const id of ACCENT_IDS) if (id !== "palette") expect(css, id).toContain(`[data-accent="${id}"] { --mint:`);
    expect(css).toMatch(/html\[data-bubbles="off"\] \.pg-bubbles \{\s*display: none;/);
  });

  test("the extra typefaces are self-hosted and never preloaded", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    for (const v of ["--font-serif", "--font-legible"]) {
      const block = layout.slice(layout.lastIndexOf("localFont({", layout.indexOf(`variable: "${v}"`)), layout.indexOf(`variable: "${v}"`) + 80);
      expect(block, v).toMatch(/preload: false/);
    }
    expect(layout).not.toMatch(/fonts\.googleapis|next\/font\/google/);
    expect(layout).toMatch(/__html: PREFS_BOOT_SCRIPT/);
  });

  test("the panel is labelled in every language", () => {
    for (const lang of LOCALES) {
      const nav = JSON.parse(read("app", "[lang]", "dictionaries", `${lang}.json`)).nav;
      expect(nav.customize, lang).toBeTruthy();
      for (const id of MOTIF_IDS) expect(nav.cz.motifs[id], `${lang}.motifs.${id}`).toBeTruthy();
      for (const k of ["title", "note", "reset", "background", "bubbles", "motif", "font", "accent"]) expect(nav.cz[k], `${lang}.${k}`).toBeTruthy();
      for (const id of FONT_IDS) expect(nav.cz.fonts[id], `${lang}.fonts.${id}`).toBeTruthy();
      for (const id of ACCENT_IDS) expect(nav.cz.accents[id], `${lang}.accents.${id}`).toBeTruthy();
    }
  });
});

describe("the home's news strip and the sidebar's foot", () => {
  test("the strip ends in a link to every story; the pause button is gone, hover still pauses", () => {
    const strip = read("components", "home", "NewsMarquee.tsx");
    expect(strip).toMatch(/<Link href=\{`\/\$\{lang\}\/blog`\} className="news-marquee-all"/);
    expect(strip).not.toMatch(/news-marquee-toggle|aria-pressed|setPaused/);
    expect(read("app", "styles", "sections", "home.css")).toMatch(/\.news-marquee:hover \.news-marquee-track,\s*\.news-marquee:focus-within \.news-marquee-track \{\s*animation-play-state: paused;/);
  });

  test("the sidebar shows the version, the copyright and Promptea's posts from the cached feed", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    expect(layout).toMatch(/rights=\{`© \$\{renderedAt\.getFullYear\(\)\} Promptea · v\$\{APP_VERSION\}`\}/);
    // The posts come from one static, cached document, never from the layout:
    // read there, the feed's two-hour cache became every page's (cost review).
    expect(layout).not.toMatch(/getXFeed/);
    const route = read("app", "api", "x-feed", "route.ts");
    expect(route).toMatch(/export const dynamic = "force-static";/);
    expect(route).toMatch(/export const revalidate = 7200;/);
    expect(route).not.toMatch(/req\.|searchParams|NextRequest/);
    const nav = read("components", "SideNav.tsx");
    expect(nav).toMatch(/fetch\("\/api\/x-feed"\)/);
    expect(nav).toMatch(/rel="noopener noreferrer nofollow" className="sn-x-post"/);
    expect(nav).not.toMatch(/platform\.twitter\.com|<script/);
  });
});
