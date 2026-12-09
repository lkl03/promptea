// components/seo/PageMeta.tsx
//
// The small "Last updated · Markdown version" line under a content page's
// heading: a visible freshness signal for readers and crawlers (the same date
// goes into dateModified in the page's JSON-LD) and the entry point to the
// clean markdown twin that AI assistants prefer.
//
// v2.0.0 (Pure Glass): a quiet meta row — a small clock glyph, the date, a
// hairline dot and the markdown link as a tiny glass chip. Styles:
// app/styles/sections/howitworks.css (.page-meta*). Same props as v1.x.

import type { Locale } from "@/lib/seo/site";
import { formatDay } from "@/lib/seo/dates";
import { pick } from "@/lib/domain";

export default function PageMeta({ lang, updated, markdownPath }: { lang: Locale; updated: string; markdownPath?: string }) {
  return (
    <p className="page-meta">
      <span className="page-meta-date">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.25" />
          <path d="M8 4.75V8l2.25 1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {pick(lang, { es: "Última actualización: ", en: "Last updated: ", pt: "Última atualização: ", zh: "最后更新：" })}
        <time dateTime={updated}>{formatDay(updated, lang)}</time>
      </span>
      {markdownPath ? (
        <>
          <span className="page-meta-sep" aria-hidden="true">
            {" · "}
          </span>
          <a href={markdownPath} className="page-meta-md">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1.75" y="3.75" width="12.5" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.2" />
              <path d="M4.5 10V6l1.75 2L8 6v4m2.5-1.5L11.75 10 13 8.5M11.75 10V6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {pick(lang, { es: "Versión en markdown", en: "Markdown version", pt: "Versão em Markdown", zh: "Markdown版本" })}
          </a>
        </>
      ) : null}
    </p>
  );
}
