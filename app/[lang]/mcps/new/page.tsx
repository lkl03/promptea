// app/[lang]/mcps/new/page.tsx
//
// v2.1.0 — the MCP creator. Static: the guided flow runs in the browser
// (components/mcps/McpCreator.tsx), which generates and zips the project
// there; the only server call is the optional "Suggest tools with AI".

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ResourceHero from "@/components/prompts/ResourceHero";
import McpCreator from "@/components/mcps/McpCreator";
import { MC } from "@/components/mcps/copy";
import { MCC } from "@/components/mcps/creatorCopy";
import { pick, toLang } from "@/lib/domain";
import { clampTitle, pageMetadata } from "@/lib/seo/metadata";
import { hasLocale } from "../../dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  return pageMetadata({
    lang: l,
    path: `/${l}/mcps/new`,
    title: pick(l, MCC.title),
    description: clampTitle(pick(l, MCC.metaDescription), 160),
  });
}

export default async function NewMcpPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  return (
    <main className="rs-page" data-width="read">
      <ResourceHero lang={l} size="md" crumbs={[{ label: pick(l, MC.title), href: `/${l}/mcps` }, { label: pick(l, MCC.short) }]} title={pick(l, MCC.title)} lede={pick(l, MCC.lede)} />
      <div className="mcc-layout rs-after-hero">
        <McpCreator lang={l} />
        <aside className="surface mcp-explain-card mcc-aside">
          <h2 className="rs-h2">{pick(l, MCC.asideTitle)}</h2>
          <p className="mcp-explain-body">{pick(l, MCC.asideBody)}</p>
          <h2 className="rs-h2">{pick(l, MCC.asideSafetyTitle)}</h2>
          <p className="mcp-explain-body">{pick(l, MCC.asideSafety)}</p>
        </aside>
      </div>
    </main>
  );
}
