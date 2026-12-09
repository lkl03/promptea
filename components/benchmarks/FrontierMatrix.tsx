"use client";

// components/benchmarks/FrontierMatrix.tsx
//
// v1.8.0 — "Frontier models" as a compact matrix (models × the general-
// capability benchmarks) instead of a dozen cards. Each cell is the model's
// rank in that benchmark with its score under it; a top-N cell is tinted, a
// missing one reads "—" (not measured, never zero). A real <table> with row and
// column headers, scrollable on small screens with a sticky model column.
//
// v1.8.7 — each model name opens its analysis (the model panel) and each row
// has a "Compare" checkbox (up to four models). Rendered on the server like
// before (a client component still ships its HTML), state from the dashboard.

import Link from "next/link";
import type { FrontierMatrix as Matrix } from "@/lib/benchmarks/chart";
import { PROVIDER_TO_PROMPTEA } from "@/lib/benchmarks/catalog";
import { formatScore, FRONTIER_TOP_N } from "@/lib/benchmarks/normalize";
import ProviderMark from "./ProviderMark";
import { MAX_COMPARE } from "@/lib/benchmarks/model";
import { type Lang } from "@/lib/domain";

export type MatrixCopy = {
  caption: string;
  model: string;
  rankIn: string; // "Rank in {benchmark}" (title)
  notMeasured: string;
  guide: string;
};

export default function FrontierMatrix({
  matrix,
  lang,
  copy,
  openLabel,
  compareLabel,
  compareCol,
  compareIds = [],
  onOpen,
  onToggleCompare,
}: {
  matrix: Matrix;
  lang: Lang;
  copy: MatrixCopy;
  /** "Analysis of {name}" */
  openLabel?: string;
  /** "Compare {name}" */
  compareLabel?: string;
  compareCol?: string;
  compareIds?: string[];
  onOpen?: (id: string) => void;
  onToggleCompare?: (id: string) => void;
}) {
  const interactive = Boolean(onOpen && onToggleCompare);
  return (
    <div className="bm-table-wrap bm-matrix overflow-x-auto" data-lenis-prevent>
      <table className="bm-table w-full min-w-[560px] border-collapse text-left text-sm">
        <caption className="sr-only">{copy.caption}</caption>
        <thead className="bm-thead">
          <tr>
            <th scope="col" className="bm-sticky-col sticky left-0 z-10 px-3 py-3 font-medium">
              {copy.model}
            </th>
            {matrix.columns.map((c) => (
              <th key={c.key} scope="col" className="px-3 py-3 text-center font-medium normal-case tracking-normal">
                {c.label[lang]}
              </th>
            ))}
            {interactive ? (
              <th scope="col" className="px-3 py-3 text-center font-medium">
                {compareCol}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {matrix.rows.map((r) => {
            const promptea = PROVIDER_TO_PROMPTEA[r.provider];
            const checked = compareIds.includes(r.modelId);
            const full = !checked && compareIds.length >= MAX_COMPARE;
            return (
              <tr key={r.modelId}>
                <th scope="row" className="bm-sticky-col sticky left-0 z-10 px-3 py-3 font-normal">
                  <span className="flex items-center gap-2.5">
                    <ProviderMark provider={r.provider} size={9} />
                    <span className="min-w-0">
                      {interactive ? (
                        <button
                          type="button"
                          onClick={() => onOpen!(r.modelId)}
                          className="bm-model-link block max-w-[8.5rem] truncate text-left font-medium text-ink sm:max-w-[14rem]"
                          aria-label={openLabel ? openLabel.replace("{name}", r.name) : undefined}
                          aria-haspopup="dialog"
                        >
                          {r.name}
                        </button>
                      ) : (
                        <span className="block max-w-[8.5rem] truncate font-medium text-ink sm:max-w-[14rem]">{r.name}</span>
                      )}
                      <span className="block text-[11px] text-ink-faint">
                        {r.providerLabel}
                        {promptea ? (
                          <>
                            {" · "}
                            <Link href={`/${lang}/models/${promptea.modelPage}`} className="bm-guide-link">
                              {copy.guide}
                            </Link>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </span>
                </th>
                {r.cells.map((cell, i) => {
                  const col = matrix.columns[i];
                  const top = cell !== null && cell.rank <= FRONTIER_TOP_N;
                  return (
                    <td
                      key={col.key}
                      title={cell ? copy.rankIn.replace("{benchmark}", col.label[lang]) : copy.notMeasured}
                      className="bm-cell px-2 py-2 text-center tabular-nums"
                      data-top={top || undefined}
                    >
                      {cell ? (
                        <span className="bm-cell-in">
                          <span className="bm-cell-rank">#{cell.rank}</span>
                          {/* Highlighted (top) cells are lighter: faint ink would fall under 4.5:1 there. */}
                          <span className={`block text-[11px] ${top ? "text-ink-muted" : "text-ink-faint"}`}>{formatScore(cell.value, col.metric, lang)}</span>
                        </span>
                      ) : (
                        <span className="text-ink-faint" aria-label={copy.notMeasured}>
                          —
                        </span>
                      )}
                    </td>
                  );
                })}
                {interactive ? (
                  <td className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      className="bm-compare-check h-4 w-4"
                      checked={checked}
                      disabled={full}
                      onChange={() => onToggleCompare!(r.modelId)}
                      aria-label={compareLabel ? compareLabel.replace("{name}", r.name) : undefined}
                    />
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
