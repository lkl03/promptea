// components/brand/Wordmark.tsx
//
// v2.0.0 — the lowercase "promptea" (Space Grotesk Regular outlines — the
// first preview used Light, which read too thin on the dark glass — generated
// by scripts/brand/build-wordmark-glyphs.mjs into wordmarkGlyphs.ts).
//
// One <path> per letter, painted with currentColor, so the word follows the
// ink of wherever it sits (near-white on Pure Glass, #111 in the Agent-Ready
// print report) with no second rendition and no light/dark CSS swap. Outlines,
// not live text: the logo looks the same before the web font loads, in print
// and in raster exports, and each letter can move on its own:
//
//   intro   letters rise into place one after another (Estudio Operar's logo
//           rise: 760 ms expo-out, 38 ms apart), once, on first paint;
//   wave    a small spring wave across the letters on hover / tap (LogoMotion
//           adds .is-waving and removes it when the last letter lands);
//   colour  each letter takes a colour of its own while the pointer is on it
//           and fades back to ink (CSS only).
//
// Everything is CSS in app/styles/brand.css; this component renders static
// SVG and ships no JavaScript. Hidden start states apply only under
// html.motion-ok (set by the root layout's head script when motion is
// allowed), so crawlers, no-JS visitors and reduced-motion users always see
// the whole word. Decorative: the accessible name comes from the parent
// (BrandLogo's sr-only "Promptea").

import { WORDMARK_BOX, WORDMARK_LETTERS } from "./wordmarkGlyphs";

/** Width / height of the wordmark's ink box (for fixed-ratio containers). */
export const WORDMARK_RATIO = WORDMARK_BOX.width / WORDMARK_BOX.height;

type Props = {
  className?: string;
  /** "intro": rise in on load. Default: static. */
  entrance?: "intro";
  /** Delay before the first letter of the intro, in ms. */
  delay?: number;
  style?: React.CSSProperties;
};

export default function Wordmark({ className = "", entrance, delay = 0, style }: Props) {
  const { width: W, height: H } = WORDMARK_BOX;
  return (
    <svg
      className={`wm ${className}`}
      viewBox={`0 0 ${W} ${H}`}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      data-entrance={entrance}
      style={{ ...style, ...(delay ? ({ "--wm-delay": `${delay}ms` } as React.CSSProperties) : null) }}
    >
      {/* One group per letter: the transparent cell (.wm-hit) makes the whole letter
          hoverable, so it can take its colour (brand.css). --i is inherited by the path. */}
      {WORDMARK_LETTERS.map((l, i) => (
        <g key={i} className="wm-g" style={{ "--i": i } as React.CSSProperties}>
          <rect className="wm-hit" x={l.x} y={0} width={l.w} height={H} />
          <path className="wm-l" d={l.d} />
        </g>
      ))}
    </svg>
  );
}
