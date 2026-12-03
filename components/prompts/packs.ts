// components/prompts/packs.ts — v2.0.0. The six prompt packs as data: the
// /prompts index lists them and every pack page shows the others as a switcher.
// The pack pages themselves (app/[lang]/prompts/<id>/page.tsx) hold the prompts.

import type { Lang } from "@/lib/domain";

export type PackId = "study" | "code" | "marketing" | "image" | "text" | "data";

export type PromptPack = {
  id: PackId;
  /** Card title on the index (keeps the English pack name in es, as before). */
  name: Record<Lang, string>;
  /** Short label for the pack switcher. */
  short: Record<Lang, string>;
  desc: Record<Lang, string>;
  count: number;
};

export const PROMPT_PACKS: PromptPack[] = [
  {
    id: "study",
    name: { es: "Study (estudio)", en: "Study", pt: "Estudo", zh: "学习" },
    short: { es: "Estudio", en: "Study", pt: "Estudo", zh: "学习" },
    desc: {
      es: "Explicaciones, resúmenes, ejercicios y planes de estudio.",
      en: "Explanations, summaries, exercises and study plans.",
      pt: "Explicações, resumos, exercícios e planos de estudo.",
      zh: "讲解、总结、练习和学习计划。",
    },
    count: 6,
  },
  {
    id: "code",
    name: { es: "Code (programación)", en: "Code", pt: "Código", zh: "代码" },
    short: { es: "Código", en: "Code", pt: "Código", zh: "代码" },
    desc: {
      es: "Debugging, code review, refactors y tests.",
      en: "Debugging, code reviews, refactors and tests.",
      pt: "Depuração, code review, refatorações e testes.",
      zh: "调试、代码审查、重构和测试。",
    },
    count: 6,
  },
  {
    id: "marketing",
    name: { es: "Marketing", en: "Marketing", pt: "Marketing", zh: "营销" },
    short: { es: "Marketing", en: "Marketing", pt: "Marketing", zh: "营销" },
    desc: {
      es: "Ads, landings, emails y contenido para redes.",
      en: "Ads, landing pages, emails and social content.",
      pt: "Anúncios, landing pages, e-mails e conteúdo para redes sociais.",
      zh: "广告、落地页、邮件和社交媒体内容。",
    },
    count: 6,
  },
  {
    id: "image",
    name: { es: "Image (imágenes)", en: "Image", pt: "Imagem", zh: "图像" },
    short: { es: "Imágenes", en: "Image", pt: "Imagem", zh: "图像" },
    desc: {
      es: "Prompts para generar imágenes: estilo, composición y variantes.",
      en: "Image generation prompts: style, composition and variations.",
      pt: "Prompts para geração de imagens: estilo, composição e variações.",
      zh: "图像生成提示词：风格、构图和变体。",
    },
    count: 6,
  },
  {
    id: "text",
    name: { es: "Text (escritura)", en: "Text", pt: "Texto", zh: "文本" },
    short: { es: "Texto", en: "Text", pt: "Texto", zh: "文本" },
    desc: {
      es: "Reescritura, tono, resúmenes, emails y guiones.",
      en: "Rewriting, tone, summaries, emails and scripts.",
      pt: "Reescrita, tom, resumos, e-mails e roteiros.",
      zh: "改写、语气、摘要、邮件和脚本。",
    },
    count: 6,
  },
  {
    id: "data",
    name: { es: "Data (datos)", en: "Data", pt: "Dados", zh: "数据" },
    short: { es: "Datos", en: "Data", pt: "Dados", zh: "数据" },
    desc: {
      es: "JSON estricto, extracción, limpieza y transformaciones.",
      en: "Strict JSON, extraction, cleaning and transformations.",
      pt: "JSON estrito, extração, limpeza e transformações.",
      zh: "严格JSON、信息提取、数据清洗和转换。",
    },
    count: 6,
  },
];
