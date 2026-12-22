// lib/seo/registry.ts
//
// THE INDEX OF PUBLIC CONTENT. sitemap.xml, llms.txt, llms-full.txt and the
// markdown routes all read from here, so a page added once shows up in all of
// them with the same title, description, date and priority.
//
// How to extend (the AI Daily "Tech" edition of v1.8.3 was added exactly this way):
//   - A new kind of article (another `edition` value, another category) needs
//     nothing here: articles are enumerated from the blog store whatever their
//     edition, and llms.txt groups them by `edition` using `editionHeading()`,
//     which falls back to a generic heading for an edition it has not heard of.
//     Add a heading to EDITION_HEADINGS to name it nicely.
//   - A new static page: add it to CORE_PAGES.
//   - A new collection of hand-written pages (like guides): add a function
//     returning SeoUrl[] and push it in `staticSeoUrls`, and a section in
//     lib/seo/llms.ts SECTIONS.
// Nothing in this file reads Firestore; dynamic content lives in lib/seo/dynamic.ts.

import type { MetadataRoute } from "next";

import { guideLang, guideLocales, guides } from "@/lib/seo/content/guides";
import { glossary } from "@/lib/seo/content/glossary";
import { modelPages } from "@/lib/seo/content/models";
import { landings } from "@/lib/seo/content/landings";
import { SEED_MCPS } from "@/lib/mcps/seed";
import { describe as describeMcp, type McpCard } from "@/lib/mcps/types";
import { PRICING, PRICING_SLUG } from "@/lib/seo/content/pricingPage";
import { CONTENT_UPDATED, modelsVerifiedAt, pricesCheckedAt } from "./dates";
import { pick, contentIsFallback, sectionOfEdition } from "@/lib/domain";
import { LOCALES, type Locale } from "./site";

export type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

export type SeoSection =
  | "tools"
  | "about"
  | "ai-daily"
  | "guides"
  | "models"
  | "glossary"
  | "prompts"
  | "landing"
  | "mcps";

export type SeoUrl = {
  lang: Locale;
  /** Locale-prefixed path, e.g. `/en/guides/json-output`. */
  path: string;
  section: SeoSection;
  title: string;
  description: string;
  /** ISO day or instant of the last real change of this URL's content. */
  updated: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  /** The same page in each locale, when the paths are not just the locale swapped (articles). */
  alternates?: Partial<Record<Locale, string>>;
  /** True when `<path>.md` serves a markdown twin. */
  markdown?: boolean;
  /**
   * The locales this page exists in, when that is not all of them (a guide not
   * yet translated to Portuguese). hreflang lists only these.
   */
  locales?: readonly Locale[];
};

/** `/en/guides/x` → `/en/guides/x.md`; the locale home `/en` → `/en.md`. */
export function markdownPathOf(path: string): string {
  return `${path}.md`;
}

type L<T = string> = Record<Locale, T>;

type CorePage = {
  id: string;
  /** Path without the locale prefix: "" is the home page. */
  slug: string;
  section: SeoSection;
  title: L;
  description: L;
  updated: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  markdown?: boolean;
};

/**
 * Static pages. Titles/descriptions are the short, factual ones used in
 * llms.txt; each page keeps its own (search-oriented) <title> in its metadata.
 */
