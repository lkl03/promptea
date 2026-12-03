// app/[lang]/share/page.tsx
//
// v1.8.0 — the landing page of a shared result card (/{lang}/share?s=…&b=…).
// The URL carries numbers and enums only (lib/share/card.ts); this page shows
// the score and breakdown, states that the prompt text is not part of it, and
// invites the visitor to analyze their own prompt. Its Open Graph image is the
// dynamic /api/share/card image for the same parameters, so the link unfurls
// as a card on X and elsewhere. Not indexed: it is a personal result, not
// content.
//
// v2.0.0 — Pure Glass: one glass card with a score ring and thin breakdown
// bars. Score colours come from the desaturated semantic tokens (bandTone →
// text-/bg-success|warning|danger), readable on the dark pane; the OG image
// keeps its own light palette (bandColor(score) = light). Section CSS:
// app/styles/sections/tools.css (.share-*). Everything is visible without JS;
// the ring and bars only grow in under html.motion-ok.

import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import { BREAKDOWN_ORDER, bandTone, decodeCard, encodeCard, qualityBand, targetLabel, type BandTone, type BreakdownKey } from "@/lib/share/card";
import { purposeLabel } from "@/lib/purposes";
import { toLang, type Lang } from "@/lib/domain";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Literal class names (Tailwind scans the source for them).
const TONE_TEXT: Record<BandTone, string> = { danger: "text-danger", warning: "text-warning", success: "text-success" };
const TONE_BG: Record<BandTone, string> = { danger: "bg-danger", warning: "bg-warning", success: "bg-success" };
const TONE_BADGE: Record<BandTone, string> = { danger: "badge-danger", warning: "badge-warning", success: "badge-success" };

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

