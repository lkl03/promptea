// app/[lang]/models/[slug]/page.tsx
import Link from "next/link";
import { hasLocale } from "../../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getModelPage, MODEL_FAMILY_META, modelPages } from "@/lib/seo/content/models";
import { TARGET_SHORT } from "@/lib/seo/facts";
import ProviderMark from "@/components/benchmarks/ProviderMark";
import { ResourceCrumbs } from "@/components/prompts/ResourceHero";
import { Chevron } from "@/components/benchmarks/SectionHead";
import { getGuide } from "@/lib/seo/content/guides";
import { buildPrefillHref } from "@/lib/seo/prefill";
import { pageMetadata } from "@/lib/seo/metadata";
import { markdownPathOf, modelPageUpdated } from "@/lib/seo/registry";
import JsonLd from "@/components/seo/JsonLd";
import PageMeta from "@/components/seo/PageMeta";
import ModelRegistryList from "@/components/seo/ModelRegistryList";
import { modelGraph } from "@/lib/seo/pageGraphs";
import { pick, LANGS, toLang } from "@/lib/domain";

export function generateStaticParams() {
  return LANGS.flatMap((lang) => modelPages.map((m) => ({ lang, slug: m.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);

  const model = getModelPage(slug);
  if (!model) return {};

  const path = `/${l}/models/${slug}`;
  return pageMetadata({
    lang: l,
    path,
    title: model.title[l],
    description: model.description[l],
    type: "article",
    markdownPath: markdownPathOf(path),
    modifiedTime: modelPageUpdated(slug),
  });
}

export default async function ModelPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const model = getModelPage(slug);
  if (!model) notFound();

  const faq = model.faq.map((x) => ({ q: x.q[l], a: x.a[l] }));

  const updated = modelPageUpdated(slug);

  const meta = MODEL_FAMILY_META[model.slug];
  const openLabel = pick(l, { es: "Abrir en Promptea", en: "Open in Promptea", pt: "Abrir no Promptea", zh: "在Promptea中打开" });

  return (
    <main className="md-page mx-auto w-full max-w-6xl px-4 pb-20 pt-8 sm:pt-16 3xl:max-w-7xl">
      {/* JSON-LD: one graph (WebPage + Article + BreadcrumbList + FAQPage) */}
      <JsonLd data={modelGraph(model, l, updated)} />

      <header className="md-hero" data-reveal>
        {/* v2.0.0: the same breadcrumb as the other Resources pages (ResourceHero). */}
        <ResourceCrumbs
          lang={l}
          crumbs={[{ label: pick(l, { es: "Modelos", en: "Models", pt: "Modelos", zh: "模型" }), href: `/${l}/models` }, { label: TARGET_SHORT[model.slug] }]}
        />
        <p className="md-family mt-6">
          <ProviderMark provider={meta.provider} size={10} />
          <span className="text-ink">{TARGET_SHORT[model.slug]}</span>
          <span aria-hidden="true" className="text-ink-faint">·</span>
          <span>{meta.maker}</span>
        </p>
        <h1 className="md-title mt-4" data-bubbles-keepout>
          {model.title[l]}
        </h1>
        <p className="bm-lede" data-bubbles-keepout>
          {model.description[l]}
        </p>
        <div className="mt-6">
          <PageMeta lang={l} updated={updated} markdownPath={markdownPathOf(`/${l}/models/${slug}`)} />
        </div>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-3 sm:mt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" data-reveal-stagger>
        {/* ✅ SEO editorial block */}
        <section className="surface p-6 sm:p-7" data-bubbles-keepout>
          <h2 className="bm-h3">{pick(l, { es: "Qué cambia en este modelo", en: "What changes with this model", pt: "O que muda com este modelo", zh: "这个模型有什么不同" })}</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-muted">
            <p>
              {pick(l, {
                es: "Aunque la estructura del prompt sea similar, cada modelo tiene sesgos: algunos siguen mejor instrucciones estrictas, otros son más creativos, otros necesitan ejemplos. Estos templates están pensados para reducir ambigüedad y mejorar consistencia.",
                en: "Even if prompt structure is similar, each model has biases: some follow strict instructions better, some are more creative, and some need examples. These templates are designed to reduce ambiguity and improve consistency.",
                pt: "Mesmo que a estrutura do prompt seja parecida, cada modelo tem seus vieses: alguns seguem melhor instruções estritas, outros são mais criativos e outros precisam de exemplos. Estes templates foram pensados para reduzir a ambiguidade e melhorar a consistência.",
                zh: "即使提示词结构相似，每个模型也有各自的倾向：有的更能遵循严格的指令，有的更有创意，有的则需要示例。这些模板旨在减少歧义、提高一致性。",
              })}
            </p>
            <p>
              {pick(l, {
                es: "Recomendación: definí formato de salida (idealmente con checklist), agregá restricciones y, si necesitás precisión, usá few-shot o pedí JSON estricto.",
                en: "Recommendation: define output format (ideally with a checklist), add constraints, and if you need precision, use few-shot or require strict JSON.",
                pt: "Recomendação: defina o formato de saída (de preferência com um checklist), adicione restrições e, se precisar de precisão, use few-shot ou exija JSON estrito.",
                zh: "建议：明确输出格式（最好附一份检查清单），加上约束条件；如果需要精确，就使用少样本示例或要求严格的JSON。",
              })}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {/* v1.8.6: the family's own prompt guide, when there is one. */}
            {getGuide(`${model.slug}-prompt-guide`) ? (
              <Link className="btn btn-secondary h-9 px-4" href={`/${l}/guides/${model.slug}-prompt-guide`}>
                {pick(l, { es: "Guía de prompts", en: "Prompt guide", pt: "Guia de prompts", zh: "提示词指南" })}
              </Link>
            ) : null}
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/models/pricing`}>{pick(l, { es: "Precios de las APIs", en: "API pricing", pt: "Preços das APIs", zh: "API价格" })}</Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/guides/json-output`}>{pick(l, { es: "JSON estricto", en: "Strict JSON", pt: "JSON estrito", zh: "严格JSON" })}</Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary/few-shot`}>{pick(l, { es: "Few-shot", en: "Few-shot", pt: "Few-shot", zh: "少样本提示" })}</Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary/hallucinations`}>{pick(l, { es: "Alucinaciones", en: "Hallucinations", pt: "Alucinações", zh: "幻觉" })}</Link>
          </div>
        </section>

        {/* Tips */}
        <section aria-labelledby="model-tips-title" className="surface p-6 sm:p-7" data-bubbles-keepout>
          <h2 id="model-tips-title" className="bm-h3">
            {pick(l, { es: "Tips rápidos", en: "Quick tips", pt: "Dicas rápidas", zh: "快速技巧" })}
          </h2>
          <ol className="md-tips m-0 mt-4 list-none space-y-3 p-0 text-sm leading-relaxed text-ink-muted">
            {model.bullets[l].map((b, i) => (
              <li key={i} className="md-tip">
                <span aria-hidden="true" className="md-tip-n">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">{b}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Current models of this family, from the verified registry */}
      <ModelRegistryList target={model.slug} lang={l} />

      {/* Templates */}
      <section aria-labelledby="model-templates-title" className="mt-20 sm:mt-24">
        <h2 id="model-templates-title" className="bm-h2" data-reveal>
          {pick(l, { es: "Templates", en: "Templates", pt: "Templates", zh: "模板" })}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted" data-reveal>
          {pick(l, {
            es: "Se abre en el analizador con el prompt precargado.",
            en: "Opens the analyzer with the prompt prefilled.",
            pt: "Abre o analisador com o prompt já preenchido.",
            zh: "将在分析器中打开，并预先填入该提示词。",
          })}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 lg:grid-cols-2" data-reveal-stagger="0.06">
          {model.templates.map((t, idx) => {
            // Nota: target lo forzamos al slug del modelo (como sugería tu archivo original)
            // y purpose viene del template (consistente con tus packs).
            const href = buildPrefillHref({ lang: l, prompt: t.prompt[l], purpose: t.purpose, target: model.slug });
            // v1.7.3: every card has the same visible "Open in Promptea" text, so the
            // accessible name adds the template title (visible text first, for voice control).

            return (
              <article key={idx} className="surface flex min-w-0 flex-col p-5 sm:p-6" data-bubbles-keepout>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 id={`template-${idx}-title`} className="text-[15px] font-medium tracking-[-0.01em] text-ink">
                    {t.title[l]}
                  </h3>
                  <span aria-hidden="true" className="font-mono text-[11px] text-ink-faint">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                {/* v1.8.4: scrolls inside; focusable so it can be scrolled from the keyboard (WCAG 2.1.1). */}
                <pre tabIndex={0} role="group" aria-labelledby={`template-${idx}-title`} className="md-pre prompt-block mt-4 max-h-60 overflow-auto whitespace-pre-wrap" data-lenis-prevent>{t.prompt[l]}</pre>

                <div className="mt-auto flex justify-end pt-5">
                  <Link href={href} className="btn btn-primary h-10 px-5" aria-label={`${openLabel}: ${t.title[l]}`}>
                    {openLabel} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* FAQ visible */}
      {faq.length > 0 && (
        <section aria-labelledby="model-faq-title" className="mt-20 sm:mt-24">
          <h2 id="model-faq-title" className="bm-h2" data-reveal>
            {pick(l, { es: "Preguntas frecuentes", en: "FAQ", pt: "Perguntas frequentes", zh: "常见问题" })}
          </h2>
          <div className="mt-8 space-y-2" data-reveal-stagger="0.05">
            {faq.map((x) => (
              <details key={x.q} className="bm-disclosure" data-bubbles-keepout>
                <summary className="bm-disclosure-summary">
                  <span>{x.q}</span>
                  <Chevron />
                </summary>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">{x.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
