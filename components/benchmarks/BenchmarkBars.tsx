// components/benchmarks/BenchmarkBars.tsx
//
// v1.8.0 — horizontal top-N bar chart for ONE benchmark, in plain HTML/CSS
// (no chart library). Each row names the model and its provider in text and
// prints the value, so colour is never the only cue; the bar and the thin
// error whisker (± stddev between runs, when the source reports one) are
// decoration over that text.
//
// Accessibility: a textual description of every bar (the same data as the table
// below it) and, since v1.8.7, the rows themselves are an ordered list whose
// model names are buttons that open the model's analysis (the bars and the axis
// are decoration, aria-hidden). Under prefers-reduced-motion the bars simply appear.

import type { BarChartModel } from "@/lib/benchmarks/chart";
import { providerColor } from "@/lib/benchmarks/chart";
import { formatScore } from "@/lib/benchmarks/normalize";
import type { BenchmarkDef } from "@/lib/benchmarks/catalog";
import { INTL_LOCALE, type Lang } from "@/lib/domain";
import ProviderMark from "./ProviderMark";

export type BarsCopy = {
  title: string; // "Top {n} · {benchmark}"
  desc: string; // "Bar chart: top {n} of {benchmark} ({metric}). {items}"
  axisNote: string; // "Axis starts at {min}…"
  errorNote: string;
  showingOf: string; // "Showing {n} of {total} models"
};

function fmtAxis(v: number, metric: BenchmarkDef["metric"], lang: Lang) {
  const locale = INTL_LOCALE[lang];
  if (metric === "accuracy" || metric === "f1") return `${v.toLocaleString(locale)}%`;
  return v.toLocaleString(locale);
}

export default function BenchmarkBars({
  model,
  def,
  lang,
  copy,
  highlightId,
  onHighlight,
  onOpen,
  openLabel,
}: {
  model: BarChartModel;
  def: BenchmarkDef;
  lang: Lang;
  copy: BarsCopy;
  highlightId?: string | null;
  onHighlight?: (id: string | null) => void;
  /** v1.8.7 — opens the model's analysis. */
  onOpen?: (id: string) => void;
  /** "Analysis of {name}" */
  openLabel?: string;
}) {
  const n = model.bars.length;
  const title = copy.title.replace("{n}", String(n)).replace("{benchmark}", def.label[lang]);
  const items = model.bars
    .map((b) => `${b.rank}. ${b.name} (${b.providerLabel}): ${formatScore(def.metric === "accuracy" || def.metric === "f1" ? b.value / 100 : b.value, def.metric, lang)}`)
    .join("; ");
  const desc = copy.desc
    .replace("{n}", String(n))
    .replace("{benchmark}", def.label[lang])
    .replace("{metric}", def.metricLabel[lang])
    .replace("{items}", items);
  const hasError = model.bars.some((b) => b.spread !== null);

  return (
    <figure className="m-0" aria-labelledby="bm-bars-title" aria-describedby="bm-bars-desc">
      <p id="bm-bars-desc" className="sr-only">
        {desc}
      </p>
      <figcaption id="bm-bars-title" className="bm-fig-title">
        {title}
      </figcaption>
      <p className="mt-1 text-xs text-ink-faint" aria-hidden="true">
        {def.metricLabel[lang]} · {copy.showingOf.replace("{n}", String(n)).replace("{total}", String(model.total))}
      </p>

      <div className="relative mt-5" key={def.key}>
        {/* Grid lines at the axis ticks */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 right-0">
          {model.ticks.map((t) => (
            <span
              key={t}
              className="bm-gridline absolute inset-y-0 w-px"
              style={{ left: `${((t - model.axisMin) / (model.axisMax - model.axisMin || 1)) * 100}%` }}
            />
          ))}
        </div>

        <ol className="bm-bars relative m-0 grid list-none grid-cols-1 gap-1 p-0" data-dim={highlightId ? "" : undefined}>
          {model.bars.map((b, i) => {
            const active = highlightId === b.modelId;
            return (
              <li
                key={b.modelId}
                className="bm-bar-row"
                data-active={active || undefined}
                onMouseEnter={onHighlight ? () => onHighlight(b.modelId) : undefined}
                onMouseLeave={onHighlight ? () => onHighlight(null) : undefined}
              >
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-baseline">
                    <span className="bm-rank shrink-0">{b.rank}</span>
                    {onOpen ? (
                      <button
                        type="button"
                        onClick={() => onOpen(b.modelId)}
                        className="bm-model-link min-w-0 truncate font-medium text-ink"
                        aria-label={openLabel ? openLabel.replace("{name}", b.name) : undefined}
                        aria-haspopup="dialog"
                      >
                        {b.name}
                      </button>
                    ) : (
                      <span className="min-w-0 truncate font-medium text-ink">{b.name}</span>
                    )}
                    <span className="bm-bar-provider ml-2 flex min-w-[3.5rem] shrink-[4] items-center gap-1.5 text-xs text-ink-faint">
                      <ProviderMark provider={b.provider} size={8} />
                      <span className="min-w-0 truncate">{b.providerLabel}</span>
                    </span>
                  </span>
                  <span className="bm-value shrink-0 tabular-nums">
                    {formatScore(def.metric === "accuracy" || def.metric === "f1" ? b.value / 100 : b.value, def.metric, lang)}
                  </span>
                </div>
                <div aria-hidden="true" className="bm-bar-track relative mt-1.5">
                  <div
                    className="bm-bar-fill absolute inset-y-0 left-0"
                    style={{
                      width: `${(b.ratio * 100).toFixed(2)}%`,
                      background: providerColor(b.provider),
                      animationDelay: `${Math.min(i, 12) * 40}ms`,
                    }}
                  />
                  {b.low !== null && b.high !== null ? (
                    <>
                      <span className="bm-whisker absolute top-1/2 h-px -translate-y-1/2" style={{ left: `${b.low * 100}%`, width: `${(b.high - b.low) * 100}%` }} />
                      <span className="bm-whisker absolute -top-[2px] -bottom-[2px] w-px" style={{ left: `${b.low * 100}%` }} />
                      <span className="bm-whisker absolute -top-[2px] -bottom-[2px] w-px" style={{ left: `${b.high * 100}%` }} />
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>

        {/* Axis labels */}
        <div aria-hidden="true" className="relative mt-2.5 h-4 text-[10px] tabular-nums text-ink-faint">
          {model.ticks.map((t) => {
            const p = ((t - model.axisMin) / (model.axisMax - model.axisMin || 1)) * 100;
            return (
              <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${p}%` }}>
                {fmtAxis(t, def.metric, lang)}
              </span>
            );
          })}
        </div>
      </div>

      {model.truncatedAxis || hasError ? (
        <p className="mt-3 text-[11px] leading-snug text-ink-faint" aria-hidden="true">
          {model.truncatedAxis ? copy.axisNote.replace("{min}", fmtAxis(model.axisMin, def.metric, lang)) : null}
          {model.truncatedAxis && hasError ? " " : null}
          {hasError ? copy.errorNote : null}
        </p>
      ) : null}
    </figure>
  );
}
