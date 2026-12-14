// v2.0.0 — lib/functions.ts is the single source of truth for Promptea's
// functions (home hub, navbar menus, footer, How It Works, llms / JSON-LD).
// These tests pin its shape, keep its words in step with the navbar labels in
// the dictionaries, and check the pure dot layout used by the home hub.

import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FUNCTIONS,
  dotPercent,
  dotPositions,
  functionById,
  functionHref,
  functionsInTier,
  linkFunctions,
  type PrompteaFunction,
} from "@/lib/functions";
import { NAV_LINKS } from "@/lib/nav";
import { CORE_PAGES } from "@/lib/seo/registry";
import { LANGS } from "@/lib/domain";

const dict = (lang: string) => JSON.parse(readFileSync(join(process.cwd(), "app", "[lang]", "dictionaries", `${lang}.json`), "utf8"));

function all(list: readonly PrompteaFunction[] = FUNCTIONS): PrompteaFunction[] {
  return list.flatMap((f) => [f, ...(f.children ? all(f.children) : [])]);
}

describe("the functions registry", () => {
  test("the home hub's order: seven functions, then Resources with its five children", () => {
    expect(FUNCTIONS.map((f) => f.id)).toEqual(["analyzer", "best-ai", "flow", "agent-ready", "mcps", "daily", "benchmarks", "resources"]);
    expect(functionById("resources")?.children?.map((f) => f.id)).toEqual(["prompts", "guides", "models", "glossary", "library"]);
  });

  test("ids and paths are unique; every destination has a nav key, groups have neither path nor key", () => {
    const fns = all();
    expect(new Set(fns.map((f) => f.id)).size).toBe(fns.length);
    const links = linkFunctions();
    expect(links).toHaveLength(12);
    expect(new Set(links.map((f) => f.path)).size).toBe(links.length);
    for (const f of links) expect(f.path, f.id).toMatch(/^\/[a-z-]+$/);
    for (const f of fns.filter((x) => x.children)) {
      expect(f.path).toBeNull();
      expect(f.navKey).toBeUndefined();
    }
  });

  test("exactly one primary function, the Analyzer", () => {
    expect(all().filter((f) => f.primary).map((f) => f.id)).toEqual(["analyzer"]);
  });

  test("navbar tiers: five tools in the Tools menu, two direct links, five resources", () => {
    expect(functionsInTier("tools").map((f) => f.navKey)).toEqual(["analyzer", "bestAi", "flow", "agentReady", "mcps"]);
    expect(functionsInTier("bar").map((f) => f.navKey)).toEqual(["daily", "benchmarks"]);
    expect(functionsInTier("resources").map((f) => f.navKey)).toEqual(["prompts", "guides", "models", "glossary", "library"]);
  });

  test("NAV_LINKS is derived from the registry (same order, paths and tiers)", () => {
    expect(NAV_LINKS).toEqual(linkFunctions().map((f) => ({ key: f.navKey, path: f.path, tier: f.tier })));
  });

  test("every SEO id points at a CORE_PAGES entry; the Library (noindex) and the Resources group have none", () => {
    const ids = new Set(CORE_PAGES.map((p) => p.id));
    for (const f of all()) if (f.seoId !== null) expect(ids.has(f.seoId), `${f.id} → ${f.seoId}`).toBe(true);
    expect(functionById("library")?.seoId).toBeNull();
    expect(functionById("resources")?.seoId).toBeNull();
    // And the page a function links to is the page its SEO entry describes.
    for (const f of linkFunctions()) {
      if (!f.seoId) continue;
      const page = CORE_PAGES.find((p) => p.id === f.seoId)!;
      expect(`/${page.slug}`, f.id).toBe(f.path);
    }
  });

  test("titles and one-line bodies exist in every language; titles match the navbar labels", () => {
    for (const lang of LANGS) {
      const nav = dict(lang).nav;
      for (const f of all()) {
        expect(f.title[lang].trim(), `${lang} ${f.id} title`).not.toBe("");
        const body = f.body[lang].trim();
        expect(body, `${lang} ${f.id} body`).not.toBe("");
        // One line on a hover card or a menu row.
        expect(body.length, `${lang} ${f.id}: "${body}"`).toBeLessThanOrEqual(lang === "zh" ? 40 : 90);
        expect(body, `${lang} ${f.id}`).not.toMatch(/\n/);
        if (f.navKey) expect(f.title[lang], `${lang}.nav.${f.navKey}`).toBe(nav[f.navKey]);
      }
      expect(functionById("resources")!.title[lang]).toBe(nav.resources);
    }
  });

  test("Spanish copy uses voseo, like the rest of the interface", () => {
    for (const f of all()) expect(f.body.es, f.id).not.toMatch(/\b(puedes|tienes|escribe|elige|pega|obtén|cuéntanos|convierte)\b/i);
  });

  test("hrefs carry the locale", () => {
    expect(functionHref("es", functionById("analyzer") as { path: string })).toBe("/es/analyzer");
    expect(functionHref("zh", functionById("daily") as { path: string })).toBe("/zh/blog");
  });
});

