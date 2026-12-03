// components/blog/ArticleCardItem.tsx
//
// v1.4.0 — one AI Daily feed card.
// v1.4.1 — weekly editions carry a chip; the daily card is untouched.
// v1.4.2 — the default treatment is an editorial ROW, not a grid card.
//
// Why a row: AI Daily is text-first and has no photography. A three-column
// card grid needs a picture to justify its shape, and with two or three
// articles it reads as a broken layout rather than a deliberate one. A single
// column of dated rows reads correctly at two articles and at fifty, and it is
// what an archive actually looks like.
//
// The `featured` branch is the lead-story treatment. It is kept — the index
// gates it behind an article-count threshold rather than deleting it — because
// promoting a story only makes sense once there is a list underneath it.
//
// The whole row is a single Link, so there is exactly one tab stop per article
// and the click target is the full band. Nothing inside is interactive for
// that reason.
//
// v2.0.0 — Pure Glass: the rows live on one glass pane (BlogIndexView), the
// lead is a pane of its own; all styling in app/styles/sections/daily.css.

import Link from "next/link";

import { editorialDate, formatEditorialDate } from "@/lib/blog/dates";
import type { ArticleCard } from "@/lib/blog/types";
import { LANG_TAG, type Lang } from "@/lib/domain";

export type ArticleCardDict = {
  featured: string;
  readArticle: string;
  readingTime: string;
  category: Record<string, string>;
  /**
   * v1.4.1 — `dict.blog.edition`. Optional so a caller that has not wired it yet
   * still compiles; when it is missing the raw edition id is shown rather than
   * dropping the chip, because hiding it would let a recap read as today's news.
   */
  edition?: Record<string, string>;
};

/**
 * The calendar day to show on a feed card.
 *
 * This is the EVENT date — the day the development actually happened — not the
 * day we published it. Two reasons it has to be the event date:
 *   1. The feed is sorted by eventDate, so showing publishedAt would let a
 *      backdated story display a later date than the article above it while
 *      still sorting below it, making the ordering look arbitrary.
 *   2. On a news feed the meaningful question is "when did this happen", which
 *      is also what the article page leads with.
 *
 * `eventDate` is already a YYYY-MM-DD editorial-timezone date, so it needs no
 * conversion. `publishedAt` is only a fallback for a malformed document, and it
 * IS converted through editorialDate() rather than sliced — otherwise an
 * article published after 21:00 ART would show tomorrow's date.
 */
export function cardDisplayDate(card: Pick<ArticleCard, "publishedAt" | "eventDate">): string {
  if (card.eventDate) return card.eventDate;
  if (card.publishedAt) {
    const d = new Date(card.publishedAt);
    if (!Number.isNaN(d.getTime())) return editorialDate(d);
  }
  return card.eventDate;
}

export default function ArticleCardItem({
  card,
  lang,
  dict,
  featured = false,
  hideEdition = false,
}: {
  card: ArticleCard;
  lang: Lang;
  dict: ArticleCardDict;
  featured?: boolean;
  /** v1.8.3 — true in an index of a single edition (Tech), where the chip would repeat the page title on every row. */
  hideEdition?: boolean;
}) {
  const date = cardDisplayDate(card);
  const displayDate = formatEditorialDate(date, lang);
  // The machine-readable value must match what is rendered, so it tracks the
  // same event date rather than the publication instant.
  const machineDate = date;
  const categoryLabel = dict.category[card.category] ?? card.category;
  const reading = dict.readingTime.replace("{n}", String(card.readingMinutes));
  const href = `/${lang}/blog/${card.slug}`;
  // v1.8.3: the card's text is in the language it was written in; under /pt that
  // is English, and the markup says so (WCAG 3.1.2 "Language of Parts").
  const contentLangTag = card.lang !== lang ? LANG_TAG[card.lang] : undefined;

  // The daily card is unchanged: "daily" is the default cadence. The two weekly
  // editions get a chip so the feed never mixes them up with same-day news.
  const editionLabel =
    hideEdition || card.edition === "daily" ? null : (dict.edition?.[card.edition] ?? card.edition);

  if (featured) {
    const tags = card.tags.slice(0, 3);

    // v2.0.0 — the lead story: one glass pane (it lifts and a sheen crosses it
    // on hover, see primitives.css), a light headline, the deck, and a foot
    // with the date and a "read" affordance.
    return (
      <article>
        <Link href={href} className="daily-lead surface" data-glass-hover>
          <div className="daily-row-chips">
            <span className="badge badge-accent">{dict.featured}</span>
            {editionLabel ? <span className="badge badge-info">{editionLabel}</span> : null}
            <span className="badge badge-neutral">{categoryLabel}</span>
          </div>

          <h2 lang={contentLangTag} className="daily-lead-title">
            {card.title}
          </h2>

          <p lang={contentLangTag} className="daily-lead-deck line-clamp-3">
            {card.deck}
          </p>

          <div className="daily-lead-foot">
            <p className="daily-row-meta mt-0">
              <time dateTime={machineDate} className="tabular-nums">
                {displayDate}
              </time>
              <span aria-hidden="true">·</span>
              <span>{reading}</span>
              {tags.map((tag) => (
                <span key={tag} className="badge badge-neutral">
                  {tag}
                </span>
              ))}
            </p>
            <span className="daily-read">
              {dict.readArticle}
              <span className="daily-read-arrow" aria-hidden="true">
                <ArrowIcon />
              </span>
            </span>
          </div>
        </Link>
      </article>
    );
  }

  // v2.0.0 — a row of the list pane: date column (md+), chips, headline, deck,
  // reading time, and a small arrow circle that fills on hover.
  return (
    <article>
      <Link href={href} className="daily-row daily-row--dated">
        <time dateTime={machineDate} className="daily-row-date">
          {displayDate}
        </time>

        <div className="daily-row-body">
          <div className="daily-row-chips">
            <span className="badge badge-neutral">{categoryLabel}</span>
            {editionLabel ? <span className="badge badge-info">{editionLabel}</span> : null}
          </div>

          <h3 lang={contentLangTag} className="daily-row-title">
            {card.title}
          </h3>

          <p lang={contentLangTag} className="daily-row-deck line-clamp-2">
            {card.deck}
          </p>

          <p className="daily-row-meta">
            <span>{reading}</span>
          </p>
        </div>

        <span className="daily-row-go" aria-hidden="true">
          <ArrowIcon />
        </span>
      </Link>
    </article>
  );
}

/** The arrow of the row and of the lead's "read" circle. */
export function ArrowIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
