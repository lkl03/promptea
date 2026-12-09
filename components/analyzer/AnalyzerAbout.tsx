// components/analyzer/AnalyzerAbout.tsx
//
// v2.0.0 — the explanation under the tool on /{lang}/analyzer, restyled for
// Pure Glass (successor of components/seo/AnalyzerAbout.tsx, which stays in
// the repo unreferenced). Same content: what the analyzer checks (the six
// scored criteria, from lib/seo/facts.ts), links to the worked examples and
// How It Works, and a short FAQ whose text is the same data the page's
// FAQPage JSON-LD is built from (lib/seo/content/analyzerContent.ts). Server
// component; the FAQ is native <details>, the reveals are the global ones.

import Link from "next/link";
import { type Lang } from "@/lib/domain";
import { SCORE_DIMENSIONS } from "@/lib/seo/facts";
import { ANALYZER_PAGE_FAQ } from "@/lib/seo/content/analyzerContent";
import { ANALYZER_UI } from "./copy";

export default function AnalyzerAbout({ lang }: { lang: Lang }) {
  const ui = ANALYZER_UI;
  return (
    <section aria-labelledby="analyzer-about-title" className="mx-auto mt-24 w-full max-w-[1180px] sm:mt-32">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="space-y-5 lg:sticky lg:top-28 lg:self-start" data-reveal>
          <p className="az-kicker">{ui.aboutEyebrow[lang]}</p>
          <h2
            id="analyzer-about-title"
            className="font-title text-[2rem] font-light leading-[1.08] tracking-[-0.04em] text-ink sm:text-[2.6rem]"
            data-bubbles-keepout
          >
            {ui.aboutTitle[lang]}
          </h2>
          <p className="max-w-md text-[15px] leading-relaxed text-ink-muted" data-bubbles-keepout>
            {ui.aboutLead[lang]}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href={`/${lang}/landing/prompt-analyzer`} className="btn btn-ghost h-10 px-4 text-[13px]">
              {ui.examplesLink[lang]}
            </Link>
            <Link href={`/${lang}/how-it-works`} className="btn btn-ghost h-10 px-4 text-[13px]">
              {ui.howLink[lang]}
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        <ol className="az-criteria" data-reveal-stagger="0.06" data-bubbles-keepout>
          {SCORE_DIMENSIONS.map((d, i) => (
            <li key={d.key} className="surface-soft az-criterion" data-glass-hover>
              <span className="az-criterion-n" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 font-title text-[1.05rem] font-normal tracking-[-0.015em] text-ink">{d.label[lang]}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{d.measures[lang]}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mx-auto mt-20 max-w-3xl sm:mt-24">
        <h2 className="text-center font-title text-2xl font-light tracking-[-0.03em] text-ink sm:text-[1.9rem]" data-reveal>
          {ui.faqTitle[lang]}
        </h2>
        <div className="surface surface-dense mt-8 px-5 py-1 sm:px-7" data-reveal data-bubbles-keepout>
          {ANALYZER_PAGE_FAQ.map((x) => (
            <details key={x.q[lang]} className="az-faq-item">
              <summary>
                <span>{x.q[lang]}</span>
                <span className="az-faq-plus" aria-hidden />
              </summary>
              <div className="pb-5 pr-10 text-sm leading-relaxed text-ink-muted">{x.a[lang]}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
