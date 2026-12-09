// app/[lang]/best-ai/page.tsx
//
// Mode 2 — Find the Best AI (v1.3.0). Route-addressable so refresh, deep
// links, back/forward, and locale switches all preserve the mode.

import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import ModeSwitcher from "@/components/ModeSwitcher";
import MatcherBox from "@/components/matcher/MatcherBox";
import HowItWorks from "@/components/HowItWorks";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, toLang, type Lang } from "@/lib/domain";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = toLang(rawLang);

  const title =
    pick(lang, {
      es: "Elegir la mejor IA para tu prompt",
      en: "Find the Best AI for your prompt",
      pt: "Encontre a melhor IA para o seu prompt",
      zh: "为你的提示词找到最合适的AI",
    });
  const description =
    pick(lang, {
      es: "Pegá tu prompt y descubrí qué IA le queda mejor: ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao o Perplexity — con razones, alternativas y consejos concretos.",
      en: "Paste your prompt and find out which AI fits it best: ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao, or Perplexity — with reasons, alternatives, and concrete advice.",
      pt: "Cole seu prompt e descubra qual IA combina mais com ele: ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao ou Perplexity — com motivos, alternativas e dicas concretas.",
      zh: "粘贴你的提示词，看看哪款AI最适合它：ChatGPT、Claude、Claude Code、Gemini、Grok、DeepSeek、Kimi、Qwen、GLM、MiniMax、Doubao或Perplexity，并附上理由、备选方案和具体建议。",
    });

  return pageMetadata({ lang, path: `/${lang}/best-ai`, title, description, markdownPath: `/${lang}/best-ai.md` });
}

export default async function BestAiPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const dict = await getDictionary(lang as Lang);

  return (
    <main className="matcher-page px-4 pb-20 pt-10 sm:pt-14">
      <JsonLd data={registryPageGraph(lang, `/${lang}/best-ai`, { aboutSoftware: true })} />
      <div className="mx-auto w-full max-w-6xl">
        <header className="text-center" data-reveal>
          <h1
            className="page-title mx-auto max-w-3xl"
            data-bubbles-keepout
          >
            {dict.mode.bestAiLabel}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            {dict.matcher.subtitle}
          </p>
          <div className="mt-5 flex justify-center">
            <HowItWorks lang={lang as Lang} mode="best-ai" />
          </div>
        </header>

        <div className="mt-8 sm:mt-10" data-reveal>
          <ModeSwitcher lang={lang as Lang} active="best-ai" dict={dict.mode} />
        </div>

        <div className="mt-8 sm:mt-10">
          <MatcherBox dict={dict} lang={lang as Lang} />
        </div>
      </div>
    </main>
  );
}
