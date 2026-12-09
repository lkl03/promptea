// components/blog/BlogIndexView.tsx
//
// The AI Daily index — one implementation for both sections (v1.8.3):
//   /{lang}/blog        section "ai"    the AI news desk (both daily slots, the weekly editions)
//   /{lang}/blog/tech   section "tech"  AI Daily Tech (one technology story a day)
// Each route is a thin page that calls blogIndexMetadata() and renders this
// server component. Before v1.8.3 all of this lived in app/[lang]/blog/page.tsx.
//
// Three deliberate choices, unchanged since v1.4.1:
//
//   * Firestore is optional at render time. A missing service account (local
//     `next build`) or an outage degrades to an empty feed, never a 500.
//   * Filtering happens on the server, from the query string. The page loads a
//     bounded window of published articles (FILTER_WINDOW) and narrows it in
//     memory — Firestore has no full-text search, and a feed that grows by a
//     few documents a day does not justify a search index. Every filtered
//     view is a real URL, so it is shareable and it works without JavaScript.
//   * Pagination is real crawlable <Link>s to `?page=N`, so every older article
//     stays reachable by a crawler with JavaScript disabled.
//
// The unfiltered front page and a filtered result set are two different things:
// only the front page can carry a lead story, and only the front page is
// offered to crawlers as indexable (see blogIndexMetadata).

import Link from "next/link";
import type { Metadata } from "next";

import ArticleCardItem from "@/components/blog/ArticleCardItem";
import BlogFilters from "@/components/blog/BlogFilters";
import type { BlogFiltersDict } from "@/components/blog/BlogFilters";
import ContentLangNotice from "@/components/blog/ContentLangNotice";
import DailyTabs from "@/components/blog/DailyTabs";
import XFeed from "@/components/home/XFeed";
import NewsletterDock from "@/components/newsletter/NewsletterDock";
import JsonLd from "@/components/seo/JsonLd";
import Mascot from "@/components/brand/Mascot";
import { editorialDate } from "@/lib/blog/dates";
import { getDictionary } from "@/app/[lang]/dictionaries";
import { blogIndexJsonLd, blogSectionFeedPath, blogSectionIndexPath } from "@/lib/blog/jsonld";
import {
  applyFilters,
  cardsOfSection,
  collectCategories,
  collectCompanies,
  collectEditions,
  filtersToQuery,
  hasActiveFilters,
  paginate,
  parseFilters,
} from "@/lib/blog/filters";
import type { BlogFilterState } from "@/lib/blog/filters";
import { loadPublishedCards } from "@/lib/blog/cached";
import type { ArticleCard } from "@/lib/blog/types";
import { CONTENT_LANGS, INTL_LOCALE, blogLangFor, contentIsFallback, contentLangFor, type ArticleLang, type BlogSection, type Lang } from "@/lib/domain";
import { pageMetadata } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/seo/site";
import { getXLinks } from "@/lib/social";

export const BLOG_PAGE_SIZE = 12;

/**
 * How many published articles must exist before the front page promotes a lead
 * story.
 *
 * A "featured" treatment is a claim about relative importance. With three
 * articles in the archive there is nothing to be relatively more important
 * than, so the promotion reads as a layout accident. Seven is about a week of
 * daily publishing: enough of a list underneath the lead for the promotion to
 * look like an editorial judgement rather than a template. Below the threshold
 * the page is a plain "Latest" list, which is the correct shape for a young
 * feed — exactly what the Tech section is on its first days.
 */
export const FEATURED_MIN_ARTICLES = 7;

export type BlogSearchParams = Record<string, string | string[] | undefined>;

type Dict = Awaited<ReturnType<typeof getDictionary>>;

/** The strings that differ between the two sections. */
export function sectionCopy(dict: Dict, section: BlogSection) {
  const t = dict.blog;
  return section === "tech"
    ? {
        title: t.tech.indexTitle,
        tagline: t.tech.tagline,
        description: t.tech.indexDescription,
        latest: t.tech.latest,
        emptyTitle: t.tech.emptyTitle,
        empty: t.tech.empty,
        langNotice: t.tech.langNotice,
      }
    : {
        title: t.indexTitle,
        tagline: t.tagline,
        description: t.indexDescription,
        latest: t.latest,
        emptyTitle: t.emptyTitle,
        empty: t.empty,
        langNotice: t.langNotice,
      };
}

/**
 * Never let a Firestore problem break the page — an empty feed is a valid
 * state, and `next build` runs without a service account by design.
 */
/**
 * v1.8.8 — the es/en/pt index of a section announces a /zh alternate once one of
 * its stories has Chinese text (`hasZh` on the card), so hreflang stays reciprocal.
 */
