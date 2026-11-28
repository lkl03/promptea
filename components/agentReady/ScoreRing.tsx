"use client";

// components/agentReady/ScoreRing.tsx
//
// v1.9.1 — the 21 checks as one ring. Each segment is a check and its length is
// the points the check is worth, so the ring IS the 100 points: the coloured
// share of it is the score. The same ring is on screen during the scan (the
// segments light up as each check finishes) and in the result (the number
// settles in its centre), so the scan visibly becomes the score.
//
// Keyboard: the ring is one tab stop; the arrow keys move from segment to
// segment (Home / End jump to the first / last) and Enter or Space selects one.
// The focused or hovered segment is reported to the parent, which shows its
// name and status in text next to the ring.

import { useMemo, useRef, useState } from "react";

import { CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { CHECK_IDS, type Category, type CheckId, type CheckStatus } from "@/lib/agentReady/types";

const SIZE = 200;
const C = SIZE / 2;
const R = 84;
/** Gap between two segments, in points of the 100. */
const GAP = 0.5;

function point(angle: number): string {
  const a = ((angle - 90) * Math.PI) / 180;
  return `${(C + R * Math.cos(a)).toFixed(3)} ${(C + R * Math.sin(a)).toFixed(3)}`;
}

function arc(from: number, to: number): string {
  return `M ${point(from)} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

type Segment = { id: CheckId; d: string };

/** One arc per check, in catalogue order, each as long as its weight. Pure. */
export function ringSegments(): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const id of CHECK_IDS) {
    const w = CHECK_WEIGHTS[id];
    out.push({
      id,
      d: arc(((at + GAP / 2) / 100) * 360, ((at + w - GAP / 2) / 100) * 360),
    });
    at += w;
  }
  return out;
}

type Props = {
  statuses: Partial<Record<CheckId, CheckStatus>>;
  /** Accessible name of the ring as a whole. */
  label: string;
  /** Accessible name of one segment. */
  describe: (id: CheckId) => string;
  /** True while the scan runs: shows the sweep and keeps the segments inert. */
  scanning: boolean;
  /** Segments of this category stay bright; the rest dim. */
  highlight?: Category | null;
  onActive?: (id: CheckId | null) => void;
  onSelect?: (id: CheckId) => void;
  children?: React.ReactNode;
};

export default function ScoreRing({ statuses, label, describe, scanning, highlight = null, onActive, onSelect, children }: Props) {
  const segments = useMemo(() => ringSegments(), []);
  const [current, setCurrent] = useState(0);
  const [active, setActive] = useState<CheckId | null>(null);
  const refs = useRef<Array<SVGPathElement | null>>([]);

  const activate = (id: CheckId | null) => {
    setActive(id);
    onActive?.(id);
  };

  const move = (to: number) => {
    const n = segments.length;
    const next = ((to % n) + n) % n;
    setCurrent(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="ar-ring" data-scanning={scanning} data-dim={highlight ? "true" : undefined}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={label}>
        <circle className="ar-ring-track" cx={C} cy={C} r={R} />
        {segments.map((s, i) => {
          const status = statuses[s.id];
          const interactive = !scanning && Boolean(status);
          return (
            <path
              key={s.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className="ar-ring-seg"
              d={s.d}
              data-status={status}
              data-active={active === s.id ? "true" : undefined}
              data-lit={highlight && s.id.startsWith(`${highlight}.`) ? "true" : undefined}
              style={{ ["--i" as string]: i }}
              role={interactive ? "button" : "img"}
              aria-label={describe(s.id)}
              tabIndex={interactive ? (i === current ? 0 : -1) : undefined}
              onPointerEnter={interactive ? () => activate(s.id) : undefined}
              onPointerLeave={interactive ? () => activate(null) : undefined}
              onFocus={interactive ? () => activate(s.id) : undefined}
              onBlur={interactive ? () => activate(null) : undefined}
              onClick={interactive ? () => onSelect?.(s.id) : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === "ArrowRight" || e.key === "ArrowDown") move(i + 1);
                      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(i - 1);
                      else if (e.key === "Home") move(0);
                      else if (e.key === "End") move(segments.length - 1);
                      else if (e.key === "Enter" || e.key === " ") onSelect?.(s.id);
                      else return;
                      e.preventDefault();
                    }
                  : undefined
              }
            />
          );
        })}
        {scanning ? (
          <g className="ar-ring-sweep" aria-hidden="true">
            <path d={arc(0, 46)} />
          </g>
        ) : null}
      </svg>
      <div className="ar-ring-center">{children}</div>
    </div>
  );
}
