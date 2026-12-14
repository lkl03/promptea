// app/[lang]/prompts/code/page.tsx
import { hasLocale } from "../../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, toLang } from "@/lib/domain";
import PromptPackView from "@/components/prompts/PromptPackView";
import { localizePackTemplates } from "@/lib/prompts/packs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);

  return pageMetadata({
    lang: l,
    path: `/${l}/prompts/code`,
    title: pick(l, {
      es: "Prompts para programar (debug + review)",
      en: "Coding prompts (debug + review)",
      pt: "Prompts para programar (debug + review)",
      zh: "编程提示词（调试与代码审查）",
    }),
    description:
      pick(l, {
        es: "Plantillas para debugging, code review, refactors y tests. Abrilas en Promptea y optimizalas por IA.",
        en: "Templates for debugging, code reviews, refactors and tests. Open in Promptea and optimize per AI.",
        pt: "Templates para depuração, code review, refatorações e testes. Abra no Promptea e otimize para cada IA.",
        zh: "用于调试、代码审查、重构和测试的模板。在Promptea中打开，并针对每款AI进行优化。",
      }),
  });
}

export default async function CodePromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts para código", en: "Coding prompts", pt: "Prompts para código", zh: "编程提示词" });
  const subtitle =
    pick(l, {
      es: "Debugging, review, refactors y tests. Elegí uno y abrilo en Promptea.",
      en: "Debugging, reviews, refactors and tests. Pick one and open it in Promptea.",
      pt: "Depuração, review, refatorações e testes. Escolha um e abra no Promptea.",
      zh: "调试、代码审查、重构和测试。选一个，在Promptea中打开。",
    });

  const examples = localizePackTemplates("code", l);

  const faq = [
    {
      q: pick(l, { es: "¿Cómo uso estas plantillas?", en: "How do I use these templates?", pt: "Como uso estes templates?", zh: "这些模板怎么用？" }),
      a:
        pick(l, {
          es: "Elegí un ejemplo y tocá “Abrir en Promptea”. Se precarga el prompt, el objetivo (Code) y un modelo sugerido.",
          en: "Pick an example and click “Open in Promptea”. It pre-fills the prompt, purpose (Code), and a suggested model.",
          pt: "Escolha um exemplo e clique em “Abrir no Promptea”. O prompt, o propósito (Código) e um modelo sugerido já vêm preenchidos.",
          zh: "选一个示例，点击“在Promptea中打开”。系统会预先填入提示词、用途（代码）和一个推荐模型。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Qué debería pegar (mínimo)?",
        en: "What should I paste (minimum)?",
        pt: "O que devo colar (no mínimo)?",
        zh: "至少需要粘贴什么？",
      }),
      a:
        pick(l, {
          es: "Un snippet mínimo, logs relevantes y el comportamiento esperado vs real. Eso sube el score y mejora el output.",
          en: "A minimal snippet, relevant logs, and expected vs actual behavior. That improves score and output quality.",
          pt: "Um trecho mínimo de código, os logs relevantes e o comportamento esperado vs. o real. Isso melhora a pontuação e a qualidade da resposta.",
          zh: "一段最小代码片段、相关日志，以及预期行为与实际行为的对比。这样能提高评分和输出质量。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Cómo evito respuestas genéricas?",
        en: "How do I avoid generic answers?",
        pt: "Como evito respostas genéricas?",
        zh: "如何避免泛泛而谈的回答？",
      }),
      a:
        pick(l, {
          es: "Pedí formato de salida (pasos, diff, checklist) y agregá restricciones (stack, versiones, límites).",
          en: "Request an output format (steps, diff, checklist) and add constraints (stack, versions, limits).",
          pt: "Peça um formato de saída (passos, diff, checklist) e adicione restrições (stack, versões, limites).",
          zh: "指定输出格式（步骤、diff、检查清单），并加上约束（技术栈、版本、限制）。",
        }),
    },
    {
      q: pick(l, { es: "¿Puedo cambiar el modelo?", en: "Can I change the model?", pt: "Posso trocar o modelo?", zh: "可以换模型吗？" }),
      a:
        pick(l, {
          es: "Sí. Si querés estructura fuerte, probá Claude/GPT. Si querés bullets rápidos, Grok puede servir.",
          en: "Yes. For strong structure, try Claude/GPT. For quick bullets, Grok can work well.",
          pt: "Sim. Para uma estrutura sólida, experimente Claude/GPT. Para tópicos rápidos, o Grok pode funcionar bem.",
          zh: "可以。需要严谨的结构时，试试Claude/GPT；想要快速列出要点，Grok也很合适。",
        }),
    },
  ];

  return <PromptPackView lang={l} pack="code" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
