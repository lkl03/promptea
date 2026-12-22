// app/[lang]/models/page.tsx
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import Link from "next/link";
import { hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { MODEL_FAMILY_META, modelPages } from "@/lib/seo/content/models";
import { currentModels, TARGET_SHORT } from "@/lib/seo/facts";
import ProviderMark from "@/components/benchmarks/ProviderMark";
import { ResourceCrumbs } from "@/components/prompts/ResourceHero";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, toLang } from "@/lib/domain";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);

  return pageMetadata({
    lang: l,
    path: `/${l}/models`,
    title: pick(l, {
      es: "Modelos de IA: prompts, límites y precios",
      en: "AI models: prompts, limits and API prices",
      pt: "Modelos de IA: prompts, limites e preços",
      zh: "AI模型：提示词、上限与API价格",
    }),
    description:
      pick(l, {
        es: "Guía por modelo: tips concretos, modelos vigentes con sus capacidades verificadas y plantillas para copiar, para GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao y Perplexity.",
        en: "Per-model guide: practical tips, current models with their verified capabilities and copy-paste templates for GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao and Perplexity.",
        pt: "Guia por modelo: dicas práticas, os modelos atuais com suas capacidades verificadas e templates prontos para copiar para GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao e Perplexity.",
        zh: "按模型划分的指南：实用技巧、当前可用的模型及其经过核实的能力，以及可直接复制的模板，涵盖GPT、Claude、Gemini、Grok、Kimi、DeepSeek、Qwen、GLM、MiniMax、Doubao和Perplexity。",
      }),
  });
}

