// app/[lang]/library/page.tsx — v1.8.0. The local-first prompt library: the page
// itself is static; the list is read from the visitor's own localStorage in the
// browser (components/library/LibraryView.tsx). Private by nature, so it is
// kept out of search indexes.
//
// v2.0.0 (Flujo v2): a second tab with the saved prompt flows. Its copy
// (lib/flow/copy.ts) and the flow dictionary's markdown headings (for the
// exports) are picked here for one language. Pure Glass header.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import LibraryView from "@/components/library/LibraryView";
import { ResourceCrumbs } from "@/components/prompts/ResourceHero";
import { toLang, type Lang } from "@/lib/domain";
import { languageAlternates } from "@/lib/seo/metadata";
import { flowUiCopy, libraryFlowsCopy } from "@/lib/flow/copy";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const dict = await getDictionary(l);
  return {
    title: dict.library.metaTitle,
    description: dict.library.metaDescription,
    robots: { index: false, follow: true },
    alternates: { canonical: `/${l}/library`, languages: languageAlternates((x) => `/${x}/library`) },
  };
}

export default async function LibraryPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const dict = await getDictionary(l);
  const { metaTitle: _a, metaDescription: _b, ...t } = dict.library;
  void _a;
  void _b;
  const flowCopy = flowUiCopy(l);
  const f = dict.flow;
  const md = {
    copyAllTitle: f.copyAllTitle,
    rootLabel: f.rootLabel,
    stepLabel: f.stepLabel,
    bestAi: f.bestAi,
    usesLabel: f.usesLabel,
    and: f.and,
    outputLabel: f.outputLabel,
    parallelTag: f.parallelTag,
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-16">
      <header className="max-w-2xl" data-bubbles-keepout>
        {/* v2.0.0: the same breadcrumb and title scale as the other Resources pages. */}
        <ResourceCrumbs lang={l} crumbs={[{ label: dict.library.title }]} />
        <h1 className="mt-5 font-title text-4xl font-light leading-[1.05] tracking-[-0.04em] text-ink sm:text-6xl">{dict.library.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">{dict.library.subtitle}</p>
      </header>
      <div className="mt-6" data-bubbles-keepout>
        <LibraryView
          lang={l}
          t={t}
          shareDict={dict.share}
          flows={{
            t: libraryFlowsCopy(l),
            md,
            labels: { gateLabel: flowCopy.gateLabel, exportTitle: flowCopy.exportTitle, experimental: flowCopy.experimental },
          }}
        />
      </div>
    </main>
  );
}
