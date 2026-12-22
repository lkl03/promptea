// app/[lang]/mcps/page.tsx
//
// v2.1.0 — the MCP directory. Static (ISR): the cards come from the
// hand-checked seeds plus the approved community entries, read through the
// data cache (lib/mcps/cached.ts); search, filters and pages run in the
// browser over those cards (components/mcps/McpDirectory.tsx). No listener,
// no read per visit.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import JsonLd from "@/components/seo/JsonLd";
import ResourceHero from "@/components/prompts/ResourceHero";
import McpDirectory from "@/components/mcps/McpDirectory";
import McpCardItem from "@/components/mcps/McpCardItem";
import { MCM } from "@/components/mcps/communityCopy";
import { fill, MC } from "@/components/mcps/copy";
import { MCC } from "@/components/mcps/creatorCopy";
import { pick, PUNCT, toLang } from "@/lib/domain";
import { loadDirectoryCards } from "@/lib/mcps/cached";
import { latestCommunity } from "@/lib/mcps/filter";
import { mcpShareUrl } from "@/lib/mcps/shareHost";
import ShareSection from "@/components/mcps/ShareSection";
import WhatIsMcp from "@/components/mcps/WhatIsMcp";
import { pageMetadata } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/seo/site";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { hasLocale } from "../dictionaries";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  return pageMetadata({
    lang: l,
    path: `/${l}/mcps`,
    // v2.1.2: what people search for ("MCP servers"), not only the section's name.
    title: pick(l, {
      es: "Directorio de servidores MCP con la config lista",
      en: "MCP server directory with ready-to-copy configs",
      pt: "Diretório de servidores MCP com a config pronta",
      zh: "MCP服务器目录：配置可直接复制",
    }),
    description: pick(l, {
      es: "Servidores MCP para Claude Code, Cursor, VS Code, Codex, Gemini CLI, ChatGPT y más: qué hacen, sus herramientas y la configuración lista para copiar.",
      en: "MCP servers for Claude Code, Cursor, VS Code, Codex, Gemini CLI, ChatGPT and more: what they do, their tools and a config ready to copy.",
      pt: "Servidores MCP para Claude Code, Cursor, VS Code, Codex, Gemini CLI, ChatGPT e mais: o que fazem, suas ferramentas e a configuração pronta para copiar.",
      zh: "适用于Claude Code、Cursor、VS Code、Codex、Gemini CLI、ChatGPT等的MCP服务器：功能、工具以及可直接复制的配置。",
    }),
  });
}

export default async function McpsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  const cards = await loadDirectoryCards(l);
  const verified = cards.filter((c) => c.verified).length;
  const latest = latestCommunity(cards);
  const community = cards.length - verified;
  const gap = PUNCT[l].gap;

  return (
    <main className="rs-page">
      <JsonLd
        data={registryPageGraph(l, `/${l}/mcps`, {
          collection: true,
          items: cards.map((c) => ({ name: c.name, path: `/${l}/mcps/${c.slug}`, description: c.description })),
        })}
      />
      <ResourceHero lang={l} crumbs={[{ label: pick(l, MC.title) }]} title={pick(l, MC.title)} lede={pick(l, MC.lede)}>
        <ul className="rs-stats">
          <li>
            {cards.length}
            {gap}
            {pick(l, MC.serversCount)}
          </li>
          <li>
            {verified}
            {gap}
            {pick(l, MC.verifiedCount)}
          </li>
          <li>
            <a href="#community">
              {community}
              {gap}
              {pick(l, MCM.count)}
            </a>
          </li>
        </ul>
        <div className="rs-actions">
          <WhatIsMcp lang={l} />
          <Link href={`/${l}/mcps/new`} className="btn btn-primary h-10 px-4">
            {pick(l, MCC.short)}
          </Link>
          <Link href={`/${l}/mcps/submit`} className="btn btn-secondary h-10 px-4">
            {pick(l, MC.submit)}
          </Link>
          <ShareSection lang={l} url={mcpShareUrl(l, { shareUrl: process.env.NEXT_PUBLIC_MCP_SHARE_URL, siteUrl: getSiteUrl() })} />
        </div>
      </ResourceHero>

      <div className="rs-after-hero">
        <McpDirectory lang={l} cards={cards} />
      </div>

      <section id="community" className="rs-section mcp-community" aria-labelledby="mcp-community-title">
        <div className="rs-section-head">
          <h2 id="mcp-community-title" className="rs-h2">
            {pick(l, MCM.title)}
          </h2>
          <Link href={`/${l}/mcps/submit`} className="btn btn-secondary h-10 px-4">
            {pick(l, MCM.publishYours)}
          </Link>
        </div>
        <p className="mcp-explain-body">{pick(l, MCM.lede)}</p>
        {latest.length ? (
          <ul className="rs-grid mcp-grid" data-dense="">
            {latest.map((c) => (
              <McpCardItem key={c.slug} lang={l} card={c} client={null} />
            ))}
          </ul>
        ) : (
          <p className="surface mcp-notice mcp-community-empty">{pick(l, MCM.empty)}</p>
        )}
        {community > latest.length ? (
          // A full load on purpose: the directory reads its filters from the URL when it starts.
          <a href={`/${l}/mcps?source=community`} className="mcp-inline-link">
            {fill(pick(l, MCM.seeAll), { n: community })}
          </a>
        ) : null}
      </section>

      <section className="rs-section mcp-explain" aria-labelledby="mcp-what">
        <div className="surface mcp-explain-card">
          <h2 id="mcp-what" className="rs-h2">
            {pick(l, MC.whatIsTitle)}
          </h2>
          <p className="mcp-explain-body">{pick(l, MC.whatIsBody)}</p>
          <p className="mcp-explain-body">
            <Link href={`/${l}/guides/mcp-servers-explained`} className="mcp-inline-link">
              {pick(l, MC.learnGuide)}
            </Link>
          </p>
        </div>
        <div className="surface mcp-explain-card">
          <h2 className="rs-h2">{pick(l, MC.safetyTitle)}</h2>
          <p className="mcp-explain-body">{pick(l, MC.safetyBody)}</p>
        </div>
        <div className="surface mcp-explain-card mcp-explain-cta">
          <div>
            <h2 className="rs-h2">{pick(l, MCC.ctaTitle)}</h2>
            <p className="mcp-explain-body">{pick(l, MCC.ctaBody)}</p>
          </div>
          <Link href={`/${l}/mcps/new`} className="btn btn-secondary h-10 px-4">
            {pick(l, MCC.short)}
          </Link>
        </div>
      </section>
    </main>
  );
}
