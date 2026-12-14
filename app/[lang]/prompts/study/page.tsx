// app/[lang]/prompts/study/page.tsx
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
    path: `/${l}/prompts/study`,
    title: pick(l, {
      es: "Prompts para estudiar (plantillas)",
      en: "Study prompts (templates)",
      pt: "Prompts para estudar (templates)",
      zh: "学习提示词（模板）",
    }),
    description:
      pick(l, {
        es: "Plantillas para estudiar: explicación, ejemplos, ejercicios y planes. Abrilas en Promptea y optimizalas por IA.",
        en: "Study prompt templates: explanations, examples, exercises and plans. Open in Promptea and optimize per AI.",
        pt: "Templates de prompts para estudar: explicações, exemplos, exercícios e planos. Abra no Promptea e otimize para cada IA.",
        zh: "学习类提示词模板：讲解、示例、练习和计划。在Promptea中打开，并针对每款AI进行优化。",
      }),
  });
}

export default async function StudyPromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts para estudiar", en: "Study prompts", pt: "Prompts para estudar", zh: "学习提示词" });
  const subtitle =
    pick(l, {
      es: "Plantillas listas para copiar. Elegí un ejemplo y abrilo en Promptea.",
      en: "Copy-ready templates. Pick one and open it in Promptea.",
      pt: "Templates prontos para copiar. Escolha um e abra no Promptea.",
      zh: "可直接复制的模板。选一个，在Promptea中打开。",
    });

  const examples = localizePackTemplates("study", l);

  const faq = [
    {
      q: pick(l, { es: "¿Cómo uso estas plantillas?", en: "How do I use these templates?", pt: "Como uso estes templates?", zh: "这些模板怎么用？" }),
      a:
        pick(l, {
          es: "Elegí un ejemplo y tocá “Abrir en Promptea”. Te precarga el prompt, el objetivo (Study) y el modelo sugerido.",
          en: "Pick an example and click “Open in Promptea”. It pre-fills the prompt, purpose (Study), and a suggested model.",
          pt: "Escolha um exemplo e clique em “Abrir no Promptea”. O prompt, o propósito (Estudo) e um modelo sugerido já vêm preenchidos.",
          zh: "选一个示例，点击“在Promptea中打开”。系统会预先填入提示词、用途（学习）和一个推荐模型。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Por qué importa elegir 'Study'?",
        en: "Why does selecting 'Study' matter?",
        pt: "Por que selecionar 'Estudo' faz diferença?",
        zh: "为什么要选择“学习”用途？",
      }),
      a:
        pick(l, {
          es: "Porque Promptea ajusta el análisis y el prompt optimizado para aprendizaje: estructura, ejemplos, ejercicios y preguntas.",
          en: "Because Promptea tunes the analysis and optimized prompt for learning: structure, examples, exercises, and questions.",
          pt: "Porque o Promptea ajusta a análise e o prompt otimizado para o aprendizado: estrutura, exemplos, exercícios e perguntas.",
          zh: "因为Promptea会针对学习场景调整分析和优化后的提示词：结构、示例、练习和问题。",
        }),
    },
    {
      q: pick(l, { es: "¿Puedo cambiar el modelo?", en: "Can I change the model?", pt: "Posso trocar o modelo?", zh: "可以换模型吗？" }),
      a:
        pick(l, {
          es: "Sí. Si tu prioridad es claridad y estructura, probá Claude/GPT. Si querés formatos estrictos, elegí el que te rinda mejor.",
          en: "Yes. If you want clarity and structure, try Claude/GPT. For strict formats, pick the one that works best for you.",
          pt: "Sim. Se você quer clareza e estrutura, experimente Claude/GPT. Para formatos estritos, escolha o que funcionar melhor para você.",
          zh: "可以。想要清晰的结构，试试Claude/GPT；需要严格的格式时，选择最适合你的那个。",
        }),
    },
    {
      q: pick(l, { es: "¿Qué pasa con mis datos?", en: "What happens to my data?", pt: "O que acontece com os meus dados?", zh: "我的数据会被如何处理？" }),
      a:
        pick(l, {
          es: "Promptea evita enviar el texto del prompt en telemetría. El objetivo es medir uso y calidad sin guardar contenido sensible.",
          en: "Promptea avoids sending the prompt text in telemetry. The goal is measuring usage and quality without storing sensitive content.",
          pt: "O Promptea evita enviar o texto do prompt na telemetria. O objetivo é medir uso e qualidade sem guardar conteúdo sensível.",
          zh: "Promptea会避免在遥测中发送提示词文本，目的是在不存储敏感内容的前提下衡量使用情况和质量。",
        }),
    },
  ];

  return <PromptPackView lang={l} pack="study" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
