// components/brand/Mascot.tsx
//
// v2.0.0 — the Promptea mascot as inline SVG, redrawn from the raster
// (public/brand/promptea-mascot.webp, 360×279; the viewBox keeps that grid so
// the parts sit where they sit in the original): a mint speech bubble with its
// tail at the bottom-left, a darker rim for depth and a gloss highlight, two
// tall black oval eyes with specular dots, a small smile, a dark-green arm
// waving from the right side, two stubby legs, three pale-mint sparkles.
// The mint is the only colour in the brand; everything else on the site is grey.
//
// Every part is a named group so CSS (app/styles/brand.css) can move it:
//   .m-bob      body + arm + face float up and down over the legs (idle)
//   .m-eye      blinks now and then (scaleY about each eye's centre)
//   .m-face     follows the pointer a few units (--look-x / --look-y, set by LogoMotion)
//   .m-arm      waves every few seconds, rotating about the shoulder
//   .m-spark    twinkle with the wave
//   .mascot     (the HTML wrapper) hops — squash & stretch on the feet — on hover / tap
// All of it is off under prefers-reduced-motion: the mascot is then a still image.
//
// Server component: static SVG, no JavaScript of its own. Interactivity (hover
// hop, tap, eye-follow, pausing the idle loop off-screen) comes from the
// LogoMotion island, which wraps it here unless the parent already wraps a
// whole lock-up (BrandLogo passes interactive={false}).
//
// Gradient ids come from useId(): several mascots can share a page (navbar,
// home, report), and a url(#id) that resolves into a hidden copy paints nothing.

import { useId } from "react";
import LogoMotion from "./LogoMotion";

/** viewBox of the mascot (the raster's pixel grid). */
export const MASCOT_BOX = { width: 360, height: 280 } as const;

/** The bubble: rounded square, tail at the bottom-left. */
const BODY =
  "M88 6H192C246 6 272 36 272 92V156C272 210 244 236 190 236H86C70 244 52 254 34 260C27 262 24 258 27 252C32 242 32 231 27 222C13 206 6 186 6 160V90C6 36 34 6 88 6Z";

type Props = {
  className?: string;
  style?: React.CSSProperties;
  /** Wrap in the LogoMotion island (hover / tap hop, eye-follow). Default true. */
  interactive?: boolean;
  /** "intro": pop in on first paint (after the wordmark's letters when both intro). */
  entrance?: "intro";
};

export default function Mascot({ className = "", style, interactive = true, entrance }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `pm-${name}-${uid}`;

  const svg = (
    <span className={`mascot ${className}`} data-entrance={entrance} style={style}>
      <svg className="mascot-svg" viewBox={`0 0 ${MASCOT_BOX.width} ${MASCOT_BOX.height}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id("face")} x1="0.12" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor="#c2fad5" />
            <stop offset="0.42" stopColor="#a8f4c2" />
            <stop offset="0.78" stopColor="#92ebb4" />
            <stop offset="1" stopColor="#71d6a2" />
          </linearGradient>
          <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5fc893" />
            <stop offset="1" stopColor="#36a571" />
          </linearGradient>
          <linearGradient id={id("gloss")} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id("limb")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a9364" />
            <stop offset="1" stopColor="#1f7c54" />
          </linearGradient>
          <linearGradient id={id("leg")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#176641" />
            <stop offset="0.45" stopColor="#1f7c54" />
            <stop offset="1" stopColor="#228658" />
          </linearGradient>
        </defs>

        <g className="m-sparkles" stroke="#b8f8c9" strokeWidth="10" strokeLinecap="round" fill="none">
          <path className="m-spark" style={{ "--i": 0 } as React.CSSProperties} d="M303 22L307 50" />
          <path className="m-spark" style={{ "--i": 1 } as React.CSSProperties} d="M330 63L351 42" />
          <path className="m-spark" style={{ "--i": 2 } as React.CSSProperties} d="M331 89L354 94" />
        </g>

        <g className="m-legs" fill={`url(#${id("leg")})`}>
          <rect className="m-leg" x="86" y="214" width="44" height="62" rx="15" />
          <rect className="m-leg" x="162" y="214" width="44" height="62" rx="15" />
        </g>

        <g className="m-bob">
          <g className="m-arm">
            <path d="M254 172C284 166 300 142 301 110" stroke={`url(#${id("limb")})`} strokeWidth="32" strokeLinecap="round" fill="none" />
          </g>
          <g className="m-body">
            <path d={BODY} transform="translate(5 7)" fill={`url(#${id("rim")})`} />
            <path d={BODY} fill={`url(#${id("face")})`} />
            <path d="M40 74C44 40 70 20 112 18C132 17 136 30 120 38C92 52 70 70 58 92C50 106 37 98 40 74Z" fill={`url(#${id("gloss")})`} />
          </g>
          <g className="m-face">
            <g className="m-eye m-eye-l">
              <ellipse cx="94" cy="134" rx="15.5" ry="23" fill="#14181b" />
              <circle cx="89" cy="121" r="6" fill="#f7f6f9" />
            </g>
            <g className="m-eye m-eye-r">
              <ellipse cx="208" cy="115" rx="15.5" ry="23" fill="#14181b" />
              <circle cx="203" cy="102" r="6" fill="#f7f6f9" />
            </g>
            <path className="m-mouth" d="M137 145Q157 166 179 140" stroke="#14181b" strokeWidth="8" strokeLinecap="round" fill="none" />
          </g>
        </g>
      </svg>
    </span>
  );

  return interactive ? <LogoMotion className="inline-block">{svg}</LogoMotion> : svg;
}
