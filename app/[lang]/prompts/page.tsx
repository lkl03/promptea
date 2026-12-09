// app/[lang]/prompts/page.tsx
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import Link from "next/link";
import { hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, PUNCT, toLang } from "@/lib/domain";
import ResourceHero from "@/components/prompts/ResourceHero";
import { Arrow, KeepExploring } from "@/components/prompts/ResourceLinks";
import { RS } from "@/components/prompts/copy";
import { PROMPT_PACKS } from "@/components/prompts/packs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);

  return pageMetadata({
    lang: l,
    path: `/${l}/prompts`,
    title: pick(l, { es: "Packs de prompts (plantillas)", en: "Prompt packs (templates)", pt: "Pacotes de prompts (templates)", zh: "提示词合集（模板）" }),
    description:
      pick(l, {
        es: "Packs de prompts listos para copiar: Study, Code, Marketing, Image, Text y Data. Abrilos en Promptea y optimizalos por IA.",
        en: "Copy-ready prompt packs: Study, Code, Marketing, Image, Text and Data. Open in Promptea and optimize per AI.",
        pt: "Pacotes de prompts prontos para copiar: Estudo, Código, Marketing, Imagem, Texto e Dados. Abra no Promptea e otimize para cada IA.",
        zh: "可直接复制的提示词合集：学习、代码、营销、图像、文本和数据。在Promptea中打开，并针对每款AI进行优化。",
      }),
  });
}

export default async function PromptsIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const title = pick(l, { es: "Packs de prompts", en: "Prompt packs", pt: "Pacotes de prompts", zh: "提示词合集" });
  const subtitle =
    pick(l, {
      es: "Plantillas listas para copiar. Elegí un pack y abrí un prompt en Promptea.",
      en: "Copy-ready templates. Pick a pack and open a prompt in Promptea.",
      pt: "Templates prontos para copiar. Escolha um pacote e abra um prompt no Promptea.",
      zh: "可直接复制的模板。选择一个合集，在Promptea中打开其中的提示词。",
    });

  const total = PROMPT_PACKS.reduce((n, p) => n + p.count, 0);
  const gap = PUNCT[l].gap;

  return (
    <main className="rs-page">
      <JsonLd data={registryPageGraph(l, `/${l}/prompts`, { collection: true })} />
      <ResourceHero lang={l} crumbs={[{ label: title }]} title={title} lede={subtitle}>
        <ul className="rs-stats">
          <li>
            {PROMPT_PACKS.length}
            {gap}
            {pick(l, RS.packsCount)}
          </li>
          <li>
            {total}
            {gap}
            {pick(l, RS.promptsCount)}
          </li>
        </ul>
      </ResourceHero>

      <ul className="rs-grid" data-reveal-stagger="">
        {PROMPT_PACKS.map((p, i) => (
          <li key={p.id}>
            <Link href={`/${l}/prompts/${p.id}`} className="surface rs-card">
              <span className="rs-card-top">
                <span className="rs-card-num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="rs-card-count">
                  {p.count}
                  {gap}
                  {pick(l, RS.promptsCount)}
                </span>
              </span>
              <span className="rs-card-title">{pick(l, p.name)}</span>
              <span className="rs-card-desc">{pick(l, p.desc)}</span>
              <span className="rs-card-go">
                {pick(l, RS.viewPrompts)}
                <Arrow />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <KeepExploring lang={l} current="prompts" />
    </main>
  );
}
