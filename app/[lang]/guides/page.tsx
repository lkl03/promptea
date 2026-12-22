// app/[lang]/guides/page.tsx
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import Link from "next/link";
import { getDictionary, hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { guideLang, guides } from "@/lib/seo/content/guides";
import { pageMetadata } from "@/lib/seo/metadata";
import { LANG_TAG, pick, PUNCT, toLang } from "@/lib/domain";
import ResourceHero from "@/components/prompts/ResourceHero";
import { Arrow, KeepExploring } from "@/components/prompts/ResourceLinks";
import { RS } from "@/components/prompts/copy";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);

  return pageMetadata({
    lang: l,
    path: `/${l}/guides`,
    title: pick(l, {
      es: "Guías de prompt engineering con plantillas",
      en: "Prompt engineering guides with templates",
      pt: "Guias de engenharia de prompt com templates",
      zh: "提示词工程指南（附模板）",
    }),
    description:
      pick(l, {
        es: "Guías prácticas para escribir mejores prompts: estructura, salida JSON, código, roles, few-shot, consejos por modelo (GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao, Perplexity) y casos de uso por área.",
        en: "Practical guides to write better prompts: structure, JSON output, code, roles, few-shot, per-model advice (GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao, Perplexity) and use cases by job.",
        pt: "Guias práticos para escrever prompts melhores: estrutura, saída em JSON, código, papéis, few-shot, dicas por modelo (GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao, Perplexity) e casos de uso por profissão.",
        zh: "写出更好提示词的实用指南：结构、JSON输出、代码、角色设定、少样本示例、按模型给出的建议（GPT、Claude、Gemini、Grok、Kimi、DeepSeek、Qwen、GLM、MiniMax、Doubao、Perplexity），以及按职业划分的使用场景。",
      }),
  });
}

export default async function GuidesIndexPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);
  const dict = await getDictionary(l);

  const title = pick(l, { es: "Guías de prompting", en: "Prompting guides", pt: "Guias de prompting", zh: "提示词指南" });
  const subtitle =
    pick(l, {
      es: "Guías evergreen con intención clara, templates copy-paste y FAQ.",
      en: "Evergreen guides with clear intent, copy-paste templates and FAQs.",
      pt: "Guias atemporais, com intenção clara, templates prontos para copiar e perguntas frequentes.",
      zh: "长期适用的指南：目标明确，附可直接复制的模板和常见问题。",
    });

  return (
    <main className="rs-page">
      <JsonLd data={registryPageGraph(l, `/${l}/guides`, { collection: true, items: guides.map((g) => ({ name: g.title[guideLang(g, l)], path: `/${l}/guides/${g.slug}` })) })} />
      <ResourceHero lang={l} crumbs={[{ label: pick(l, RS.guides) }]} title={title} lede={subtitle}>
        <ul className="rs-stats">
          <li>
            {guides.length}
            {PUNCT[l].gap}
            {pick(l, RS.guidesCount)}
          </li>
        </ul>
      </ResourceHero>

      {/* SEO body content */}
      <section className="surface surface-dense rs-intro" aria-labelledby="start-title" data-reveal="" data-bubbles-keepout="">
        <div>
          <h2 id="start-title" className="rs-intro-title">
            {pick(l, { es: "Por dónde empezar", en: "Start here", pt: "Comece por aqui", zh: "从这里开始" })}
          </h2>
          <p>
            {pick(l, {
              es: "Si tus resultados varían mucho entre modelos o te devuelve cosas vagas, estas guías te ayudan a estructurar prompts con objetivos medibles: formato, restricciones, ejemplos y criterios de calidad.",
              en: "If your results vary across models or you get vague outputs, these guides help you structure prompts with measurable goals: format, constraints, examples, and quality criteria.",
              pt: "Se os seus resultados variam de um modelo para outro ou as respostas saem vagas, estes guias ajudam a estruturar prompts com objetivos mensuráveis: formato, restrições, exemplos e critérios de qualidade.",
              zh: "如果不同模型给出的结果差别很大，或者输出总是很空泛，这些指南能帮你用可衡量的目标来组织提示词：格式、约束、示例和质量标准。",
            })}
          </p>
          <p>
            {pick(l, {
              es: "Tip: combiná una guía + un template por modelo. Eso acelera el aprendizaje y mejora consistencia.",
              en: "Tip: combine one guide + one model template. That speeds up learning and improves consistency.",
              pt: "Dica: combine um guia com um template por modelo. Isso acelera o aprendizado e melhora a consistência.",
              zh: "小建议：把一篇指南和一个对应模型的模板搭配使用，上手更快，结果也更稳定。",
            })}
          </p>
        </div>
        <ul className="rs-intro-links">
          <li>
            <Link href={`/${l}/guides/json-output`}>
              {pick(l, { es: "Guía: JSON estricto", en: "Guide: Strict JSON", pt: "Guia: JSON estrito", zh: "指南：严格JSON" })}
              <Arrow />
            </Link>
          </li>
          <li>
            <Link href={`/${l}/models`}>
              {pick(l, RS.models)}
              <Arrow />
            </Link>
          </li>
          <li>
            <Link href={`/${l}/prompts`}>
              {pick(l, RS.packs)}
              <Arrow />
            </Link>
          </li>
        </ul>
      </section>

      <ul className="rs-grid" data-dense="">
        {guides.map((g) => {
          const gl = guideLang(g, l);
          const other = gl === l ? undefined : LANG_TAG[gl];
          return (
            <li key={g.slug} data-reveal="">
              <Link href={`/${l}/guides/${g.slug}`} className="surface rs-card">
                <span className="rs-card-title" lang={other}>
                  {g.title[gl]}
                  {other ? (
                    <span className="badge badge-neutral" lang={LANG_TAG[l]}>
                      {dict.guides.inEnglish}
                    </span>
                  ) : null}
                </span>
                <span className="rs-card-desc" lang={other}>
                  {g.description[gl]}
                </span>
                <span className="rs-card-go">
                  {pick(l, RS.openGuide)}
                  <Arrow />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <KeepExploring lang={l} current="guides" />
    </main>
  );
}
