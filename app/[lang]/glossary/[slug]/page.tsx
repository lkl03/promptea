// app/[lang]/glossary/[slug]/page.tsx
import Link from "next/link";
import { hasLocale } from "../../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { glossary, getTerm } from "@/lib/seo/content/glossary";
import { guideLang, guides } from "@/lib/seo/content/guides";
import { pageMetadata } from "@/lib/seo/metadata";
import { markdownPathOf } from "@/lib/seo/registry";
import { CONTENT_UPDATED } from "@/lib/seo/dates";
import JsonLd from "@/components/seo/JsonLd";
import PageMeta from "@/components/seo/PageMeta";
import { glossaryGraph } from "@/lib/seo/pageGraphs";
import { pick, LANGS, LANG_TAG, toLang, type Lang } from "@/lib/domain";
import CopyTemplateButton from "@/components/guides/CopyTemplateButton";
import ResourceHero from "@/components/prompts/ResourceHero";
import FaqList from "@/components/prompts/FaqList";
import { RS } from "@/components/prompts/copy";
import { modelLabel } from "@/lib/promptTemplates";

function buildOpenLink(lang: Lang, purpose: string, target: string, prompt: string) {
  const qp = new URLSearchParams();
  qp.set("purpose", purpose);
  qp.set("target", target);
  qp.set("prompt", prompt);
  return `/${lang}/analyzer?${qp.toString()}`;
}

