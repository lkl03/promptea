// app/[lang]/about/page.tsx — v1.8.0. Who is behind Promptea and why it can be
// trusted (E-E-A-T): the studio, the product, the sourcing/privacy principles
// and how to cite it. Content: lib/seo/content/sitePages.ts (shared with the
// markdown twin /{lang}/about.md).

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../dictionaries";
import DocLayout from "@/components/prompts/DocLayout";
import JsonLd from "@/components/seo/JsonLd";
import { aboutDoc } from "@/lib/seo/content/sitePages";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { docPageGraph } from "@/lib/seo/pageGraphs";
import { toLang, type Lang } from "@/lib/domain";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const doc = aboutDoc(l);
  const path = `/${l}/about`;
  return pageMetadata({ lang: l, path, title: doc.title, description: doc.description, markdownPath: markdownPathOf(path), modifiedTime: doc.updated });
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const doc = aboutDoc(l);

  return (
    <>
      <JsonLd data={docPageGraph({ doc, lang: l, path: `/${l}/about`, kind: "about", label: doc.h1 })} />
      <DocLayout lang={l} doc={doc} />
    </>
  );
}