function hasZhIndex(cards: ArticleCard[]): boolean {
  return cards.some((c) => c.hasZh);
}

async function loadCards(lang: ArticleLang, section: BlogSection): Promise<ArticleCard[]> {
  try {
    // v1.9.1 hotfix: cached, field-masked rows (lib/blog/cached.ts) — this
    // route renders on every request, so it must not read Firestore itself.
    const rows = await loadPublishedCards(lang);
    return cardsOfSection(rows, section).map(toCard);
  } catch {
    return [];
  }
}

/**
 * Project a list row down to exactly the feed card, so nothing beyond the
 * card's fields (status, or anything a row gains later) is serialized into
 * every list render. The projection is explicit for that reason.
 */
function toCard(article: ArticleCard): ArticleCard {
  return {
    canonicalSlug: article.canonicalSlug,
    slug: article.slug,
    lang: article.lang,
    title: article.title,
    deck: article.deck,
    edition: article.edition,
    eventDate: article.eventDate,
    publishedAt: article.publishedAt,
    category: article.category,
    importance: article.importance,
    tags: article.tags,
    companies: article.companies,
    models: article.models,
    readingMinutes: article.readingMinutes,
    image: article.image,
    hasZh: Boolean(article.hasZh),
  };
}

export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  // Bounded so a hand-edited `?page=999999999` cannot drive a huge slice index.
  return Math.min(n, 10_000);
}

/**
 * True when the URL asks for anything other than the newest-first full feed.
 * A reordered feed is as much a duplicate of the front page as a filtered one,
 * so sort counts here even though `hasActiveFilters` (correctly) treats it as
 * not narrowing the result set.
 */
function isNarrowed(filters: BlogFilterState): boolean {
  return hasActiveFilters(filters) || filters.sort !== "newest";
}

/**
 * <head> of an index. A narrowed view canonicalizes to the clean index and is
 * `noindex, follow`; an unfiltered page N is its own canonical so the archive
 * stays crawlable page by page. Under /pt the feed is the English one, so the
 * canonical is the English index.
 */
export async function blogIndexMetadata(lang: Lang, sp: BlogSearchParams, section: BlogSection): Promise<Metadata> {
  const filters = parseFilters(sp, section);
  const page = parsePage(sp.page);
  const narrowed = isNarrowed(filters);

  const dict = await getDictionary(lang);
  const copy = sectionCopy(dict, section);

  // v1.8.8: /zh is its own index once a story of the section has Chinese text.
  const cards = await loadCards(blogLangFor(lang), section);
  const zhIndex = lang === "zh" && cards.some((c) => c.lang === "zh");
  const cl = zhIndex ? "zh" : contentLangFor(lang);
  const base = blogSectionIndexPath(cl, section);
  const canonical = narrowed || page === 1 ? base : `${base}?page=${page}`;
  const title = `${copy.title} — ${copy.tagline}`;

  // v1.8.4: the Tech index before its first story is an empty listing. It is
  // noindex until then (and out of sitemap.xml and llms.txt, see
  // withoutEmptySectionIndexes), and indexable again with the first story.
  const empty = section === "tech" && cards.length === 0;

  const meta = pageMetadata({
    lang,
    contentLang: cl,
    ...(zhIndex || hasZhIndex(cards) ? { locales: [...CONTENT_LANGS, "zh"] as const } : {}),
    path: blogSectionIndexPath(lang, section),
    title,
    description: copy.description,
  });
  return {
    ...meta,
    // Filter permutations are search results, not content: keeping them out of
    // the index avoids thin near-duplicates, while `follow` keeps every article
    // behind them discoverable.
    ...(narrowed || empty ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      ...meta.alternates,
      canonical,
      // <link rel="alternate" type="application/rss+xml">: each index advertises its own feed.
      types: {
        "application/rss+xml": blogSectionFeedPath(cl === "zh" ? "en" : cl, section),
        // v1.9.1: the main index has a markdown twin (/{lang}/blog.md); filtered views and later pages do not.
        // Only where the index is a page of its own: es, en, and zh once it has stories in Chinese.
        ...(!narrowed && page === 1 && cl === lang && blogSectionIndexPath(lang, section) === `/${lang}/blog` ? { "text/markdown": `/${lang}/blog.md` } : {}),
      },
    },
    openGraph: { ...meta.openGraph, url: canonical },
  };
}

