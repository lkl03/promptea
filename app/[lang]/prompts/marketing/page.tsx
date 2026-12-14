// app/[lang]/prompts/marketing/page.tsx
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
    path: `/${l}/prompts/marketing`,
    title: pick(l, {
      es: "Prompts para marketing (ads + landing + emails)",
      en: "Marketing prompts (ads + landing + emails)",
      pt: "Prompts de marketing (anúncios + landing + e-mails)",
      zh: "营销提示词（广告、落地页、邮件）",
    }),
    description:
      pick(l, {
        es: "Plantillas para copy, ads, landings y emails. Abrilas en Promptea y optimizalas por IA.",
        en: "Templates for copy, ads, landing pages and emails. Open in Promptea and optimize per AI.",
        pt: "Templates para copy, anúncios, landing pages e e-mails. Abra no Promptea e otimize para cada IA.",
        zh: "用于文案、广告、落地页和邮件的模板。在Promptea中打开，并针对每款AI进行优化。",
      }),
  });
}

export default async function MarketingPromptPackPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Prompts para marketing", en: "Marketing prompts", pt: "Prompts de marketing", zh: "营销提示词" });
  const subtitle =
    pick(l, {
      es: "Copy, ads, emails y redes. Elegí uno y abrilo en Promptea.",
      en: "Copy, ads, emails and social. Pick one and open it in Promptea.",
      pt: "Copy, anúncios, e-mails e redes sociais. Escolha um e abra no Promptea.",
      zh: "文案、广告、邮件和社交媒体。选一个，在Promptea中打开。",
    });

  const examples = localizePackTemplates("marketing", l);

  const faq = [
    {
      q: pick(l, { es: "¿Cómo uso estas plantillas?", en: "How do I use these templates?", pt: "Como uso estes templates?", zh: "这些模板怎么用？" }),
      a:
        pick(l, {
          es: "Elegí un ejemplo y tocá “Abrir en Promptea”. Se precarga el prompt, el objetivo (Marketing) y un modelo sugerido.",
          en: "Pick an example and click “Open in Promptea”. It pre-fills the prompt, purpose (Marketing), and a suggested model.",
          pt: "Escolha um exemplo e clique em “Abrir no Promptea”. O prompt, o propósito (Marketing) e um modelo sugerido já vêm preenchidos.",
          zh: "选一个示例，点击“在Promptea中打开”。系统会预先填入提示词、用途（营销）和一个推荐模型。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Qué debería completar sí o sí?",
        en: "What should I fill in for best results?",
        pt: "O que devo preencher para ter os melhores resultados?",
        zh: "填写哪些内容效果最好？",
      }),
      a:
        pick(l, {
          es: "Audiencia, propuesta de valor, tono y canal. Si agregás constraints (largo, claims prohibidos), sube la calidad.",
          en: "Audience, value proposition, tone, and channel. Adding constraints (length, forbidden claims) improves quality.",
          pt: "Público, proposta de valor, tom e canal. Adicionar restrições (tamanho, afirmações proibidas) melhora a qualidade.",
          zh: "受众、价值主张、语气和渠道。再加上约束（篇幅、禁用的说法），质量会更高。",
        }),
    },
    {
      q: pick(l, {
        es: "¿Sirve para ads y redes?",
        en: "Does it work for ads and social?",
        pt: "Funciona para anúncios e redes sociais?",
        zh: "适用于广告和社交媒体吗？",
      }),
      a:
        pick(l, {
          es: "Sí. Por eso el pack incluye variantes por canal: landing, Google Ads, email y X.",
          en: "Yes. That’s why this pack includes channel-specific variants: landing, Google Ads, email and X.",
          pt: "Sim. Por isso este pacote inclui variantes por canal: landing, Google Ads, e-mail e X.",
          zh: "适用。所以这个合集按渠道提供了不同版本：落地页、Google Ads、邮件和X。",
        }),
    },
    {
      q: pick(l, { es: "¿Cómo evito 'venta dura'?", en: "How do I avoid hard-selling?", pt: "Como evito a venda agressiva?", zh: "如何避免硬推销？" }),
      a:
        pick(l, {
          es: "Pedí tono humano, claims seguros y CTA suave. Y pedí 2–3 variantes para iterar rápido.",
          en: "Ask for a human tone, safe claims and a soft CTA. Request 2–3 variants to iterate faster.",
          pt: "Peça um tom humano, afirmações seguras e um CTA suave. Peça 2 ou 3 variantes para iterar mais rápido.",
          zh: "要求使用有人情味的语气、稳妥的说法和温和的CTA，再要求2–3个变体，迭代得更快。",
        }),
    },
  ];

  return <PromptPackView lang={l} pack="marketing" title={title} subtitle={subtitle} examples={examples} faq={faq} />;
}
