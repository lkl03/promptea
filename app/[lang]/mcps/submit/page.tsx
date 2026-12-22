// app/[lang]/mcps/submit/page.tsx
//
// v2.1.0 — the MCP directory's submission form. Static; the form reads the
// repository in the visitor's browser and posts to /api/mcps/submit, which
// publishes the entry when it passes the automatic checks (v2.1.4).

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ResourceHero from "@/components/prompts/ResourceHero";
import SubmitForm from "@/components/mcps/SubmitForm";
import { CHECK_LIST } from "@/components/mcps/communityCopy";
import { MC } from "@/components/mcps/copy";
import { pick, toLang } from "@/lib/domain";
import { clampTitle, pageMetadata } from "@/lib/seo/metadata";
import { hasLocale } from "../../dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  return pageMetadata({
    lang: l,
    path: `/${l}/mcps/submit`,
    title: pick(l, MC.submitTitle),
    description: clampTitle(pick(l, MC.submitLede), 160),
    noindex: true,
  });
}

export default async function SubmitMcpPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  return (
    <main className="rs-page" data-width="read">
      <ResourceHero lang={l} size="md" crumbs={[{ label: pick(l, MC.title), href: `/${l}/mcps` }, { label: pick(l, MC.submit) }]} title={pick(l, MC.submitTitle)} lede={pick(l, MC.submitLede)} />
      <div className="mcp-submit-layout rs-after-hero">
        <SubmitForm lang={l} />
        <aside className="surface mcp-explain-card mcp-submit-aside">
          <h2 className="rs-h2">{pick(l, MC.reviewNoteTitle)}</h2>
          <ul className="mcp-check-list">
            {CHECK_LIST.map((c) => (
              <li key={c.en}>{pick(l, c)}</li>
            ))}
          </ul>
          <p className="mcp-explain-body">{pick(l, MC.reviewNote)}</p>
          <h2 className="rs-h2">{pick(l, MC.safetyTitle)}</h2>
          <p className="mcp-explain-body">{pick(l, MC.envVarsHint)}</p>
        </aside>
      </div>
    </main>
  );
}
