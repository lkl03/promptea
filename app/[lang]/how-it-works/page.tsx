// app/[lang]/how-it-works/page.tsx — v2.0.0.
//
// "How Promptea works": an answer-first summary, then ONE part per function
// (Analyzer, Best AI, Flow, Agent-Ready, AI Daily, Benchmarks, Resources — the
// list in lib/functions.ts), the whole workflow as a HowTo, the product tour
// video and the FAQ. Written for search engines and generative engines alike:
// every part opens with a quotable definition, has stable deep links
// (/how-it-works#flow) and reads its numbers from the code.
//
// Plain server-rendered HTML, crawlable in the first response, with HowTo +
// FAQPage + BreadcrumbList JSON-LD built from the very text printed below, its
// own canonical/hreflang, a sitemap entry, a place in llms.txt / llms-full.txt
// and a markdown twin (/{lang}/how-it-works.md) from the same document.
// Content: lib/seo/content/howItWorksPage.ts → howItWorksDoc(), howItWorksUi().
//
// Layout (Pure Glass): a hero (title, description, freshness line, two
// actions), the summary in a glass pane, then a two-column body — a sticky
// in-page index on desktop (a chip row on phones) and the parts as glass
// panels that rise in on scroll. Styles: app/styles/sections/howitworks.css.

import { SHOWCASE } from "@/lib/showcase";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../dictionaries";
import DocSections from "@/components/seo/DocSections";
import JsonLd from "@/components/seo/JsonLd";
import PageMeta from "@/components/seo/PageMeta";
import { ResourceCrumbs } from "@/components/prompts/ResourceHero";
import ShowcaseVideo from "@/components/home/ShowcaseVideo";
import HowItWorksIndex, { type IndexItem } from "./HowItWorksIndex";
import { howItWorksDoc } from "@/lib/seo/content/sitePages";
import { HOW_IT_WORKS_PARTS, howItWorksUi } from "@/lib/seo/content/howItWorksPage";
import { functionById } from "@/lib/functions";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { docPageGraph } from "@/lib/seo/pageGraphs";
import { type Lang, toLang } from "@/lib/domain";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = toLang(lang);
  const doc = howItWorksDoc(l);
  const path = `/${l}/how-it-works`;
  return pageMetadata({ lang: l, path, title: doc.title, description: doc.description, markdownPath: markdownPathOf(path), modifiedTime: doc.updated });
}

export default async function HowItWorksPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l: Lang = lang;
  const t = howItWorksUi(l);
  const doc = howItWorksDoc(l);
  const path = `/${l}/how-it-works`;

  // Part numbers and short names, from the single list of functions.
  const parts = Object.fromEntries(
    HOW_IT_WORKS_PARTS.map((p, i) => [p.id, { index: String(i + 1).padStart(2, "0"), label: functionById(p.fn)?.title[l] ?? p.id }]),
  );
  const index: IndexItem[] = [
    { id: "what-is-promptea", label: t.intro },
    { id: "workflow", label: t.workflow },
    ...HOW_IT_WORKS_PARTS.map((p) => ({ id: p.id, label: parts[p.id].label, index: parts[p.id].index })),
    { id: "tour", label: t.tour },
    { id: "faq", label: t.faq },
  ];

  return (
    <main className="hiw mx-auto w-full max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <JsonLd data={docPageGraph({ doc, lang: l, path, kind: "how-it-works", label: doc.h1 })} />

      <header className="hiw-hero" data-bubbles-keepout="">
        {/* v2.0.0: the same breadcrumb as the Resources pages (ResourceHero). */}
        <ResourceCrumbs lang={l} crumbs={[{ label: doc.h1 }]} />
        {/* No reveal on the h1: it is the largest paint above the fold. */}
        <h1 className="hiw-title">{doc.h1}</h1>
        <p className="hiw-sub" data-reveal="">
          {doc.description}
        </p>
        <div className="hiw-hero-meta" data-reveal="fade">
          <PageMeta lang={l} updated={doc.updated} markdownPath={markdownPathOf(path)} />
        </div>
        <p className="hiw-actions" data-reveal="">
          <Link href={`/${l}/analyzer`} className="btn btn-primary hiw-cta">
            {t.ctaAnalyze}
            <span aria-hidden="true">→</span>
          </Link>
          <Link href={`/${l}/best-ai`} className="btn btn-ghost hiw-cta">
            {t.ctaBestAi}
          </Link>
        </p>
      </header>

      {/* The answer first. */}
      <section className="hiw-tldr surface" aria-labelledby="hiw-tldr-title" data-reveal="" data-bubbles-keepout="">
        <h2 id="hiw-tldr-title" className="hiw-tldr-label">
          {t.inShort}
        </h2>
        <p className="hiw-tldr-text">{doc.tldr}</p>
      </section>

      <div className="hiw-layout">
        <aside className="hiw-aside" data-bubbles-keepout="">
          <HowItWorksIndex items={index} label={t.onThisPage} />
        </aside>

        <div className="hiw-main">
          <DocSections doc={doc} lang={l}
            showTldr={false}
            variant="parts"
            parts={parts}
            beforeFaq={
              // The product tour: loads nothing but its poster until it is played or scrolled into view.
              <section id="tour" aria-labelledby="tour-title" className="hiw-tour" data-reveal="">
                <h2 id="tour-title" className="doc-h">
                  {t.tourTitle}
                </h2>
                {/* The description of the recording shows only while there is one to play. */}
                {SHOWCASE.available ? <p className="doc-p">{t.tourBody}</p> : null}
                <ShowcaseVideo lang={l} caption={t.tourCaption} pending={t.tourPending} title={t.tourTitle} />
              </section>
            }
          />

          <nav aria-label={t.moreAria} className="hiw-more" data-reveal="">
            <Link href={`/${l}/methodology`} className="btn btn-ghost">
              {t.methodology}
            </Link>
            <Link href={`/${l}/about`} className="btn btn-ghost">
              {t.about}
            </Link>
          </nav>
        </div>
      </div>
    </main>
  );
}
