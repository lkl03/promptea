// app/[lang]/mcps/new/page.tsx
//
// v2.1.1 — the MCP Lab (v2.1.0's creator, rebuilt as a visual workbench).
// Static: the Lab runs in the browser (components/mcps/lab/McpLab.tsx), which
// generates and zips the project there; the only server call is the optional
// "Suggest blocks with AI", the same route and caps as v2.1.0.

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ResourceHero from "@/components/prompts/ResourceHero";
import McpLab from "@/components/mcps/lab/McpLab";
import { LAB } from "@/components/mcps/lab/labCopy";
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
    title: pick(l, LAB.title),
    description: clampTitle(pick(l, LAB.metaDescription), 160),
  });
}

export default async function NewMcpPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  return (
    <main className="rs-page">
      <ResourceHero lang={l} size="md" crumbs={[{ label: pick(l, MC.title), href: `/${l}/mcps` }, { label: pick(l, LAB.heading) }]} title={pick(l, LAB.heading)} lede={pick(l, LAB.lede)} />
      <div className="rs-after-hero">
        <McpLab lang={l} />
        <div className="lab-explain">
          <section className="surface mcp-explain-card">
            <h2 className="rs-h2">{pick(l, MCC.asideTitle)}</h2>
            <p className="mcp-explain-body">{pick(l, MCC.asideBody)}</p>
          </section>
          <section className="surface mcp-explain-card">
            <h2 className="rs-h2">{pick(l, MCC.asideSafetyTitle)}</h2>
            <p className="mcp-explain-body">{pick(l, MCC.asideSafety)}</p>
          </section>
        </div>
      </div>
    </main>
  );
}
