// app/[lang]/mcps/[slug]/page.tsx
//
// v2.1.0 — one MCP server: what it does, its install config per client (with
// a copy button), its tools and where it comes from. Static for the seeds
// (generateStaticParams); a listed community entry renders on first visit
// and is then cached like the rest (ISR). An unknown slug is a 404 without a
// Firestore read (lib/mcps/cached.ts checks the cached cards first).

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import JsonLd from "@/components/seo/JsonLd";
import ResourceHero from "@/components/prompts/ResourceHero";
import { Arrow } from "@/components/prompts/ResourceLinks";
import InstallTabs from "@/components/mcps/InstallTabs";
import { MCM } from "@/components/mcps/communityCopy";
import { fill, MC, MCP_CATEGORY_LABELS, MCP_TRANSPORT_LABELS } from "@/components/mcps/copy";
import { LANGS, pick, PUNCT, toLang } from "@/lib/domain";
import { loadDirectoryCards, loadMcpEntry } from "@/lib/mcps/cached";
import { relatedCards } from "@/lib/mcps/filter";
import { installSnippets, placeholder } from "@/lib/mcps/install";
import { PROMPTEA_MCP_ON_NPM, SEED_MCPS, TESTED_ON } from "@/lib/mcps/seed";
import { describe, MCP_CLIENT_NAMES } from "@/lib/mcps/types";
import { clampTitle, pageMetadata } from "@/lib/seo/metadata";
import { mcpGraph } from "@/lib/seo/pageGraphs";
import { hasLocale } from "../../dictionaries";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return LANGS.flatMap((lang) => SEED_MCPS.map((e) => ({ lang, slug: e.slug })));
}

type Params = { params: Promise<{ lang: string; slug: string }> };

/**
 * v2.1.2 — the <title>: the server plus what the page gives ("install config").
 * A name that already says MCP is not repeated ("Playwright MCP MCP").
 */
function mcpTitle(name: string, l: ReturnType<typeof toLang>): string {
  const base = /\bmcp\b/i.test(name) ? name : `${name} MCP`;
  const tail = pick(l, { es: "configuración y herramientas", en: "install config and tools", pt: "configuração e ferramentas", zh: "安装配置与工具" });
  return clampTitle(`${base}${PUNCT[l].colon}${tail}`);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);
  const entry = await loadMcpEntry(slug);
  if (!entry) return { title: pick(l, MC.title), robots: { index: false, follow: true } };
  return pageMetadata({
    lang: l,
    path: `/${l}/mcps/${entry.slug}`,
    title: mcpTitle(entry.name, l),
    // Cut at a whole word, short enough for a search snippet in every language.
    description: clampTitle(describe(entry, l), 160),
    // A community entry is the author's text, in the author's language, and Promptea
    // did not verify it: keep it out of search results until it is verified.
    noindex: entry.source === "submission" && !entry.verified,
  });
}

