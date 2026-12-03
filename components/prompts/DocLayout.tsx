// components/prompts/DocLayout.tsx — v2.0.0. The reading layout of the
// "about Promptea" documents (/about, /methodology, /sources): the Resources
// hero, the document body (DocSections, owned by the How It Works package) on a
// dense glass pane, and a sticky table of contents built from the same doc.

import type { ReactNode } from "react";

import DocSections from "@/components/seo/DocSections";
import type { PageDoc } from "@/lib/seo/content/sitePages";
import { pick, type Lang } from "@/lib/domain";
import ResourceHero from "./ResourceHero";
import { RS } from "./copy";

export default function DocLayout({
  lang,
  doc,
  after,
}: {
  lang: Lang;
  doc: PageDoc;
  /** Rendered under the document (e.g. the sources page's links). */
  after?: ReactNode;
}) {
  return (
    <main className="rs-page" data-width="read">
      <ResourceHero lang={lang} size="md" crumbs={[{ label: doc.h1 }]} title={doc.h1} lede={doc.description} />

      <div className="rs-read">
        <div className="rs-read-main">
          <article className="surface surface-dense rs-prose rs-doc" data-reveal="" data-bubbles-keepout="">
            <DocSections doc={doc} lang={lang} />
          </article>
          {after}
        </div>

        <aside className="rs-aside" aria-label={pick(lang, RS.onThisPage)} data-bubbles-keepout="">
          <nav className="rs-aside-block rs-toc" aria-labelledby="toc-title">
            <h2 id="toc-title" className="rs-aside-title">
              {pick(lang, RS.onThisPage)}
            </h2>
            <ol>
              {doc.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.heading}</a>
                </li>
              ))}
              {doc.faq.length > 0 ? (
                <li>
                  <a href="#faq">{pick(lang, RS.faq)}</a>
                </li>
              ) : null}
            </ol>
          </nav>
        </aside>
      </div>
    </main>
  );
}
