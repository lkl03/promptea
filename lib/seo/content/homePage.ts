// lib/seo/content/homePage.ts
//
// v2.0: the home page document (crawlable block, markdown twin, llms-full.txt).
// Shared types and helpers: ./docShared.ts.
//
// The home is the hub of Promptea's functions (the logo with one bubble per
// function, components/home/hub). This document says the same in words: a
// summary of Promptea as a set of tools, then one entry per function — read
// from lib/functions.ts, the list the hub, the navbar and the footer use, so
// the twin can never list a different set — and the links to every one of
// them plus How it works (which carries the long explanation, the steps and
// the FAQ; the home has neither).

import { FUNCTIONS, functionHref, type PrompteaFunction } from "@/lib/functions";
import { CONTENT_UPDATED } from "../dates";
import { type Locale } from "../site";
import { tr, type PageDoc } from "./docShared";

/** "What is Promptea?" as a hub of functions, in one paragraph. */
export function homeHubTldr(lang: Locale): string {
  const t = tr(lang);
  return t(
    "Promptea is a free set of AI tools in one place: an analyzer that scores a prompt from 0 to 100 on six criteria and rewrites it for the AI you pick, a recommender that tells you which AI fits a task, Flow, which turns a big task into a tree of prompts, Agent-Ready, which audits how well AI agents can read a website, AI Daily, one verified AI story a day, and AI model benchmarks with source and date — plus prompt packs, guides, per-model advice and a glossary. In English, Spanish, Portuguese and Chinese, with no account.",
    "Promptea es un conjunto de herramientas de IA gratuitas en un solo lugar: un analizador que le pone a tu prompt un puntaje de 0 a 100 en seis criterios y lo reescribe para la IA que elijas, un recomendador que te dice qué IA conviene para una tarea, Flujo, que convierte una tarea grande en un árbol de prompts, Agent-Ready, que audita qué tan bien leen un sitio web los agentes de IA, IA al Día, una noticia de IA verificada por día, y benchmarks de modelos con fuente y fecha; además, packs de prompts, guías, consejos por modelo y un glosario. En español, inglés, portugués y chino, sin cuenta.",
    "O Promptea é um conjunto de ferramentas de IA gratuitas em um só lugar: um analisador que dá ao seu prompt uma pontuação de 0 a 100 em seis critérios e o reescreve para a IA que você escolher, um recomendador que diz qual IA combina com uma tarefa, o Fluxo, que transforma uma tarefa grande em uma árvore de prompts, o Agent-Ready, que avalia o quanto os agentes de IA conseguem ler um site, o AI Daily, uma notícia de IA verificada por dia, e benchmarks de modelos com fonte e data; além de pacotes de prompts, guias, dicas por modelo e um glossário. Em português, inglês, espanhol e chinês, sem precisar de conta.",
    "Promptea是一组集中在一处的免费AI工具：分析器按六项标准给提示词打0到100分，并为你选择的AI改写；推荐器告诉你哪个AI最适合某项任务；流程（Flow）把大任务拆成一棵提示词树；Agent-Ready评估AI智能体能否顺利读懂一个网站；AI Daily每天发布一条经过核实的AI新闻；基准测试按类别列出AI模型排名，并注明来源和日期。此外还有提示词合集、指南、各模型的写法建议和术语表。支持中文、英语、西班牙语和葡萄牙语，无需注册。",
  );
}

/** One description-list entry per function, in the hub's order; a group lists its children. */
export function functionItems(lang: Locale): Array<{ term: string; text: string }> {
  const t = tr(lang);
  const sep = lang === "zh" ? "；" : "; ";
  const bare = (s: string) => s.replace(/[.。]\s*$/, "");
  const childLine = (f: PrompteaFunction) => `${f.title[lang]}${lang === "zh" ? "：" : ": "}${bare(f.body[lang])}`;
  return FUNCTIONS.map((f) => {
    if (!f.children) return { term: f.title[lang], text: f.body[lang] };
    return {
      term: f.title[lang],
      text: `${f.body[lang]}${lang === "zh" ? "" : " "}${t("It holds", "Incluye", "Inclui", "包括")}${lang === "zh" ? "：" : ": "}${f.children.map(childLine).join(sep)}${lang === "zh" ? "。" : "."}`,
    };
  });
}