export default async function McpPage({ params }: Params) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  const entry = await loadMcpEntry(slug);
  if (!entry) notFound();

  const snippets = installSnippets(entry);
  const shown = entry.tools.length;
  const total = entry.toolCount ?? shown;
  const env = entry.install.transport === "stdio" ? (entry.install.env ?? []) : entry.install.header ? ["API_KEY"] : [];
  const usesNpx = entry.install.transport === "stdio" && entry.install.command === "npx";
  const isCommunity = entry.source === "submission";
  const related = relatedCards(await loadDirectoryCards(l), entry);
  const gap = PUNCT[l].gap;
  const testedIn = entry.clients.filter((c) => entry.compat?.[c] === "tested");

  return (
    <main className="rs-page" data-width="read">
      <JsonLd data={mcpGraph(entry, l, mcpTitle(entry.name, l))} />
      <ResourceHero
        lang={l}
        size="md"
        crumbs={[{ label: pick(l, MC.title), href: `/${l}/mcps` }, { label: entry.name }]}
        title={entry.name}
        lede={describe(entry, l)}
        contentLang={isCommunity ? "und" : undefined}
      >
        <ul className="mcp-meta" aria-label={pick(l, MC.details)}>
          {entry.verified ? (
            <li className="mcp-verified" title={pick(l, MC.verifiedHint)}>
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {pick(l, MC.verified)}
            </li>
          ) : (
            <li className="mcp-chip" data-kind="community">
              {pick(l, MC.community)}
            </li>
          )}
          <li className="mcp-chip">{pick(l, MCP_CATEGORY_LABELS[entry.category])}</li>
          <li className="mcp-chip" data-kind="transport">
            {pick(l, MCP_TRANSPORT_LABELS[entry.transport])}
          </li>
        </ul>
      </ResourceHero>

      <div className="mcp-detail rs-after-hero">
        <div className="mcp-detail-main">
          {isCommunity ? (
            <p className="surface mcp-notice" role="note">
              {pick(l, MC.communityNote)}
            </p>
          ) : null}
          {entry.slug === "promptea" && !PROMPTEA_MCP_ON_NPM ? (
            <p className="surface mcp-notice" role="note">
              {pick(l, MC.notOnNpmYet)}
            </p>
          ) : null}

          <section aria-labelledby="mcp-install" className="mcp-block">
            <h2 id="mcp-install" className="rs-h2">
              {pick(l, MC.install)}
            </h2>
            <p className="mcp-block-lede">{pick(l, MC.installLede)}</p>
            <InstallTabs lang={l} name={entry.name} snippets={snippets} compat={entry.compat} />
            {env.length ? <p className="mcp-hint">{fill(pick(l, MC.envNote), { vars: env.map(placeholder).join(", ") })}</p> : null}
            {usesNpx ? <p className="mcp-hint">{pick(l, MC.windowsNote)}</p> : null}
          </section>

          <section aria-labelledby="mcp-tools" className="mcp-block">
            <h2 id="mcp-tools" className="rs-h2">
              {pick(l, MC.toolsTitle)}
              <span className="mcp-count-pill">{total}</span>
            </h2>
            {shown ? (
              <>
                <ul className="surface mcp-tools">
                  {entry.tools.map((t) => (
                    <li key={t.name} className="mcp-tool">
                      <code className="mcp-tool-name">{t.name}</code>
                      {t.description ? (
                        <span className="mcp-tool-desc" lang={isCommunity || l !== "en" ? "en" : undefined}>
                          {t.description}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {total > shown ? <p className="mcp-hint">{fill(pick(l, MC.toolsMore), { shown, total })}</p> : null}
              </>
            ) : (
              <p className="mcp-hint">{pick(l, MC.noTools)}</p>
            )}
          </section>
        </div>

        <aside className="mcp-detail-aside" aria-label={pick(l, MC.details)}>
          <dl className="surface mcp-facts">
            <div>
              <dt>{pick(l, MC.author)}</dt>
              <dd>{entry.author}</dd>
            </div>
            <div>
              <dt>{pick(l, MC.license)}</dt>
              <dd>{entry.license}</dd>
            </div>
            <div>
              <dt>{pick(l, MC.transport)}</dt>
              <dd>{pick(l, MCP_TRANSPORT_LABELS[entry.transport])}</dd>
            </div>
            <div>
              <dt>{pick(l, MC.supportedClients)}</dt>
              <dd>{entry.clients.map((c) => MCP_CLIENT_NAMES[c]).join(", ")}</dd>
            </div>
            {testedIn.length ? (
              <div>
                <dt>{pick(l, MC.testedIn)}</dt>
                <dd>
                  {testedIn.map((c) => MCP_CLIENT_NAMES[c]).join(", ")} (<time dateTime={TESTED_ON}>{TESTED_ON}</time>)
                </dd>
              </div>
            ) : null}
            <div>
              <dt>{pick(l, MC.repository)}</dt>
              <dd>
                <a href={entry.repoUrl} className="mcp-repo-link" target="_blank" rel={isCommunity ? "noopener noreferrer nofollow ugc" : "noopener noreferrer"}>
                  {entry.repoUrl.replace(/^https:\/\/github\.com\//, "")}
                </a>
              </dd>
            </div>
            {entry.checkedAt ? (
              <div>
                <dt>{pick(l, isCommunity && !entry.verified ? MCM.checksPassed : MC.checkedOn)}</dt>
                <dd>
                  <time dateTime={entry.checkedAt}>{entry.checkedAt}</time>
                </dd>
              </div>
            ) : null}
          </dl>
          {isCommunity ? (
            <a
              href={`https://github.com/lkl03/promptea/issues/new?title=${encodeURIComponent(`MCP report: ${entry.slug}`)}`}
              className="mcp-inline-link mcp-report"
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              {pick(l, MCM.report)}
            </a>
          ) : null}
          <Link href={`/${l}/mcps`} className="rs-explore-link mcp-back">
            <span className="rs-explore-label">{pick(l, MC.allMcps)}</span>
            <Arrow />
          </Link>
        </aside>
      </div>

      {related.length ? (
        <section className="rs-section" aria-labelledby="mcp-related">
          <h2 id="mcp-related" className="rs-h2">
            {pick(l, MC.relatedTitle)}
          </h2>
          <ul className="rs-explore mcp-related">
            {related.map((c) => (
              <li key={c.slug}>
                <Link href={`/${l}/mcps/${c.slug}`} className="surface-soft rs-explore-link">
                  <span className="rs-explore-label">
                    {c.name}
                    <Arrow />
                  </span>
                  <span className="rs-explore-body">
                    {pick(l, MCP_CATEGORY_LABELS[c.category])} · {c.toolCount}
                    {gap}
                    {pick(l, c.toolCount === 1 ? MC.tool : MC.tools)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rs-section" aria-labelledby="mcp-learn">
        <h2 id="mcp-learn" className="rs-h2">
          {pick(l, MC.learnTitle)}
        </h2>
        <ul className="mcp-learn">
          <li>
            <Link href={`/${l}/guides/mcp-servers-explained`} className="mcp-inline-link">
              {pick(l, MC.learnGuide)}
            </Link>
          </li>
          <li>
            <Link href={`/${l}/glossary/mcp-transport`} className="mcp-inline-link">
              {pick(l, MC.learnTransport)}
            </Link>
          </li>
          <li>
            <Link href={`/${l}/glossary/prompt-injection`} className="mcp-inline-link">
              {pick(l, MC.learnInjection)}
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
