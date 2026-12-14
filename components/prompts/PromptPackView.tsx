// components/prompts/PromptPackView.tsx — v2.0.0. The body of the six prompt
// pack pages (app/[lang]/prompts/<pack>/page.tsx), which were six copies of the
// same JSX: each page now keeps only its data (metadata, prompts, FAQ) and
// renders this. Server component, plain HTML in the first response.
//
// Layout: the Resources hero, a switcher to the other packs, the templates as
// glass cards (frosted prompt block, Copy, Open in Promptea) and the FAQ (with
// its FAQPage JSON-LD, same text).

import Link from "next/link";

import CopyTemplateButton from "@/components/guides/CopyTemplateButton";
import JsonLd from "@/components/seo/JsonLd";
import { pick, type Lang, type TargetAI } from "@/lib/domain";
import { modelLabel } from "@/lib/promptTemplates";
import FaqList from "./FaqList";
import ResourceHero from "./ResourceHero";
import { RS } from "./copy";
import { PROMPT_PACKS, type PackId } from "@/lib/prompts/packs/meta";

export type PackExample = { title: string; target: string; purpose: string; prompt: string };
export type PackFaq = { q: string; a: string };

function buildOpenLink(lang: Lang, purpose: string, target: string, prompt: string) {
  const qp = new URLSearchParams();
  qp.set("purpose", purpose);
  qp.set("target", target);
  qp.set("prompt", prompt);
  return `/${lang}/analyzer?${qp.toString()}`;
}

const num = (i: number) => String(i + 1).padStart(2, "0");

export default function PromptPackView({
  lang: l,
  pack,
  title,
  subtitle,
  examples,
  faq,
}: {
  lang: Lang;
  pack: PackId;
  title: string;
  subtitle: string;
  examples: PackExample[];
  faq: PackFaq[];
}) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: x.a },
    })),
  };
  const current = PROMPT_PACKS.find((p) => p.id === pack);
  const openLabel = pick(l, RS.openInPromptea);

  return (
    <main className="rs-page">
      <JsonLd data={faqJsonLd} />

      <ResourceHero
        lang={l}
        crumbs={[{ label: pick(l, RS.packs), href: `/${l}/prompts` }, { label: current ? pick(l, current.short) : title }]}
        title={title}
        lede={subtitle}
      >
        <div className="rs-actions">
          <Link href={`/${l}/analyzer`} className="btn btn-primary h-10 px-5">
            {pick(l, RS.openAnalyzer)}
          </Link>
          <Link href={`/${l}/prompts`} className="btn btn-ghost h-10 px-4">
            {pick(l, RS.allPacks)}
          </Link>
        </div>
      </ResourceHero>

      <nav aria-label={pick(l, RS.morePacks)} className="rs-switch" data-reveal="fade">
        <ul>
          {PROMPT_PACKS.map((p) => (
            <li key={p.id}>
              <Link href={`/${l}/prompts/${p.id}`} className="pill" aria-current={p.id === pack ? "page" : undefined}>
                {pick(l, p.short)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="templates-title" className="rs-section">
        <div className="rs-section-head">
          <h2 id="templates-title" className="rs-h2">
            {pick(l, RS.templates)}
          </h2>
          <p className="rs-section-note">{pick(l, RS.opensHint)}</p>
        </div>

        <div className="rs-template-grid" data-reveal-stagger="">
          {examples.map((ex, idx) => {
            const href = buildOpenLink(l, ex.purpose, ex.target, ex.prompt);
            return (
              <article key={ex.title} className="surface rs-template">
                <div className="rs-template-head">
                  <span className="rs-template-num" aria-hidden="true">
                    {num(idx)}
                  </span>
                  <h3 id={`example-${idx}-title`} className="rs-template-title">
                    {ex.title}
                  </h3>
                </div>
                {/* v1.8.4: scrolls inside; focusable so it can be scrolled from the keyboard (WCAG 2.1.1). */}
                <pre tabIndex={0} role="group" aria-labelledby={`example-${idx}-title`} data-lenis-prevent="" className="rs-prompt whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-56 overflow-auto">{ex.prompt}</pre>
                <div className="rs-template-foot">
                  <span className="rs-template-tag">
                    {pick(l, RS.forModel)}
                    {l === "zh" ? "" : " "}
                    {modelLabel(ex.target as TargetAI) ?? ex.target}
                  </span>
                  <div className="rs-template-actions">
                    <CopyTemplateButton lang={l} text={ex.prompt} title={ex.title} />
                    <Link href={href} className="btn btn-primary h-9 px-4" aria-label={`${openLabel}: ${ex.title}`}>
                      {openLabel}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <FaqList lang={l} items={faq} />
    </main>
  );
}
