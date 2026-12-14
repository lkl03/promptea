// app/[lang]/prompts/image/page.tsx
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
    path: `/${l}/prompts/image`,
    title: pick(l, {
      es: "Prompts para imágenes (plantillas)",
      en: "Image prompts (templates)",
      pt: "Prompts para imagens (templates)",
      zh: "图像提示词（模板）",
    }),
    description:
      pick(l, {
        es: "Plantillas para generar imágenes: estilo, composición, iluminación y variantes. Abrilas en Promptea y optimizalas por IA.",
        en: "Templates for image generation: style, composition, lighting and variations. Open in Promptea and optimize per AI.",
        pt: "Templates para geração de imagens: estilo, composição, iluminação e variações. Abra no Promptea e otimize para cada IA.",
        zh: "用于图像生成的模板：风格、构图、光线和变体。在Promptea中打开，并针对每款AI进行优化。",
      }),
  });
}

export default async function ImagePromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts para imágenes", en: "Image prompts", pt: "Prompts para imagens", zh: "图像提示词" });
  const subtitle =
    pick(l, {
      es: "Describí sujeto, estilo y composición. Elegí un ejemplo y abrilo en Promptea.",
      en: "Describe subject, style, and composition. Pick an example and open it in Promptea.",
      pt: "Descreva o sujeito, o estilo e a composição. Escolha um exemplo e abra no Promptea.",
      zh: "描述主体、风格和构图。选一个示例，在Promptea中打开。",
    });

  const examples = localizePackTemplates("image", l);

  const faq = [
    {
      q: pick(l, {
        es: "¿Cómo hago que el resultado sea consistente?",
        en: "How do I make results consistent?",
        pt: "Como deixo os resultados consistentes?",
        zh: "如何让结果保持一致？",
      }),
      a:
        pick(l, {
          es: "Definí estilo, iluminación, encuadre y relación de aspecto. Pedí variantes con cambios controlados.",
          en: "Specify style, lighting, framing, and aspect ratio. Ask for variants with controlled changes.",
          pt: "Especifique estilo, iluminação, enquadramento e proporção. Peça variantes com mudanças controladas.",
          zh: "明确风格、光线、构图和宽高比，并要求生成变化可控的变体。",
        }),
    },
    {
      q: pick(l, { es: "¿Qué debería incluir sí o sí?", en: "What should I always include?", pt: "O que devo sempre incluir?", zh: "哪些内容一定要写？" }),
      a:
        pick(l, {
          es: "Sujeto, estilo, composición, fondo, luz y aspecto (1:1, 16:9, 4:5).",
          en: "Subject, style, composition, background, lighting, and aspect ratio (1:1, 16:9, 4:5).",
          pt: "Sujeito, estilo, composição, fundo, iluminação e proporção (1:1, 16:9, 4:5).",
          zh: "主体、风格、构图、背景、光线和宽高比（1:1、16:9、4:5）。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Puedo pedir múltiples variantes?",
        en: "Can I request multiple variants?",
        pt: "Posso pedir várias variantes?",
        zh: "可以要求多个变体吗？",
      }),
      a:
        pick(l, {
          es: "Sí. Es lo mejor para iterar: pedí 3–4 variantes con cambios explícitos (pose, paleta, encuadre).",
          en: "Yes. It’s best for iteration: request 3–4 variants with explicit changes (pose, palette, framing).",
          pt: "Sim. É o ideal para iterar: peça 3 ou 4 variantes com mudanças explícitas (pose, paleta, enquadramento).",
          zh: "可以，这是最好的迭代方式：要求3–4个变体，并写明每个变体的改动（姿势、配色、构图）。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Esto agrega texto a la imagen?",
        en: "Will this add text in the image?",
        pt: "Isso vai colocar texto na imagem?",
        zh: "图里会出现文字吗？",
      }),
      a:
        pick(l, {
          es: "Si no querés texto, pedilo explícitamente (“evitá texto en la imagen”).",
          en: "If you don’t want text, ask explicitly (“avoid text in the image”).",
          pt: "Se você não quer texto, peça de forma explícita (“evite texto na imagem”).",
          zh: "如果不想要文字，请明确说明（“图中不要出现文字”）。",
        }),
    },
  ];

  return <PromptPackView lang={l} pack="image" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
