"use client";

// components/benchmarks/CompareView.tsx
//
// v1.8.7 — up to four models side by side, inside <BenchDialog>:
//   - grouped bars for the benchmarks they ALL share: one group per benchmark,
//     one bar per model, each group on its own benchmark's scale (0–100 for the
//     indices, accuracy and F1; Elo on an axis that starts near the lowest value,
//     and the chart says so). role="img" + a text description; the table below
//     is the equivalent;
//   - the table: every benchmark any of them is in (shared ones first), value in
//     that benchmark's metric and rank, the best of the row marked, "—" = not
//     measured; then prices and cost per score point (the calculator's chat
//     workload) for one shared benchmark;
//   - when they share no benchmark, it says so plainly instead of comparing.

import type { Comparison } from "@/lib/benchmarks/model";
import { costPerPoint, MAX_COMPARE } from "@/lib/benchmarks/model";
import { formatPrice, formatScore } from "@/lib/benchmarks/normalize";
import { COMPARE_SERIES, formatUsd, type ProviderShape } from "@/lib/benchmarks/chart";
import ProviderMark from "./ProviderMark";
import { INTL_LOCALE, type Lang } from "@/lib/domain";

export type CompareCopy = {
  checkbox: string; // "Compare {name}"
  col: string; // "Compare"
  bar: string; // "Comparing {n} of {max}"
  view: string;
  clear: string;
  title: string;
  close: string;
  intro: string;
  needTwo: string;
  noCommon: string;
  chartTitle: string;
  chartDesc: string; // "{items}"
  eloNote: string;
  colBenchmark: string;
  best: string;
  notMeasured: string;
  priceRow: string;
  costTitle: string;
  costIntro: string; // "{benchmark}"
  noCost: string;
  remove: string; // "Remove {name}"
  analyze: string; // "Analysis"
};

/**
 * Four series (v2.0.0 Pure Glass): the four most separable colours of the provider
 * palette (lib/benchmarks/chart.ts), each with its own shape in the swatches, so a
 * model is never told apart by colour alone. Contrast >= 6:1 on the dark glass.
 */
export const SERIES = COMPARE_SERIES;
const SERIES_SHAPES: readonly ProviderShape[] = ["circle", "square", "diamond", "triangle"];

function SeriesMark({ i, size = 10 }: { i: number; size?: number }) {
  return <ProviderMark color={SERIES[i]} shape={SERIES_SHAPES[i]} size={size} />;
}

function groupScale(values: number[], metric: string): { min: number; max: number } {
  if (metric === "elo") {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = Math.max(25, (hi - lo) * 0.25);
    return { min: Math.max(0, Math.floor((lo - pad) / 50) * 50), max: Math.ceil((hi + pad / 2) / 50) * 50 };
  }
  return { min: 0, max: Math.max(100, ...values) };
}