export async function generateMetadata({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SearchParams }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const dict = await getDictionary(l);
  const data = decodeCard(await searchParams);
  const image = data
    ? `/api/share/card?${encodeCard({ score: data.score, optimizedScore: data.optimizedScore, breakdown: data.breakdown ? Object.fromEntries(BREAKDOWN_ORDER.map((k, i) => [k, data.breakdown![i]])) : null, purpose: data.purpose, target: data.target })}&lang=${l}`
    : `/api/share/card?lang=${l}`;
  const title = data ? `${dict.share.pageTitle}: ${data.optimizedScore ?? data.score}%` : dict.share.pageTitle;
  return {
    title,
    description: dict.share.pageDescription,
    robots: { index: false, follow: true },
    openGraph: { title, description: dict.share.pageDescription, type: "website", images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description: dict.share.pageDescription, images: [image] },
  };
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export default async function SharePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SearchParams }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const dict = await getDictionary(l);
  const t = dict.share;
  const data = decodeCard(await searchParams);

  if (!data) {
    return (
      <main className="share-page mx-auto w-full max-w-xl px-4 pb-24 pt-14 sm:pt-20">
        <section className="surface p-8 text-center sm:p-10" data-reveal="scale" data-bubbles-keepout>
          <h1 className="font-title text-2xl font-normal tracking-[-0.03em] text-ink sm:text-3xl">{t.invalidTitle}</h1>
          <p className="mt-3 text-sm text-ink-muted">{t.invalidBody}</p>
          <Link href={`/${l}/analyzer`} className="btn btn-primary mt-8 h-11 px-6">
            {t.cta} <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    );
  }

  const main = data.optimizedScore ?? data.score;
  const tone = bandTone(main);
  const hasAfter = data.optimizedScore !== null && data.optimizedScore !== data.score;
  const delta = hasAfter ? data.optimizedScore! - data.score : 0;
  const bandKey = { weak: "qualityWeak", fair: "qualityFair", good: "qualityGood", excellent: "qualityExcellent" } as const;
  const bandLabel = dict.results[bandKey[qualityBand(main)]];
  const meta = [data.purpose ? purposeLabel(data.purpose, l) : null, data.target ? targetLabel(data.target) : null].filter((x): x is string => Boolean(x));

  return (
    <main className="share-page mx-auto w-full max-w-4xl px-4 pb-24 pt-10 sm:pt-16">
      <header className="text-center" data-reveal>
        <h1 id="share-title" className="font-title mx-auto max-w-2xl text-3xl font-light leading-[1.1] tracking-[-0.035em] text-ink sm:text-5xl" data-bubbles-keepout>
          {t.pageTitle}
        </h1>
        {meta.length > 0 ? (
          <ul className="mt-5 flex list-none flex-wrap justify-center gap-2 p-0">
            {meta.map((m) => (
              <li key={m} className="badge badge-neutral">
                {m}
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <section aria-labelledby="share-title" className="surface share-card mt-10 p-6 sm:mt-12 sm:p-10" data-reveal="scale" data-bubbles-keepout>
        <div className={["grid gap-10", data.breakdown ? "md:grid-cols-[15rem_minmax(0,1fr)] md:gap-14" : ""].join(" ")}>
          {/* Score */}
          <div className="flex flex-col items-center text-center">
            <p className="share-label">{t.score}</p>
            <div className="share-ring mt-4" style={{ "--ring-c": RING_C.toFixed(2) } as CSSProperties}>
              <svg viewBox="0 0 120 120" aria-hidden="true" className="h-full w-full -rotate-90">
                <circle cx="60" cy="60" r={RING_R} className="share-ring-track" />
                <circle
                  cx="60"
                  cy="60"
                  r={RING_R}
                  className={["share-ring-arc", TONE_TEXT[tone]].join(" ")}
                  strokeDasharray={RING_C.toFixed(2)}
                  strokeDashoffset={(RING_C * (1 - main / 100)).toFixed(2)}
                />
              </svg>
              <p className="share-ring-value">
                <span className="share-ring-num">
                  <span className={["font-title tabular-nums", TONE_TEXT[tone]].join(" ")}>{main}</span>
                  <span className="share-ring-unit">%</span>
                </span>
              </p>
            </div>
            {bandLabel ? <p className={["badge mt-5", TONE_BADGE[tone]].join(" ")}>{bandLabel}</p> : null}
            {hasAfter ? (
              <dl className="share-delta mt-5" aria-label={`${t.before} ${data.score}, ${t.optimized} ${data.optimizedScore}`}>
                <div>
                  <dt>{t.before}</dt>
                  <dd className="text-ink-muted">{data.score}</dd>
                </div>
                <span aria-hidden="true" className="share-delta-arrow">
                  →
                </span>
                <div>
                  <dt>{t.optimized}</dt>
                  <dd className="text-ink">{data.optimizedScore}</dd>
                </div>
                <span aria-hidden="true" className={["share-delta-chip", delta > 0 ? "text-success" : "text-ink-muted"].join(" ")}>
                  {delta > 0 ? `+${delta}` : delta}
                </span>
              </dl>
            ) : null}
          </div>

          {/* Breakdown */}
          {data.breakdown ? (
            <div className="min-w-0">
              <h2 className="share-label">{t.breakdown}</h2>
              <ul className="mt-5 grid list-none gap-5 p-0">
                {BREAKDOWN_ORDER.map((k: BreakdownKey, i) => {
                  const v = data.breakdown![i];
                  const vt = bandTone(v);
                  return (
                    <li key={k}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-ink">{t.criteria[k]}</span>
                        <span className={["font-title tabular-nums", TONE_TEXT[vt]].join(" ")}>{v}</span>
                      </div>
                      <div aria-hidden="true" className="share-bar mt-2">
                        <div className={["share-bar-fill", TONE_BG[vt]].join(" ")} style={{ width: `${v}%`, "--i": i } as CSSProperties} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>

        <p className="share-note mt-10">
          <LockIcon />
          <span>{t.noPrompt}</span>
        </p>
      </section>

      <div className="mt-10 flex justify-center" data-reveal="">
        <Link href={`/${l}/analyzer`} className="btn btn-primary h-12 px-7 text-[15px]">
          {t.cta} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
