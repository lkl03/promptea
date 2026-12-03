// components/blog/ContentLangNotice.tsx
//
// v1.8.2 — AI Daily and the weekly summary are written in Spanish and English.
// Under an interface language without an edition of its own (Portuguese) the
// page shows the English original and says so, with a link to each language the
// content exists in. Renders nothing for /es and /en.

import Link from "next/link";

import { CONTENT_LANGS, LANG_NAME, LANG_TAG, contentIsFallback, type ContentLang, type Lang } from "@/lib/domain";

export default function ContentLangNotice({
  lang,
  text,
  hrefs,
  show,
  className = "",
}: {
  lang: Lang;
  /**
   * v1.8.8 — whether the shown content is in another language. Defaults to "the
   * interface has no edition of its own" (pt); under /zh it is decided story by
   * story, since stories now also come in Chinese.
   */
  show?: boolean;
  /** The translated notice (dict.blog.langNotice). */
  text: string;
  /** Where the same content lives in each language it was written in. */
  hrefs: Record<ContentLang, string>;
  className?: string;
}) {
  if (!(show ?? contentIsFallback(lang))) return null;

  // v2.0.0 — Pure Glass: a soft pane with a small globe mark; the language links underlined.
  return (
    <aside role="note" data-content-lang-notice className={["daily-langnote surface-soft", className].join(" ")}>
      <svg viewBox="0 0 24 24" className="daily-langnote-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
      </svg>
      <div className="min-w-0">
        <p>{text}</p>
        <p className="daily-langnote-links">
          {CONTENT_LANGS.map((cl) => (
            <Link key={cl} href={hrefs[cl]} hrefLang={LANG_TAG[cl]} lang={LANG_TAG[cl]}>
              {LANG_NAME[cl]}
            </Link>
          ))}
        </p>
      </div>
    </aside>
  );
}