export const CORE_PAGES: readonly CorePage[] = [
  {
    id: "home",
    slug: "",
    section: "tools",
    // v2.0.0: the home is the hub of every function (lib/functions.ts), not only the analyzer.
    title: { en: "Promptea — prompt analyzer and AI tools", es: "Promptea — analizador de prompts y herramientas de IA", pt: "Promptea — analisador de prompts e ferramentas de IA", zh: "Promptea：提示词分析器与AI工具" },
    description: {
      en: "The hub of every Promptea tool: score a prompt 0–100 and optimize it, find the best AI for a task, turn a task into a prompt flow, audit a site for AI agents, read AI Daily and compare model benchmarks. Free, no account.",
      es: "El centro de todas las herramientas de Promptea: puntuá un prompt de 0 a 100 y optimizalo, encontrá la mejor IA para una tarea, convertí una tarea en un flujo de prompts, auditá un sitio para agentes de IA, leé IA al Día y compará benchmarks de modelos. Gratis, sin cuenta.",
      pt: "O ponto de partida de todas as ferramentas do Promptea: pontue um prompt de 0 a 100 e otimize-o, encontre a melhor IA para uma tarefa, transforme uma tarefa em um fluxo de prompts, avalie um site para agentes de IA, leia o AI Daily e compare benchmarks de modelos. Grátis, sem conta.",
      zh: "Promptea所有工具的入口：为提示词打0–100分并优化，为任务找到最合适的AI，把任务拆成提示词流程，评估网站对AI智能体是否友好，阅读AI Daily，并比较模型基准测试。免费，无需注册。",
    },
    updated: CONTENT_UPDATED.home,
    changeFrequency: "daily",
    priority: 1,
    markdown: true,
  },
  {
    id: "analyzer",
    slug: "analyzer",
    section: "tools",
    title: { en: "Prompt analyzer", es: "Analizador de prompts", pt: "Analisador de prompts", zh: "提示词分析器" },
    description: {
      en: "Paste a prompt, pick its purpose and target AI, and get a score, findings, recommendations and an optimized prompt.",
      es: "Pegá un prompt, elegí su propósito y la IA destino, y obtené un puntaje, hallazgos, recomendaciones y un prompt optimizado.",
      pt: "Cole um prompt, escolha o propósito e a IA de destino e receba uma pontuação, achados, recomendações e um prompt otimizado.",
      zh: "粘贴提示词，选择用途和目标AI，即可获得评分、发现的问题、建议和优化后的提示词。",
    },
    updated: CONTENT_UPDATED.analyzer,
    changeFrequency: "weekly",
    priority: 0.9,
    markdown: true,
  },
  {
    id: "best-ai",
    slug: "best-ai",
    section: "tools",
    title: { en: "Find the best AI for your prompt", es: "Elegir la mejor IA para tu prompt", pt: "Encontre a melhor IA para o seu prompt", zh: "为你的提示词找到最合适的AI" },
    description: {
      en: "Describe a task and get a ranked, explained recommendation of which AI and model fits it best.",
      es: "Describí una tarea y recibí una recomendación ordenada y explicada de qué IA y modelo le queda mejor.",
      pt: "Descreva uma tarefa e receba uma recomendação ordenada e explicada de qual IA e qual modelo combinam mais com ela.",
      zh: "描述一项任务，获得一份排好序、附带解释的推荐：哪个AI、哪个模型最适合它。",
    },
    updated: CONTENT_UPDATED.bestAi,
    changeFrequency: "weekly",
    priority: 0.8,
    markdown: true,
  },
  {
    // v1.8.9: the third tool.
    id: "flow",
    slug: "flow",
    section: "tools",
    title: { en: "Prompt flow: split a task into chained prompts", es: "Flujo de prompts: dividir una tarea en prompts encadenados", pt: "Fluxo de prompts: dividir uma tarefa em prompts encadeados", zh: "提示词流程：把任务拆成串联的提示词" },
    description: {
      en: "Describe a big task and get a tree of ready-to-paste prompts: parallel branches, validation gates, the best AI per step, and exports to Claude Code, Codex or Orca.",
      es: "Describí una tarea grande y recibí un árbol de prompts listos para pegar: ramas en paralelo, validaciones, la mejor IA por paso y exportación a Claude Code, Codex u Orca.",
      pt: "Descreva uma tarefa grande e receba uma árvore de prompts prontos para colar: ramos em paralelo, validações, a melhor IA por etapa e exportação para Claude Code, Codex ou Orca.",
      zh: "描述一项大任务，即可获得一棵可直接粘贴的提示词树：可并行的分支、验证点、每一步最合适的AI，并可导出到Claude Code、Codex或Orca。",
    },
    updated: CONTENT_UPDATED.flow,
    changeFrequency: "weekly",
    priority: 0.8,
    markdown: true,
  },
  {
    // v1.9.0: the Agent-Ready audit.
    id: "agent-ready",
    slug: "agent-ready",
    section: "tools",
    title: { en: "Agent-Ready: is your site ready for AI agents?", es: "Agent-Ready: ¿tu sitio está listo para los agentes de IA?", pt: "Agent-Ready: seu site está pronto para os agentes de IA?", zh: "Agent-Ready：你的网站为AI智能体做好准备了吗？" },
    description: {
      en: "Audit a website for AI-agent readiness: what an agent reads without JavaScript, markdown, structured data, API and MCP discovery, bot access. A score out of 100 and fixes your coding agent implements through Promptea's MCP server.",
      es: "Auditá un sitio web para agentes de IA: qué lee un agente sin JavaScript, markdown, datos estructurados, descubrimiento de API y MCP, acceso de bots. Un puntaje sobre 100 y arreglos que tu agente de programación implementa por el servidor MCP de Promptea.",
      pt: "Audite um site para agentes de IA: o que um agente lê sem JavaScript, markdown, dados estruturados, descoberta de API e MCP, acesso de bots. Uma nota de 0 a 100 e correções que o seu agente de programação implementa pelo servidor MCP do Promptea.",
      zh: "审计网站对AI智能体的就绪程度：智能体在不运行JavaScript时能读到什么、markdown、结构化数据、API与MCP的可发现性、机器人访问权限。给出百分制评分，以及由你的编程智能体通过Promptea的MCP服务器实现的修复方案。",
    },
    updated: CONTENT_UPDATED.agentReady,
    changeFrequency: "weekly",
    priority: 0.8,
    markdown: true,
  },
  {
    // v2.1.0: the MCP Hub. Community entries are not listed here: they stay out of
    // the index until Promptea verifies them (see app/[lang]/mcps/[slug]/page.tsx).
    id: "mcps",
    slug: "mcps",
    section: "tools",
    title: { en: "MCP directory: servers for Claude Code, Cursor and more", es: "Directorio de MCPs: servidores para Claude Code, Cursor y más", pt: "Diretório de MCPs: servidores para Claude Code, Cursor e mais", zh: "MCP目录：适用于Claude Code、Cursor等的服务器" },
    description: {
      en: "Model Context Protocol servers checked by hand, with the config to copy for Claude Code, Claude Desktop, Cursor, VS Code, Codex and Windsurf. Community servers are listed after review.",
      es: "Servidores del Model Context Protocol revisados a mano, con la configuración para copiar en Claude Code, Claude Desktop, Cursor, VS Code, Codex y Windsurf. Los de la comunidad se suman después de una revisión.",
      pt: "Servidores do Model Context Protocol revisados à mão, com a configuração para copiar no Claude Code, Claude Desktop, Cursor, VS Code, Codex e Windsurf. Os da comunidade entram depois de uma revisão.",
      zh: "经人工核对的Model Context Protocol服务器，附可直接复制到Claude Code、Claude Desktop、Cursor、VS Code、Codex和Windsurf的配置。社区提交的服务器经审核后才会列出。",
    },
    updated: CONTENT_UPDATED.mcps,
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    id: "mcps-new",
    slug: "mcps/new",
    section: "tools",
    title: { en: "Create an MCP server: a TypeScript project to download", es: "Creá un servidor MCP: un proyecto TypeScript para descargar", pt: "Crie um servidor MCP: um projeto TypeScript para baixar", zh: "创建MCP服务器：可下载的TypeScript项目" },
    description: {
      en: "Describe the tools your agent needs and download a working MCP server in TypeScript, built in your browser, with a README, a CLAUDE.md and the prompt to finish it in Claude Code.",
      es: "Describí las herramientas que necesita tu agente y descargá un servidor MCP en TypeScript que ya funciona, armado en tu navegador, con README, CLAUDE.md y el prompt para terminarlo en Claude Code.",
      pt: "Descreva as ferramentas de que o seu agente precisa e baixe um servidor MCP em TypeScript que já funciona, montado no seu navegador, com README, CLAUDE.md e o prompt para terminá-lo no Claude Code.",
      zh: "描述你的智能体需要的工具，即可下载一个可运行的TypeScript MCP服务器。项目在你的浏览器中生成，附README、CLAUDE.md，以及在Claude Code中完成它的提示词。",
    },
    updated: CONTENT_UPDATED.mcps,
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    id: "benchmarks",
    slug: "benchmarks",
    section: "tools",
    title: { en: "AI model benchmarks", es: "Benchmarks de modelos de IA", pt: "Benchmarks de modelos de IA", zh: "AI模型基准测试" },
    description: {
      en: "Rankings of AI models by category (general intelligence, coding, agents, science, search, design) with the source, date and metric of each benchmark.",
      es: "Rankings de modelos de IA por categoría (inteligencia general, programación, agentes, ciencia, búsqueda, diseño) con la fuente, fecha y métrica de cada benchmark.",
      pt: "Rankings de modelos de IA por categoria (inteligência geral, programação, agentes, ciência, busca, design) com a fonte, a data e a métrica de cada benchmark.",
      zh: "按类别（通用智能、编程、智能体、科学、搜索、设计）排列的AI模型排行榜，并注明每项基准测试的来源、日期和指标。",
    },
    updated: CONTENT_UPDATED.benchmarks,
    changeFrequency: "daily",
    priority: 0.8,
    markdown: true,
  },
  {
    id: "how-it-works",
    slug: "how-it-works",
    section: "about",
    title: { en: "How Promptea works", es: "Cómo funciona Promptea", pt: "Como o Promptea funciona", zh: "Promptea的工作原理" },
    description: {
      en: "How each Promptea tool works, step by step: the Analyzer (0–100 score on six criteria), Best AI, Flow, Agent-Ready, AI Daily, Benchmarks and the resources, plus the full workflow and the FAQ.",
      es: "Cómo funciona cada herramienta de Promptea, paso a paso: el Analizador (puntaje de 0 a 100 en seis criterios), Elegir IA, Flujo, Agent-Ready, IA al Día, Benchmarks y los recursos, más el recorrido completo y las preguntas frecuentes.",
      pt: "Como funciona cada ferramenta do Promptea, passo a passo: o Analisador (nota de 0 a 100 em seis critérios), Melhor IA, Fluxo, Agent-Ready, AI Daily, Benchmarks e os recursos, além do fluxo completo e das perguntas frequentes.",
      zh: "逐一介绍Promptea每个工具的用法与步骤：分析器（按六项标准给出0–100分）、选择AI、流程、Agent-Ready、AI Daily、基准测试和资源，以及完整流程和常见问题。",
    },
    updated: CONTENT_UPDATED.howItWorks,
    changeFrequency: "monthly",
    priority: 0.7,
    markdown: true,
  },
  {
    id: "about",
    slug: "about",
    section: "about",
    title: { en: "About Promptea", es: "Acerca de Promptea", pt: "Sobre o Promptea", zh: "关于Promptea" },
    description: {
      en: "Who is behind Promptea (eterlab), what the product does, its sourcing and privacy principles, and how to cite it.",
      es: "Quién está detrás de Promptea (eterlab), qué hace el producto, sus principios de fuentes y privacidad, y cómo citarlo.",
      pt: "Quem está por trás do Promptea (eterlab), o que o produto faz, seus princípios de fontes e privacidade e como citá-lo.",
      zh: "Promptea背后是谁（eterlab）、产品能做什么、它在来源和隐私方面的原则，以及如何引用它。",
    },
    updated: CONTENT_UPDATED.about,
    changeFrequency: "monthly",
    priority: 0.6,
    markdown: true,
  },
  {
    id: "methodology",
    slug: "methodology",
    section: "about",
    title: { en: "Methodology", es: "Metodología", pt: "Metodologia", zh: "Promptea的方法论" },
    description: {
      en: "How the prompt score is computed, what is deterministic and what uses an LLM, how the best-AI match works, AI Daily's editorial policy and how benchmarks are collected.",
      es: "Cómo se calcula el puntaje, qué es determinístico y qué usa un LLM, cómo funciona la recomendación de IA, la política editorial de IA al Día y cómo se obtienen los benchmarks.",
      pt: "Como a pontuação do prompt é calculada, o que é determinístico e o que usa um LLM, como funciona a recomendação da melhor IA, a política editorial do AI Daily e como os benchmarks são coletados.",
      zh: "提示词评分如何计算、哪些部分是确定性的、哪些用到LLM、最佳AI匹配如何运作、AI Daily的编辑方针，以及基准测试数据如何收集。",
    },
    updated: CONTENT_UPDATED.methodology,
    changeFrequency: "monthly",
    priority: 0.7,
    markdown: true,
  },
  {
    // v2.0.0: the entry page for AI agents (how to read and use the site from a program).
    id: "agents",
    slug: "agents",
    section: "about",
    title: { en: "Promptea for AI agents", es: "Promptea para agentes de IA", pt: "Promptea para agentes de IA", zh: "面向AI智能体的Promptea" },
    description: {
      en: "Start here if you are an AI agent: where the site's text lives as markdown (llms.txt, .md twins), the public API and OpenAPI, the MCP server card, the WebMCP tool and the .well-known documents.",
      es: "Empezá acá si sos un agente de IA: dónde está el texto del sitio en markdown (llms.txt, gemelos .md), la API pública y su OpenAPI, la server card de MCP, la herramienta WebMCP y los documentos .well-known.",
      pt: "Comece aqui se você é um agente de IA: onde está o texto do site em markdown (llms.txt, versões .md), a API pública e o OpenAPI, o server card de MCP, a ferramenta WebMCP e os documentos .well-known.",
      zh: "AI智能体请从这里开始：本站的markdown文本在哪里（llms.txt、.md版本）、公开API与OpenAPI、MCP服务器卡片、WebMCP工具以及.well-known文档。",
    },
    updated: CONTENT_UPDATED.agents,
    changeFrequency: "monthly",
    priority: 0.6,
    markdown: true,
  },
  {
    id: "changelog",
    slug: "changelog",
    section: "about",
    title: { en: "Changelog", es: "Historial de versiones", pt: "Histórico de versões", zh: "更新日志" },
    description: {
      en: "Version history of Promptea: product changes, analyzer improvements and fixes.",
      es: "Historial de versiones de Promptea: cambios de producto, mejoras del analizador y correcciones.",
      pt: "Histórico de versões do Promptea: mudanças no produto, melhorias no analisador e correções.",
      zh: "Promptea的版本历史：产品变化、分析器改进和问题修复。",
    },
    updated: CONTENT_UPDATED.changelog,
    changeFrequency: "weekly",
    priority: 0.4,
  },
  {
    id: "privacy",
    slug: "privacy",
    section: "about",
    title: { en: "Privacy policy", es: "Política de privacidad", pt: "Política de privacidade", zh: "隐私政策" },
    description: {
      en: "What Promptea collects (metadata, not prompt text), what it does not, voice dictation and feedback handling.",
      es: "Qué recolecta Promptea (metadatos, no el texto de los prompts), qué no, el dictado por voz y el manejo del feedback.",
      pt: "O que o Promptea coleta (metadados, não o texto do prompt), o que não coleta e como trata o ditado por voz e o feedback.",
      zh: "Promptea收集什么（元数据，而不是提示词文本）、不收集什么，以及语音输入和反馈如何处理。",
    },
    updated: CONTENT_UPDATED.privacy,
    changeFrequency: "yearly",
    priority: 0.2,
  },
  {
    id: "blog",
    slug: "blog",
    section: "ai-daily",
    title: { en: "AI Daily", es: "IA al Día", pt: "AI Daily", zh: "AI Daily" },
    description: {
      en: "One verified AI story every morning, cross-checked against primary sources, with the sources attached.",
      es: "Una noticia de IA verificada cada mañana, contrastada con fuentes primarias, con las fuentes a la vista.",
      pt: "Uma notícia de IA verificada todas as manhãs, conferida em fontes primárias, com as fontes junto.",
      zh: "每天早上一条经过核实的AI新闻，与一手来源交叉核对，并附上来源。",
    },
    updated: CONTENT_UPDATED.blogIndex,
    changeFrequency: "daily",
    priority: 0.8,
    // v1.9.1: the index has a markdown twin (the newest stories, one line each).
    markdown: true,
  },
  {
    // v1.8.3 — how AI Daily chooses and verifies its sources (all three locales).
    id: "sources",
    slug: "sources",
    section: "about",
    title: { en: "How we choose and verify sources", es: "Cómo elegimos y verificamos las fuentes", pt: "Como escolhemos e verificamos as fontes", zh: "我们如何选择和核实来源" },
    description: {
      en: "The three source tiers behind AI Daily and AI Daily Tech, what a story needs before it is published, who we read, and how corrections work.",
      es: "Los tres niveles de fuentes de IA al Día e IA al Día Tech, qué necesita una nota para publicarse, a quién leemos y cómo funcionan las correcciones.",
      pt: "Os três níveis de fontes do AI Daily e do AI Daily Tech, o que uma notícia precisa para ser publicada, quem lemos e como funcionam as correções.",
      zh: "AI Daily和AI Daily Tech所依据的三级来源、一篇报道发布前需要满足什么、我们关注哪些来源，以及更正如何处理。",
    },
    updated: CONTENT_UPDATED.sources,
    changeFrequency: "monthly",
    priority: 0.4,
    markdown: true,
  },
  {
    // v1.8.3 — the Tech section of AI Daily.
    id: "blog-tech",
    slug: "blog/tech",
    section: "ai-daily",
    title: { en: "AI Daily Tech", es: "IA al Día Tech", pt: "AI Daily Tech", zh: "AI Daily Tech" },
    description: {
      en: "One verified technology story a day — cloud platforms, web frameworks, developer tools, hardware — told through what it changes for AI and for people who build software.",
      es: "Una nota de tecnología verificada por día (nube, frameworks web, herramientas para desarrollar, hardware), contada por lo que cambia para la IA y para quienes desarrollan software.",
      pt: "Uma notícia de tecnologia verificada por dia (nuvem, frameworks web, ferramentas de desenvolvimento, hardware), contada pelo que muda para a IA e para quem desenvolve software.",
      zh: "每天一条经过核实的科技新闻（云平台、Web框架、开发者工具、硬件），从它给AI和软件开发者带来的变化讲起。",
    },
    updated: CONTENT_UPDATED.blogTech,
    changeFrequency: "daily",
    priority: 0.7,
  },
  {
    id: "weekly",
    slug: "blog/weekly",
    section: "ai-daily",
    title: { en: "Weekly digest archive", es: "Archivo del resumen semanal", pt: "Arquivo do resumo semanal", zh: "每周摘要存档" },
    description: {
      en: "Every edition of Promptea's weekly digest: the AI stories that mattered, week by week.",
      es: "Todas las ediciones del resumen semanal de Promptea: las noticias de IA que importaron, semana a semana.",
      pt: "Todas as edições do resumo semanal do Promptea: as notícias de IA que importaram, semana a semana.",
      zh: "Promptea每周摘要的每一期：逐周回顾真正重要的AI新闻。",
    },
    updated: CONTENT_UPDATED.weeklyArchive,
    changeFrequency: "weekly",
    priority: 0.6,
  },
  {
    id: "guides",
    slug: "guides",
    section: "guides",
    title: { en: "Prompting guides", es: "Guías de prompting", pt: "Guias de prompting", zh: "提示词指南" },
    description: {
      en: "Practical guides to write better prompts: structure, JSON output, code, roles, few-shot, per-model advice and use cases by job.",
      es: "Guías prácticas para escribir mejores prompts: estructura, salida JSON, código, roles, few-shot, consejos por modelo y casos de uso por área.",
      pt: "Guias práticos para escrever prompts melhores: estrutura, saída em JSON, código, papéis, few-shot, dicas por modelo e casos de uso por profissão.",
      zh: "帮你写出更好提示词的实用指南：结构、JSON输出、代码、角色、少样本示例、针对各模型的建议，以及按职业划分的使用场景。",
    },
    updated: CONTENT_UPDATED.guides,
    changeFrequency: "weekly",
    priority: 0.7,
  },
  {
    id: "models",
    slug: "models",
    section: "models",
    title: { en: "Prompts by model", es: "Prompts por modelo", pt: "Prompts por modelo", zh: "按模型分类的提示词" },
    description: {
      en: "How to prompt GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao and Perplexity, with the current models of each, their verified capabilities and templates.",
      es: "Cómo promptear GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao y Perplexity, con los modelos vigentes de cada uno, sus capacidades verificadas y plantillas.",
      pt: "Como escrever prompts para GPT, Claude, Gemini, Grok, Kimi, DeepSeek, Qwen, GLM, MiniMax, Doubao e Perplexity, com os modelos atuais de cada um, suas capacidades verificadas e templates.",
      zh: "如何为GPT、Claude、Gemini、Grok、Kimi、DeepSeek、Qwen、GLM、MiniMax、Doubao和Perplexity编写提示词，附各家当前的模型、经过核实的能力和模板。",
    },
    updated: CONTENT_UPDATED.models,
    changeFrequency: "weekly",
    priority: 0.7,
  },
  {
    // v2.1.2: the API list prices of every current model.
    id: "models-pricing",
    slug: `models/${PRICING_SLUG}`,
    section: "models",
    title: PRICING.metaTitle,
    description: PRICING.description,
    updated: pricesCheckedAt(),
    changeFrequency: "weekly",
    priority: 0.8,
    markdown: true,
  },
  {
    id: "glossary",
    slug: "glossary",
    section: "glossary",
    title: { en: "Prompt engineering glossary", es: "Glosario de prompt engineering", pt: "Glossário de engenharia de prompt", zh: "提示词工程术语表" },
    description: {
      en: "Short definitions with copy-paste examples of the terms behind good prompts.",
      es: "Definiciones breves con ejemplos para copiar de los términos detrás de un buen prompt.",
      pt: "Definições curtas, com exemplos prontos para copiar, dos termos por trás de bons prompts.",
      zh: "好提示词背后的术语：简短的定义，附可直接复制的示例。",
    },
    updated: CONTENT_UPDATED.glossary,
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    id: "prompts",
    slug: "prompts",
    section: "prompts",
    title: { en: "Prompt packs", es: "Packs de prompts", pt: "Pacotes de prompts", zh: "提示词合集" },
    description: {
      en: "Copy-ready prompt packs by purpose: study, text, code, data, image and marketing. Open any template in the analyzer.",
      es: "Packs de prompts listos para copiar por propósito: estudio, texto, código, datos, imagen y marketing. Abrí cualquier plantilla en el analizador.",
      pt: "Pacotes de prompts prontos para copiar, por propósito: estudo, texto, código, dados, imagem e marketing. Abra qualquer template no analisador.",
      zh: "按用途整理、可直接复制的提示词合集：学习、文本、代码、数据、图像和营销。任何模板都可以在分析器中打开。",
    },
    updated: CONTENT_UPDATED.prompts,
    changeFrequency: "monthly",
    priority: 0.8,
  },
  ...(
    [
      ["study", { en: "Study prompts", es: "Prompts para estudiar", pt: "Prompts para estudar", zh: "学习提示词" }, { en: "Templates for learning a topic, practice questions and study plans.", es: "Plantillas para aprender un tema, preguntas de práctica y planes de estudio.", pt: "Templates para aprender um assunto, questões para praticar e planos de estudo.", zh: "用于学习某个主题、生成练习题和制定学习计划的模板。" }],
      ["text", { en: "Text prompts", es: "Prompts de texto", pt: "Prompts de texto", zh: "文本提示词" }, { en: "Templates to write, rewrite and summarize: emails, posts, tone and structure.", es: "Plantillas para escribir, reescribir y resumir: emails, posts, tono y estructura.", pt: "Templates para escrever, reescrever e resumir: e-mails, posts, tom e estrutura.", zh: "用于撰写、改写和总结的模板：邮件、帖子、语气和结构。" }],
      ["data", { en: "Data prompts", es: "Prompts de datos", pt: "Prompts de dados", zh: "数据提示词" }, { en: "Templates to extract data, return strict JSON, validate schemas and normalize text or CSV.", es: "Plantillas para extraer datos, devolver JSON estricto, validar esquemas y normalizar texto o CSV.", pt: "Templates para extrair dados, retornar JSON estrito, validar esquemas e normalizar texto ou CSV.", zh: "用于提取数据、返回严格的JSON、校验schema，以及规范化文本或CSV的模板。" }],
      ["code", { en: "Coding prompts", es: "Prompts para código", pt: "Prompts para código", zh: "编程提示词" }, { en: "Templates for debugging, code review, refactors and tests.", es: "Plantillas para depuración, code review, refactors y tests.", pt: "Templates para depuração, code review, refatorações e testes.", zh: "用于调试、代码审查、重构和测试的模板。" }],
      ["image", { en: "Image prompts", es: "Prompts para imágenes", pt: "Prompts para imagens", zh: "图像提示词" }, { en: "Templates for image generation: style, composition, lighting and variations.", es: "Plantillas para generar imágenes: estilo, composición, iluminación y variantes.", pt: "Templates para geração de imagens: estilo, composição, iluminação e variações.", zh: "用于图像生成的模板：风格、构图、光线和变体。" }],
      ["marketing", { en: "Marketing prompts", es: "Prompts de marketing", pt: "Prompts de marketing", zh: "营销提示词" }, { en: "Templates for copy, ads, landing pages and emails.", es: "Plantillas para copy, ads, landings y emails.", pt: "Templates para copy, anúncios, landing pages e e-mails.", zh: "用于文案、广告、落地页和邮件的模板。" }],
    ] as const
  ).map(
    ([slug, title, description]): CorePage => ({
      id: `prompts-${slug}`,
      slug: `prompts/${slug}`,
      section: "prompts",
      title,
      description,
      updated: CONTENT_UPDATED.prompts,
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  ),
];

export function corePage(id: string): CorePage {
  const p = CORE_PAGES.find((x) => x.id === id);
  if (!p) throw new Error(`unknown core page: ${id}`);
  return p;
}

export function corePath(id: string, lang: Locale): string {
  const p = corePage(id);
  return p.slug ? `/${lang}/${p.slug}` : `/${lang}`;
}

/**
 * AI Daily and the weekly summary are written in Spanish and English. Under a
 * locale without an edition of its own (pt) those pages are views of the English
 * original (canonical → /en/…), so they are not part of that locale's index:
 * not in the sitemap, not in llms.txt, no markdown twin.
 */
export function inLocaleIndex(section: SeoSection, lang: Locale): boolean {
  return section !== "ai-daily" || !contentIsFallback(lang);
}

function coreUrls(lang: Locale): SeoUrl[] {
  return CORE_PAGES.filter((p) => inLocaleIndex(p.section, lang)).map((p) => ({
    lang,
    path: p.slug ? `/${lang}/${p.slug}` : `/${lang}`,
    section: p.section,
    title: p.title[lang],
    description: p.description[lang],
    updated: p.updated,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    ...(p.markdown ? { markdown: true } : {}),
  }));
}

/** Newest `verifiedAt` of the registry models behind a model page. */
export function modelPageUpdated(slug: string): string {
  const v = modelsVerifiedAt(slug as Parameters<typeof modelsVerifiedAt>[0]);
  return v > CONTENT_UPDATED.models ? v : CONTENT_UPDATED.models;
}

/**
 * v1.8.4 — a section index with no stories yet (in practice /blog/tech, until
 * the Tech routine publishes its first one) is an empty listing: it is served
 * with noindex and left out of sitemap.xml and llms.txt. It comes back on its
 * own with the first story. `articles` are the locale's published stories (any
 * edition); for a locale without an edition of its own the list is empty and
 * the index is not part of it anyway.
 */
export function withoutEmptySectionIndexes(urls: SeoUrl[], lang: Locale, articles: readonly { edition?: unknown }[]): SeoUrl[] {
  const hasTech = articles.some((a) => sectionOfEdition(a.edition) === "tech");
  return hasTech ? urls : urls.filter((u) => u.path !== `/${lang}/blog/tech`);
}

/**
 * v1.8.8 — /zh/blog and /zh/blog/tech become pages of their own once one of
 * their stories has Chinese text (`zhArticles`: the stories whose projection is
 * zh). They are listed with es/en/zh alternates. The weekly archive stays out:
 * the digest is written in es and en only.
 */
export function zhBlogIndexUrls(zhArticles: readonly { edition?: unknown }[]): SeoUrl[] {
  const has = (section: "ai" | "tech") => zhArticles.some((a) => sectionOfEdition(a.edition) === section);
  return CORE_PAGES.filter((p) => (p.id === "blog" && has("ai")) || (p.id === "blog-tech" && has("tech"))).map((p) => ({
    lang: "zh" as const,
    locales: ["es", "en", "zh"] as const,
    path: `/zh/${p.slug}`,
    section: p.section,
    title: p.title.zh,
    description: p.description.zh,
    updated: p.updated,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}

/**
 * v2.1.1: approved community MCPs that Promptea marked verified. An unverified
 * one carries noindex (app/[lang]/mcps/[slug]/page.tsx), so listing it would
 * contradict the page. Dated by its approval; without one it stays out rather
 * than claim a date.
 */
export function communityMcpUrls(lang: Locale, cards: readonly McpCard[]): SeoUrl[] {
  return cards
    .filter((c) => c.source === "submission" && c.verified && c.approvedAt)
    .map((c) => ({
      lang,
      path: `/${lang}/mcps/${c.slug}`,
      section: "mcps" as const,
      title: { en: `${c.name} MCP server`, es: `Servidor MCP ${c.name}`, pt: `Servidor MCP ${c.name}`, zh: `${c.name} MCP服务器` }[lang],
      description: c.description,
      updated: c.approvedAt!,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
}

/** Every hand-written, always-present URL for one locale. */
export function staticSeoUrls(lang: Locale): SeoUrl[] {
  const urls: SeoUrl[] = coreUrls(lang);

  // v2.1.0: the hand-checked MCP servers (code, not Firestore).
  for (const e of SEED_MCPS) {
    urls.push({
      lang,
      path: `/${lang}/mcps/${e.slug}`,
      section: "mcps",
      title: { en: `${e.name} MCP server`, es: `Servidor MCP ${e.name}`, pt: `Servidor MCP ${e.name}`, zh: `${e.name} MCP服务器` }[lang],
      description: describeMcp(e, lang),
      updated: CONTENT_UPDATED.mcps,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const g of guides) {
    // An untranslated guide is not part of this locale's index (see guideLang()).
    if (guideLang(g, lang) !== lang) continue;
    const locales = guideLocales(g);
    urls.push({
      lang,
      ...(locales.length < LOCALES.length ? { locales } : {}),
      path: `/${lang}/guides/${g.slug}`,
      section: "guides",
      title: g.title[lang],
      description: g.description[lang],
      updated: g.updated ?? CONTENT_UPDATED.guides,
      changeFrequency: "monthly",
      priority: 0.6,
      markdown: true,
    });
  }

  for (const m of modelPages) {
    urls.push({
      lang,
      path: `/${lang}/models/${m.slug}`,
      section: "models",
      title: m.title[lang],
      description: m.description[lang],
      updated: modelPageUpdated(m.slug),
      changeFrequency: "monthly",
      priority: 0.6,
      markdown: true,
    });
  }

  for (const t of glossary) {
    urls.push({
      lang,
      path: `/${lang}/glossary/${t.slug}`,
      section: "glossary",
      title: t.title[lang],
      description: t.description[lang],
      updated: t.updated ?? CONTENT_UPDATED.glossary,
      changeFrequency: "monthly",
      priority: 0.5,
      markdown: true,
    });
  }

  for (const p of landings) {
    urls.push({
      lang,
      path: `/${lang}/landing/${p.slug}`,
      section: "landing",
      title: p.title[lang],
      description: p.description[lang],
      updated: CONTENT_UPDATED.landings,
      changeFrequency: "monthly",
      priority: 0.6,
      markdown: true,
    });
  }

  return urls;
}

export function allStaticSeoUrls(): SeoUrl[] {
  return LOCALES.flatMap((l) => staticSeoUrls(l));
}

// ---------------------------------------------------------------------------
// AI Daily editions: headings for llms.txt
// ---------------------------------------------------------------------------

/**
 * Heading per article `edition` in llms.txt, in display order. An edition that
 * is not listed (e.g. a future "tech") is still published, under a generic
 * heading derived from its id, after the listed ones — nothing has to be
 * changed here for it to appear.
 */
export const EDITION_HEADINGS: ReadonlyArray<{ edition: string; title: L }> = [
  { edition: "daily", title: { en: "AI Daily — latest stories", es: "IA al Día — últimas notas", pt: "AI Daily — últimas notícias", zh: "AI Daily：最新新闻" } },
  { edition: "daily-morning", title: { en: "AI Daily — morning edition", es: "IA al Día — edición de la mañana", pt: "AI Daily — edição da manhã", zh: "AI Daily：早间版" } },
  { edition: "weekly-recap", title: { en: "AI Daily — week in review", es: "IA al Día — resumen de la semana", pt: "AI Daily — resumo da semana", zh: "AI Daily：一周回顾" } },
  { edition: "week-ahead", title: { en: "AI Daily — week ahead", es: "IA al Día — la semana que viene", pt: "AI Daily — a semana que vem", zh: "AI Daily：下周展望" } },
  // v1.8.3 — the Tech edition (one technology story a day, tied to AI and software development).
  { edition: "tech-daily", title: { en: "AI Daily Tech — latest stories", es: "IA al Día Tech — últimas notas", pt: "AI Daily Tech — últimas notícias", zh: "AI Daily Tech：最新新闻" } },
  // The manual slot: a story published by hand on a day whose routine slots were taken.
  { edition: "extra", title: { en: "AI Daily — extra edition", es: "IA al Día — edición extra", pt: "AI Daily — edição extra", zh: "AI Daily：特别版" } },
];

export function editionHeading(edition: string, lang: Locale): string {
  const known = EDITION_HEADINGS.find((h) => h.edition === edition);
  if (known) return known.title[lang];
  const label = edition.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return pick(lang, { es: `IA al Día — ${label}`, en: `AI Daily — ${label}`, pt: `AI Daily — ${label}`, zh: `AI Daily：${label}` });
}

/** Position of an edition in the display order (unknown editions go last, by name). */
export function editionOrder(edition: string): number {
  const i = EDITION_HEADINGS.findIndex((h) => h.edition === edition);
  return i === -1 ? EDITION_HEADINGS.length : i;
}
