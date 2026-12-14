// app/sitemap.ts
//
// sitemap.xml for every locale, built from the shared content index
// (lib/seo/registry.ts) so it always agrees with llms.txt.
//
//   - <lastmod> is the real date of the content (hand-written copy: the
//     editorial date in lib/seo/dates.ts; model pages: the registry's
//     `verifiedAt`; AI Daily: the article's update/publication time; weekly
//     editions: when they were sent; benchmarks: the snapshot's `asOf`). Never
//     "now": a sitemap that claims everything changed today trains crawlers to
//     ignore <lastmod>.
//   - Every URL lists its alternates: `es`, `en`, `pt-BR` + `pt` and `x-default`
//     (hreflang). AI Daily and the weekly summary are written in Spanish and
//     English only: their /pt views are canonicalised to the English original, so
//     they are NOT listed and their alternates name es/en only.
//   - AI Daily gains an article every day, so the sitemap revalidates; the
//     database-backed parts degrade to "none yet" without Firestore.

import type { MetadataRoute } from "next";

import { loadArticles, loadBenchmarksAsOf, loadEditions } from "@/lib/seo/dynamic";
import { loadCommunityCards } from "@/lib/mcps/cached";
import { articleUrl, editionUrl, latestUpdated } from "@/lib/seo/dynamicUrls";
import { newest, toDate } from "@/lib/seo/dates";
import { communityMcpUrls, staticSeoUrls, withoutEmptySectionIndexes, zhBlogIndexUrls, type SeoUrl } from "@/lib/seo/registry";
import { CONTENT_LANGS, isContentLang, sectionOfEdition } from "@/lib/domain";
import { HREFLANG, LOCALES, X_DEFAULT_LOCALE, absUrl, swapLocale, type Locale } from "@/lib/seo/site";

/**
 * Re-generated every thirty minutes so articles published after a deploy reach
 * crawlers without a rebuild. The static entries are recomputed identically.
 */
export const revalidate = 1800;

/** Path of the same page in `lang`: its own `alternates` entry, else the locale swapped. */
function pathIn(u: SeoUrl, lang: Locale): string {
  return u.alternates?.[lang] ?? swapLocale(u.path, lang);
}

function toEntry(u: SeoUrl, fallbackDate: Date): MetadataRoute.Sitemap[number] {
  // Editorial content exists in the content languages only (see the header).
  const locales: readonly Locale[] = u.locales ?? (u.section === "ai-daily" ? CONTENT_LANGS : LOCALES);
  const languages: Record<string, string> = {};
  for (const l of locales) for (const tag of HREFLANG[l]) languages[tag] = absUrl(pathIn(u, l));
  languages["x-default"] = absUrl(pathIn(u, X_DEFAULT_LOCALE));

  return {
    url: absUrl(u.path),
    lastModified: toDate(u.updated, fallbackDate),
    changeFrequency: u.changeFrequency,
    priority: u.priority,
    alternates: { languages },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only used if a date is somehow unparseable; never the source of a real value.
  const fallbackDate = new Date(0);

  const [articlesByLang, editions, benchmarksAsOf, communityMcps] = await Promise.all([
    // v1.8.8: zh lists the stories that have their own Chinese text (the others
    // are views of the English original and stay out, as under /pt).
    Promise.all(
      LOCALES.map(async (l) => [l, isContentLang(l) ? await loadArticles(l) : l === "zh" ? (await loadArticles("zh")).filter((a) => a.lang === "zh") : []] as const)
    ),
    loadEditions(),
    loadBenchmarksAsOf(),
    // v2.1.1: the directory's own cached listing (1 query an hour, shared with /mcps); [] without Firestore.
    loadCommunityCards(),
  ]);

  const entries: MetadataRoute.Sitemap = [];

  for (const [lang, articles] of articlesByLang) {
    const articleUrls = articles.map(articleUrl);
    const editionUrls = isContentLang(lang) ? editions.map((e) => editionUrl(e, lang)) : [];
    const newestArticle = latestUpdated(articleUrls);
    const newestEdition = latestUpdated(editionUrls);
    // v1.8.3: each index is dated by its own section's newest story.
    const newestAi = latestUpdated(articles.filter((a) => sectionOfEdition(a.edition) === "ai").map(articleUrl));
    const newestTech = latestUpdated(articles.filter((a) => sectionOfEdition(a.edition) === "tech").map(articleUrl));

    // v1.8.4: an index with no stories yet (the Tech one) stays out until its first story.
    // v1.8.8: the es/en indexes name the zh one once it exists (reciprocal hreflang).
    const withZh = (section: "ai" | "tech") => articles.some((a) => a.alternateSlugs.zh && sectionOfEdition(a.edition) === section);
    const zhLocales = { locales: [...CONTENT_LANGS, "zh"] as const };
    const base = lang === "zh" ? [...staticSeoUrls(lang), ...zhBlogIndexUrls(articles)] : withoutEmptySectionIndexes(staticSeoUrls(lang), lang, articles);
    const urls = base.map((u): SeoUrl => {
      if (isContentLang(lang) && u.path === `/${lang}/blog` && withZh("ai")) u = { ...u, ...zhLocales };
      if (isContentLang(lang) && u.path === `/${lang}/blog/tech` && withZh("tech")) u = { ...u, ...zhLocales };
      // Pages whose content is driven by data take the data's date.
      if (u.path === `/${lang}`) return { ...u, updated: newest(u.updated, newestArticle) ?? u.updated };
      if (u.path === `/${lang}/blog`) return { ...u, updated: newest(u.updated, newestAi) ?? u.updated };
      if (u.path === `/${lang}/blog/tech`) return { ...u, updated: newest(u.updated, newestTech) ?? u.updated };
      if (u.path === `/${lang}/blog/weekly`) return { ...u, updated: newest(u.updated, newestEdition) ?? u.updated };
      if (u.path === `/${lang}/benchmarks` && benchmarksAsOf) return { ...u, updated: benchmarksAsOf };
      return u;
    });

    for (const u of [...urls, ...communityMcpUrls(lang, communityMcps), ...articleUrls, ...editionUrls]) entries.push(toEntry(u, fallbackDate));
  }

  return entries;
}
