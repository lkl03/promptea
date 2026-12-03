// components/home/BenchmarksTeaser.tsx
//
// v1.8.0 — "Benchmarks at a glance": the top of one real ranking as mini bars,
// with its source and date, and a link to the full page. Server component fed
// by getBenchmarks() (live → last valid snapshot); with no snapshot the home
// shows the plain Benchmarks card instead — never made-up numbers.

import Link from "next/link";
import type { Lang } from "@/lib/domain";
import type { Teaser } from "@/lib/benchmarks/teaser";
import { providerColor } from "@/lib/benchmarks/chart";
import ProviderMark from "@/components/benchmarks/ProviderMark";
import { formatScore } from "@/lib/benchmarks/normalize";
import { SOURCE_INFO } from "@/lib/benchmarks/catalog";

type Dict = { title: string; subtitle: string; cta: string; source: string };

export default function BenchmarksTeaser({
  teaser,
  lang,
  dict,
  dateLabel,
  fallback,
}: {
  teaser: Teaser | null;
  lang: Lang;
  dict: Dict;
  dateLabel: string | null;
  fallback: { title: string; body: string };
}) {
  if (!teaser) {
    return (
      <section aria-labelledby="teaser-title">
        <Link href={`/${lang}/benchmarks`} className="hub-card group">
          <h2 id="teaser-title" className="font-title text-lg font-semibold leading-snug text-ink sm:text-xl">
            {fallback.title} <span aria-hidden="true" className="hub-card-arrow text-accent">→</span>
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">{fallback.body}</p>
        </Link>
      </section>
    );
  }

  const { def, rows } = teaser;
  const src = SOURCE_INFO[def.source].name;
  return (
    <section aria-labelledby="teaser-title" className="surface p-5 sm:p-7" data-bubbles-keepout>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h2 id="teaser-title" className="bm-h3">
            {dict.title}
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">{dict.subtitle.replace("{benchmark}", def.label[lang])}</p>
        </div>
        <Link href={`/${lang}/benchmarks`} className="btn btn-ghost h-9 px-4">
          {dict.cta} <span aria-hidden="true">→</span>
        </Link>
      </div>

      <ol className="mt-6 grid list-none grid-cols-1 gap-3.5 p-0">
        {rows.map((r) => (
          <li key={r.modelId}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="bm-rank">{r.rank}</span>
                <span className="font-medium text-ink">{r.name}</span>
                <span className="ml-2 inline-flex items-center gap-1.5 text-xs text-ink-faint">
                  <ProviderMark provider={r.provider} size={8} />
                  {r.providerLabel}
                </span>
              </span>
              <span className="bm-value shrink-0 tabular-nums">{formatScore(r.value, def.metric, lang)}</span>
            </div>
            {r.ratio > 0 ? (
              <div aria-hidden="true" className="bm-bar-track bm-bar-track-sm relative mt-1.5">
                <div className="bm-bar-fill absolute inset-y-0 left-0" style={{ width: `${(r.ratio * 100).toFixed(1)}%`, background: providerColor(r.provider) }} />
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      <p className="mt-5 text-[11px] text-ink-faint">{dict.source.replace("{source}", src).replace("{date}", dateLabel ?? "")}</p>
    </section>
  );
}
