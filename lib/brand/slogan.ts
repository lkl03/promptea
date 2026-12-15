// lib/brand/slogan.ts
//
// v2.1.1 — Promptea's slogan and the one-paragraph site description, in the four
// interface languages. Promptea is a daily hub of AI tools, no longer only a
// prompt analyzer; every place that says what the site is reads these (footer,
// meta descriptions, Open Graph and Twitter cards, the manifest, JSON-LD), so
// they cannot drift apart. The footer's dictionary entry repeats the slogan and
// a test keeps the two equal.
//
// The home page's <title> still leads with the prompt analyzer (it is the query
// the page ranks for); the slogan is not in it on purpose.
//
// Pure data: safe on the client.

import type { Lang } from "@/lib/domain";

export const SLOGAN: Readonly<Record<Lang, string>> = {
  es: "Tu hub diario de herramientas de IA",
  en: "Your daily hub of AI tools",
  pt: "Seu hub diário de ferramentas de IA",
  zh: "你的每日AI工具中心",
};

/** The site's meta description: the slogan, then what is in the hub. At most 160 characters. */
export const SITE_DESCRIPTION: Readonly<Record<Lang, string>> = {
  es: "Tu hub diario de herramientas de IA: analizador de prompts, directorio y creador de MCPs, auditoría Agent-Ready, la mejor IA para cada tarea y noticias. Gratis.",
  en: "Your daily hub of AI tools: prompt analyzer, MCP directory and builder, Agent-Ready audits, the best AI for each task and daily AI news. Free.",
  pt: "Seu hub diário de ferramentas de IA: analisador de prompts, diretório e criador de MCPs, auditoria Agent-Ready, a melhor IA para cada tarefa e notícias. Grátis.",
  zh: "你的每日AI工具中心：提示词分析器、MCP目录与创建器、Agent-Ready网站审计、按任务挑选最合适的AI，以及每日AI新闻。免费使用。",
};

/** The manifest has one description for every language: English, then Spanish. */
export const MANIFEST_DESCRIPTION = `${SLOGAN.en} — ${SLOGAN.es}.`;
