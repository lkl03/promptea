"use client";

// Score header: animated quality ring + human headline + meta badges.
// v2.0.0: the ring is a greyscale dial; the semantic colour stays on the arc
// and the number only (the headline is plain ink).

import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalyzeResponse } from "@/lib/analyzeClient";
import { tpl } from "@/components/analyzer/format";
import { ANALYZER_UI } from "@/components/analyzer/copy";
import { pick, type Lang } from "@/lib/domain";

type ResultsDict = Record<string, string>;

export function ringColorClass(score: number) {
  if (score < 50) return "text-danger";
  if (score < 75) return "text-warning";
  return "text-success";
}

function qualitativeLabel(score: number, dict: ResultsDict): string {
  if (score <= 30) return dict.qualityWeak;
  if (score <= 60) return dict.qualityFair;
  if (score <= 85) return dict.qualityGood;
  return dict.qualityExcellent;
}

/** 50 ticks around the dial, a major one every 10 points. */
const TICKS = Array.from({ length: 50 }, (_, i) => i);

function QualityRing({
  score,
  label,
  qualLabel,
  outOf,
}: {
  score: number;
  label: string;
  qualLabel: string;
  outOf: string;
}) {
  // v2.0.0 (Pure Glass): a greyscale instrument dial. Only the arc and the
  // number carry the score colour (currentColor from ringColorClass).
  const size = 160;
  const stroke = 7;
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  const clamped = Math.max(0, Math.min(100, score));
  const targetOffset = useMemo(() => circumference * (1 - clamped / 100), [clamped, circumference]);

  const [ready, setReady] = useState(false);
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Async (timeout) state updates only — avoids sync-setState-in-effect
    // cascades. The ring animates from empty on each new score.
    const down = window.setTimeout(() => setReady(false), 0);
    const up = window.setTimeout(() => setReady(true), 80);
    return () => {
      window.clearTimeout(down);
      window.clearTimeout(up);
    };
  }, [clamped]);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0 : 1100;
    const start = performance.now();
    const tick = (now: number) => {
      const p = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setDisplay(Math.round(clamped * eased));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    // rAF is throttled in background tabs — guarantee the final value lands.
    const settle = window.setTimeout(() => setDisplay(clamped), duration + 150);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.clearTimeout(settle);
    };
  }, [clamped]);

  const dashOffset = ready ? targetOffset : circumference;
  const c = size / 2;

  return (
    <div className={["az-ring", ringColorClass(clamped)].join(" ")} role="img" aria-label={`${clamped}% — ${qualLabel}`}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {TICKS.map((i) => {
          const major = i % 5 === 0;
          const a = (i / TICKS.length) * Math.PI * 2 - Math.PI / 2;
          const r1 = major ? 70 : 72;
          const r2 = 76;
          return (
            <line
              key={i}
              className="az-ring-tick"
              data-major={major}
              x1={c + r1 * Math.cos(a)}
              y1={c + r1 * Math.sin(a)}
              x2={c + r2 * Math.cos(a)}
              y2={c + r2 * Math.sin(a)}
              strokeWidth={major ? 1.4 : 1}
              strokeLinecap="round"
            />
          );
        })}
        <circle className="az-ring-track" cx={c} cy={c} r={radius} fill="none" strokeWidth={stroke} />
        <circle
          className="az-ring-arc"
          cx={c}
          cy={c}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${c} ${c})`}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
        <div className="az-ring-num tabular-nums">{display}</div>
        <div className="mt-1 text-[10.5px] text-ink-faint">{outOf}</div>
        <div className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-muted">{qualLabel}</div>
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}

export default function ScoreCard({
  dict,
  lang,
  result,
}: {
  dict: ResultsDict;
  lang: Lang;
  result: AnalyzeResponse;
}) {
  const explainLines = (result.meta.scoreExplain ?? [])
    .map((x) => String(x ?? "").trim())
    .filter((x) => x.length > 0);

  const headline = explainLines[0] ?? "";
  const explainBullets = explainLines.slice(1, 3);

  const conf = Number(result.meta.confidence);
  const confBadge = !Number.isFinite(conf)
    ? null
    : conf >= 75
    ? { label: dict.confidenceHigh, cls: "badge-neutral" }
    : conf >= 50
    ? { label: dict.confidenceMedium, cls: "badge-neutral" }
    : { label: dict.confidenceLow, cls: "badge-neutral" };

  // v1.8.0: before → after, shown only when the optimized prompt scores
  // differently (an unchanged prompt keeps the same score by definition).
  const afterRaw = Number(result.meta.optimizedScore);
  const after = Number.isFinite(afterRaw) ? Math.round(afterRaw) : null;
  const delta = after === null ? 0 : after - (result.score ?? 0);
  const afterBadge =
    after !== null && delta !== 0 && dict.optimizedScore
      ? tpl(dict.optimizedScore, { score: after, delta: delta > 0 ? `+${delta}` : String(delta) })
      : null;

  const attachmentsCount = Number(result.meta.attachmentsCount ?? 0);
  const words = Number(result.stats?.words ?? 0);
  const tokens = Number(result.stats?.approxTokens ?? 0);
  const wordsLabel = pick(lang, { es: "palabras", en: "words", pt: "palavras", zh: "词" });
  const outOf = ANALYZER_UI.outOf[lang];

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
      <QualityRing
        score={result.score ?? 0}
        label={dict.quality}
        qualLabel={qualitativeLabel(result.score ?? 0, dict)}
        outOf={outOf}
      />

      <div className="w-full min-w-0 space-y-3 text-center sm:text-start">
        <div className="az-kicker">{dict.quality}</div>
        <p className="font-title text-xl font-normal leading-snug tracking-[-0.02em] text-ink sm:text-[1.4rem]">{headline}</p>

        {/* v2.2.0: what the number is, said next to the number. */}
        {dict.scoreScope ? (
          <p className="text-xs leading-relaxed text-ink-faint" data-score-scope>
            {dict.scoreScope}
            {result.meta.promptTest === true && dict.scoreScopeTest ? ` ${dict.scoreScopeTest}` : ""}
          </p>
        ) : null}

        {explainBullets.length > 0 && (
          <ul className="space-y-1.5 text-sm text-ink-muted">
            {explainBullets.map((line) => (
              <li key={line} className="flex items-start justify-center gap-2.5 sm:justify-start">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink-faint" aria-hidden />
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-xs text-ink-faint sm:justify-start">
          <span className="badge badge-neutral tabular-nums">{`${words} ${wordsLabel} · ~${tokens} tokens`}</span>
          {confBadge && <span className={["badge", confBadge.cls].join(" ")}>{confBadge.label}</span>}
          {afterBadge && (
            <span
              className={["badge tabular-nums", delta > 0 ? "badge-success" : "badge-neutral"].join(" ")}
              title={dict.optimizedScoreHint}
            >
              {afterBadge}
            </span>
          )}
          {attachmentsCount > 0 && (
            <span className="badge badge-neutral">
              {tpl(attachmentsCount === 1 ? dict.filesUsed_one : dict.filesUsed_other, { n: attachmentsCount })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
