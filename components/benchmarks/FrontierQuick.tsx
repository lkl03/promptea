"use client";

// components/benchmarks/FrontierQuick.tsx
//
// v1.8.7 — the quick comparison that opens "Frontier models": the models that
// lead the general benchmark (Intelligence Index), one compact card each —
// position and score there, price, in how many general-capability benchmarks
// they are top 5 — with a direct way into each one's analysis, a "Compare"
// checkbox, and one button that compares the first four.

import type { ModelProfile, ModelScore } from "@/lib/benchmarks/model";
import { MAX_COMPARE } from "@/lib/benchmarks/model";
import { formatPrice, formatScore } from "@/lib/benchmarks/normalize";
import ProviderMark from "./ProviderMark";
import { type Lang } from "@/lib/domain";

export type FrontierQuickCopy = {
  title: string; // "The top of the {benchmark}"
  intro: string;
  analyze: string;
  compareTop: string; // "Compare the top {n}"
  qualifiers: string; // "Top 5 in {n} of {total} general benchmarks"
  noPrice: string;
};

export default function FrontierQuick({
  leaders,
  benchmarkLabel,
  frontierTotal,
  lang,
  copy,
  compareLabel,
  compareCol,
  compareIds,
  onOpen,
  onToggleCompare,
  onCompareTop,
}: {
  leaders: Array<{ profile: ModelProfile; score: ModelScore }>;
  benchmarkLabel: string;
  /** How many general-capability (frontier) benchmarks the snapshot has. */
  frontierTotal: number;
  lang: Lang;
  copy: FrontierQuickCopy;
  compareLabel: string;
  compareCol: string;
  compareIds: string[];
  onOpen: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onCompareTop: (ids: string[]) => void;
}) {
  if (!leaders.length) return null;
  const top = leaders.slice(0, MAX_COMPARE).map((l) => l.profile.modelId);
  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
        <div className="min-w-0">
          <h3 className="bm-h3">{copy.title.replace("{benchmark}", benchmarkLabel)}</h3>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">{copy.intro}</p>
        </div>
        <button type="button" className="btn btn-ghost h-10 px-4 text-sm" onClick={() => onCompareTop(top)} aria-haspopup="dialog">
          {copy.compareTop.replace("{n}", String(top.length))}
        </button>
      </div>
      <ol className="m-0 mt-6 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3" data-reveal-stagger="0.06">
        {leaders.map(({ profile: m, score }) => {
          const checked = compareIds.includes(m.modelId);
          const full = !checked && compareIds.length >= MAX_COMPARE;
          return (
            <li key={m.modelId} className="bm-leader surface flex min-w-0 flex-col p-5" data-glass-hover data-checked={checked || undefined}>
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 min-w-0">
                  <span className="bm-leader-rank">#{score.rank}</span>
                  <span className="mt-2 block font-medium leading-snug text-ink [overflow-wrap:anywhere]">{m.name}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-faint">
                    <ProviderMark provider={m.provider} size={9} />
                    {m.providerLabel}
                  </span>
                </p>
                <span className="bm-leader-score shrink-0 tabular-nums">{formatScore(score.value, score.def.metric, lang)}</span>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">{copy.qualifiers.replace("{n}", String(m.frontier.length)).replace("{total}", String(frontierTotal))}</p>
              <p className="mt-1 text-xs tabular-nums text-ink-faint">{m.price ? `${formatPrice(m.price.inputPerM, lang)} / ${formatPrice(m.price.outputPerM, lang)}` : copy.noPrice}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                <button type="button" className="btn btn-secondary h-9 px-4 text-sm" onClick={() => onOpen(m.modelId)} aria-haspopup="dialog" aria-label={`${copy.analyze}: ${m.name}`}>
                  {copy.analyze}
                </button>
                <label className="bm-check-label flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
                  <input type="checkbox" className="bm-compare-check h-4 w-4" checked={checked} disabled={full} onChange={() => onToggleCompare(m.modelId)} aria-label={compareLabel.replace("{name}", m.name)} />
                  <span aria-hidden="true">{compareCol}</span>
                </label>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
