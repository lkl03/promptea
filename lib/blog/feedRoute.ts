// lib/blog/feedRoute.ts
//
// v1.8.3 — the request handler behind both feed routes
// (app/[lang]/blog/feed.xml and app/[lang]/blog/tech/feed.xml). Server-only: it
// reads the article store. The document itself is built by lib/blog/feed.ts.
//
// Routing note: proxy.ts skips any pathname containing a dot, so
// /en/blog/feed.xml is never locale-redirected and needs no extra matcher.

//
// v2.0.0 (pre-release cost review): the finished XML is kept in the data cache
// for an hour per language and section. These handlers run on every request
// (a route handler with a dynamic segment is not prerendered, so its
// `revalidate` export does nothing, and any query string walks past the CDN),
// and each run read FEED_READ_WINDOW full stories from Firestore: an
// unauthenticated loop could read 150 documents per hit. Now it is one read an
// hour per feed, whatever the traffic; publishing a story expires it at once
// (same tag as the listings, lib/blog/cached.ts).

import "server-only";

import { unstable_cache } from "next/cache";
import { BLOG_LIST_REVALIDATE_SECONDS, BLOG_LISTING_TAG } from "@/lib/blog/cached";

import { contentLangFor, isContentLang, isLang, type BlogSection, type ContentLang } from "@/lib/domain";
import { FEED_READ_WINDOW, buildFeedXml } from "@/lib/blog/feed";
import { blogSectionFeedPath } from "@/lib/blog/jsonld";
import { listAllPublishedArticles } from "@/lib/blog/server";
import type { PublicArticle } from "@/lib/blog/types";
import { getSiteUrl } from "@/lib/seo/site";

/** Throws on a Firestore failure, so a failure is never cached. Only the small XML string is stored. */
const cachedFeedXml = unstable_cache(
  async (lang: ContentLang, section: BlogSection, siteUrl: string) => {
    const articles = await listAllPublishedArticles(lang, FEED_READ_WINDOW);
    return buildFeedXml({ lang, section, articles, siteUrl, now: new Date() });
  },
  ["blog-feed-xml-v1"],
  { revalidate: BLOG_LIST_REVALIDATE_SECONDS, tags: [BLOG_LISTING_TAG] }
);

export async function feedResponse(lang: string, section: BlogSection): Promise<Response> {
  if (!isLang(lang)) return new Response("Not found", { status: 404 });

  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  // AI Daily is written in Spanish and English: a locale without an edition of
  // its own (pt) has no feed of its own either — it points at the English one.
  if (!isContentLang(lang)) {
    return Response.redirect(`${siteUrl}${blogSectionFeedPath(contentLangFor(lang), section)}`, 308);
  }

  // Firestore is optional infrastructure from this route's point of view: an
  // empty, valid feed when it is down (and that answer is not cached).
  let xml: string;
  try {
    xml = await cachedFeedXml(lang, section, siteUrl);
  } catch {
    xml = buildFeedXml({ lang, section, articles: [] as PublicArticle[], siteUrl, now: new Date() });
  }

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