export default async function BlogIndexView({ lang: l, sp, section }: { lang: Lang; sp: BlogSearchParams; section: BlogSection }) {
  const filters = parseFilters(sp, section);
  const requestedPage = parsePage(sp.page);

  const dict = await getDictionary(l);
  const x = getXLinks();
  const t = dict.blog;
  const copy = sectionCopy(dict, section);
  const basePath = blogSectionIndexPath(l, section);

  const all = await loadCards(blogLangFor(l), section);
  const filtered = applyFilters(all, filters);
  const { items, page, pages, total, hasPrev, hasNext } = paginate(filtered, requestedPage, BLOG_PAGE_SIZE);

  const cardDict = {
    featured: t.featured,
    readArticle: t.readArticle,
    readingTime: t.readingTime,
    category: t.category,
    // v1.4.1 — lets the card label a weekly edition instead of showing its id.
    edition: t.edition,
  };

  // Explicit rather than `{...t.filters}` so the bar's contract stays visible:
  // it receives the strings it renders and nothing else.
  const filtersDict: BlogFiltersDict = {
    heading: t.filters.heading,
    searchLabel: t.filters.searchLabel,
    searchAction: t.filters.searchAction,
    searchPlaceholder: t.filters.searchPlaceholder,
    moreFilters: t.filters.moreFilters,
    activeCount: t.filters.activeCount,
    companyLabel: t.filters.companyLabel,
    allCompanies: t.filters.allCompanies,
    editionLabel: t.filters.editionLabel,
    allEditions: t.filters.allEditions,
    categoryLabel: t.filters.categoryLabel,
    allCategories: t.filters.allCategories,
    fromLabel: t.filters.fromLabel,
    toLabel: t.filters.toLabel,
    sortLabel: t.filters.sortLabel,
    sortNewest: t.filters.sortNewest,
    sortOldest: t.filters.sortOldest,
    apply: t.filters.apply,
    clear: t.filters.clear,
    editionLabels: t.edition,
    categoryLabels: t.category,
  };

  // The lead-story treatment belongs to the edition front page only. A filtered
  // or reordered list is a result set, and promoting its first row would claim
  // an editorial judgement nobody made. It is additionally gated on the archive
  // being big enough for a promotion to mean anything — see the constant.
  const isFrontPage = page === 1 && !isNarrowed(filters);
  const featured = isFrontPage && all.length >= FEATURED_MIN_ARTICLES ? (items[0] ?? null) : null;
  const rest = featured ? items.slice(1) : items;

  const resultCount = t.filters.resultCount.replace("{n}", String(total));
  const hrefForPage = (n: number) => `${basePath}${filtersToQuery(filters, n > 1 ? { page: String(n) } : {})}`;

  const indexLd = blogIndexJsonLd({
    lang: l,
    title: copy.title,
    description: copy.description,
    items,
    siteUrl: getSiteUrl(),
    section,
  });

  // In the Tech index every story is the Tech edition: the chip would repeat the page title on each row.
  const hideEdition = section === "tech";
  // The masthead date: today in the editorial timezone (the page renders per request).
  const today = editorialDate();

  return (
    // v2.0.0 — Pure Glass editorial: the tabs on top, a light masthead, the
    // search pill and facet chips, the lead story on its own glass pane, the
    // rest as rows on one glass pane, and the side column (newsletter card, X
    // feed) sticky from lg up. Below lg it is one column; the floating card
    // (NewsletterNudges) covers the newsletter there.
    <main className="daily-page">
      {/* A /pt view is canonicalised to the English index, which carries the structured data.
          v1.8.9: /zh is its own canonical once a story has Chinese text (v1.8.8), so it carries it too. */}
      {contentIsFallback(l) && !(l === "zh" && all.some((c) => c.lang === "zh")) ? null : <JsonLd data={indexLd} />}

      <DailyTabs lang={l} active={section === "tech" ? "tech" : "news"} dict={dict.dailyTabs} />

      <div className="daily-grid">
        <div className="daily-main">
          {/* ── Masthead ──────────────────────────────────────────────────────
              Today's date (a live mint dot: the brand's one colour), the name
              and the one-line promise. The editorial disclosure sits under the
              list: it stays on every page without pushing the first headline down. */}
          <header data-reveal="fade" data-bubbles-keepout>
            <p className="daily-eyebrow">
              <span className="daily-live" aria-hidden="true" />
              <time dateTime={today}>{longDate(today, l)}</time>
            </p>
            <h1 className="daily-title">{copy.title}</h1>
            <p className="daily-tagline">{copy.tagline}</p>
            <ContentLangNotice
              lang={l}
              // v1.8.9: an EMPTY /zh index is still a view of /en (its canonical says so), so it shows the notice too.
              show={contentIsFallback(l) && (l !== "zh" || all.length === 0 || all.some((c) => c.lang !== "zh"))}
              text={copy.langNotice}
              hrefs={{ es: blogSectionIndexPath("es", section), en: blogSectionIndexPath("en", section) }}
              className="mt-6"
            />
          </header>

          {all.length === 0 ? (
            // Nothing has ever been published in this section (or Firestore is
            // unreachable). A first-run state, not a failed search — no filters, no "clear".
            <section className="daily-empty surface mt-10" data-reveal data-bubbles-keepout>
              <Mascot className="daily-empty-mascot" interactive={false} />
              <h2 className="daily-empty-title">{copy.emptyTitle}</h2>
              <p>{copy.empty}</p>

              <div className="daily-empty-actions">
                {section === "tech" ? (
                  <Link className="btn btn-primary" href={`/${l}/blog`}>
                    {t.tech.emptyCta}
                  </Link>
                ) : (
                  <Link className="btn btn-primary" href={`/${l}/guides`}>
                    {t.relatedGuides}
                  </Link>
                )}
                <Link className="btn btn-ghost" href={section === "tech" ? `/${l}/guides` : `/${l}/models`}>
                  {section === "tech" ? t.relatedGuides : t.relatedModels}
                </Link>
              </div>
            </section>
          ) : (
            <>
              <BlogFilters
                lang={l}
                filters={filters}
                companies={collectCompanies(all)}
                categories={collectCategories(all)}
                editions={collectEditions(all)}
                basePath={basePath}
                dict={filtersDict}
              />

              {items.length === 0 ? (
                // Articles exist, these filters just match none of them.
                <section className="daily-empty surface mt-10" data-reveal="fade">
                  <h2 className="daily-empty-title">{t.filters.noResults}</h2>
                  <p>{t.filters.noResultsHint}</p>

                  <div className="daily-empty-actions">
                    <Link className="btn btn-ghost" href={basePath}>
                      {t.filters.clear}
                    </Link>
                  </div>
                </section>
              ) : (
                <>
                  {featured ? (
                    <section aria-label={t.featured} className="mt-10 sm:mt-12" data-reveal="scale" data-bubbles-keepout>
                      <ArticleCardItem card={featured} lang={l} dict={cardDict} featured hideEdition={hideEdition} />
                    </section>
                  ) : null}

                  {rest.length > 0 ? (
                    <section aria-labelledby="blog-latest" className={featured ? "mt-12" : "mt-10 sm:mt-12"}>
                      <div className="daily-section-head">
                        <h2 id="blog-latest" className="daily-section-title">
                          {copy.latest}
                        </h2>
                        <p className="daily-count">{resultCount}</p>
                      </div>

                      <div className="daily-list surface" data-bubbles-keepout>
                        <ul data-reveal-stagger="0.06">
                          {rest.map((card) => (
                            <li key={`${card.canonicalSlug}-${card.slug}`}>
                              <ArticleCardItem card={card} lang={l} dict={cardDict} hideEdition={hideEdition} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </section>
                  ) : (
                    // Exactly one result, already shown as the lead story.
                    <p className="daily-count mt-8">{resultCount}</p>
                  )}

                  {pages > 1 ? (
                    <nav aria-label={t.pagination.label} className="daily-pager">
                      {hasPrev ? (
                        <Link href={hrefForPage(page - 1)} className="btn btn-ghost">
                          {t.pagination.newer}
                        </Link>
                      ) : null}

                      <span className="daily-pager-page">
                        {t.pagination.page.replace("{page}", String(page)).replace("{pages}", String(pages))}
                      </span>

                      {hasNext ? (
                        <Link href={hrefForPage(page + 1)} className="btn btn-primary">
                          {t.loadMore}
                        </Link>
                      ) : null}
                    </nav>
                  ) : null}
                </>
              )}
            </>
          )}

          <p className="daily-colophon">
            {t.editorialNote} <Link href={`/${l}/sources`}>{t.sourcesLink}</Link>
          </p>
        </div>

        {/* v1.8.1: the side column also carries the X feed card (desktop), under the newsletter card.
            v1.8.7: same order as the home side column — newsletter first, X below. */}
        <NewsletterDock lang={l} dict={dict.newsletterDock} formDict={dict.newsletter.bar}>
          <XFeed lang={l} handle={x.handle} profileUrl={x.url} dict={dict.hub.xFeed} />
        </NewsletterDock>
      </div>
    </main>
  );
}

/** "miércoles, 3 de diciembre" — the masthead's date, in the interface language. */
function longDate(ymd: string, lang: Lang): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}