export default async function ModelsIndexPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts por modelo", en: "Prompts by model", pt: "Prompts por modelo", zh: "按模型分类的提示词" });
  const subtitle =
    pick(l, {
      es: "Elegí el modelo y abrí templates listos. Esto ayuda a evitar prompts genéricos y adaptarlos al estilo de cada IA.",
      en: "Pick a model and open copy-ready templates. This helps you avoid generic prompts and tailor them to each model’s style.",
      pt: "Escolha um modelo e abra templates prontos para copiar. Assim você evita prompts genéricos e os adapta ao estilo de cada modelo.",
      zh: "选择一个模型，打开现成的模板。这样可以避免写出千篇一律的提示词，并让它贴合每个模型的风格。",
    });

  const openLabel = pick(l, { es: "Abrir", en: "Open", pt: "Abrir", zh: "打开" });
  const modelsLabel = (n: number) =>
    pick(l, {
      es: `${n} ${n === 1 ? "modelo vigente" : "modelos vigentes"}`,
      en: `${n} current ${n === 1 ? "model" : "models"}`,
      pt: `${n} ${n === 1 ? "modelo atual" : "modelos atuais"}`,
      zh: `${n}个当前模型`,
    });
  const templatesLabel = (n: number) =>
    pick(l, { es: `${n} ${n === 1 ? "template" : "templates"}`, en: `${n} ${n === 1 ? "template" : "templates"}`, pt: `${n} ${n === 1 ? "template" : "templates"}`, zh: `${n}个模板` });

  return (
    <main className="md-page mx-auto w-full max-w-6xl px-4 pb-20 pt-8 sm:pt-16 3xl:max-w-7xl">
      <JsonLd data={registryPageGraph(l, `/${l}/models`, { collection: true, items: modelPages.map((m) => ({ name: m.title[l], path: `/${l}/models/${m.slug}` })) })} />
      <header className="md-hero" data-reveal>
        {/* v2.0.0: the same breadcrumb as the other Resources pages (ResourceHero). */}
        <ResourceCrumbs lang={l} crumbs={[{ label: title }]} />
        <h1 className="bm-title mt-5" data-bubbles-keepout>
          {title}
        </h1>
        <p className="bm-lede" data-bubbles-keepout>
          {subtitle}
        </p>
      </header>

      <ul className="md-grid m-0 mt-12 grid list-none grid-cols-1 gap-3 p-0 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3" data-reveal-stagger="0.05">
        {modelPages.map((m) => {
          const meta = MODEL_FAMILY_META[m.slug];
          const current = currentModels(m.slug).length;
          return (
            <li key={m.slug} className="min-w-0">
              <Link href={`/${l}/models/${m.slug}`} className="md-card surface flex h-full flex-col p-5 sm:p-6" data-glass-hover data-bubbles-keepout>
                <span className="flex items-center gap-2 text-xs text-ink-faint">
                  <ProviderMark provider={meta.provider} size={9} />
                  {meta.maker}
                </span>
                <span className="md-card-name mt-3">{TARGET_SHORT[m.slug]}</span>
                <span className="md-card-title mt-2">{m.title[l]}</span>
                <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">{m.description[l]}</span>
                <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-ink-faint">
                  <span>
                    {current > 0 ? `${modelsLabel(current)} · ` : ""}
                    {templatesLabel(m.templates.length)}
                  </span>
                  <span className="md-card-open" aria-hidden="true">
                    {openLabel} <span className="md-card-arrow">→</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* ✅ SEO body content (H2 + texto + links internos) */}
      <div className="mt-16 grid grid-cols-1 gap-3 lg:grid-cols-2" data-reveal-stagger>
        <section className="surface p-6 sm:p-7" data-bubbles-keepout>
          <h2 className="bm-h3">{pick(l, { es: "Cómo usar estas páginas", en: "How to use these pages", pt: "Como usar estas páginas", zh: "如何使用这些页面" })}</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-muted">
            <p>
              {pick(l, {
                es: "Cada modelo responde distinto. Acá tenés una página por modelo con tips prácticos y templates listos para copiar. Abrí un modelo, elegí un template y se precarga en el analizador para analizarlo y mejorarlo.",
                en: "Each model behaves differently. Here you’ll find one page per model with practical tips and copy-paste templates. Open a model, pick a template, and it will prefill in the analyzer so you can analyze and improve it.",
                pt: "Cada modelo se comporta de um jeito. Aqui você encontra uma página por modelo, com dicas práticas e templates prontos para copiar. Abra um modelo, escolha um template e ele já aparece preenchido no analisador para você analisar e melhorar.",
                zh: "每个模型的表现都不一样。这里每个模型都有一个页面，提供实用技巧和可直接复制的模板。打开一个模型，选一个模板，它会预先填入分析器，供你分析和改进。",
              })}
            </p>
            <p>
              {pick(l, {
                es: "Si tu objetivo es output estricto, empezá por la guía de JSON. Si querés prompts de estudio, mirá los packs de prompts.",
                en: "If you need strict output, start with the JSON guide. If you’re doing studying/workflows, check the prompt packs.",
                pt: "Se você precisa de saída estrita, comece pelo guia de JSON. Se o foco é estudo ou fluxos de trabalho, veja os pacotes de prompts.",
                zh: "如果需要严格的输出，先看JSON指南。如果用于学习或工作流程，请查看提示词合集。",
              })}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn btn-secondary h-9 px-4" href={`/${l}/models/pricing`}>
              {pick(l, { es: "Precios de las APIs", en: "API pricing", pt: "Preços das APIs", zh: "API价格" })}
            </Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/guides/json-output`}>
              {pick(l, { es: "Guía: JSON estricto", en: "Guide: Strict JSON", pt: "Guia: JSON estrito", zh: "指南：严格JSON" })}
            </Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/prompts/study`}>
              {pick(l, { es: "Prompts: Estudio", en: "Prompts: Study", pt: "Prompts: Estudo", zh: "提示词：学习" })}
            </Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary`}>
              {pick(l, { es: "Glosario", en: "Glossary", pt: "Glossário", zh: "术语表" })}
            </Link>
          </div>
        </section>

        {/* ✅ Extra internal links (reduce “discovered not indexed”) */}
        <section className="surface p-6 sm:p-7" data-bubbles-keepout>
          <h2 className="bm-h3">
            {pick(l, {
              es: "Conceptos que suelen causar problemas",
              en: "Concepts that commonly break prompts",
              pt: "Conceitos que costumam quebrar prompts",
              zh: "最容易让提示词出问题的概念",
            })}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {pick(l, {
              es: "Si tus prompts fallan por salidas inventadas o baja precisión, mirá estos términos del glosario:",
              en: "If your prompts fail due to hallucinations or low precision, check these glossary terms:",
              pt: "Se os seus prompts falham por alucinações ou baixa precisão, veja estes termos do glossário:",
              zh: "如果你的提示词因为幻觉或精度不足而失效，请查看术语表中的这些条目：",
            })}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary/hallucinations`}>{pick(l, { es: "Alucinaciones", en: "Hallucinations", pt: "Alucinações", zh: "幻觉" })}</Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary/few-shot`}>{pick(l, { es: "Few-shot", en: "Few-shot", pt: "Few-shot", zh: "少样本提示" })}</Link>
            <Link className="btn btn-ghost h-9 px-4" href={`/${l}/glossary/temperature`}>{pick(l, { es: "Temperatura", en: "Temperature", pt: "Temperatura", zh: "温度" })}</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
