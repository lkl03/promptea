"use client";

// components/flow/FlowEdges.tsx
//
// v2.0.0 (Flujo v2) — the real dependency edges of the tree: one cubic path
// from each step a card uses (or from the main task, for the first row) to the
// card, drawn as an aria-hidden SVG behind the cards. Decorative: every card
// already says which steps it uses, in text.
//
// Measured, not guessed: positions come from getBoundingClientRect relative
// to `.flow-tree`, re-measured by a ResizeObserver on the tree and on every
// node (a card that opens its prompt grows). While the edges are mounted the
// tree carries `data-edges="on"` and the CSS trunk and buses (the no-JS and
// one-column fallback) step aside. The edges of the hovered or focused card
// are highlighted; the draw-in and the flow along them only run under
// `prefers-reduced-motion: no-preference` (flow.css).

import { useCallback, useLayoutEffect, useState, type RefObject } from "react";
import type { FlowPlan } from "@/lib/flow/types";

type Edge = { id: string; d: string; to: string; from: string };

type Props = {
  treeRef: RefObject<HTMLElement | null>;
  plan: FlowPlan;
  /** Key of the hovered or focused step: its incoming edges are highlighted. */
  activeKey: string | null;
  enabled: boolean;
};

export default function FlowEdges({ treeRef, plan, activeKey, enabled }: Props) {
  const [box, setBox] = useState<{ w: number; h: number; edges: Edge[] } | null>(null);

  const measure = useCallback(() => {
    const tree = treeRef.current;
    if (!tree) return;
    const origin = tree.getBoundingClientRect();
    const rectOf = (key: string) => tree.querySelector<HTMLElement>(`[data-flow-node="${key}"]`)?.getBoundingClientRect() ?? null;
    const root = rectOf("root");
    const keyOfId = new Map(plan.steps.map((s) => [s.id, s.key]));
    const edges: Edge[] = [];
    for (const step of plan.steps) {
      const to = rectOf(step.key);
      if (!to) continue;
      const sources = step.dependsOn.length > 0 ? step.dependsOn.map((id) => keyOfId.get(id)!).filter(Boolean) : ["root"];
      for (const fromKey of sources) {
        const from = fromKey === "root" ? root : rectOf(fromKey);
        if (!from) continue;
        const x1 = from.left + from.width / 2 - origin.left;
        const y1 = from.bottom - origin.top;
        const x2 = to.left + to.width / 2 - origin.left;
        const y2 = to.top - origin.top;
        if (y2 <= y1) continue;
        const dy = Math.min(80, (y2 - y1) / 2);
        const r = (n: number) => Math.round(n * 10) / 10;
        edges.push({
          id: `${fromKey}-${step.key}`,
          from: fromKey,
          to: step.key,
          d: `M${r(x1)} ${r(y1)} C${r(x1)} ${r(y1 + dy)} ${r(x2)} ${r(y2 - dy)} ${r(x2)} ${r(y2)}`,
        });
      }
    }
    setBox({ w: Math.round(origin.width), h: Math.round(origin.height), edges });
  }, [plan, treeRef]);

  useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!tree || !enabled) {
      tree?.removeAttribute("data-edges");
      setBox(null);
      return;
    }
    measure();
    tree.setAttribute("data-edges", "on");
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(tree);
    tree.querySelectorAll("[data-flow-node]").forEach((el) => ro.observe(el));
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      tree.removeAttribute("data-edges");
    };
  }, [enabled, measure, treeRef]);

  if (!enabled || !box) return null;
  return (
    <svg className="flow-edges" width={box.w} height={box.h} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true" focusable="false">
      {box.edges.map((e, i) => (
        <path
          key={e.id}
          d={e.d}
          pathLength={1}
          className="flow-edge"
          data-active={activeKey && (e.to === activeKey || e.from === activeKey) ? "true" : undefined}
          style={{ ["--edge-i" as string]: i }}
        />
      ))}
      {/* The flow along the highlighted edges: mounted on hover, so the draw-in never replays. */}
      {activeKey
        ? box.edges
            .filter((e) => e.to === activeKey || e.from === activeKey)
            .map((e) => <path key={`pulse-${e.id}`} d={e.d} pathLength={1} className="flow-edge-pulse" />)
        : null}
    </svg>
  );
}
