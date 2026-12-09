"use client";

// components/agentReady/StageRail.tsx
//
// v1.9.1 — the journey as five steps: scan, score, readers, findings, agent.
// During the scan it shows where the audit is; in the result it is a list of
// links to the four sections, and it marks the one on screen. It stays at the
// top of the viewport while the result is scrolled (v2.0: under the site's
// floating bar while that one shows; a frosted pill like it).

import { useEffect, useState } from "react";

import type { AgentReadyDict } from "@/lib/uiDict";
import { scrollToEl } from "./shared";

export const RAIL_SECTIONS = ["score", "readers", "findings", "agent"] as const;
export type RailSection = (typeof RAIL_SECTIONS)[number];

type Props = {
  dict: AgentReadyDict;
  phase: "scanning" | "result";
  reduced: boolean;
};

export default function StageRail({ dict, phase, reduced }: Props) {
  const t = dict.rail;
  const [current, setCurrent] = useState<RailSection>("score");

  // Mark the section that crosses the upper third of the viewport.
  useEffect(() => {
    if (phase !== "result" || typeof IntersectionObserver === "undefined") return;
    const els = RAIL_SECTIONS.map((s) => document.getElementById(`ar-${s}`)).filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id.slice(3) as RailSection);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [phase]);

  const go = (s: RailSection) => {
    setCurrent(s);
    const el = document.getElementById(`ar-${s}`);
    if (el) scrollToEl(el, { block: "start", reduced });
  };

  return (
    <nav className="ar-rail" aria-label={t.aria} data-phase={phase}>
      <ol>
        <li className="ar-rail-step" data-state={phase === "scanning" ? "current" : "done"} aria-current={phase === "scanning" ? "step" : undefined}>
          <span className="ar-rail-num" aria-hidden="true">
            {phase === "scanning" ? 1 : "✓"}
          </span>
          <span className="ar-rail-label">{t.scan}</span>
        </li>
        {RAIL_SECTIONS.map((s, i) => {
          const on = phase === "result" && current === s;
          return (
            <li key={s} className="ar-rail-step" data-state={phase === "scanning" ? "todo" : on ? "current" : "idle"}>
              {phase === "result" ? (
                <button type="button" className="ar-rail-link" aria-current={on ? "true" : undefined} onClick={() => go(s)}>
                  <span className="ar-rail-num" aria-hidden="true">
                    {i + 2}
                  </span>
                  <span className="ar-rail-label">{t[s]}</span>
                </button>
              ) : (
                <>
                  <span className="ar-rail-num" aria-hidden="true">
                    {i + 2}
                  </span>
                  <span className="ar-rail-label">{t[s]}</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
