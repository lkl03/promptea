// Theme registry + migration invariants (v1.3.0, updated for v1.7.0 Glass;
// v2.0.0: one forced theme, Pure Glass — the v1.7 lineup stays in the code
// and the CSS but can no longer be reached).

import { describe, expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readSiteCss } from "./helpers/css";
import { ACTIVE_THEME, DARK_THEMES, LEGACY_THEME_MAP, RETIRED_THEMES, THEMES, THEME_LABELS } from "@/lib/themes";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8").replace(/\r\n/g, "\n");

/** Executes the real inline migration script against a fake localStorage. */
function runMigration(stored: string | null): string | null {
  const layout = read("app", "[lang]", "layout.tsx");
  const script = /const THEME_MIGRATION_SCRIPT = `([^`]+)`;/.exec(layout)![1];
  const store = new Map<string, string>();
  if (stored !== null) store.set("theme", stored);
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  new Function("localStorage", script)(localStorage);
  return store.get("theme") ?? null;
}

describe("theme registry (v2.0.0: Pure Glass only)", () => {
  test("pureglass is the active theme; aqua, metro and glass are retired but still registered", () => {
    expect(ACTIVE_THEME).toBe("pureglass");
    expect([...THEMES]).toEqual(["aqua", "metro", "glass", "pureglass"]);
    expect([...RETIRED_THEMES]).toEqual(["aqua", "metro", "glass"]);
    expect(THEMES as readonly string[]).not.toContain("classic");
  });

  test("the dark themes are metro and pureglass", () => {
    expect(DARK_THEMES).toEqual(["metro", "pureglass"]);
  });

  test("every theme + system has a label in every language; Pure Glass is labeled Pure Glass; no Old version label", () => {
    for (const key of [...THEMES, "system"] as const) {
      for (const lang of ["es", "en", "pt", "zh"] as const) expect(THEME_LABELS[key][lang].length).toBeGreaterThan(0);
    }
    expect(THEME_LABELS.pureglass).toEqual({ es: "Pure Glass", en: "Pure Glass", pt: "Pure Glass", zh: "Pure Glass" });
    expect(THEME_LABELS.glass).toEqual({ es: "Glass", en: "Glass", pt: "Glass", zh: "Glass" });
    expect(JSON.stringify(THEME_LABELS)).not.toMatch(/Old version|Versión anterior/);
  });

  test("legacy migration map: every name ever stored → pureglass", () => {
    for (const legacy of ["light", "paper", "dark", "night", "classic", "system", "aqua", "metro", "glass"]) {
      expect(LEGACY_THEME_MAP[legacy], legacy).toBe("pureglass");
    }
    for (const mapped of Object.values(LEGACY_THEME_MAP)) expect([...THEMES]).toContain(mapped);
  });

  test("the pre-paint migration script mirrors LEGACY_THEME_MAP", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    for (const [legacy, mapped] of Object.entries(LEGACY_THEME_MAP)) {
      expect(layout).toContain(`${legacy}:"${mapped}"`);
    }
  });

  test("executing the migration: any stored value (legacy, retired, system, junk) becomes pureglass; nothing stored stays nothing", () => {
    for (const v of ["classic", "night", "paper", "light", "dark", "system", "aqua", "metro", "glass", "sepia", "pureglass"]) {
      expect(runMigration(v), v).toBe("pureglass");
    }
    expect(runMigration(null)).toBeNull();
  });

  test("the provider forces pureglass: no system mapping, no value map that could strip the theme", () => {
    const providers = read("components", "Providers.tsx");
    expect(providers).toMatch(/forcedTheme=\{ACTIVE_THEME\}/);
    expect(providers).toMatch(/defaultTheme=\{ACTIVE_THEME\}/);
    expect(providers).toMatch(/enableSystem=\{false\}/);
    expect(providers).toMatch(/attribute=\{\["class", "data-theme"\]\}/);
    // A `value={{…}}` map without a pureglass key makes next-themes remove the class and attribute.
    expect(providers).not.toMatch(/value=\{\{/);
    expect(providers).not.toMatch(/light:\s*"aqua"/);
    expect(providers).not.toContain("classic");
  });

  test("the root layout renders the theme on <html> server-side; the retired theme islands are out of the tree", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    expect(layout).toMatch(/<html[^>]*className=\{ACTIVE_THEME\}[^>]*data-theme=\{ACTIVE_THEME\}/);
    expect(layout).not.toMatch(/<AnimatedBackground|<GlassEnhancer/);
    expect(read("components", "TopBar.tsx")).not.toMatch(/ThemeToggle/);
    // Kept in the repo, unreferenced (DESIGN: retired, not deleted).
    for (const f of ["ThemeToggle.tsx", "GlassEnhancer.tsx", "AnimatedBackground.tsx"]) {
      expect(existsSync(join(process.cwd(), "components", f)), f).toBe(true);
    }
    // One browser-chrome colour: the Pure Glass canvas, in the viewport and the manifest.
    expect(layout).toContain('themeColor: "#0e0e10"');
    expect(read("app", "manifest.ts")).toContain('theme_color: "#0e0e10"');
  });

  test("site CSS: the Pure Glass token block, its glass recipe with opaque fallbacks, the dark variant", () => {
    const css = readSiteCss();
    expect(css).toContain(':root.pureglass,\n:root[data-theme="pureglass"],\n.pureglass,\n[data-theme="pureglass"] {');
    expect(css).toMatch(/@custom-variant dark \([^)]*\[data-theme="pureglass"\]/);
    // Glisse's dark tokens are re-tuned under the theme (its rules are :where()).
    expect(css).toMatch(/\[data-theme="pureglass"\] \{[^}]*--lg-glass:/);
    expect(css).toMatch(/:is\(\.pureglass, \[data-theme="pureglass"\]\) \.surface \{[^}]*backdrop-filter: blur\(/);
    expect(css).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\)[^{]*\{\s*:is\(\.pureglass/);
    expect(css).toMatch(/prefers-reduced-transparency: reduce\) \{\s*:is\(\.pureglass/);
    // v2.0.0 (Foundation B): the wordmark is one currentColor SVG, so a dark theme needs no
    // light/dark rendition swap any more (v1.7–1.9 had to show .brand-logo-dark per theme).
    expect(read("components", "brand", "Wordmark.tsx")).toMatch(/fill="currentColor"/);
    expect(read("components", "BrandLogo.tsx")).not.toMatch(/\.webp/);
    // Lenis smooths the page; a CSS smooth scroll would fight it.
    expect(css).not.toMatch(/html\s*\{\s*scroll-behavior:\s*smooth/);
  });

  test("site CSS: the retired themes are still there, verbatim (unreachable, not deleted)", () => {
    const css = readSiteCss();
    expect(css).toContain('[data-theme="metro"]');
    expect(css).toContain('[data-theme="glass"]');
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\)[\s\S]*?\[data-theme="glass"\]/);
    expect(css).toContain("--glass-edge");
    expect(css).toContain("prefers-reduced-transparency: reduce");
    expect(css).not.toContain('[data-theme="classic"]');
    // Metro's signature rules.
    expect(css).toContain("border-radius: 0 !important");
    expect(css).toContain("#0078d7");
    // Aqua's signature glass recipe.
    expect(css).toContain("saturate(200%) blur(32px)");
    expect(css).not.toContain('[data-theme="night"]');
    expect(css).not.toContain('[data-theme="paper"]');
  });
});