export function generateStaticParams() {
  return LANGS.flatMap((lang) => glossary.map((t) => ({ lang, slug: t.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);

  const term = getTerm(slug);
  if (!term) return {};

  const path = `/${l}/glossary/${slug}`;
  return pageMetadata({
    lang: l,
    path,
    title: term.title[l],
    description: term.description[l],
    type: "article",
    markdownPath: markdownPathOf(path),
    modifiedTime: term.updated ?? CONTENT_UPDATED.glossary,
  });
}

export default async function GlossaryTermPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const term = getTerm(slug);
  if (!term) notFound();

  const href = buildOpenLink(l, term.example.purpose, term.example.target, term.example.prompt[l]);

  const faq = term.faq.map((x) => ({ q: x.q[l], a: x.a[l] }));

  const updated = term.updated ?? CONTENT_UPDATED.glossary;

  const relatedGuides = (term.relatedGuides ?? []).flatMap((s) => guides.filter((g) => g.slug === s));
  const relatedTerms = (term.relatedTerms ?? []).flatMap((s) => glossary.filter((g) => g.slug === s));

  const openLabel = pick(l, RS.openInPromptea);
  const exampleTitle = pick(l, { es: "Ejemplo copy-paste", en: "Copy-paste example", pt: "Exemplo pronto para copiar", zh: "可直接复制的示例" });

  return (
    <main className="rs-page" data-width="read">
      {/* JSON-LD: one graph (WebPage + DefinedTerm + BreadcrumbList + FAQPage) */}
      <JsonLd data={glossaryGraph(term, l, updated)} />

      <ResourceHero
        lang={l}
        size="md"
        crumbs={[{ label: pick(l, RS.glossary), href: `/${l}/glossary` }, { label: term.title[l] }]}
        title={term.title[l]}
        lede={term.description[l]}
      >
        <PageMeta lang={l} updated={updated} markdownPath={markdownPathOf(`/${l}/glossary/${slug}`)} />
      </ResourceHero>

      <div className="rs-read">
        <div className="rs-read-main">
          {/* What it means */}
          <section aria-labelledby="meaning-title" className="surface surface-dense rs-prose" data-reveal="" data-bubbles-keepout="">
            <h2 id="meaning-title">{pick(l, { es: "Qué significa", en: "What it means", pt: "O que significa", zh: "含义" })}</h2>
            <ul>
              {term.body[l].map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </section>

          {/* Example */}
          <section aria-labelledby="example-title" className="rs-section">
            <div className="rs-section-head">
              <h2 id="example-title" className="rs-h2">
                {exampleTitle}
              </h2>
              <p className="rs-section-note">{pick(l, RS.opensHint)}</p>
            </div>
            <article className="surface rs-template" data-reveal="">
              {/* v1.8.4: scrolls inside; focusable so it can be scrolled from the keyboard (WCAG 2.1.1). */}
              <pre tabIndex={0} role="group" aria-labelledby="example-title" data-lenis-prevent="" className="rs-prompt whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-72 overflow-auto">{term.example.prompt[l]}</pre>
              <div className="rs-template-foot">
                <span className="rs-template-tag">
                  {pick(l, RS.forModel)}
                  {l === "zh" ? "" : " "}
                  {modelLabel(term.example.target)}
                </span>
                <div className="rs-template-actions">
                  <CopyTemplateButton lang={l} text={term.example.prompt[l]} title={term.title[l]} />
                  <Link href={href} className="btn btn-primary h-9 px-4" aria-label={`${openLabel}: ${term.title[l]}`}>
                    {openLabel}
                  </Link>
                </div>
              </div>
            </article>
          </section>

          {/* FAQ visible */}
          <FaqList lang={l} items={faq} />
        </div>

        {/* SEO editorial block */}
        <aside className="rs-aside" aria-labelledby="apply-title" data-bubbles-keepout="">
          <div className="rs-aside-block">
            <h2 id="apply-title" className="rs-aside-title">
              {pick(l, { es: "Cómo aplicarlo en prompts", en: "How to apply it in prompts", pt: "Como aplicar em prompts", zh: "如何在提示词中运用" })}
            </h2>
            <p className="rs-aside-text">
              {pick(l, {
                es: "Usá este concepto para reducir ambigüedad y mejorar consistencia. Si tu output necesita formato estricto, combiná esto con una guía de JSON y un template por modelo.",
                en: "Use this concept to reduce ambiguity and improve consistency. If you need strict formatting, combine it with a JSON guide and a per-model template.",
                pt: "Use este conceito para reduzir a ambiguidade e melhorar a consistência. Se precisar de formato estrito, combine-o com um guia de JSON e um template por modelo.",
                zh: "用这个概念减少歧义、提高一致性。如果需要严格的格式，可以把它和JSON指南以及按模型区分的模板结合使用。",
              })}
            </p>
          </div>
          {relatedGuides.length > 0 ? (
            <div className="rs-aside-block">
              <h3 className="rs-aside-title">{pick(l, { es: "Guías relacionadas", en: "Related guides", pt: "Guias relacionados", zh: "相关指南" })}</h3>
              <ul className="rs-chips">
                {relatedGuides.map((g) => (
                  // An untranslated guide keeps its English title, marked as English (v1.8.7).
                  <li key={g.slug}>
                    <Link className="pill" href={`/${l}/guides/${g.slug}`} lang={guideLang(g, l) === l ? undefined : LANG_TAG[guideLang(g, l)]}>
                      {g.title[guideLang(g, l)]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {relatedTerms.length > 0 ? (
            <div className="rs-aside-block">
              <h3 className="rs-aside-title">{pick(l, { es: "Términos relacionados", en: "Related terms", pt: "Termos relacionados", zh: "相关术语" })}</h3>
              <ul className="rs-chips">
                {relatedTerms.map((t) => (
                  <li key={t.slug}>
                    <Link className="pill" href={`/${l}/glossary/${t.slug}`}>
                      {t.title[l]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="rs-aside-block">
            <h3 className="rs-aside-title">{pick(l, RS.keepExploring)}</h3>
            <ul className="rs-chips">
              <li>
                <Link className="pill" href={`/${l}/guides/json-output`}>
                  {pick(l, { es: "JSON estricto", en: "Strict JSON", pt: "JSON estrito", zh: "严格JSON" })}
                </Link>
              </li>
              <li>
                <Link className="pill" href={`/${l}/models`}>
                  {pick(l, { es: "Modelos", en: "Models", pt: "Modelos", zh: "模型" })}
                </Link>
              </li>
              <li>
                <Link className="pill" href={`/${l}/prompts`}>
                  {pick(l, { es: "Packs", en: "Packs", pt: "Pacotes", zh: "提示词合集" })}
                </Link>
              </li>
              <li>
                <Link className="pill" href={`/${l}/glossary`}>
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
