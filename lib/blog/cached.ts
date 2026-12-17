// lib/blog/cached.ts
//
// v1.9.1 hotfix — the AI Daily listings, through the Next data cache.
//
// Why this exists: /[lang]/blog and /[lang]/blog/tech read `searchParams`
// (filters, ?page=N), so they render on every request — `revalidate` does not
// apply to them. Each render used to read every published story from Firestore
// in full (~158 documents × ~22 KB), and crawlers walk the filter and page
// URLs. In November 2026 that one query was 75% of the project's Firestore
// reads and egress, and the whole Google Cloud bill.
//
// The rows are now read with a field mask (listPublishedCards) and kept in the
// data cache, which is shared by every function instance and every route that
// lists stories (both indexes, the home page). A new story shows up when the
// publish route calls revalidateBlogListings(), and at the latest after
// BLOG_LIST_REVALIDATE_SECONDS.

import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { FILTER_WINDOW } from "@/lib/blog/filters";
import { listAllPublishedArticles, listArticleListings, listPublishedCards, type BlogListItem } from "@/lib/blog/server";
import type { ArticleListing, PublicArticle } from "@/lib/blog/types";
import type { ArticleLang } from "@/lib/domain";

export const BLOG_LISTING_TAG = "blog-listings";
// v2.1.2: a day, not an hour. Publishing expires the tag at once, so the timer is
// only a safety net; an hourly one re-read every story 24 times a day per list
// (194 stories in December 2026, more every day) for rows that had not changed.
export const BLOG_LIST_REVALIDATE_SECONDS = 24 * 60 * 60;

const cachedCards = unstable_cache(
  // Throws on a Firestore failure, so a failure is never cached.
  (lang: ArticleLang) => listPublishedCards(lang, FILTER_WINDOW),
  ["blog-list-items-v1"],
  { revalidate: BLOG_LIST_REVALIDATE_SECONDS, tags: [BLOG_LISTING_TAG] }
);

/** Newest-first list rows of one content language (up to FILTER_WINDOW). */
export function loadPublishedCards(lang: ArticleLang): Promise<BlogListItem[]> {
  return cachedCards(lang);
}

/** How many stories the machine-readable listing holds (sitemap, llms.txt, markdown index). */
export const ARTICLE_LISTING_MAX = 500;

/**
 * v2.1.2: the listing behind sitemap.xml, llms.txt, llms-full.txt and the
 * markdown index. It used to be memoised per function instance only, so every
 * cold start and every build worker read all the stories again: days with many
 * deploys went over Firestore's 50,000 free reads. Without the long texts it
 * stays well under the data cache's 2 MB per entry.
 */
const cachedListing = unstable_cache(
  (lang: ArticleLang): Promise<ArticleListing[]> => listArticleListings(lang, ARTICLE_LISTING_MAX),
  ["blog-article-listing-v1"],
  { revalidate: BLOG_LIST_REVALIDATE_SECONDS, tags: [BLOG_LISTING_TAG] }
);

/** Newest-first listing of one content language. Throws on a Firestore failure. */
export function loadArticleListing(lang: ArticleLang): Promise<ArticleListing[]> {
  return cachedListing(lang);
}

/** Whole stories kept for llms-full.txt, which prints at most LLMS_FULL_MAX_ARTICLES (7). */
export const RECENT_ARTICLES_MAX = 20;

const cachedRecent = unstable_cache(
  (lang: ArticleLang): Promise<PublicArticle[]> => listAllPublishedArticles(lang, RECENT_ARTICLES_MAX),
  ["blog-recent-articles-v1"],
  { revalidate: BLOG_LIST_REVALIDATE_SECONDS, tags: [BLOG_LISTING_TAG] }
);

/** The newest stories with their full text. Throws on a Firestore failure. */
export function loadRecentArticles(lang: ArticleLang): Promise<PublicArticle[]> {
  return cachedRecent(lang);
}

/** Called after a story is published so the indexes and the home pick it up now. */
export function revalidateBlogListings(): void {
  try {
    // Expire now (not stale-while-revalidate): IndexNow sends crawlers right away.
    revalidateTag(BLOG_LISTING_TAG, { expire: 0 });
  } catch {
    // Outside a request scope (tests, scripts) there is nothing to revalidate.
  }
}
