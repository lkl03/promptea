// app/[lang]/methodology/page.tsx — v1.8.0. The public, honest version of
// docs/engine-contract.md and docs/matcher-methodology.md, plus AI Daily's
// editorial policy and how benchmarks are collected. Content:
// lib/seo/content/sitePages.ts (shared with the markdown twin
// /{lang}/methodology.md).

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../dictionaries";
import DocLayout from "@/components/prompts/DocLayout";
import JsonLd from "@/components/seo/JsonLd";
import { methodologyDoc } from "@/lib/seo/content/sitePages";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { docPageGraph } from "@/lib/seo/pageGraphs";
import { toLang, type Lang } from "@/lib/domain";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const doc = methodologyDoc(l);
  const path = `/${l}/methodology`;
  return pageMetadata({ lang: l, path, title: doc.title, description: doc.description, markdownPath: markdownPathOf(path), modifiedTime: doc.updated });
}

export default async function MethodologyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const doc = methodologyDoc(l);

  return (
    <>
      <JsonLd data={docPageGraph({ doc, lang: l, path: `/${l}/methodology`, kind: "methodology", label: doc.h1 })} />
      <DocLayout lang={l} doc={doc} />
    </>
  );
}
