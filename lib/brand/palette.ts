// lib/brand/palette.ts
//
// v2.0.0 (fourth pass) — the approved palette: the eight colours the letters
// of "promptea" take under the pointer. They are the only colours of the
// brand on the grey Pure Glass site:
//   - the wordmark's letters on hover (brand.css .wm-g, in this order);
//   - the mascot, which turns through them at random (brand.css
//     .mascot[data-tone="n"], n = the index here; 0 is mint, its own colour);
//   - every hover across the site: one of them, picked at random each time
//     (components/motion/HoverTint.tsx writes --hc; app/styles/accent.css);
//   - the accent a visitor may fix in the Customize panel.
// CSS mirror: tokens.css --pal-1 … --pal-8 (test-enforced: brand.palette.test.ts).

export const PALETTE = [
  { id: "mint", hex: "#a6f3c0" },
  { id: "orange", hex: "#ffb86b" },
  { id: "violet", hex: "#c4a7ff" },
  { id: "blue", hex: "#7cc8ff" },
  { id: "pink", hex: "#ff9ec7" },
  { id: "yellow", hex: "#ffe27a" },
  { id: "teal", hex: "#7ee8d2" },
  { id: "coral", hex: "#ff8f7a" },
] as const;

export type PaletteId = (typeof PALETTE)[number]["id"];

/** How many tones the mascot has (data-tone 0 … MASCOT_TONES − 1). */
export const MASCOT_TONES = PALETTE.length;
