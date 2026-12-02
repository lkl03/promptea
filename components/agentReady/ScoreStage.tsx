"use client";

// components/agentReady/ScoreStage.tsx
//
// v1.9.1 — the scan and the score are one block. It replaces ScanPipeline and
// ScoreHeader (v1.9.0): the ring of 21 checks stays mounted from the first
// request to the result, so nothing is swapped out when the scan ends; the
// segments it lit during the scan are the score.
//
//   scanning  the ring fills in check by check; next to it, the 12 requests the
//             scanner makes, each lighting up when the site answers;
//   result    the number settles in the ring's centre; next to it, the site,
//             the level in words, how many checks pass / are partial / are
//             missing, the six categories and the actions on the audit.
//
// Same data as v1.9.0, in one place and with less text on screen: the name and
// status of a check appear when its segment is hovered, focused or tapped.
//
// v1.9.3 — under the level, the score in two parts (TierSplit): core signals and
// emerging ones. Hovering a part lights its segments, as a category does.

import { useEffect, useState } from "react";

import { CATEGORIES, CHECK_IDS, PROBE_KEYS, type Audit, type Category, type CheckId, type CheckStatus, type ProbeKey, type Tier } from "@/lib/agentReady/types";
import { CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import type { AgentReadyDict } from "@/lib/uiDict";
import ScoreRing from "./ScoreRing";
import TierSplit from "./TierSplit";
import { fmt, hostOf, useReducedMotion } from "./shared";

export type ProbeState = { ok: boolean; status: number } | undefined;

function useCountUp(target: number, run: boolean, reduced: boolean): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the count-up is skipped under reduced motion
      setShown(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1100);
      setShown(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, reduced]);
  return run ? shown : 0;
}

const num = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(1));

type Props = {
  dict: AgentReadyDict;
  lang: string;
  phase: "scanning" | "result";
  site: string;
  probes: Partial<Record<ProbeKey, ProbeState>>;
  checks: Partial<Record<CheckId, CheckStatus>>;
  audit: Audit | null;
  canShare: boolean;
  onRescan: () => void;
  onNew: () => void;
  onShare: () => void;
  /** A segment of an open check was chosen: take the person to its card. */
  onSelectCheck: (id: CheckId) => void;
  /** Extra actions on the audit (the report button). */
  actions?: React.ReactNode;
};

