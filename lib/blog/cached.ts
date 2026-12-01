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
import { listPublishedCards, type BlogListItem } from "@/lib/blog/server";
import type { ArticleLang } from "@/lib/domain";

export const BLOG_LISTING_TAG = "blog-listings";
export const BLOG_LIST_REVALIDATE_SECONDS = 60 * 60;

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

/** Called after a story is published so the indexes and the home pick it up now. */
export function revalidateBlogListings(): void {
  try {
    // Expire now (not stale-while-revalidate): IndexNow sends crawlers right away.
    revalidateTag(BLOG_LISTING_TAG, { expire: 0 });
  } catch {
    // Outside a request scope (tests, scripts) there is nothing to revalidate.
  }
}
