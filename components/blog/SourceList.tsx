// components/blog/SourceList.tsx
//
// v1.4.0 — the citation list under every AI Daily article.
//
// Every entry is a real, clickable, absolute https link (the schema rejects
// any other scheme), attributed to a named publisher, with the source's own
// publication date when the page stated one. Nothing here is ever a
// placeholder: if the routine could not name a publisher and a title, the
// payload does not validate and the article is not published.

import { formatEditorialDate } from "@/lib/blog/dates";
import type { Source } from "@/lib/blog/types";
import { type Lang } from "@/lib/domain";

export type SourceListDict = {
  sources: string;
  primarySource: string;
};

// v2.0.0 — Pure Glass: a glass pane, numbered entries (01, 02…) with hairlines
// between them; the publisher, a "primary source" badge and the date on one
// line, the title as the link (↗ travels on hover), the host in mono under it.
// `children` is an optional foot (the article page puts "how we choose sources" there).

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export default function SourceList({
  sources,
  lang,
  dict,
  children,
}: {
  sources: Source[];
  lang: Lang;
  dict: SourceListDict;
  children?: React.ReactNode;
}) {
  if (sources.length === 0) return null;

  return (
    <section aria-labelledby="article-sources" className="daily-sources surface" data-reveal data-bubbles-keepout>
      <div className="daily-sources-head">
        <h2 id="article-sources" className="daily-sources-title">
          {dict.sources}
        </h2>
        <span className="daily-count">{sources.length}</span>
      </div>

      <ol>
        {sources.map((source, i) => {
          const host = hostOf(source.url);
          return (
            <li key={`${source.url}-${i}`} className="daily-source">
              <div className="min-w-0">
                <div className="daily-source-head">
                  <span className="daily-source-publisher">{source.publisher}</span>
                  {source.primary ? <span className="badge badge-success">{dict.primarySource}</span> : null}
                  {source.publishedAt ? (
                    <time dateTime={source.publishedAt} className="tabular-nums">
                      {formatEditorialDate(source.publishedAt, lang)}
                    </time>
                  ) : null}
                </div>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="daily-source-link">
                  {source.title}
                  <span aria-hidden="true">↗</span>
                </a>
                {host ? <div className="daily-source-host">{host}</div> : null}
              </div>
            </li>
          );
        })}
      </ol>
      {children ? <div className="daily-sources-foot">{children}</div> : null}
    </section>
  );
}
