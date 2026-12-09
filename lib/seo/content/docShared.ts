// lib/seo/content/docShared.ts
//
// v2.0: PageDoc types and helpers shared by the home, how-it-works, about and
// methodology documents (split out of sitePages.ts so each page document can
// live in its own module).

import { TARGETS } from "@/lib/domain";
import { SCORE_DIMENSIONS, TARGET_SHORT } from "../facts";
import { type Locale } from "../site";

export type DocBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  /** Numbered procedure with a short name per step; the same data feeds the HowTo JSON-LD. */
  | { type: "steps"; items: DocStep[] }
  | { type: "dl"; items: Array<{ term: string; text: string }> }
  | { type: "links"; items: Array<{ href: string; label: string }> };

export type DocSection = { id: string; heading: string; blocks: DocBlock[] };

export type DocFaq = { q: string; a: string };

export type DocStep = { name: string; text: string };

export type PageDoc = {
  /** <title> (the layout template appends " · Promptea" unless `absoluteTitle`). */
  title: string;
  absoluteTitle?: boolean;
  description: string;
  h1: string;
  /** Answer-first summary shown right under the heading. */
  tldr: string;
  sections: DocSection[];
  faq: DocFaq[];
  /** Ordered how-to steps, when the page teaches a procedure (becomes HowTo JSON-LD). */
  steps?: { name: string; steps: DocStep[] };
  updated: string;
};

// v1.8.7: zh is optional while the Chinese text is written; it falls back to English.
export const tr = (lang: Locale) => <T,>(en: T, es: T, pt: T, zh: T = en): T => ({ en, es, pt, zh })[lang];

export function modelFamilyList(): string {
  return TARGETS.map((t) => TARGET_SHORT[t]).join(", ");
}

// ---------------------------------------------------------------------------
// Home (v1.8.1: compact) and "How it works" (the long form that used to sit
// under the home page)
// ---------------------------------------------------------------------------

/** One-paragraph answer to "what is Promptea?", shared by the home page and /how-it-works. */
export function prompteaTldr(lang: Locale): string {
  const t = tr(lang);
  return t(
    `Promptea is a free web tool that reads your prompt, scores it from 0 to 100 on six criteria (${SCORE_DIMENSIONS.map((d) => d.label.en.toLowerCase()).join(", ")}), tells you what to fix and writes an improved version for the AI you pick: ${modelFamilyList()}. Works in English, Spanish, Portuguese and Chinese, no account needed.`,
    `Promptea es una herramienta web gratuita que lee tu prompt, le pone un puntaje de 0 a 100 en seis criterios (${SCORE_DIMENSIONS.map((d) => d.label.es.toLowerCase()).join(", ")}), te dice qué corregir y escribe una versión mejorada para la IA que elijas: ${modelFamilyList()}. Funciona en español, inglés, portugués y chino, y no pide cuenta.`,
    `O Promptea é uma ferramenta web gratuita que lê o seu prompt, dá uma pontuação de 0 a 100 em seis critérios (${SCORE_DIMENSIONS.map((d) => d.label.pt.toLowerCase()).join(", ")}), diz o que corrigir e escreve uma versão melhorada para a IA que você escolher: ${modelFamilyList()}. Funciona em português, inglês, espanhol e chinês, sem precisar de conta.`,
    `Promptea是一款免费的网页工具：它会读取你的提示词，按六项标准（${SCORE_DIMENSIONS.map((d) => d.label.zh).join("、")}）给出0到100分的评分，告诉你该改哪里，并为你选择的AI写出改进版本：${modelFamilyList().replace(/, /g, "、")}。支持中文、英语、西班牙语和葡萄牙语，无需注册账号。`,
  );
}

