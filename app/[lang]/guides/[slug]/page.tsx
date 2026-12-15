// app/[lang]/guides/[slug]/page.tsx
import Link from "next/link";
import { getDictionary, hasLocale } from "../../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getGuide, guideLang, guideLocales, guides } from "@/lib/seo/content/guides";
import { buildPrefillHref } from "@/lib/seo/prefill";
import { pageMetadata } from "@/lib/seo/metadata";
import { markdownPathOf } from "@/lib/seo/registry";
import { CONTENT_UPDATED } from "@/lib/seo/dates";
import JsonLd from "@/components/seo/JsonLd";
import PageMeta from "@/components/seo/PageMeta";
import { guideGraph } from "@/lib/seo/pageGraphs";
import { LANG_TAG, type ContentLang, pick, LANGS, PUNCT, toLang } from "@/lib/domain";
import ContentLangNotice from "@/components/blog/ContentLangNotice";
import { ANALYZER_LINK_TEXT, GUIDE_ANALYZER_CTA } from "@/lib/seo/content/analyzerContent";
import CopyTemplateButton from "@/components/guides/CopyTemplateButton";
import ResourceHero from "@/components/prompts/ResourceHero";
import FaqList from "@/components/prompts/FaqList";
import { RS } from "@/components/prompts/copy";
import { modelLabel } from "@/lib/promptTemplates";
import { exampleLabel, isFlowExampleId } from "@/lib/flow/examples";