export default function ScoreStage({ dict, lang, phase, site, probes, checks, audit, canShare, onRescan, onNew, onShare, onSelectCheck, actions }: Props) {
  const t = dict.score;
  const p = dict.pipeline;
  const reduced = useReducedMotion();
  const result = phase === "result" && audit !== null;
  const shown = useCountUp(audit?.score ?? 0, result, reduced);
  const [active, setActive] = useState<CheckId | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [tier, setTier] = useState<Tier | null>(null);

  const statuses: Partial<Record<CheckId, CheckStatus>> = result ? Object.fromEntries(audit.checks.map((c) => [c.id, c.status])) : checks;
  const byId = result ? new Map(audit.checks.map((c) => [c.id, c])) : null;
  const doneChecks = CHECK_IDS.filter((id) => statuses[id]).length;
  const probesDone = PROBE_KEYS.filter((k) => probes[k]).length;
  const checking = probesDone === PROBE_KEYS.length;
  const count = (s: CheckStatus) => CHECK_IDS.filter((id) => statuses[id] === s).length;

  const describe = (id: CheckId): string => {
    const status = statuses[id];
    const title = dict.checks[id].title;
    if (!status) return title;
    const points = byId?.get(id)?.points ?? (status === "pass" ? CHECK_WEIGHTS[id] : status === "warn" ? CHECK_WEIGHTS[id] / 2 : 0);
    return fmt(t.segment, {
      title,
      status: dict.status[status],
      points: num(points),
      max: CHECK_WEIGHTS[id],
    });
  };

  const level = result ? t.levels[audit.level] : "";
  const date = result
    ? new Intl.DateTimeFormat(lang, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(audit.scannedAt))
    : "";

  return (
    <section id="ar-score" className="surface ar-hero ar-phase scroll-mt-20" data-phase={phase} data-level={result ? audit.level : undefined} aria-label={t.label} aria-busy={!result}>
      <div className="ar-hero-ring">
        <ScoreRing
          statuses={statuses}
          label={result ? `${fmt(t.aria, { score: audit.score, level })} ${t.ringAria}` : p.checksAria}
          describe={describe}
          scanning={!result}
          highlight={category ?? tier}
          onActive={setActive}
          onSelect={(id) => {
            if (statuses[id] && statuses[id] !== "pass") onSelectCheck(id);
          }}
        >
          {result ? (
            <div className="ar-ring-score" aria-hidden="true">
              <span className="ar-ring-number font-title">{shown}</span>
              <span className="ar-ring-unit">{t.outOf}</span>
            </div>
          ) : (
            <div className="ar-ring-score" aria-hidden="true">
              <span className="ar-ring-number ar-ring-number-sm font-title">
                {doneChecks}
                <span className="ar-ring-total">/{CHECK_IDS.length}</span>
              </span>
            </div>
          )}
        </ScoreRing>
      </div>

      <div className="ar-hero-body">
        {result ? (
          <div className="ar-hero-result">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t.label}</p>
            <h2 className="mt-1 font-title text-2xl font-semibold break-words sm:text-3xl">{hostOf(audit.pageUrl)}</h2>
            <p className="ar-level mt-1 font-title text-lg font-semibold">{level}</p>
            {/* One line that changes with the segment under the pointer or the focus; the level's hint otherwise. */}
            <p className="ar-hero-caption mt-1 text-sm text-ink-muted" aria-live="polite">
              {active ? describe(active) : t.levelHints[audit.level]}
            </p>

            <TierSplit dict={dict} checks={audit.checks} active={tier} onActive={setTier} className="mt-4" />

            <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0">
              {(["pass", "warn", "fail"] as const).map((s) =>
                count(s) > 0 ? (
                  <li key={s} className={`badge ${s === "pass" ? "badge-success" : s === "warn" ? "badge-warning" : "badge-danger"}`}>
                    {fmt(t.count[s], { n: count(s) })}
                  </li>
                ) : null,
              )}
            </ul>

            <ul className="ar-cats m-0 mt-4 list-none p-0" onPointerLeave={() => setCategory(null)}>
              {audit.categories.map((c) => (
                <li key={c.category} className="ar-cat" data-on={category === c.category ? "true" : undefined} onPointerEnter={() => setCategory(c.category)}>
                  <span className="ar-cat-name">{dict.categories[c.category]}</span>
                  <span className="ar-cat-points tabular-nums">
                    {num(c.points)}/{c.max}
                  </span>
                  <span className="ar-bar" aria-hidden="true">
                    <span
                      style={{
                        ["--v" as string]: `${c.score}%`,
                        ["--bar" as string]: c.score >= 80 ? "var(--success)" : c.score >= 40 ? "var(--warning)" : "var(--danger)",
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {actions}
              <button type="button" className="btn btn-ghost h-9" onClick={onRescan}>
                {t.rescan}
              </button>
              <button type="button" className="btn btn-ghost h-9" onClick={onNew}>
                {t.newScan}
              </button>
              {canShare ? (
                <button type="button" className="btn btn-ghost h-9" onClick={onShare} title={t.shareHint}>
                  {t.share}
                </button>
              ) : null}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-faint">
              <span>
                {t.stack}: <span className="text-ink-muted">{t.stacks[audit.stack]}</span>
              </span>
              <span>{fmt(t.scanned, { date })}</span>
              <span>{fmt(p.summary, { n: audit.requests, ms: audit.durationMs })}</span>
            </p>
          </div>
        ) : (
          <div className="ar-hero-scan">
            <p className="font-title text-xl font-semibold break-words sm:text-2xl">{fmt(p.title, { site })}</p>
            <p className="mt-1 text-sm text-ink-muted" role="status">
              {checking ? p.checking : p.fetching}
            </p>
            <ol className="ar-probes mt-4" aria-label={p.probesAria}>
              {PROBE_KEYS.map((key, i) => {
                const probe = probes[key];
                const state = !probe ? "pending" : probe.ok ? "found" : "missing";
                return (
                  <li key={key} className="ar-probe" data-state={state} style={{ ["--i" as string]: i }}>
                    <span className="ar-probe-led" aria-hidden="true" />
                    <span className="min-w-0 truncate">{p.probes[key]}</span>
                    <span className="sr-only">{probe ? `: ${probe.ok ? p.found : p.missing}` : ""}</span>
                  </li>
                );
              })}
            </ol>
            <ul className="ar-cats ar-cats-scan m-0 mt-4 list-none p-0" aria-hidden="true">
              {CATEGORIES.map((c) => {
                const ids = CHECK_IDS.filter((id) => id.startsWith(`${c}.`));
                const done = ids.filter((id) => statuses[id]).length;
                return (
                  <li key={c} className="ar-cat" data-on={done === ids.length ? "true" : undefined}>
                    <span className="ar-cat-name">{dict.categories[c]}</span>
                    <span className="ar-cat-points tabular-nums">
                      {done}/{ids.length}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
