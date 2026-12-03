// v2.0.0 — source contracts of the motion layer (components/motion/*) that a
// browser QA pass found or confirmed. There is no DOM test runner here, so the
// behaviour each line protects is written next to it; the live checks are the
// puppeteer passes described in the v2.0 release notes.

import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readSiteCss } from "./helpers/css";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8").replace(/\r\n/g, "\n");

describe("motion layer (v2.0.0)", () => {
  test("Lenis never overrides Back/Forward scroll restoration or a route's own scroll", () => {
    const src = read("components", "motion", "SmoothScroll.tsx");
    // A smooth scroll still easing when Back is pressed kept writing its old
    // target over the browser's restore (Back landed at the wrong height).
    expect(src).toMatch(/addEventListener\("popstate", onPopState, true\)/);
    expect(src).toMatch(/const onPopState = \(\) => lenis\?\.reset\(\)/);
    expect(src).toMatch(/removeEventListener\("popstate", onPopState, true\)/);
    // scrollTo(scrollY, { immediate }) is a no-op when it equals Lenis' target
    // and leaves a running ease in place; reset() is the documented sync.
    expect(src).not.toMatch(/lenis\.scrollTo\(window\.scrollY/);
    expect(src).toMatch(/lenis\.resize\(\);\s*\n(?:\s*\/\/[^\n]*\n)*\s*lenis\.reset\(\);/);
    // Dialogs, menus and listboxes scroll natively (their own inner scrollers).
    expect(src).toMatch(/NEVER_SMOOTH = "dialog, \[role=dialog\], \[role=alertdialog\], \[role=menu\], \[role=listbox\], select"/);
    // Reduced motion: no Lenis at all.
    expect(src).toMatch(/reduce\.matches \? destroy\(\) : create\(\)/);
  });

  test("the custom cursor stays out of the way: text fields, iframes, forced colours, reduced motion, touch", () => {
    const src = read("components", "motion", "Cursor.tsx");
    expect(src).toMatch(/fine\.matches && !reduce\.matches && !forced\.matches \? enable\(\) : disable\(\)/);
    expect(read("components", "motion", "motion.ts")).toContain('FORCED_COLORS_QUERY = "(forced-colors: active)"');
    expect(src).toMatch(/t\.tagName === "IFRAME"/);
    expect(src).toMatch(/e\.pointerType !== "mouse"/);
    const css = readSiteCss();
    // The native cursor is hidden only by the class the component sets…
    expect(css).toMatch(/html\.has-cursor,\s*\nhtml\.has-cursor \* \{\s*\n\s*cursor: none !important;/);
    // …and text fields always get the native I-beam back (caret position).
    expect(css).toMatch(/html\.has-cursor\s*\n\s*:is\(\s*\n\s*input:not\(\[type="checkbox"\]\)[\s\S]*?textarea,[\s\S]*?\) \{\s*\n\s*cursor: text !important;/);
  });

  test("scroll reveals never hide content without JavaScript or under reduced motion", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    expect(layout).toMatch(/const MOTION_GATE_SCRIPT = `[^`]*prefers-reduced-motion: reduce[^`]*classList\.add\("motion-ok"\)/);
    const css = readSiteCss();
    // Every hidden initial state is scoped to html.motion-ok, with a failsafe.
    const hiding = css.match(/^[^\n{}]*\[data-reveal[^\n{}]*\{\s*\n\s*opacity: 0;/gm) ?? [];
    expect(hiding.length).toBeGreaterThan(0);
    for (const rule of hiding) expect(rule).toMatch(/^html\.motion-ok /);
    expect(css).toMatch(/animation: pg-reveal-failsafe [^;]+ 2\.5s forwards;/);
  });

  test("without JavaScript the header menus still open (hover and keyboard focus)", () => {
    const css = readSiteCss();
    expect(css).toMatch(/@media \(scripting: none\) \{\s*\n\s*\.nav-item:is\(:hover, :focus-within\) > \.nav-drop \{[\s\S]*?visibility: visible;/);
  });
});