export function generateStaticParams() {
  return LANGS.flatMap((lang) => guides.map((g) => ({ lang, slug: g.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);

  const guide = getGuide(slug);
  if (!guide) return {};

  const path = `/${l}/guides/${slug}`;
  // The language the guide is read in (English under /pt until it is translated).
  const cl = guideLang(guide, l);
  return pageMetadata({
    lang: l,
    path,
    // A guide names only the locales it has its own text in (v1.8.7: es and en, plus pt and/or
    // zh once translated); read in another language it is a view of the English original.
    locales: guideLocales(guide),
    ...(cl !== l ? { contentLang: cl as ContentLang } : {}),
    title: guide.title[cl],
    description: guide.description[cl],
    type: "article",
    markdownPath: markdownPathOf(`/${cl}/guides/${slug}`),
    modifiedTime: guide.updated ?? CONTENT_UPDATED.guides,
  });
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const guide = getGuide(slug);
  if (!guide) notFound();

  const updated = guide.updated ?? CONTENT_UPDATED.guides;
  // `l` is the interface language; `cl` the language the guide's text is in.
  const cl = guideLang(guide, l);
  const faq = guide.faq.map((x) => ({ q: x.q[cl], a: x.a[cl] }));
  const dict = await getDictionary(l);

  const other = cl === l ? undefined : LANG_TAG[cl];
  const openLabel = pick(l, RS.openInPromptea);
  const num = (i: number) => String(i + 1).padStart(2, "0");
  // v2.0.0: the guide's example as a prebuilt flow (/flow?example=<id>; the flow page loads it and cleans the URL).
  const flowExample = isFlowExampleId(guide.flowExample) ? guide.flowExample : undefined;

  return (
    <main className="rs-page" data-width="read">
      {/* JSON-LD: one graph (WebPage + Article + BreadcrumbList + FAQPage), same text as below */}
      {/* Structured data describes the canonical page: the guide in the language it is written in. */}
      <JsonLd data={guideGraph(guide, cl, updated)} />

      <ResourceHero
        lang={l}
        size="md"
        crumbs={[{ label: pick(l, RS.guides), href: `/${l}/guides` }, { label: guide.title[cl], lang: other }]}
        title={guide.title[cl]}
        lede={guide.description[cl]}
        contentLang={other}
      >
        <PageMeta lang={l} updated={updated} markdownPath={markdownPathOf(`/${cl}/guides/${slug}`)} />
        {cl === l ? null : (
          <ContentLangNotice
            lang={l}
            text={dict.guides.langNotice}
            hrefs={{ es: `/es/guides/${slug}`, en: `/en/guides/${slug}` }}
            className="w-full text-left"
          />
        )}
      </ResourceHero>

      <div className="rs-read">
        <div className="rs-read-main">
          {/* Sections */}
          <article className="surface surface-dense rs-prose" lang={other} data-reveal="" data-bubbles-keepout="">
            {guide.sections.map((s, idx) => (
              <section key={idx} id={`part-${idx + 1}`} className="rs-prose-section">
                <h2>
                  <span className="rs-num" aria-hidden="true">
                    {num(idx)}
                  </span>
                  {s.heading[cl]}
                </h2>
                <ul>
                  {s.bullets[cl].map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </section>
            ))}
          </article>

          {/* v1.8.6: contextual link to the analyzer from the most-read guides. */}
          {GUIDE_ANALYZER_CTA[guide.slug] ? (
            <p className="surface-soft rs-callout" lang={other} data-reveal="">
              <span>
                {GUIDE_ANALYZER_CTA[guide.slug][cl]}
                {PUNCT[cl].gap}
                <Link href={`/${l}/analyzer`}>{ANALYZER_LINK_TEXT[cl]}</Link>
                {PUNCT[cl].stop.trim()}
              </span>
            </p>
          ) : null}

          {/* Templates */}
          <section id="templates" aria-labelledby="templates-title" className="rs-section">
            <div className="rs-section-head">
              <h2 id="templates-title" className="rs-h2">
                {pick(l, RS.templates)}
              </h2>
              <p className="rs-section-note">{pick(l, RS.opensHint)}</p>
            </div>

            <div className="rs-template-grid" lang={other}>
              {guide.templates.map((t, idx) => {
                const href = buildPrefillHref({ lang: l, prompt: t.prompt[cl], purpose: t.purpose, target: t.target });
                return (
                  <article key={idx} className="surface rs-template" data-reveal="">
                    <div className="rs-template-head">
                      <span className="rs-template-num" aria-hidden="true">
                        {num(idx)}
                      </span>
                      <h3 id={`template-${idx}-title`} className="rs-template-title">
                        {t.title[cl]}
                      </h3>
                    </div>
                    {/* v1.8.4: scrolls inside; focusable so it can be scrolled from the keyboard (WCAG 2.1.1). */}
                    <pre tabIndex={0} role="group" aria-labelledby={`template-${idx}-title`} data-lenis-prevent="" className="rs-prompt whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-56 overflow-auto">{t.prompt[cl]}</pre>
                    <div className="rs-template-foot" lang={other ? LANG_TAG[l] : undefined}>
                      <span className="rs-template-tag">
                        {pick(l, RS.forModel)}
                        {l === "zh" ? "" : " "}
                        {modelLabel(t.target)}
                      </span>
                      {/* Every card has the same visible label; the accessible name
                          starts with it and adds the template title, so screen-reader
                          link lists can tell the buttons apart (WCAG 2.4.4 / 2.5.3). */}
                      <div className="rs-template-actions">
                        <CopyTemplateButton lang={l} text={t.prompt[cl]} title={t.title[cl]} />
                        <Link href={href} className="btn btn-primary h-9 px-4" aria-label={`${openLabel}: ${t.title[cl]}`}>
                          {openLabel}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {flowExample ? (
            <section className="surface rs-flow-card" aria-labelledby="flow-card-title" data-reveal="">
              <div className="rs-flow-card-text">
                <h2 id="flow-card-title" className="rs-flow-card-title">
                  {pick(l, RS.flowCardTitle)}
                </h2>
                <p>{pick(l, RS.flowCardBody)}</p>
              </div>
              <Link
                href={`/${l}/flow?example=${flowExample}`}
                className="btn btn-secondary h-10 px-4"
                aria-label={`${pick(l, RS.flowCardLink)}: ${exampleLabel(flowExample, l)}`}
              >
                {pick(l, RS.flowCardLink)}
              </Link>
            </section>
          ) : null}

          {guide.slug === "mcp-servers-explained" ? (
            <section className="surface rs-flow-card" aria-labelledby="mcp-card-title" data-reveal="">
              <div className="rs-flow-card-text">
                <h2 id="mcp-card-title" className="rs-flow-card-title">
                  {pick(l, { es: "Probalo en Promptea", en: "Try it in Promptea", pt: "Experimente no Promptea", zh: "在Promptea中试用" })}
                </h2>
                <p>
                  {pick(l, {
                    es: "El directorio tiene servidores revisados a mano, con la config lista para cada cliente. El MCP Lab arma el tuyo con bloques.",
                    en: "The directory lists hand-checked servers with the config ready for each client. The MCP Lab builds your own from blocks.",
                    pt: "O diretório tem servidores revisados à mão, com a config pronta para cada cliente. O MCP Lab monta o seu com blocos.",
                    zh: "目录收录了人工核查过的服务器，并为每个客户端准备好配置。MCP Lab可以用积木搭建你自己的服务器。",
                  })}
                </p>
              </div>
              <Link href={`/${l}/mcps`} className="btn btn-secondary h-10 px-4">
                {pick(l, { es: "Ver el directorio de MCPs", en: "Browse the MCP directory", pt: "Ver o diretório de MCPs", zh: "浏览MCP目录" })}
              </Link>
              <Link href={`/${l}/mcps/new`} className="btn btn-primary h-10 px-4">
                {pick(l, { es: "Abrir el MCP Lab", en: "Open the MCP Lab", pt: "Abrir o MCP Lab", zh: "打开MCP Lab" })}
              </Link>
            </section>
          ) : null}

          {/* FAQ visible */}
          <FaqList lang={l} items={faq} contentLang={other} />
        </div>

        <aside className="rs-aside" aria-label={pick(l, RS.inThisGuide)} data-bubbles-keepout="">
          <nav className="rs-aside-block rs-toc" aria-labelledby="toc-title">
            <h2 id="toc-title" className="rs-aside-title">
              {pick(l, RS.inThisGuide)}
            </h2>
            <ol>
              {guide.sections.map((s, idx) => (
                <li key={idx} lang={other}>
                  <a href={`#part-${idx + 1}`}>{s.heading[cl]}</a>
                </li>
              ))}
              <li>
                <a href="#templates">{pick(l, RS.templates)}</a>
              </li>
              {faq.length > 0 ? (
                <li>
                  <a href="#faq">{pick(l, RS.faq)}</a>
                </li>
              ) : null}
            </ol>
          </nav>
          <div className="rs-aside-block">
            <h2 className="rs-aside-title">{pick(l, RS.keepExploring)}</h2>
            <ul className="rs-chips">
              <li>
                <Link href={`/${l}/guides`} className="pill">
                  {pick(l, RS.guides)}
                </Link>
              </li>
              <li>
                <Link href={`/${l}/prompts`} className="pill">
                  {pick(l, RS.packs)}
                </Link>
              </li>
              <li>
                <Link href={`/${l}/models`} className="pill">
                  {pick(l, RS.models)}
                </Link>
              </li>
              <li>
                <Link href={`/${l}/glossary`} className="pill">
                  {pick(l, RS.glossary)}
                </Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
