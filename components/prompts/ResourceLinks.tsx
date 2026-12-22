// components/prompts/ResourceLinks.tsx — v2.0.0. Small shared pieces of the
// Resources layout: the arrow of a card's call to action, and the "Keep
// exploring" strip that links the Resources pages to each other (the internal
// links the old "Back to home" lines used to be).

import Link from "next/link";

import { pick, type Lang } from "@/lib/domain";
import { RS } from "./copy";

export function Arrow({ className = "rs-arrow" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Key = "prompts" | "guides" | "glossary" | "models" | "pricing" | "library";

const ITEMS: Array<{ key: Key; path: string; label: Record<Lang, string>; body: Record<Lang, string> }> = [
  {
    key: "prompts",
    path: "prompts",
    label: RS.packs,
    body: {
      es: "Plantillas listas para copiar, por tarea.",
      en: "Copy-ready templates, by task.",
      pt: "Templates prontos para copiar, por tarefa.",
      zh: "按任务分类、可直接复制的模板。",
    },
  },
  {
    key: "guides",
    path: "guides",
    label: RS.guides,
    body: {
      es: "Cómo escribir prompts que funcionan, con ejemplos.",
      en: "How to write prompts that work, with examples.",
      pt: "Como escrever prompts que funcionam, com exemplos.",
      zh: "如何写出有效的提示词，附示例。",
    },
  },
  {
    key: "pricing",
    path: "models/pricing",
    label: { es: "Precios de las APIs", en: "API pricing", pt: "Preços das APIs", zh: "API价格" },
    body: {
      es: "Cuánto cuesta cada modelo por millón de tokens.",
      en: "What each model costs per million tokens.",
      pt: "Quanto custa cada modelo por milhão de tokens.",
      zh: "每个模型每百万token的价格。",
    },
  },
  {
    key: "models",
    path: "models",
    label: RS.models,
    body: {
      es: "Qué le sirve a cada IA y cómo pedírselo.",
      en: "What works for each AI and how to ask it.",
      pt: "O que funciona para cada IA e como pedir.",
      zh: "每款AI适合什么，以及怎样提问。",
    },
  },
  {
    key: "glossary",
    path: "glossary",
    label: RS.glossary,
    body: {
      es: "Los conceptos clave, en una línea y con un ejemplo.",
      en: "The key concepts, in one line and with an example.",
      pt: "Os conceitos-chave, em uma linha e com um exemplo.",
      zh: "核心概念，一句话讲清，并附示例。",
    },
  },
];

export function KeepExploring({ lang, current }: { lang: Lang; current?: Key }) {
  const items = ITEMS.filter((x) => x.key !== current);
  return (
    <section aria-labelledby="explore-title" className="rs-section">
      <h2 id="explore-title" className="rs-h2">
        {pick(lang, RS.keepExploring)}
      </h2>
      <ul className="rs-explore" data-reveal-stagger="">
        {items.map((x) => (
          <li key={x.key}>
            <Link href={`/${lang}/${x.path}`} className="surface-soft rs-explore-link">
              <span className="rs-explore-label">
                {pick(lang, x.label)}
                <Arrow />
              </span>
              <span className="rs-explore-body">{pick(lang, x.body)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
