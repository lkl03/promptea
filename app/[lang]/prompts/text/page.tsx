// app/[lang]/prompts/text/page.tsx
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
    path: `/${l}/prompts/text`,
    title: pick(l, { es: "Prompts de texto (plantillas)", en: "Text prompts (templates)", pt: "Prompts de texto (templates)", zh: "文本提示词（模板）" }),
    description:
      pick(l, {
        es: "Plantillas para escribir, reescribir y resumir: emails, posts, tono, ideas y estructuras. Abrilas en Promptea y optimizalas por IA.",
        en: "Templates to write, rewrite and summarize: emails, posts, tone, ideas and structures. Open in Promptea and optimize with AI.",
        pt: "Templates para escrever, reescrever e resumir: e-mails, posts, tom, ideias e estruturas. Abra no Promptea e otimize com IA.",
        zh: "用于写作、改写和总结的模板：邮件、帖子、语气、创意和结构。在Promptea中打开，并借助AI进行优化。",
      }),
  });
}

export default async function TextPromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts de texto", en: "Text prompts", pt: "Prompts de texto", zh: "文本提示词" });
  const subtitle =
    pick(l, {
      es: "Plantillas listas para copiar. Elegí un ejemplo y abrilo en Promptea.",
      en: "Copy-ready templates. Pick one and open it in Promptea.",
      pt: "Templates prontos para copiar. Escolha um e abra no Promptea.",
      zh: "可直接复制的模板。选一个，在Promptea中打开。",
    });

  const examples = localizePackTemplates("text", l);

  const faq = [
    {
      q: pick(l, { es: "¿Cómo uso estas plantillas?", en: "How do I use these templates?", pt: "Como uso estes templates?", zh: "这些模板怎么用？" }),
      a:
        pick(l, {
          es: "Elegí un ejemplo y tocá “Abrir en Promptea”. Te precarga el prompt, el objetivo (Text) y el modelo sugerido.",
          en: "Pick an example and click “Open in Promptea”. It pre-fills the prompt, purpose (Text), and a suggested model.",
          pt: "Escolha um exemplo e clique em “Abrir no Promptea”. O prompt, o propósito (Texto) e um modelo sugerido já vêm preenchidos.",
          zh: "选一个示例，点击“在Promptea中打开”。系统会预先填入提示词、用途（文本）和一个推荐模型。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Por qué importa elegir 'Text'?",
        en: "Why does selecting 'Text' matter?",
        pt: "Por que selecionar 'Texto' faz diferença?",
        zh: "为什么要选择“文本”用途？",
      }),
      a:
        pick(l, {
          es: "Porque Promptea ajusta el análisis para escritura: claridad, tono, estructura, claims y riesgos (inventar datos).",
          en: "Because Promptea tunes the analysis for writing: clarity, tone, structure, claims, and risks (fabricating facts).",
          pt: "Porque o Promptea ajusta a análise para a escrita: clareza, tom, estrutura, afirmações e riscos (inventar fatos).",
          zh: "因为Promptea会针对写作调整分析：清晰度、语气、结构、论断，以及风险（编造事实）。",
        }),
    },
    {
      q: pick(l, { es: "¿Qué prompt conviene pegar?", en: "What should I paste?", pt: "O que devo colar?", zh: "应该粘贴什么？" }),
      a:
        pick(l, {
          es: "Pegá el texto real + objetivo + restricciones. Si querés buena salida, no ocultes el contexto que cambia decisiones.",
          en: "Paste the real text + goal + constraints. If you want good output, don’t hide context that changes decisions.",
          pt: "Cole o texto real + objetivo + restrições. Se você quer uma boa resposta, não esconda o contexto que muda as decisões.",
          zh: "粘贴真实的文本、目标和约束。想要好的输出，就不要隐瞒会影响判断的背景信息。",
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

  return <PromptPackView lang={l} pack="text" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
