// components/brand/Mascot.tsx
//
// v2.0.0 — the Promptea mascot as inline SVG, redrawn from the raster
// (public/brand/promptea-mascot.webp, 360×279; the viewBox keeps that grid so
// the parts sit where they sit in the original): a speech bubble with its tail
// at the bottom-left, a darker rim for depth and a gloss highlight, two tall
// black oval eyes with specular dots, a small smile, an arm waving from the
// right side, two stubby legs, three sparkles.
//
// Colour (v2.0.0, fourth pass): the mascot turns through the approved palette
// (lib/brand/palette.ts). Its artwork is drawn from ONE colour, --m-c: every
// gradient stop carries a class (m-c-*) and brand.css derives its shade from
// --m-c (lighter face, darker rim, limbs and legs), so each tone is the exact
// palette colour, not a filter's guess. The attributes below are the mint
// artwork, used as is where the browser cannot derive colours. LogoMotion
// picks the tone (data-tone) at random every few seconds; eyes and mouth
// never change.
//
// Layers: every moving part is its own HTML-level layer (an <svg> or a <span>
// stacked over the same 360×280 box), not a <g> inside one SVG. A transform or
// opacity animation on an HTML element runs on the compositor; the same
// animation on an SVG child re-ran style + layout on every frame (~75 passes a
// second for the idle loop, which is why the first v2.0.0 cut it to a few
// cycles). With layers the calm idle loop can run for as long as the logo is
// on screen. app/styles/brand.css moves them:
//   .m-bob      body + arm + face float up and down over the legs (idle)
//   .m-eye      blinks now and then (scaleY about each eye's centre)
//   .m-face     follows the pointer a little (--look-x / --look-y, set by LogoMotion)
//   .m-arm      waves hello every few seconds, rotating about the shoulder
//   .m-sparkles twinkle with the wave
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

  const VB = `0 0 ${MASCOT_BOX.width} ${MASCOT_BOX.height}`;
  const layer = { viewBox: VB, "aria-hidden": true, focusable: false } as const;

  const svg = (
    <span className={`mascot ${className}`} data-entrance={entrance} style={style}>
      <span className="mascot-art">
        <svg className="m-layer m-sparkles m-c-spark" {...layer} stroke="#b8f8c9" strokeWidth="10" strokeLinecap="round" fill="none">
          <path d="M303 22L307 50" />
          <path d="M330 63L351 42" />
          <path d="M331 89L354 94" />
        </svg>

        <svg className="m-layer m-legs" {...layer}>
          <defs>
            <linearGradient id={id("leg")} x1="0" y1="0" x2="0" y2="1">
              <stop className="m-c-leg1" offset="0" stopColor="#176641" />
              <stop className="m-c-leg2" offset="0.45" stopColor="#1f7c54" />
              <stop className="m-c-leg3" offset="1" stopColor="#228658" />
            </linearGradient>
          </defs>
          <g fill={`url(#${id("leg")})`}>
            <rect x="86" y="214" width="44" height="62" rx="15" />
            <rect x="162" y="214" width="44" height="62" rx="15" />
          </g>
        </svg>

        <span className="m-layer m-bob">
          <svg className="m-layer m-arm" {...layer}>
            <defs>
              <linearGradient id={id("limb")} x1="0" y1="0" x2="0" y2="1">
                <stop className="m-c-limb" offset="0" stopColor="#2a9364" />
                <stop className="m-c-leg2" offset="1" stopColor="#1f7c54" />
              </linearGradient>
            </defs>
            <path d="M254 172C284 166 300 142 301 110" stroke={`url(#${id("limb")})`} strokeWidth="32" strokeLinecap="round" fill="none" />
          </svg>

          <svg className="m-layer m-body" {...layer}>
            <defs>
              <linearGradient id={id("face")} x1="0.12" y1="0" x2="0.9" y2="1">
                <stop className="m-c-face1" offset="0" stopColor="#c2fad5" />
                <stop className="m-c-face2" offset="0.42" stopColor="#a8f4c2" />
                <stop className="m-c-face3" offset="0.78" stopColor="#92ebb4" />
                <stop className="m-c-face4" offset="1" stopColor="#71d6a2" />
              </linearGradient>
              <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
                <stop className="m-c-rim1" offset="0" stopColor="#5fc893" />
                <stop className="m-c-rim2" offset="1" stopColor="#36a571" />
              </linearGradient>
              <linearGradient id={id("gloss")} x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={BODY} transform="translate(5 7)" fill={`url(#${id("rim")})`} />
            <path d={BODY} fill={`url(#${id("face")})`} />
            <path d="M40 74C44 40 70 20 112 18C132 17 136 30 120 38C92 52 70 70 58 92C50 106 37 98 40 74Z" fill={`url(#${id("gloss")})`} />
          </svg>

          <span className="m-layer m-face">
            <svg className="m-layer m-eye m-eye-l" {...layer}>
              <ellipse cx="94" cy="134" rx="15.5" ry="23" fill="#14181b" />
              <circle cx="89" cy="121" r="6" fill="#f7f6f9" />
            </svg>
            <svg className="m-layer m-eye m-eye-r" {...layer}>
              <ellipse cx="208" cy="115" rx="15.5" ry="23" fill="#14181b" />
              <circle cx="203" cy="102" r="6" fill="#f7f6f9" />
            </svg>
            <svg className="m-layer m-mouth" {...layer}>
              <path d="M137 145Q157 166 179 140" stroke="#14181b" strokeWidth="8" strokeLinecap="round" fill="none" />
            </svg>
          </span>
        </span>
      </span>
    </span>
  );

  return interactive ? <LogoMotion className="inline-block">{svg}</LogoMotion> : svg;
}
