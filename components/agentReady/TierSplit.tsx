// components/agentReady/TierSplit.tsx
//
// v1.9.3 — the score in two parts, next to the ring: core signals (standards the
// web has used for years) and emerging signals (conventions made for agents since
// 2023). Promptea scored 100 and vercel.com 83 on the same checklist, which read
// as "Promptea is better than Vercel". Split, Vercel is 97 on core signals and
// what it lacks is early adoption of the new ones. Same checks, same total:
// tierScores() only regroups them (lib/agentReady/score.ts).
//
// Used by the result (ScoreStage, where hovering a part lights its segments on
// the ring) and by the printable report (ReportView).

import { tierScores } from "@/lib/agentReady/score";
import type { CheckResult, Tier } from "@/lib/agentReady/types";
import type { AgentReadyDict } from "@/lib/uiDict";
import { fmt } from "./shared";

const num = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(1));
const barColor = (score: number) => (score >= 80 ? "var(--success)" : score >= 40 ? "var(--warning)" : "var(--danger)");

type Props = {
  dict: AgentReadyDict;
  checks: readonly Pick<CheckResult, "id" | "weight" | "points">[];
  /** The part under the pointer (the result lights its segments on the ring). */
  active?: Tier | null;
  onActive?: (tier: Tier | null) => void;
  className?: string;
};

export default function TierSplit({ dict, checks, active = null, onActive, className }: Props) {
  const t = dict.score.tiers;
  const tiers = tierScores(checks);
  const max = Object.fromEntries(tiers.map((x) => [x.tier, x.max])) as Record<Tier, number>;
  return (
    <div className={["ar-tiers", className].filter(Boolean).join(" ")}>
      <ul className="ar-tiers-list m-0 list-none p-0" aria-label={t.label} onPointerLeave={onActive ? () => onActive(null) : undefined}>
        {tiers.map((x) => (
          <li
            key={x.tier}
            className="ar-tier"
            data-tier={x.tier}
            data-on={active === x.tier ? "true" : undefined}
            onPointerEnter={onActive ? () => onActive(x.tier) : undefined}
          >
            <p className="sr-only">{fmt(t.aria, { name: t.names[x.tier], score: x.score, points: num(x.points), max: x.max })}</p>
            <div className="ar-tier-head" aria-hidden="true">
              <span className="ar-tier-name">{t.names[x.tier]}</span>
              <span className="ar-tier-points tabular-nums">{fmt(t.points, { points: num(x.points), max: x.max })}</span>
            </div>
            <p className="ar-tier-score font-title tabular-nums" aria-hidden="true">
              {x.score}
              <span className="ar-tier-unit">/100</span>
            </p>
            <span className="ar-bar" aria-hidden="true">
              <span style={{ ["--v" as string]: `${x.score}%`, ["--bar" as string]: barColor(x.score) }} />
            </span>
            <p className="ar-tier-hint">{t.hints[x.tier]}</p>
          </li>
        ))}
      </ul>
      <p className="ar-tiers-note">{fmt(t.note, { core: max.core, emerging: max.emerging })}</p>
    </div>
  );
}
