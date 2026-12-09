// components/analyzer/copy.ts
//
// v2.0.0 — the analyzer's own interface copy that is not in the dictionaries
// (the Pure Glass console: step labels, the readiness line under the CTA, the
// results headings and the "about" block below the tool). Dictionaries are
// edited only by the foundation/flow/home packages in v2.0, so the analyzer
// keeps these few strings here, in all four languages (es with voseo). A
// separate tiny module so client components do not pull the analyzer's SEO
// content (examples, FAQ) into their bundle.

import type { Lang } from "@/lib/domain";

type L = Record<Lang, string>;

export const ANALYZER_UI = {
  eyebrow: {
    en: "Free · No sign-up · 0–100 score",
    es: "Gratis · Sin cuenta · Puntaje de 0 a 100",
    pt: "Grátis · Sem cadastro · Nota de 0 a 100",
    zh: "免费 · 无需注册 · 0–100评分",
  },
  contextStep: { en: "Add context", es: "Sumá contexto", pt: "Adicione contexto", zh: "补充上下文" },
  optional: { en: "optional", es: "opcional", pt: "opcional", zh: "可选" },
  needTarget: { en: "choose an AI", es: "elegí una IA", pt: "escolha uma IA", zh: "选择一款AI" },
  needPurpose: { en: "pick a purpose", es: "elegí para qué es", pt: "escolha a finalidade", zh: "选择用途" },
  needPrompt: { en: "write your prompt", es: "escribí tu prompt", pt: "escreva seu prompt", zh: "输入提示词" },
  needLead: { en: "To analyze:", es: "Para analizar:", pt: "Para analisar:", zh: "开始分析前：" },
  ready: {
    en: "Ready. Enter also works from the editor.",
    es: "Listo. También podés usar Enter desde el editor.",
    pt: "Pronto. O Enter no editor também funciona.",
    zh: "准备就绪。也可以在编辑框中按Enter。",
  },
  diagnosis: { en: "Diagnosis", es: "Diagnóstico", pt: "Diagnóstico", zh: "诊断" },
  result: { en: "Result", es: "Resultado", pt: "Resultado", zh: "结果" },
  copyShort: { en: "Copy", es: "Copiar", pt: "Copiar", zh: "复制" },
  outOf: { en: "out of 100", es: "de 100", pt: "de 100", zh: "满分100" },
  aboutEyebrow: { en: "Method", es: "Método", pt: "Método", zh: "方法" },
  examplesLink: {
    en: "See before → after examples with their scores",
    es: "Ver ejemplos antes → después con su puntaje",
    pt: "Ver exemplos antes → depois com a pontuação",
    zh: "查看附评分的优化前 → 优化后示例",
  },
  howLink: { en: "How Promptea works", es: "Cómo funciona Promptea", pt: "Como o Promptea funciona", zh: "Promptea如何运作" },
  faqTitle: { en: "FAQ", es: "Preguntas frecuentes", pt: "Perguntas frequentes", zh: "常见问题" },
  aboutTitle: {
    en: "What the prompt analyzer checks",
    es: "Qué revisa el analizador de prompts",
    pt: "O que o analisador de prompts verifica",
    zh: "提示词分析器检查哪些内容",
  },
  aboutLead: {
    en: "Every prompt gets a 0–100 score on six criteria, weighted by the purpose you pick. Then you see what to fix first and an optimized version, scored again with the same rules.",
    es: "Cada prompt recibe un puntaje de 0 a 100 en seis criterios, ponderados según el propósito que elijas. Después ves qué corregir primero y una versión optimizada, puntuada de nuevo con las mismas reglas.",
    pt: "Cada prompt recebe uma pontuação de 0 a 100 em seis critérios, ponderados pelo propósito que você escolher. Depois você vê o que corrigir primeiro e uma versão otimizada, pontuada de novo com as mesmas regras.",
    zh: "每条提示词都会按六项标准获得0–100分的评分，各项权重取决于你选择的用途。然后你会看到最该先改的地方，以及一个按同样规则重新评分的优化版本。",
  },
} satisfies Record<string, L>;
