// components/seo/DocSections.tsx
//
// Server-rendered body of a PageDoc (lib/seo/content/*): the answer-first
// summary, the sections, the FAQ and the "last updated" line. Used by /about,
// /methodology, /sources and /how-it-works, so the text that search engines and
// AI assistants read is plain HTML in the first response — the same document
// that feeds the markdown twin and the JSON-LD.
//
// v2.0.0 (Pure Glass): one look for every user, styled in
// app/styles/sections/howitworks.css (.doc-*). Two layouts:
//   - "prose" (default): sections stacked on the page, each a quiet block;
//   - "parts" (/how-it-works): every section is a frosted glass panel; the
//     sections named in `parts` get a numbered eyebrow and small captions
//     ("How it works", "Good to know") before their steps and facts lists, and
//     the first paragraph of every section reads as the lead (the definition).
// Motion is declarative (components/motion/Reveal): sections rise in as they
// enter, lists and tiles stagger, and everything is visible without JS and
// under reduced motion. Text-heavy blocks are keep-out zones for the
// background bubbles. The public API of v1.x is unchanged; the new props are
// optional.

import Link from "next/link";
import type { ReactNode } from "react";

import type { DocBlock, PageDoc } from "@/lib/seo/content/sitePages";
import { formatDay } from "@/lib/seo/dates";
import type { Locale } from "@/lib/seo/site";
import { pick, PUNCT } from "@/lib/domain";

function isInternalPage(href: string): boolean {
  return href.startsWith("/") && !/\.(txt|xml|md)$/.test(href);
}

export type DocPartMeta = {
  /** Shown before the heading, e.g. "01". */
  index: string;
  /** Short name next to the index, e.g. "Analyzer". */
  label: string;
};

function Arrow() {
  return (
    <svg className="doc-link-arrow" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h9m-3.5-4L12 8l-3.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Block({ b, lang, lead, caption }: { b: DocBlock; lang: Locale; lead?: boolean; caption?: string }) {
  const cap = caption ? <p className="doc-caption">{caption}</p> : null;
  switch (b.type) {
    case "p":
      return <p className={lead ? "doc-lead" : "doc-p"}>{b.text}</p>;
    case "ul":
      return (
        <div>
          {cap}
          <ul className="doc-ul">
            {b.items.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      );
    case "ol":
      return (
        <ol className="doc-ol">
          {b.items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
      );
    case "steps":
      return (
        <div>
          {cap}
          <ol className="doc-steps" data-reveal-stagger="0.07">
            {b.items.map((x) => (
              <li key={x.name} className="doc-step">
                <strong className="doc-step-name">
                  {x.name}
                  <span className="sr-only">{PUNCT[lang].stop}</span>
                </strong>
                <span className="doc-step-text">{x.text}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "dl":
      return (
        <dl className="doc-dl" data-reveal-stagger="0.06">
          {b.items.map((x) => (
            <div key={x.term} className="doc-dl-item surface-soft" data-glass-hover="">
              <dt className="doc-dt">{x.term}</dt>
              <dd className="doc-dd">{x.text}</dd>
            </div>
          ))}
        </dl>
      );
    case "links":
      return (
        <ul className="doc-links">
          {b.items.map((x) => (
            <li key={x.href}>
              {isInternalPage(x.href) ? (
                <Link href={x.href} className="btn btn-ghost doc-link">
                  {x.label}
                  <Arrow />
                </Link>
              ) : (
                <a href={x.href} className="btn btn-ghost doc-link">
                  {x.label}
                  <Arrow />
                </a>
              )}
            </li>
          ))}
        </ul>
      );
  }
}

export default function DocSections({
  doc,
  lang,
  idPrefix = "",
  headingLevel = 2,
  showTldr = true,
  variant = "prose",
  parts,
  beforeFaq,
  showUpdated = true,
}: {
  doc: PageDoc;
  lang: Locale;
  idPrefix?: string;
  /** Level of the section headings (a block that sits under its own h2 uses 3). */
  headingLevel?: 2 | 3;
  showTldr?: boolean;
  /** "parts": each section is a glass panel (How It Works). Default "prose". */
  variant?: "prose" | "parts";
  /** Sections (by id) that are numbered parts: their eyebrow. Only used by the "parts" layout. */
  parts?: Readonly<Record<string, DocPartMeta>>;
  /** Rendered after the sections and before the FAQ (e.g. the product tour). */
  beforeFaq?: ReactNode;
  showUpdated?: boolean;
}) {
  const H = (headingLevel === 2 ? "h2" : "h3") as "h2" | "h3";
  const isParts = variant === "parts";
  const stepsCaption = pick(lang, { es: "Cómo funciona", en: "How it works", pt: "Como funciona", zh: "如何运作" });
  const factsCaption = pick(lang, { es: "Para tener en cuenta", en: "Good to know", pt: "Bom saber", zh: "须知" });

  return (
    <div className={`doc doc--${variant}`}>
      {showTldr ? (
        <p className="doc-tldr surface" data-reveal="" data-bubbles-keepout="">
          <strong className="doc-tldr-label">{pick(lang, { es: "En breve: ", en: "In short: ", pt: "Em resumo: ", zh: "简而言之：" })}</strong>
          {doc.tldr}
        </p>
      ) : null}

      <div className="doc-sections">
        {doc.sections.map((s) => {
          const part = isParts ? parts?.[s.id] : undefined;
          const titleId = `${idPrefix}${s.id}-title`;
          return (
            <section
              key={s.id}
              id={`${idPrefix}${s.id}`}
              aria-labelledby={titleId}
              className={isParts ? `doc-part surface${part ? " doc-part--numbered" : ""}` : "doc-section"}
              data-reveal=""
              data-bubbles-keepout=""
            >
              {part ? (
                <p className="doc-eyebrow" aria-hidden="true">
                  <span className="doc-eyebrow-index">{part.index}</span>
                  <span className="doc-eyebrow-rule" />
                  <span>{part.label}</span>
                </p>
              ) : null}
              <H id={titleId} className="doc-h">
                {s.heading}
              </H>
              <div className="doc-body">
                {s.blocks.map((b, i) => (
                  <Block
                    key={i}
                    b={b}
                    lang={lang}
                    lead={isParts && i === 0 && b.type === "p"}
                    caption={part ? (b.type === "steps" ? stepsCaption : b.type === "ul" ? factsCaption : undefined) : undefined}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {beforeFaq}

        {doc.faq.length > 0 ? (
          <section
            id={`${idPrefix}faq`}
            aria-labelledby={`${idPrefix}faq-title`}
            className={isParts ? "doc-part doc-faq-part surface" : "doc-section"}
            data-reveal=""
            data-bubbles-keepout=""
          >
            <H id={`${idPrefix}faq-title`} className="doc-h">
              {pick(lang, { es: "Preguntas frecuentes", en: "Frequently asked questions", pt: "Perguntas frequentes", zh: "常见问题" })}
            </H>
            <div className="doc-faq" data-reveal-stagger="0.05">
              {doc.faq.map((f) => (
                <details key={f.q} className="doc-faq-item">
                  <summary className="doc-faq-q">
                    <span>{f.q}</span>
                    <span className="doc-faq-icon" aria-hidden="true" />
                  </summary>
                  <p className="doc-faq-a">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {showUpdated ? (
        <p className="doc-updated">
          {pick(lang, { es: "Última actualización: ", en: "Last updated: ", pt: "Última atualização: ", zh: "最后更新：" })}
          <time dateTime={doc.updated}>{formatDay(doc.updated, lang)}</time>
        </p>
      ) : null}
    </div>
  );
}
