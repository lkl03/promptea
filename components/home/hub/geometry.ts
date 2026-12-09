// components/home/hub/geometry.ts
//
// v2.0.0 — where the home hub's dots, lines and Resources fan sit (pure, no
// React). The hub is drawn in a fixed "stage" of VIEW.w × VIEW.h units that
// CSS scales as one piece (aspect-ratio + container units), so the SVG lines
// (viewBox = the stage) and the dots (left/top percentages of the stage) always
// meet, at any width. Below the radial breakpoint none of this is used: the
// same list becomes a vertical tree (app/styles/sections/home.css).
//
// The dot slots come from dotPositions() in lib/functions.ts (the single source
// of the order). The Analyzer, the primary function, takes the slot straight
// BELOW the logo, nearest to it: the slim prompt bar under the hub is its quick
// entry, and one short line joins the two.

import { dotPositions, type DotPosition, type PrompteaFunction } from "@/lib/functions";

/** The stage, in SVG user units (= px at the stage's design width). */
export const VIEW = { w: 1100, h: 600 } as const;

/** Ellipse the dots sit on, in half-width / half-height units of the stage. */
const RING = { rx: 0.83, ry: 0.76, primaryRadius: 0.88, startAngle: 90 } as const;

/** The logo's keep-clear ellipse (stage units): lines start on it, not under the word. */
const LOGO_CLEAR = { a: 292, b: 62 } as const;

/** Bubble radius in stage units (CSS sizes them with the same numbers, see home.css). */
export const DOT_R = { primary: 62, regular: 44 } as const;

/** Gap between a line's end and its bubble's rim. */
const LINE_GAP = 10;

/** Resources fan: distance from the Resources dot to its children and the arc they spread on. */
// v2.0.0 review: from -22° so the first child (Prompts) clears the Benchmarks
// label above it, to 44° so the last connector stays clear of the group's own
// label and chevron; 168 keeps ~46 units between chip centres on the arc.
const FAN = { radius: 168, from: -22, to: 44 } as const;

const r2 = (n: number) => Math.round(n * 100) / 100;

export type HubDot = {
  fn: PrompteaFunction;
  pos: DotPosition;
  /** Centre in stage units. */
  cx: number;
  cy: number;
  /** Centre as percentages of the stage (CSS left/top). */
  left: string;
  top: string;
  /** The connecting line, in stage units. */
  line: { x1: number; y1: number; x2: number; y2: number };
  /** Which side the label sits on: away from the logo, so the line never crosses it. */
  labelSide: "above" | "below";
  /**
   * Where the hover / focus card opens: beside the bubble, towards the middle of
   * the stage (so it never leaves it); under the label for the dots at the far
   * left and right (a card beside them would cover the logo), aligned to the
   * stage's edge.
   */
  tipSide: "left" | "right" | "below-start" | "below-end";
};

export type HubChild = {
  fn: PrompteaFunction;
  /** Offset from the Resources dot's centre, in stage units. */
  dx: number;
  dy: number;
  /** Angle (deg) and length of its connector, from the Resources dot's rim. */
  angle: number;
  length: number;
};

/** Lays out the top-level functions (one dot each). */
export function hubDots(fns: readonly PrompteaFunction[]): HubDot[] {
  const primaryIndex = fns.findIndex((f) => f.primary);
  const positions = dotPositions(fns.length, {
    primaryIndex,
    startAngle: RING.startAngle,
    rx: RING.rx,
    ry: RING.ry,
    primaryRadius: RING.primaryRadius,
  });
  const ox = VIEW.w / 2;
  const oy = VIEW.h / 2;
  return fns.map((fn, i) => {
    const pos = positions[i];
    const cx = ox + pos.x * ox;
    const cy = oy + pos.y * oy;
    const dx = cx - ox;
    const dy = cy - oy;
    const len = Math.hypot(dx, dy) || 1;
    // Start where the ray leaves the logo's clear ellipse; end just short of the bubble.
    const t0 = 1 / Math.sqrt((dx / LOGO_CLEAR.a) ** 2 + (dy / LOGO_CLEAR.b) ** 2);
    const r = fn.primary ? DOT_R.primary : DOT_R.regular;
    const t1 = Math.max(t0, 1 - (r + LINE_GAP) / len);
    return {
      fn,
      pos,
      cx: r2(cx),
      cy: r2(cy),
      left: `${r2((cx / VIEW.w) * 100)}%`,
      top: `${r2((cy / VIEW.h) * 100)}%`,
      line: { x1: r2(ox + dx * t0), y1: r2(oy + dy * t0), x2: r2(ox + dx * t1), y2: r2(oy + dy * t1) },
      labelSide: pos.y < -0.3 ? "above" : "below",
      // The bottom-centre dot (Analyzer) opens its card to the left: on the
      // right, its 15rem card covered the next dot's label.
      tipSide:
        Math.abs(pos.y) < 0.35 && Math.abs(pos.x) > 0.6
          ? pos.x < 0
            ? "below-start"
            : "below-end"
          : pos.x > 0.05 || (Math.abs(pos.x) < 0.1 && pos.y > 0.5)
            ? "left"
            : "right",
    };
  });
}

/** Lays out a group's children on an arc beside it (the Resources fan). */
export function hubFan(children: readonly PrompteaFunction[], parent: Pick<HubDot, "pos">): HubChild[] {
  const n = children.length;
  // Spread the arc on the side facing away from the logo (mirror it for a dot on the left).
  const mirror = parent.pos.x < 0;
  return children.map((fn, i) => {
    const a0 = n > 1 ? FAN.from + ((FAN.to - FAN.from) * i) / (n - 1) : (FAN.from + FAN.to) / 2;
    const a = mirror ? 180 - a0 : a0;
    const rad = (a * Math.PI) / 180;
    return {
      fn,
      dx: r2(Math.cos(rad) * FAN.radius),
      dy: r2(Math.sin(rad) * FAN.radius),
      angle: r2(a),
      length: FAN.radius - DOT_R.regular,
    };
  });
}
