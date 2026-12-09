"use client";

// components/matcher/MatcherResults.tsx
//
// Presentation for a deterministic match result: primary recommendation,
// ranked alternatives with trade-offs, detected signals, and prompt
// adaptation advice. All strings come from the server result (already in
// the UI language) or the matcher dictionary.
//
// v2.0.0 — Pure Glass. The pick is one glass pane ranked 01 with a large
// score and a thin match meter; the alternatives are an ordered list of glass
// cards (02, 03…) that lift on hover; advice sits on dense panes (long text).
// Entrances use the global reveal layer (data-reveal / data-reveal-stagger,
// components/motion/Reveal picks up client-inserted nodes); everything is
// visible without JS and under reduced motion. Section CSS: tools.css.

import type { CSSProperties } from "react";
import type { MatchResult } from "@/lib/matcher/types";
import type { MatcherDict } from "@/lib/uiDict";
import { PUNCT } from "@/lib/domain";

function confidenceLabel(dict: MatcherDict, confidence: MatchResult["confidence"]): string {
  if (confidence === "high") return dict.confidenceHigh;
  if (confidence === "medium") return dict.confidenceMedium;
  return dict.confidenceLow;
}

function confidenceBadgeClass(confidence: MatchResult["confidence"]): string {
  if (confidence === "high") return "badge badge-success";
  if (confidence === "medium") return "badge badge-info";
  return "badge badge-warning";
}

/** How many of the three confidence pips are lit. */
function confidenceLevel(confidence: MatchResult["confidence"]): number {
  return confidence === "high" ? 3 : confidence === "medium" ? 2 : 1;
}

const rank = (n: number) => String(n).padStart(2, "0");

/** A thin match meter. Decorative: the number next to it is the content. */
function Meter({ value, strong = false }: { value: number; strong?: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div aria-hidden="true" className={["matcher-meter", strong ? "is-strong" : ""].join(" ")}>
      <div className="matcher-meter-fill" style={{ "--v": v / 100 } as CSSProperties} />
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="matcher-tip-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

function SwitchIcon() {
  return (
    <svg viewBox="0 0 16 16" className="matcher-tip-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13" />
    </svg>
  );
}

export default function MatcherResults({
  result,
  dict,
  onImprove,
}: {
  result: MatchResult;
  dict: MatcherDict;
  onImprove: () => void;
}) {
  const { primary, alternatives } = result;
  const colon = PUNCT[result.lang].colon;
  const level = confidenceLevel(result.confidence);

  return (
    <div className="matcher-results space-y-6" aria-live="polite">
      {/* Primary recommendation */}
      <section className="surface matcher-primary p-5 sm:p-8" aria-labelledby="matcher-primary-title" data-reveal="scale" data-bubbles-keepout>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="matcher-eyebrow">
              <span className="matcher-rank" aria-hidden="true">
                {rank(1)}
              </span>
              {dict.bestFit}
            </p>
            <h2 id="matcher-primary-title" className="font-title mt-3 text-4xl font-light leading-[1.05] tracking-[-0.035em] text-ink sm:text-5xl">
              {primary.productLabel}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              {dict.recommendedModel}
              {colon}
              <span className="font-medium text-ink">{primary.modelLabel}</span>
            </p>
          </div>

          <div className="matcher-score sm:w-48 sm:shrink-0 sm:text-right">
            <p className="flex items-baseline gap-1 sm:justify-end">
              <span className="font-title text-5xl font-light leading-none tabular-nums text-ink sm:text-6xl">{primary.score}</span>
              <span className="text-sm text-ink-faint">/100</span>
            </p>
            <p className="mt-1.5 text-xs text-ink-faint">{dict.matchScore}</p>
            <div className="mt-3">
              <Meter value={primary.score} strong />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className={confidenceBadgeClass(result.confidence)}>
            <span className="matcher-pips" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= level ? "is-on" : ""} />
              ))}
            </span>
            {dict.confidenceLabel}
            {colon}
            {confidenceLabel(dict, result.confidence)}
          </span>
          {result.isTie && <span className="badge badge-neutral">{dict.tieNote}</span>}
        </div>

        {result.isTie && result.tieBreaker && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{result.tieBreaker}</p>}
        {result.confidence === "low" && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{dict.lowConfidenceHint}</p>}

        <div className="matcher-rule my-6 sm:my-7" aria-hidden="true" />

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10">
          <div>
            <h3 className="matcher-h3">{dict.reasonsTitle}</h3>
            <ol className="matcher-reasons mt-3">
              {primary.reasons.map((reason, i) => (
                <li key={i}>
                  <span className="matcher-reason-n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ol>
          </div>

          {result.detected.signals.length > 0 && (
            <div>
              <h3 className="matcher-h3">{dict.signalsTitle}</h3>
              <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
                {result.detected.signals.map((signal) => (
                  <li key={signal.id} className="matcher-signal">
                    {signal.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-8 flex">
          <button type="button" className="btn btn-primary h-12 w-full px-7 text-[15px] sm:w-auto" onClick={onImprove}>
            {dict.improveCta}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      {/* Ranked alternatives */}
      {alternatives.length > 0 && (
        <section aria-labelledby="matcher-alt-title">
          <h3 id="matcher-alt-title" className="matcher-section-title" data-reveal>
            {dict.alternativesTitle}
          </h3>
          <ol className="mt-4 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3" data-reveal-stagger>
            {alternatives.map((alt, i) => (
              <li key={alt.modelId} className="surface matcher-alt p-5" data-glass-hover>
                <div className="flex items-start justify-between gap-3">
                  <span className="matcher-rank" aria-hidden="true">
                    {rank(i + 2)}
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-ink">
                    {alt.score}
                    <span className="text-ink-faint">/100</span>
                  </span>
                </div>
                <p className="font-title mt-4 text-xl font-normal tracking-[-0.02em] text-ink">{alt.productLabel}</p>
                <p className="mt-0.5 text-xs text-ink-faint">{alt.modelLabel}</p>
                <div className="mt-4">
                  <Meter value={alt.score} />
                </div>
                {(alt.bestAt || alt.tradeoff) && (
                  <dl className="matcher-alt-notes mt-4 space-y-2 text-xs leading-relaxed text-ink-muted">
                    {alt.bestAt && (
                      <div>
                        <dt className="font-medium text-success">{dict.bestAtLabel}</dt> <dd>{alt.bestAt}</dd>
                      </div>
                    )}
                    {alt.tradeoff && (
                      <div>
                        <dt className="font-medium text-warning">{dict.tradeoffLabel}</dt> <dd>{alt.tradeoff}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Adaptation + switching advice */}
      {(result.advice.adaptation.length > 0 || result.advice.switching.length > 0) && (
        <section className="grid gap-3 sm:grid-cols-2" data-reveal-stagger>
          {result.advice.adaptation.length > 0 && (
            <div className="surface surface-dense matcher-advice p-5 sm:p-6">
              <h3 className="matcher-h3">{dict.adaptationTitle}</h3>
              <ul className="matcher-tips mt-3">
                {result.advice.adaptation.map((tip, i) => (
                  <li key={i}>
                    <CheckIcon />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.advice.switching.length > 0 && (
            <div className="surface surface-dense matcher-advice p-5 sm:p-6">
              <h3 className="matcher-h3">{dict.switchingTitle}</h3>
              <ul className="matcher-tips mt-3">
                {result.advice.switching.map((tip, i) => (
                  <li key={i}>
                    <SwitchIcon />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
