// app/[lang]/prompts/data/page.tsx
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
    path: `/${l}/prompts/data`,
    title: pick(l, { es: "Prompts de datos (plantillas)", en: "Data prompts (templates)", pt: "Prompts de dados (templates)", zh: "数据提示词（模板）" }),
    description:
      pick(l, {
        es: "Plantillas para extraer datos, devolver JSON, validar esquemas y transformar textos/CSV. Abrilas en Promptea y optimizalas por IA.",
        en: "Templates to extract data, return JSON, validate schemas and transform text/CSV. Open in Promptea and optimize with AI.",
        pt: "Templates para extrair dados, retornar JSON, validar esquemas e transformar texto/CSV. Abra no Promptea e otimize com IA.",
        zh: "用于提取数据、返回JSON、校验schema以及转换文本/CSV的模板。在Promptea中打开，并借助AI进行优化。",
      }),
  });
}

export default async function DataPromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts de datos", en: "Data prompts", pt: "Prompts de dados", zh: "数据提示词" });
  const subtitle =
    pick(l, {
      es: "Plantillas listas para copiar. Elegí un ejemplo y abrilo en Promptea.",
      en: "Copy-ready templates. Pick one and open it in Promptea.",
      pt: "Templates prontos para copiar. Escolha um e abra no Promptea.",
      zh: "可直接复制的模板。选一个，在Promptea中打开。",
    });

  const examples = localizePackTemplates("data", l);

  const faq = [
    {
      q: pick(l, { es: "¿Cómo uso estas plantillas?", en: "How do I use these templates?", pt: "Como uso estes templates?", zh: "这些模板怎么用？" }),
      a:
        pick(l, {
          es: "Elegí un ejemplo y tocá “Abrir en Promptea”. Te precarga el prompt, el objetivo (Data) y el modelo sugerido.",
          en: "Pick an example and click “Open in Promptea”. It pre-fills the prompt, purpose (Data), and a suggested model.",
          pt: "Escolha um exemplo e clique em “Abrir no Promptea”. O prompt, o propósito (Dados) e um modelo sugerido já vêm preenchidos.",
          zh: "选一个示例，点击“在Promptea中打开”。系统会预先填入提示词、用途（数据/JSON）和一个推荐模型。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Por qué importa elegir 'Data'?",
        en: "Why does selecting 'Data' matter?",
        pt: "Por que selecionar 'Dados' faz diferença?",
        zh: "为什么要选择“数据/JSON”用途？",
      }),
      a:
        pick(l, {
          es: "Porque Promptea prioriza estructura y verificabilidad: esquema, nulls cuando falta info, warnings y paths exactos.",
          en: "Because Promptea prioritizes structure and verifiability: schema, nulls for missing info, warnings, and exact paths.",
          pt: "Porque o Promptea prioriza estrutura e verificabilidade: esquema, null para o que falta, avisos e caminhos exatos.",
          zh: "因为Promptea会优先考虑结构和可验证性：schema、信息缺失时返回null、警告以及确切路径。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Cómo reduzco alucinaciones?",
        en: "How do I reduce hallucinations?",
        pt: "Como reduzo as alucinações?",
        zh: "如何减少幻觉？",
      }),
      a:
        pick(l, {
          es: "Forzá reglas de “no inventar” + nulls + warnings, y pedí evidencia literal o paths exactos para campos críticos.",
          en: "Enforce “no fabrication” + nulls + warnings, and ask for literal evidence or exact paths for critical fields.",
          pt: "Exija “não inventar” + null + avisos e peça evidência literal ou caminhos exatos para os campos críticos.",
          zh: "强制要求“不编造”，信息缺失时返回null并给出警告；对关键字段，要求提供原文证据或确切路径。",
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

  return <PromptPackView lang={l} pack="data" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