/** Every destination of the hub, then How it works. */
export function hubLinks(lang: Locale): Array<{ href: string; label: string }> {
  const t = tr(lang);
  const out: Array<{ href: string; label: string }> = [];
  const walk = (list: readonly PrompteaFunction[]) => {
    for (const f of list) {
      if (f.path) out.push({ href: functionHref(lang, { path: f.path }), label: f.title[lang] });
      if (f.children) walk(f.children);
    }
  };
  walk(FUNCTIONS);
  out.push({ href: `/${lang}/how-it-works`, label: t("How Promptea works", "Cómo funciona Promptea", "Como o Promptea funciona", "Promptea的工作原理") });
  return out;
}

/**
 * The home page. Its <title> and <h1> are the ranked ones (the analyzer is still
 * what most people search for); the description, the summary and the list say
 * what the page is since v2.0: the map of every function.
 */
export function homeAboutDoc(lang: Locale): PageDoc {
  const t = tr(lang);
  return {
    title: t(
      "Promptea — Free prompt analyzer & optimizer for ChatGPT, Claude, Gemini",
      "Promptea — Analizador de prompts gratis para ChatGPT, Claude, Gemini",
      "Promptea — Analisador e otimizador de prompts grátis para ChatGPT, Claude, Gemini",
      "Promptea——免费的提示词分析与优化工具，支持ChatGPT、Claude、Gemini",
    ),
    absoluteTitle: true,
    description: t(
      "Score any prompt 0–100 and get it optimized for ChatGPT, Claude or Gemini. Plus the best AI for a task, prompt flows, Agent-Ready site audits, AI news and benchmarks. Free.",
      "Puntuá tu prompt de 0 a 100 y optimizalo para ChatGPT, Claude o Gemini. Y además: la mejor IA para cada tarea, flujos de prompts, auditorías Agent-Ready, noticias y benchmarks.",
      "Pontue qualquer prompt de 0 a 100 e otimize-o para ChatGPT, Claude ou Gemini. E mais: a melhor IA para cada tarefa, fluxos de prompts, auditorias Agent-Ready, notícias e benchmarks.",
      "为任意提示词打0–100分，并针对ChatGPT、Claude或Gemini优化。另有：为任务挑选最合适的AI、提示词流程、Agent-Ready网站评估、AI新闻和基准测试。免费使用。",
    ),
    h1: t(
      "Promptea — analyze, score and optimize your AI prompts",
      "Promptea — analizá, puntuá y optimizá tus prompts de IA",
      "Promptea — analise, pontue e otimize seus prompts de IA",
      "Promptea——分析、评分并优化你的AI提示词",
    ),
    tldr: homeHubTldr(lang),
    sections: [
      {
        id: "start",
        heading: t("What you can do on Promptea", "Qué podés hacer en Promptea", "O que você pode fazer no Promptea", "在Promptea上你可以做什么"),
        blocks: [
          { type: "dl", items: functionItems(lang) },
          {
            type: "p",
            text: t(
              "Every tool is free and needs no account. The analyzer’s score comes from deterministic rules, not from an LLM; AI Daily and the benchmarks always show their sources and dates. How each part works, step by step, is on the How it works page.",
              "Todas las herramientas son gratis y no piden cuenta. El puntaje del analizador sale de reglas determinísticas, no de un LLM; IA al Día y los benchmarks siempre muestran sus fuentes y fechas. Cómo funciona cada parte, paso a paso, está en la página Cómo funciona.",
              "Todas as ferramentas são gratuitas e não pedem conta. A pontuação do analisador vem de regras determinísticas, não de um LLM; o AI Daily e os benchmarks sempre mostram as fontes e as datas. Como cada parte funciona, passo a passo, está na página Como funciona.",
              "所有工具都免费，且无需注册。分析器的评分来自确定性规则，而不是由LLM决定；AI Daily和基准测试始终注明来源和日期。每个部分如何运作，可在“工作原理”页面逐步了解。",
            ),
          },
          { type: "links", items: hubLinks(lang) },
        ],
      },
    ],
    faq: [],
    updated: CONTENT_UPDATED.home,
  };
}
