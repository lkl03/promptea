// components/newsletter/WeeklyEditionView.tsx
//
// Server component: renders a single newsletter edition.
//
// Used by the edition page (app/[lang]/blog/weekly/[date]/page.tsx). The layout is a single-column editorial
// read at max-width ~680px, matching the AI Daily's text-first aesthetic.
//
// Each top-story card links to its AI Daily article at /[lang]/blog/[slug].
// Tools link to their external URLs. The editorial item and sponsor slot
// render only when present.

import Link from "next/link";
import type { NewsletterEdition } from "@/lib/newsletter/types";
import { type Lang, contentLangFor } from "@/lib/domain";

type Props = {
  edition: NewsletterEdition;
  lang: Lang;
  dict: {
    heroLabel: string;
    topStoriesLabel: string;
    toolsLabel: string;
    editorialLabel: string;
    sponsorLabel: string;
    readMore: string;
    editionLabel: string;
    /** v1.8.3 — heading and one-line intro of the "Tech" block (shown only when the edition has Tech stories). */
    techLabel?: string;
    techIntro?: string;
  };
  /** v1.7.0: the edition page makes the hero headline its <h1>. */
  headingLevel?: 1 | 2;
};

export default function WeeklyEditionView({ edition, lang, dict, headingLevel = 2 }: Props) {
  // The edition exists in the content languages; /pt reads the English one.
  const content = edition.locales[contentLangFor(lang)];
  const Hero = headingLevel === 1 ? "h1" : "h2";
  // The "→" is drawn (it travels on hover), so a trailing one in the label is dropped.
  const readMore = dict.readMore.replace(/\s*→\s*$/, "");

  // v2.0.0 — Pure Glass: a light hero, the top stories as numbered glass cards
  // (lift + sheen on hover), Tech and Tools as hairline lists, the editorial on
  // a soft pane. Styles: app/styles/sections/daily.css → .wk-*.
  return (
    <div>
      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="wk-block" data-bubbles-keepout>
        <p className="daily-label">{dict.heroLabel}</p>
        <Hero className="wk-hero-title">{content.heroHeadline}</Hero>
        <p className="wk-hero-deck">{content.heroDeck}</p>
      </section>

      {/* ── Top Stories ───────────────────────────────────────────────── */}
      <section className="wk-block">
        <h2 className="wk-block-title">{dict.topStoriesLabel}</h2>
        <ol className="wk-stories" data-reveal-stagger="0.07">
          {content.topStories.map((story, i) => (
            <li key={story.articleSlug}>
              <Link href={`/${lang}/blog/${story.articleSlug}`} className="wk-story surface" data-glass-hover data-bubbles-keepout>
                <span className="wk-story-num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <span className="badge badge-neutral">{story.category}</span>
                  <h3 className="wk-story-title">{story.headline}</h3>
                  <p className="wk-story-summary">{story.summary}</p>
                  <p className="wk-story-why">{story.whyItMatters}</p>
                  <span className="wk-more">
                    {readMore}
                    <span aria-hidden="true">→</span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Tech (v1.8.3) — absent in editions built before the Tech edition existed ── */}
      {content.techStories && content.techStories.length > 0 ? (
        <section aria-labelledby="weekly-tech-title" className="wk-block" data-reveal>
          <h2 id="weekly-tech-title" className="wk-block-title">
            {dict.techLabel ?? "Tech"}
          </h2>
          {dict.techIntro ? <p className="wk-block-intro">{dict.techIntro}</p> : null}
          <ul className="wk-lines">
            {content.techStories.map((story) => (
              <li key={story.articleSlug}>
                <Link href={`/${lang}/blog/${story.articleSlug}`} className="wk-line">
                  <h3 className="wk-line-title">{story.headline}</h3>
                  <p className="wk-line-text">{story.summary}</p>
                  <span className="wk-more">
                    {readMore}
                    <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ── Tools and Launches ────────────────────────────────────────── */}
      {content.tools.length > 0 ? (
        <section className="wk-block" data-reveal>
          <h2 className="wk-block-title">{dict.toolsLabel}</h2>
          <ul className="wk-lines">
            {content.tools.map((tool) => (
              <li key={tool.url}>
                <a href={tool.url} target="_blank" rel="noopener noreferrer" className="wk-line">
                  <h3 className="wk-line-title">
                    {tool.title}
                    <span className="wk-line-ext" aria-hidden="true">
                      ↗
                    </span>
                  </h3>
                  <p className="wk-line-text">{tool.description}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ── Editorial Item ────────────────────────────────────────────── */}
      {content.editorialTitle && content.editorialBody ? (
        <section className="wk-block wk-editorial" data-reveal data-bubbles-keepout>
          <p className="daily-label">{dict.editorialLabel}</p>
          <h2 className="wk-block-title mt-3">{content.editorialTitle}</h2>
          <p className="wk-editorial-body">{content.editorialBody}</p>
        </section>
      ) : null}

      {/* ── Sponsor ───────────────────────────────────────────────────── */}
      {edition.sponsor ? (
        <section className="wk-block wk-sponsor">
          <p className="daily-label">{dict.sponsorLabel}</p>
          <a href={edition.sponsor.url} target="_blank" rel="noopener noreferrer sponsored" className="wk-line mt-1">
            <p className="wk-line-title">
              {edition.sponsor.name}
              <span className="wk-line-ext" aria-hidden="true">
                ↗
              </span>
            </p>
            <p className="wk-line-text">{edition.sponsor.copy}</p>
            <span className="wk-more">{edition.sponsor.label}</span>
          </a>
        </section>
      ) : null}
    </div>
  );
}
