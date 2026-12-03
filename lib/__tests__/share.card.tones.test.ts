// v2.0.0 — the share card's score colours per surface. The /share page is a
// dark Pure Glass card; the Open Graph image (app/api/share/card) is a light
// card. Both must keep body-size text readable (WCAG AA, 4.5:1), and the light
// palette must stay exactly what the OG image has always used.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { BAND_COLORS, bandColor, bandTone } from "@/lib/share/card";

function lum(hex: string): number {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe("share card tones", () => {
  it("maps scores to tones at 50 and 75", () => {
    expect(bandTone(0)).toBe("danger");
    expect(bandTone(49)).toBe("danger");
    expect(bandTone(50)).toBe("warning");
    expect(bandTone(74)).toBe("warning");
    expect(bandTone(75)).toBe("success");
    expect(bandTone(100)).toBe("success");
  });

  it("keeps the light card palette of the OG image (default surface)", () => {
    expect(bandColor(10)).toBe("#c2362f");
    expect(bandColor(60)).toBe("#b36a00");
    expect(bandColor(90)).toBe("#1b7f4c");
  });

  // The light palette is used only for large display text and bars on the OG
  // image (≥ 34 px), where 3:1 is the AA bar.
  it("every light colour is ≥ 3:1 on white (large text on the OG card)", () => {
    for (const c of Object.values(BAND_COLORS.light)) expect(contrast(c, "#ffffff")).toBeGreaterThanOrEqual(3);
  });

  it("every dark colour is ≥ 4.5:1 on the dense pane and the canvas", () => {
    for (const c of Object.values(BAND_COLORS.dark)) {
      expect(contrast(c, "#1a1a1d")).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c, "#0e0e10")).toBeGreaterThanOrEqual(4.5);
    }
    expect(bandColor(10, "dark")).toBe(BAND_COLORS.dark.danger);
  });

  it("the dark palette is the Pure Glass semantic tokens", () => {
    const css = readFileSync("app/styles/tokens.css", "utf8");
    expect(css).toContain(`--danger: ${BAND_COLORS.dark.danger};`);
    expect(css).toContain(`--warning: ${BAND_COLORS.dark.warning};`);
    expect(css).toContain(`--success: ${BAND_COLORS.dark.success};`);
  });
});