describe("dotPositions (home hub ellipse)", () => {
  const onEllipse = (x: number, y: number, rx: number, ry: number) => (x / rx) ** 2 + (y / ry) ** 2;

  test("no dots, no positions; non-integers are rejected", () => {
    expect(dotPositions(0)).toEqual([]);
    expect(dotPositions(-3)).toEqual([]);
    expect(dotPositions(2.5)).toEqual([]);
  });

  test("one position per dot, evenly spaced around the ellipse", () => {
    const pts = dotPositions(7, { rx: 1, ry: 0.6, primaryRadius: 1 });
    expect(pts).toHaveLength(7);
    for (const p of pts) expect(onEllipse(p.x, p.y, 1, 0.6)).toBeCloseTo(1, 3);
    const angles = pts.map((p) => p.angle);
    for (let i = 1; i < angles.length; i++) {
      const step = (((angles[i] - angles[i - 1]) % 360) + 360) % 360;
      expect(step).toBeCloseTo(360 / 7, 2);
    }
  });

  test("the primary dot takes the start slot (straight up by default) and sits nearer the logo", () => {
    const pts = dotPositions(7);
    expect(pts[0].angle).toBe(-90);
    expect(pts[0].x).toBe(0);
    expect(pts[0].y).toBeCloseTo(-0.86, 4);
    expect(pts[0].radius).toBe(0.86);
    for (const p of pts.slice(1)) expect(p.radius).toBe(1);
  });

  test("a primary in the middle of the list still gets the start slot; the rest follow in order", () => {
    const pts = dotPositions(6, { primaryIndex: 2, startAngle: 0 });
    expect(pts[2].angle).toBe(0);
    expect(pts[3].angle).toBeCloseTo(60, 4);
    expect(pts[1].angle).toBeCloseTo(-60, 4);
  });

  test("counter-clockwise walks the other way; no primary means every radius is 1", () => {
    const cw = dotPositions(4, { primaryIndex: -1 });
    const ccw = dotPositions(4, { primaryIndex: -1, clockwise: false });
    expect(cw.every((p) => p.radius === 1)).toBe(true);
    expect(cw[1].x).toBeCloseTo(1, 4); // clockwise on screen: top → right
    expect(ccw[1].x).toBeCloseTo(-1, 4); // counter-clockwise: top → left
  });

  test("deterministic and rounded (identical style strings on the server and the client)", () => {
    const a = dotPositions(7, { rx: 0.9, ry: 0.55 });
    const b = dotPositions(7, { rx: 0.9, ry: 0.55 });
    expect(a).toEqual(b);
    for (const p of a) {
      expect(Math.round(p.x * 1e4) / 1e4).toBe(p.x);
      expect(Math.round(p.y * 1e4) / 1e4).toBe(p.y);
      expect(Object.is(p.x, -0) || Object.is(p.y, -0)).toBe(false);
    }
  });

  test("dotPercent maps unit space to CSS percentages of the hub box", () => {
    expect(dotPercent({ x: 0, y: 0 })).toEqual({ left: "50%", top: "50%" });
    expect(dotPercent({ x: -1, y: 0.5 })).toEqual({ left: "0%", top: "75%" });
  });

  test("the six hub functions + Resources fit with no two dots too close", () => {
    const pts = dotPositions(FUNCTIONS.length, { rx: 1, ry: 0.62 });
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThan(0.4);
  });
});
