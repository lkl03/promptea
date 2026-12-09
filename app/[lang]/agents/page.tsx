// app/[lang]/agents/page.tsx — v2.0.0. "Are you an agent? Come in here": the
// page written for AI agents that read the site. What Promptea is, how to read
// it as markdown instead of scraping the HTML, what a program can call (the
// public API, the MCP server of an Agent-Ready audit, the WebMCP tool) and how
// to cite it. Content: lib/seo/content/agentsPage.ts (shared with the markdown
// twin /{lang}/agents.md, llms-full.txt and the JSON-LD).

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasLocale } from "../dictionaries";
import DocLayout from "@/components/prompts/DocLayout";
import JsonLd from "@/components/seo/JsonLd";
import { agentsDoc } from "@/lib/seo/content/agentsPage";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { docPageGraph } from "@/lib/seo/pageGraphs";
import { toLang, type Lang } from "@/lib/domain";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const doc = agentsDoc(l);
  const path = `/${l}/agents`;
  return pageMetadata({ lang: l, path, title: doc.title, description: doc.description, markdownPath: markdownPathOf(path), modifiedTime: doc.updated });
}

export default async function AgentsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const doc = agentsDoc(l);

  return (
    <>
      <JsonLd data={docPageGraph({ doc, lang: l, path: `/${l}/agents`, kind: "agents", label: doc.h1 })} />
      <DocLayout lang={l} doc={doc} />
    </>
  );
}
