// app/[lang]/sources/page.tsx — v1.8.3. "How we choose and verify sources": the
// three source tiers of AI Daily and AI Daily Tech, what a story needs before
// it is published, who we read, and how corrections work. In the three
// interface languages (it is a page about Promptea, not an article).
//
// Content: lib/seo/content/sourcesPage.ts, computed from the source registry
// (lib/blog/sources.ts) and shared with the markdown twin /{lang}/sources.md.

import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary, hasLocale } from "../dictionaries";
import DocLayout from "@/components/prompts/DocLayout";
import JsonLd from "@/components/seo/JsonLd";
import { sourcesDoc } from "@/lib/seo/content/sourcesPage";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { docPageGraph } from "@/lib/seo/pageGraphs";
import { toLang } from "@/lib/domain";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const doc = sourcesDoc(l);
  const path = `/${l}/sources`;
  return pageMetadata({ lang: l, path, title: doc.title, description: doc.description, markdownPath: markdownPathOf(path), modifiedTime: doc.updated });
}

export default async function SourcesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  const doc = sourcesDoc(l);
  const dict = await getDictionary(l);
  const t = dict.sourcesPage;

  return (
    <>
      <JsonLd data={docPageGraph({ doc, lang: l, path: `/${l}/sources`, kind: "sources", label: doc.h1 })} />
      <DocLayout
        lang={l}
        doc={doc}
        after={
          <ul className="rs-chips rs-after">
            <li>
              <Link href={`/${l}/blog`} className="pill">
                {t.toDaily}
              </Link>
            </li>
            <li>
              <Link href={`/${l}/blog/tech`} className="pill">
                {t.toTech}
              </Link>
            </li>
            <li>
              <Link href={`/${l}/methodology`} className="pill">
                {t.toMethodology}
              </Link>
            </li>
          </ul>
        }
      />
    </>
  );
}
