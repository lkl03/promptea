// components/prompts/FaqList.tsx — v2.0.0. The visible FAQ of the Resources
// pages: native <details> (no JavaScript, find-in-page opens them), one glass
// list with hairline rows, a chevron that turns, and a smooth open where the
// browser can animate details content (docs.css). The JSON-LD FAQPage of each
// page carries the same text.

import type { ReactNode } from "react";

import { pick, type Lang } from "@/lib/domain";
import { RS } from "./copy";

export default function FaqList({
  lang,
  items,
  id = "faq",
  title,
  contentLang,
}: {
  lang: Lang;
  items: Array<{ q: string; a: ReactNode }>;
  /** Section id; the heading is `${id}-title`. */
  id?: string;
  title?: string;
  contentLang?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="rs-section" data-reveal="">
      <h2 id={`${id}-title`} className="rs-h2">
        {title ?? pick(lang, RS.faq)}
      </h2>
      <div className="rs-faq surface" lang={contentLang} data-bubbles-keepout="">
        {items.map((x) => (
          <details key={x.q} className="rs-faq-item">
            <summary className="rs-faq-q">
              <span>{x.q}</span>
              <svg className="rs-faq-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <div className="rs-faq-a">{x.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
