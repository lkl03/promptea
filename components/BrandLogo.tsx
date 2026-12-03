// components/BrandLogo.tsx
//
// The Promptea lock-up: the thin "promptea" wordmark with the mascot at its
// right (components/brand/*).
//
// v2.0.0 — both parts are inline SVG now (v1.7–1.9 drew two WebP renditions of
// the heavy wordmark plus a WebP mascot): the wordmark is painted with
// currentColor, so one rendition serves every background (no light/dark
// swap), and the mascot is a vector with moving parts (idle float, blink,
// wave, eye-follow, hop on hover / tap; see components/brand/Mascot.tsx and
// app/styles/brand.css). The raster assets in public/brand stay for OG
// images, the manifest and JSON-LD.
//
// Public API and hooks unchanged, so the TopBar, the home <h1> and the
// Agent-Ready report keep working: `height` / `smHeight` set the rendered
// height (width follows the lock-up's ratio), `.brand-logo` is the box and
// `.brand-mascot` the mascot's slot. The box has a fixed aspect ratio and the
// parts are placed in percentages, so nothing shifts while anything loads.
//
// The accessible name is the visually hidden "Promptea"; the artwork is
// aria-hidden. The LogoMotion island wraps the artwork once for the whole
// lock-up (hovering the word also makes the mascot hop).

import LogoMotion from "@/components/brand/LogoMotion";
import Mascot, { MASCOT_BOX } from "@/components/brand/Mascot";
import Wordmark from "@/components/brand/Wordmark";
import { WORDMARK_BOX } from "@/components/brand/wordmarkGlyphs";

/**
 * The lock-up in wordmark units (1000 per em, y down). The box is exactly the
 * wordmark's ink height (ascender of "t" to descender of "p"); the mascot
 * stands from the top of the "t" to a little below the baseline, like in the
 * original lock-up, one gap to the right of the "a".
 */
const MASCOT_H = 760;
const MASCOT_W = Math.round((MASCOT_H * MASCOT_BOX.width) / MASCOT_BOX.height);
const GAP = 110;
export const COMPOSITION = {
  width: WORDMARK_BOX.width + GAP + MASCOT_W,
  height: WORDMARK_BOX.height,
  wordmark: { left: 0, top: 0, width: WORDMARK_BOX.width, height: WORDMARK_BOX.height },
  mascot: { left: WORDMARK_BOX.width + GAP, top: 0, width: MASCOT_W, height: MASCOT_H },
} as const;

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

type Props = {
  /** Rendered height in CSS pixels; width follows the lock-up's aspect ratio. */
  height: number;
  /** Optional height from the `sm` breakpoint up. */
  smHeight?: number;
  /**
   * Kept for API compatibility (v1.7–1.9 preloaded the raster renditions with
   * it). The lock-up is inline SVG now: nothing to preload. It still marks the
   * logo as above the fold, so it plays the entrance (letters rise, mascot
   * pops) unless `intro` says otherwise.
   */
  priority?: boolean;
  /** Letters rise in and the mascot pops on first paint. Default: `priority`. */
  intro?: boolean;
  className?: string;
};

export default function BrandLogo({ height, smHeight, priority = false, intro = priority, className = "" }: Props) {
  const { width: W, height: H, wordmark, mascot } = COMPOSITION;
  const style = {
    "--logo-h": `${height}px`,
    "--logo-h-sm": `${smHeight ?? height}px`,
    aspectRatio: `${W} / ${H}`,
  } as React.CSSProperties;

  return (
    <span className={`brand-logo relative inline-block h-[var(--logo-h)] sm:h-[var(--logo-h-sm)] ${className}`} style={style}>
      <span className="sr-only">Promptea</span>
      <LogoMotion className="absolute inset-0 select-none" style={{ display: "block" }}>
        <span
          aria-hidden="true"
          className="brand-wordmark absolute"
          style={{ left: pct(wordmark.left, W), top: pct(wordmark.top, H), width: pct(wordmark.width, W), height: pct(wordmark.height, H) }}
        >
          <Wordmark className="h-full w-full" entrance={intro ? "intro" : undefined} />
        </span>
        <span
          aria-hidden="true"
          className="brand-mascot absolute"
          style={{ left: pct(mascot.left, W), top: pct(mascot.top, H), width: pct(mascot.width, W), height: pct(mascot.height, H) }}
        >
          <Mascot className="h-full w-full" interactive={false} entrance={intro ? "intro" : undefined} />
        </span>
      </LogoMotion>
    </span>
  );
}
