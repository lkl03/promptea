// app/[lang]/flow/page.tsx
//
// v1.8.9 — Mode 3, Prompt flow: a main task on top, split into a tree of
// steps (sub-prompts), each routed to its best AI. Route-addressable like the
// other two modes, in every language. The interactive part is FlowBox; the
// explainer and the FAQ below are server-rendered (and the FAQ is the page's
// FAQPage structured data, so it is visible text, word for word).
//
// v2.0.0 (Flujo v2), Pure Glass: the new UI copy (lib/flow/copy.ts) is picked
// here for one language and handed to FlowBox with the prearmed example chips
// (routing them needs the server matcher). Below the tool, server-rendered:
// the export targets, what a validation gate is, and one example flow drawn
// as a static tree (visible content without JavaScript).
// The four sections reveal on scroll (data-reveal; visible without JS).

import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import ModeSwitcher from "@/components/ModeSwitcher";
import FlowBox from "@/components/flow/FlowBox";
import FlowStaticTree from "@/components/flow/FlowStaticTree";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, toLang, type Lang } from "@/lib/domain";
import { flowFaq, flowPageCopy } from "@/lib/seo/content/flowContent";
import { flowUiCopy } from "@/lib/flow/copy";
import { exampleChips, examplePlan } from "@/lib/flow/examples";
import { markdownPathOf } from "@/lib/seo/registry";
import { getDictionary, hasLocale } from "../dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = toLang(rawLang);
  const title = pick(lang, {
    es: "Flujo de prompts: dividí una tarea en pasos encadenados",
    en: "Prompt flow: split a task into chained prompts",
    pt: "Fluxo de prompts: divida uma tarefa em prompts encadeados",
    zh: "提示词流程：把任务拆成串联的提示词",
  });
  const description = pick(lang, {
    es: "Escribí una tarea grande y Promptea la divide en una cadena de prompts listos para pegar, con pasos en paralelo y la mejor IA para cada uno (ChatGPT, Claude, Gemini, DeepSeek…). Gratis, sin cuenta.",
    en: "Write a big task and Promptea splits it into a chain of ready-to-paste prompts, with parallel steps and the best AI for each one (ChatGPT, Claude, Gemini, DeepSeek…). Free, no account.",
    pt: "Escreva uma tarefa grande e o Promptea a divide em uma cadeia de prompts prontos para colar, com etapas em paralelo e a melhor IA para cada uma (ChatGPT, Claude, Gemini, DeepSeek…). Grátis, sem conta.",
    zh: "写下一项大任务，Promptea会把它拆成一串可直接粘贴的提示词，包含可并行的步骤，并为每一步推荐最合适的AI（ChatGPT、Claude、Gemini、DeepSeek等）。免费，无需注册。",
  });
  return pageMetadata({ lang, path: `/${lang}/flow`, title, description, markdownPath: markdownPathOf(`/${lang}/flow`) });
}

export default async function FlowPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const dict = await getDictionary(l);
  const t = dict.flow;
  const faq = flowFaq(l);
  const copy = flowUiCopy(l);
  const page = flowPageCopy(l);
  const example = examplePlan("prompt-chaining", l);

  return (
    <main className="flow-page px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <JsonLd data={registryPageGraph(l, `/${l}/flow`, { aboutSoftware: true, faq })} />
      <div className="mx-auto w-full max-w-6xl">
        <header className="text-center" data-bubbles-keepout>
          <h1 className="page-title mx-auto max-w-3xl">{t.title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">{t.subtitle}</p>
        </header>

        <div className="mt-6">
          <ModeSwitcher lang={l} active="flow" dict={dict.mode} />
        </div>

        <div className="mt-8" data-bubbles-keepout>
          <FlowBox dict={dict} lang={l} copy={copy} chips={exampleChips(l)} />
        </div>

        <section aria-labelledby="flow-how" className="mx-auto mt-16 max-w-3xl" data-bubbles-keepout data-reveal="">
          <h2 id="flow-how" className="font-title text-2xl font-normal tracking-[-0.025em]">
            {t.howTitle}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
            {t.how.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm">
            <Link href={`/${l}/guides/prompt-chaining`} className="flow-link">
              {t.guideLink}
            </Link>
          </p>
        </section>

        <section aria-labelledby="flow-example" className="mx-auto mt-14 max-w-5xl" data-bubbles-keepout data-reveal="">
          <div className="mx-auto max-w-3xl">
            <h2 id="flow-example" className="font-title text-2xl font-normal tracking-[-0.025em]">
              {page.exampleTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{page.exampleLead}</p>
          </div>
          <div className="mt-6">
            <FlowStaticTree plan={example} dict={t} copy={copy} />
          </div>
          <p className="mt-5 text-center text-sm">
            <a href={`/${l}/flow?example=prompt-chaining`} className="flow-link">
              {page.exampleOpen}
            </a>
          </p>
        </section>

        <section aria-labelledby="flow-exports" className="mx-auto mt-14 max-w-3xl" data-bubbles-keepout data-reveal="">
          <h2 id="flow-exports" className="font-title text-2xl font-normal tracking-[-0.025em]">
            {page.exportsTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{page.exportsLead}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {page.targets.map((target) => (
              <li key={target.name} className="surface-soft p-4">
                <h3 className="text-sm font-semibold">{target.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{target.text}</p>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 font-title text-lg font-medium">{page.gatesTitle}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{page.gatesText}</p>
        </section>

        <section aria-labelledby="flow-faq" className="mx-auto mt-14 max-w-3xl" data-bubbles-keepout data-reveal="">
          <h2 id="flow-faq" className="font-title text-2xl font-normal tracking-[-0.025em]">
            {page.faqTitle}
          </h2>
          <div className="mt-3 space-y-3">
            {faq.map((item) => (
              <div key={item.q} className="surface-soft p-4">
                <h3 className="text-sm font-semibold">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