export default function CompareView({
  comparison,
  lang,
  copy,
  onRemove,
  onAnalyze,
  onClose,
  titleId,
}: {
  comparison: Comparison;
  lang: Lang;
  copy: CompareCopy;
  onRemove: (id: string) => void;
  onAnalyze: (id: string) => void;
  onClose: () => void;
  titleId: string;
}) {
  const locale = INTL_LOCALE[lang];
  const { models, rows, common } = comparison;
  const shared = rows.filter((r) => r.common);
  const costKey = common[0] ?? null;
  const hasElo = shared.some((r) => r.def.metric === "elo");
  const desc = copy.chartDesc.replace(
    "{items}",
    shared
      .map((r) => `${r.def.label[lang]}: ${r.cells.map((c, i) => `${models[i].name} ${c ? formatScore(c.value, r.def.metric, lang) : copy.notMeasured}`).join(", ")}`)
      .join("; ")
  );

  return (
    <>
      <header className="bm-dialog-head flex items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
        <div className="min-w-0">
          <h2 id={titleId} className="bm-dialog-title">
            {copy.title}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{copy.intro}</p>
        </div>
        <button type="button" onClick={onClose} className="btn-icon h-9 w-9 shrink-0" aria-label={copy.close} title={copy.close} data-autofocus>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6" data-lenis-prevent>
        {/* The models, with their colour */}
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {models.map((m, i) => (
            <li key={m.modelId} className="bm-chip flex items-center gap-2 !py-1 !pl-3 !pr-1">
              <SeriesMark i={i} />
              <button type="button" onClick={() => onAnalyze(m.modelId)} className="bm-model-link max-w-[16rem] truncate font-medium text-ink" title={copy.analyze}>
                {m.name}
              </button>
              <button type="button" onClick={() => onRemove(m.modelId)} className="btn-icon h-7 w-7" aria-label={copy.remove.replace("{name}", m.name)} title={copy.remove.replace("{name}", m.name)}>
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        {models.length < 2 ? (
          <p className="mt-4 text-sm text-ink-muted">{copy.needTwo.replace("{max}", String(MAX_COMPARE))}</p>
        ) : shared.length === 0 ? (
          <p role="note" className="bm-callout mt-5 text-sm text-ink" data-tone="warning">
            {copy.noCommon}
          </p>
        ) : (
          <figure className="m-0 mt-7" role="img" aria-label={copy.chartTitle} aria-describedby={`${titleId}-desc`}>
            <figcaption className="bm-dialog-h3" aria-hidden="true">
              {copy.chartTitle}
            </figcaption>
            <p id={`${titleId}-desc`} className="sr-only">
              {desc}
            </p>
            <div aria-hidden="true" className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {shared.map((r) => {
                const vals = r.cells.map((c) => (c ? c.display : 0));
                const { min, max } = groupScale(vals, r.def.metric);
                return (
                  <div key={r.key} className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink">
                      {r.def.label[lang]} <span className="font-normal text-ink-faint">· {r.def.metricLabel[lang]}</span>
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {r.cells.map((c, i) => (
                        <div key={models[i].modelId} className="flex items-center gap-2">
                          <SeriesMark i={i} size={8} />
                          <div className="bm-bar-track bm-bar-track-sm relative min-w-0 flex-1">
                            {c ? <div className="bm-bar-fill absolute inset-y-0 left-0" style={{ width: `${Math.max(1, ((c.display - min) / (max - min || 1)) * 100)}%`, background: SERIES[i] }} /> : null}
                          </div>
                          <span className={["w-16 shrink-0 text-right text-[11px] tabular-nums", r.best === i ? "font-medium text-ink" : "text-ink-faint"].join(" ")}>
                            {c ? formatScore(c.value, r.def.metric, lang) : "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {hasElo ? <p className="mt-3 text-[11px] text-ink-faint" aria-hidden="true">{copy.eloNote}</p> : null}
          </figure>
        )}

        {/* The table: every benchmark, shared ones first */}
        {models.length >= 1 ? (
          <div className="mt-8 overflow-x-auto" data-lenis-prevent>
            <table className="bm-table bm-table-plain w-full min-w-[520px] border-collapse text-left text-sm">
              <caption className="sr-only">{copy.title}</caption>
              <thead>
                <tr className="text-xs text-ink-faint">
                  <th scope="col" className="py-2 pr-3 font-medium">{copy.colBenchmark}</th>
                  {models.map((m, i) => (
                    <th key={m.modelId} scope="col" className="py-2 pr-3 text-right font-medium">
                      <SeriesMark i={i} size={8} />{" "}
                      {m.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-b border-line">
                    <th scope="row" className="py-2 pr-3 font-normal text-ink">
                      {r.def.label[lang]}
                      <span className="block text-[11px] text-ink-muted">{r.def.metricLabel[lang]}</span>
                    </th>
                    {r.cells.map((c, i) => (
                      <td key={models[i].modelId} className={["py-2 pr-3 text-right tabular-nums", r.best === i && r.cells.filter(Boolean).length > 1 ? "font-semibold text-ink" : "text-ink"].join(" ")}>
                        {c ? (
                          <>
                            {formatScore(c.value, r.def.metric, lang)}
                            {r.best === i && r.cells.filter(Boolean).length > 1 ? <span className="sr-only"> ({copy.best})</span> : null}
                            <span className="block text-[11px] font-normal text-ink-muted">
                              #{c.rank}/{c.total}
                            </span>
                          </>
                        ) : (
                          <span className="text-ink-faint" aria-label={copy.notMeasured}>
                            —
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-b border-line">
                  <th scope="row" className="py-2 pr-3 font-normal text-ink">{copy.priceRow}</th>
                  {models.map((m) => (
                    <td key={m.modelId} className="whitespace-nowrap py-2 pr-3 text-right text-xs tabular-nums text-ink">
                      {m.price ? `${formatPrice(m.price.inputPerM, lang)} / ${formatPrice(m.price.outputPerM, lang)}` : <span className="text-ink-faint">—</span>}
                    </td>
                  ))}
                </tr>
                {costKey ? (
                  <tr>
                    <th scope="row" className="py-2 pr-3 font-normal text-ink">
                      {copy.costTitle}
                      <span className="block text-[11px] text-ink-muted">{copy.costIntro.replace("{benchmark}", rows.find((r) => r.key === costKey)!.def.label[lang])}</span>
                    </th>
                    {models.map((m) => {
                      const v = costPerPoint(m, costKey);
                      return (
                        <td key={m.modelId} className="py-2 pr-3 text-right text-xs tabular-nums text-ink">
                          {v === null ? <span className="text-ink-faint">{copy.noCost}</span> : formatUsd(v, locale)}
                        </td>
                      );
                    })}
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </>
  );
}
