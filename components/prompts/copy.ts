// components/prompts/copy.ts — v2.0.0. The interface strings shared by the
// Resources pages (prompt packs, guides, glossary, landings, the docs pages,
// privacy, changelog). Kept here, in the four languages, instead of in the
// dictionaries (the Resources package does not own a dictionary namespace).
// Spanish uses Argentine voseo, like the rest of the site.

import type { Lang } from "@/lib/domain";

type T = Record<Lang, string>;

export const RS = {
  home: { es: "Inicio", en: "Home", pt: "Início", zh: "首页" },
  breadcrumb: { es: "Ruta de navegación", en: "Breadcrumb", pt: "Trilha de navegação", zh: "面包屑导航" },
  resources: { es: "Recursos", en: "Resources", pt: "Recursos", zh: "资源" },
  prompts: { es: "Prompts", en: "Prompts", pt: "Prompts", zh: "提示词" },
  packs: { es: "Packs de prompts", en: "Prompt packs", pt: "Pacotes de prompts", zh: "提示词合集" },
  guides: { es: "Guías", en: "Guides", pt: "Guias", zh: "指南" },
  glossary: { es: "Glosario", en: "Glossary", pt: "Glossário", zh: "术语表" },
  models: { es: "Prompts por modelo", en: "Prompts by model", pt: "Prompts por modelo", zh: "按模型分类的提示词" },
  library: { es: "Biblioteca", en: "Library", pt: "Biblioteca", zh: "提示词库" },
  faq: { es: "Preguntas frecuentes", en: "Frequently asked questions", pt: "Perguntas frequentes", zh: "常见问题" },
  openInPromptea: { es: "Abrir en Promptea", en: "Open in Promptea", pt: "Abrir no Promptea", zh: "在Promptea中打开" },
  opensHint: {
    es: "Se abre en el analizador con el prompt precargado.",
    en: "Opens the analyzer with the prompt prefilled.",
    pt: "Abre o analisador com o prompt já preenchido.",
    zh: "将在分析器中打开，并预先填入该提示词。",
  },
  openAnalyzer: { es: "Abrir el analizador", en: "Open the Analyzer", pt: "Abrir o analisador", zh: "打开分析器" },
  allPacks: { es: "Todos los packs", en: "All packs", pt: "Todos os pacotes", zh: "全部合集" },
  morePacks: { es: "Otros packs", en: "Other packs", pt: "Outros pacotes", zh: "其他合集" },
  keepExploring: { es: "Seguí explorando", en: "Keep exploring", pt: "Continue explorando", zh: "继续探索" },
  templates: { es: "Plantillas", en: "Templates", pt: "Templates", zh: "模板" },
  inThisGuide: { es: "En esta guía", en: "In this guide", pt: "Neste guia", zh: "本指南内容" },
  onThisPage: { es: "En esta página", en: "On this page", pt: "Nesta página", zh: "本页内容" },
  viewPrompts: { es: "Ver prompts", en: "View prompts", pt: "Ver prompts", zh: "查看提示词" },
  openGuide: { es: "Abrir guía", en: "Open guide", pt: "Abrir guia", zh: "打开指南" },
  viewTerm: { es: "Ver término", en: "View term", pt: "Ver termo", zh: "查看术语" },
  promptsCount: { es: "prompts", en: "prompts", pt: "prompts", zh: "个提示词" },
  guidesCount: { es: "guías", en: "guides", pt: "guias", zh: "篇指南" },
  termsCount: { es: "términos", en: "terms", pt: "termos", zh: "个术语" },
  packsCount: { es: "packs", en: "packs", pt: "pacotes", zh: "个合集" },
  forModel: { es: "Para", en: "For", pt: "Para", zh: "适用于" },
  // v2.0.0: a guide whose example exists as a prebuilt flow links to it (lib/flow/examples.ts).
  flowCardTitle: {
    es: "Abrilo como flujo de prompts",
    en: "Open this as a prompt flow",
    pt: "Abra isto como fluxo de prompts",
    zh: "以提示词流程打开",
  },
  flowCardBody: {
    es: "Este ejemplo ya está armado como un flujo: pasos en paralelo, validaciones y exportación a Claude Code, Codex u Orca. Sin IA y sin cuota.",
    en: "This example is already built as a flow: parallel steps, checks, and export to Claude Code, Codex or Orca. No AI, no quota.",
    pt: "Este exemplo já está montado como um fluxo: etapas em paralelo, validações e exportação para Claude Code, Codex ou Orca. Sem IA e sem cota.",
    zh: "这个示例已经编排成流程：并行步骤、验证点，并可导出到Claude Code、Codex或Orca。不使用AI，不占配额。",
  },
  flowCardLink: { es: "Abrir el flujo", en: "Open the flow", pt: "Abrir o fluxo", zh: "打开流程" },
} satisfies Record<string, T>;
