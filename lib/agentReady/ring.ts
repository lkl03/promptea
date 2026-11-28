// lib/agentReady/ring.ts
//
// v1.9.1 — the geometry of the score ring: one arc per check, in catalogue
// order, each as long as the points the check is worth, so the ring is the 100
// points. Pure (no React), so the interactive ring (components/agentReady/
// ScoreRing.tsx) and the static one on the home page share it.

import { CHECK_IDS, type CheckId } from "./types";
import { CHECK_WEIGHTS } from "./weights";

export const RING_SIZE = 200;
export const RING_RADIUS = 84;
/** Gap between two segments, in points of the 100. */
const GAP = 0.5;
const C = RING_SIZE / 2;

function point(angle: number): string {
  const a = ((angle - 90) * Math.PI) / 180;
  return `${(C + RING_RADIUS * Math.cos(a)).toFixed(3)} ${(C + RING_RADIUS * Math.sin(a)).toFixed(3)}`;
}

/** An arc of the ring between two angles, in degrees clockwise from 12 o'clock. */
export function ringArc(from: number, to: number): string {
  return `M ${point(from)} A ${RING_RADIUS} ${RING_RADIUS} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

export type RingSegment = { id: CheckId; d: string };

export function ringSegments(): RingSegment[] {
  const out: RingSegment[] = [];
  let at = 0;
  for (const id of CHECK_IDS) {
    const w = CHECK_WEIGHTS[id];
    out.push({ id, d: ringArc(((at + GAP / 2) / 100) * 360, ((at + w - GAP / 2) / 100) * 360) });
    at += w;
  }
  return out;
}
