// app/[lang]/blog/[slug]/page.tsx
//
// v1.4.0 — one AI Daily article.
// v1.4.1 — edition chip, coverage window, and an up-front backdating notice.
//
// The content is produced daily by a routine, so no story is prerendered at
// build time: each is rendered on its first request and then cached by
// `revalidate` (ISR). v1.9.1 hotfix: that needs a generateStaticParams, even an
// empty one — without it the route rendered on EVERY request (`private,
// no-store`), two Firestore reads per view (metadata + page). Firestore is
// treated as optional — an outage or a missing service account yields a 404,
// never a 500, and never a half-rendered article.
//
// Nothing on this page renders HTML from stored content. The body goes through
// <ArticleBody>, which maps typed blocks to real elements.

import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import NewsletterDock from "@/components/newsletter/NewsletterDock";
import type { Metadata } from "next";

import { getDictionary, hasLocale } from "../../dictionaries";
import ArticleBody from "@/components/blog/ArticleBody";
import SourceList from "@/components/blog/SourceList";
import { editorialDate, formatEditorialDate } from "@/lib/blog/dates";
import { blogArticlePath, blogBreadcrumbNode, blogSectionIndexPath, newsArticleNode } from "@/lib/blog/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { editorialNode, graph, webPageNode } from "@/lib/seo/jsonld";
import { getArticleBySlug } from "@/lib/blog/server";
import type { PublicArticle } from "@/lib/blog/types";
import { getModelPage } from "@/lib/seo/content/models";
import { absUrl, getSiteUrl } from "@/lib/seo/site";
import { pageMetadata } from "@/lib/seo/metadata";
import { markdownPathOf } from "@/lib/seo/registry";
import { CONTENT_LANGS, LANG_TAG, PUNCT, blogLangFor, sectionOfEdition, toLang, type ArticleLang } from "@/lib/domain";
import ContentLangNotice from "@/components/blog/ContentLangNotice";
import BackLink from "@/components/blog/BackLink";

export const revalidate = 300;

/** No story at build time; every one is rendered on demand and then cached (see the header). */
export function generateStaticParams(): Array<{ slug: string }> {
  return [];
}

/**
 * Firestore is never allowed to break the route: a failure reads as "no article".
 * Wrapped in React's cache() so generateMetadata and the page share one read.
 */
const loadArticle = cache(async (lang: ArticleLang, slug: string): Promise<PublicArticle | null> => {
  try {
    return await getArticleBySlug(lang, slug);
  } catch {
    return null;
  }
});

/** ISO instant → the calendar day it was in the editorial timezone. */
function toDisplayDate(iso: string | null, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return editorialDate(d);
}

// Deep links are only offered for model families Promptea actually has a page
// for. `getModelPage` is the gate, so a renamed or removed slug silently drops
// the link instead of producing a 404.
const MODEL_MATCHERS: ReadonlyArray<{ slug: string; label: string; keywords: string[] }> = [
  { slug: "gpt", label: "GPT", keywords: ["gpt", "chatgpt", "openai"] },
  { slug: "claude", label: "Claude", keywords: ["claude", "anthropic"] },
  { slug: "gemini", label: "Gemini", keywords: ["gemini", "deepmind", "google"] },
  { slug: "grok", label: "Grok", keywords: ["grok", "xai", "x.ai"] },
  { slug: "kimi", label: "Kimi", keywords: ["kimi", "moonshot"] },
  { slug: "deepseek", label: "DeepSeek", keywords: ["deepseek"] },
  { slug: "perplexity", label: "Perplexity", keywords: ["perplexity"] },
  { slug: "qwen", label: "Qwen", keywords: ["qwen", "alibaba"] },
  { slug: "glm", label: "GLM", keywords: ["glm-", "zhipu", "z.ai"] },
  { slug: "minimax", label: "MiniMax", keywords: ["minimax"] },
  { slug: "doubao", label: "Doubao", keywords: ["doubao", "volcengine"] },
];

function relatedModelLinks(article: PublicArticle): Array<{ slug: string; label: string }> {
  const haystack = [...article.models, ...article.companies].map((v) => v.toLowerCase());
  if (haystack.length === 0) return [];

  const out: Array<{ slug: string; label: string }> = [];
  for (const matcher of MODEL_MATCHERS) {
    if (out.length >= 2) break;
    if (!getModelPage(matcher.slug)) continue;
    const hit = haystack.some((value) => matcher.keywords.some((k) => value.includes(k)));
    if (hit) out.push({ slug: matcher.slug, label: matcher.label });
  }
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const l = toLang(lang);

  // The article's language: es/en have their own; /pt shows the English one;
  // v1.8.8: /zh shows the story's Chinese text, or the English one if it has none.
  const article = await loadArticle(blogLangFor(l), slug);
  if (!article) return {};
  const cl = article.lang;
  const zhSlug = article.alternateSlugs.zh;

  return pageMetadata({
    lang: l,
    contentLang: cl,
    // A story with Chinese text exists in three languages: hreflang lists zh too.
    ...(zhSlug ? { locales: [...CONTENT_LANGS, "zh"] as const } : {}),
    path: `/${l}/blog/${article.slug}`,
    alternatePaths: {
      es: `/es/blog/${article.alternateSlugs.es}`,
      en: `/en/blog/${article.alternateSlugs.en}`,
      ...(zhSlug ? { zh: `/zh/blog/${zhSlug}` } : {}),
    },
    title: article.seoTitle,
    description: article.metaDescription,
    type: "article",
    publishedTime: article.publishedAt ?? article.eventDate,
    modifiedTime: article.updatedAt ?? article.publishedAt ?? article.eventDate,
    authors: [article.author],
    markdownPath: markdownPathOf(`/${cl}/blog/${article.slug}`),
    // Without an explicit image the article's own generated cover
    // (opengraph-image.tsx next to this page) is used.
    ...(article.image ? { images: [{ url: article.image.url }] } : {}),
  });
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const l = toLang(lang);

  const article = await loadArticle(blogLangFor(l), slug);
  if (!article) notFound();
  const cl = article.lang;

  const dict = await getDictionary(l);
  const t = dict.blog;

  const publishedDay = toDisplayDate(article.publishedAt, article.eventDate);
  const correctedDay = article.correction
    ? toDisplayDate(article.correction.correctedAt ?? article.updatedAt, article.eventDate)
    : null;

  const categoryLabel = t.category[article.category] ?? article.category;
  const importanceLabel = t.importance[article.importance] ?? article.importance;
  const reading = t.readingTime.replace("{n}", String(article.readingMinutes));
  const modelLinks = relatedModelLinks(article);

  // "daily" is the default cadence and carries no chip. The weekly editions do,
  // because a recap or a look-ahead must never be read as same-day news.
  const editionLabel =
    article.edition === "daily" ? null : (t.edition[article.edition] ?? article.edition);

  const coveredRange =
    article.coveredFrom && article.coveredTo
      ? t.coveredRange
          .replace("{from}", formatEditorialDate(article.coveredFrom, l))
          .replace("{to}", formatEditorialDate(article.coveredTo, l))
      : null;

  // Structured data describes the canonical page: the original-language article.
  const articleUrl = absUrl(blogArticlePath(cl, article.slug));
  const newsLd = newsArticleNode(article, {
    url: articleUrl,
    siteUrl: getSiteUrl(),
    // The generated cover from opengraph-image.tsx — an original Promptea
    // illustration, so structured data never points at third-party imagery.
    imageUrl: `${articleUrl}/opengraph-image`,
  });
  // v1.8.3: a Tech story belongs to the Tech section — its breadcrumb and its
  // "back" link lead to /blog/tech, not to the AI index.
  const section = sectionOfEdition(article.edition);
  const breadcrumbLd = blogBreadcrumbNode({
    lang: cl,
    title: article.title,
    slug: article.slug,
    siteUrl: getSiteUrl(),
    section,
  });

  return (
    <main className="daily-page">
      {/* JSON-LD: one graph (WebPage + NewsArticle + BreadcrumbList). It describes only
          content that is actually rendered below. */}
      <JsonLd
        data={graph(
          webPageNode({
            lang: cl,
            url: articleUrl,
            name: article.title,
            description: article.metaDescription,
            datePublished: article.publishedAt ?? article.eventDate,
            dateModified: article.updatedAt ?? article.publishedAt ?? article.eventDate,
            hasBreadcrumb: true,
            markdownUrl: absUrl(`${blogArticlePath(cl, article.slug)}.md`),
          }),
          newsLd,
          editorialNode(getSiteUrl()),
          breadcrumbLd,
        )}
      />

      {/* v2.0.0 — Pure Glass: the reading column (header on the page, the body
          on a near-opaque "paper" pane, sources as a numbered glass list) and the
          newsletter card sticky in the side column from lg up. */}
      <div className="daily-grid">
        <div className="daily-main daily-main--narrow">
          <BackLink href={blogSectionIndexPath(l, section)} label={section === "tech" ? t.tech.backToTech : t.backToBlog} />

          <ContentLangNotice
            lang={l}
            show={cl !== l}
            text={t.langNotice}
            hrefs={{ es: blogArticlePath("es", article.alternateSlugs.es), en: blogArticlePath("en", article.alternateSlugs.en) }}
            className="mt-6"
          />

          {/* The article is in its own language whatever the interface language is. */}
          <article lang={LANG_TAG[cl]}>
            <header className="daily-article-head" data-reveal="fade" data-bubbles-keepout>
              <div className="daily-row-chips">
                {editionLabel ? <span className="badge badge-info">{editionLabel}</span> : null}
                <span className="badge badge-neutral">{categoryLabel}</span>
                <span className="badge badge-accent">{importanceLabel}</span>
              </div>

              <h1 className="daily-article-title">{article.title}</h1>

              <p className="daily-article-deck">{article.deck}</p>

              <div className="daily-byline">
                <span className="daily-byline-author">
                  <span className="daily-byline-mark" aria-hidden="true">
                    <span />
                  </span>
                  {article.author}
                </span>
                <span aria-hidden="true" className="daily-byline-sep">·</span>
                <time dateTime={article.publishedAt ?? article.eventDate} className="tabular-nums">
                  {t.publishedOn.replace("{date}", formatEditorialDate(publishedDay, l))}
                </time>
                <span aria-hidden="true" className="daily-byline-sep">·</span>
                <span>{reading}</span>

                {article.eventDate !== publishedDay ? (
                  <>
                    <span aria-hidden="true" className="daily-byline-sep">·</span>
                    <time dateTime={article.eventDate} className="tabular-nums">
                      {t.eventDate.replace("{date}", formatEditorialDate(article.eventDate, l))}
                    </time>
                  </>
                ) : null}

                {correctedDay ? (
                  <>
                    <span aria-hidden="true" className="daily-byline-sep">·</span>
                    <time dateTime={article.correction?.correctedAt ?? article.updatedAt ?? correctedDay} className="tabular-nums">
                      {t.updatedOn.replace("{date}", formatEditorialDate(correctedDay, l))}
                    </time>
                  </>
                ) : null}
              </div>

              {/* Weekly editions state the window they cover, so the reader knows
                  exactly how much time the story accounts for. */}
              {coveredRange ? <p className="daily-covered">{coveredRange}</p> : null}
            </header>

            {/* A backdated story says so above the fold: event day, publication day
                and the stated reason. It must never pass as same-day news. */}
            {article.backdateReason ? (
              <aside role="note" className="daily-note">
                <div className="daily-note-title">
                  {t.backdateNotice
                    .replace("{event}", formatEditorialDate(article.eventDate, l))
                    .replace("{published}", formatEditorialDate(publishedDay, l))}
                </div>
                <p>{article.backdateReason}</p>
              </aside>
            ) : null}

            {/* A correction is always visible. History is never rewritten silently. */}
            {article.correction ? (
              <aside role="note" className="daily-note daily-note--warning">
                <div className="daily-note-title">{t.correctionNotice}</div>
                <p>{article.correction.note}</p>
              </aside>
            ) : null}

            {/* The paper: body, why it matters, key takeaways, digest. Near-opaque, no bubbles behind. */}
            <div className="daily-paper surface" data-reveal data-bubbles-keepout>
              <ArticleBody blocks={article.body} />

              {article.whyItMatters.length > 0 ? (
                <section aria-labelledby="why-it-matters" className="daily-paper-section">
                  <h2 id="why-it-matters" className="daily-label">
                    {t.whyItMatters}
                  </h2>
                  <ul className="daily-points">
                    {article.whyItMatters.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {article.keyTakeaways.length > 0 ? (
                <section aria-labelledby="key-takeaways" className="daily-paper-section">
                  <h2 id="key-takeaways" className="daily-label">
                    {t.keyTakeaways}
                  </h2>
                  <ul className="daily-points">
                    {article.keyTakeaways.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {article.digestItems.length > 0 ? (
                <section aria-labelledby="digest-items" className="daily-paper-section">
                  <h2 id="digest-items" className="daily-label">
                    {t.digestItems}
                  </h2>
                  <ul className="daily-points daily-digest">
                    {article.digestItems.map((item, i) => (
                      <li key={i}>
                        {/* v1.8.9: the Chinese title the routine writes (titleZh) was stored but never shown. */}
                        <span>{cl === "es" ? item.titleEs : cl === "zh" ? (item.titleZh ?? item.titleEn) : item.titleEn}</span>
                        <time dateTime={item.eventDate}>{formatEditorialDate(item.eventDate, l)}</time>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            {/* Thin sourcing is disclosed in the article, not hidden in the payload. */}
            {article.singleSourceJustification ? (
              <aside role="note" className="daily-note daily-note--warning">
                <div className="daily-note-title">{t.singleSourceNotice}</div>
                <p>{article.singleSourceJustification}</p>
              </aside>
            ) : null}

            <SourceList sources={article.sources} lang={l} dict={{ sources: t.sources, primarySource: t.primarySource }}>
              {/* v1.8.3: how sources are chosen and verified, one click from every article. In the
                  interface language (it is chrome, not part of the article). */}
              <Link href={`/${l}/sources`} className="daily-inline-link" lang={LANG_TAG[l]}>
                {t.sourcesLink}
              </Link>
            </SourceList>
            {article.sources.length === 0 ? (
              <p className="mt-6 text-xs" lang={LANG_TAG[l]}>
                <Link href={`/${l}/sources`} className="daily-inline-link">
                  {t.sourcesLink}
                </Link>
              </p>
            ) : null}

            {article.tags.length > 0 || article.companies.length > 0 || article.models.length > 0 ? (
              <section aria-label={t.tags} className="daily-tags">
                {[
                  { label: t.tags, values: article.tags },
                  { label: t.companies, values: article.companies },
                  { label: t.mentionedModels, values: article.models },
                ]
                  .filter((group) => group.values.length > 0)
                  .map((group) => (
                    <div key={group.label} className="daily-tag-row">
                      <span>
                        {group.label}
                        {PUNCT[l].colon.trimEnd()}
                      </span>
                      <ul>
                        {group.values.map((value) => (
                          <li key={value} className="badge badge-neutral">
                            {value}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </section>
            ) : null}
          </article>

          <section aria-labelledby="blog-related" className="daily-related surface" data-reveal>
            <h2 id="blog-related" className="daily-related-title">
              {t.relatedTitle}
            </h2>
            <div className="daily-related-links">
              <Link className="btn btn-ghost" href={`/${l}/guides`}>
                {t.relatedGuides}
              </Link>
              <Link className="btn btn-ghost" href={`/${l}/models`}>
                {t.relatedModels}
              </Link>
              {modelLinks.map((m) => (
                <Link key={m.slug} className="btn btn-ghost" href={`/${l}/models/${m.slug}`}>
                  {t.promptsFor.replace("{model}", m.label)}
                </Link>
              ))}
            </div>
          </section>
        </div>

        <NewsletterDock lang={l} dict={dict.newsletterDock} formDict={dict.newsletter.bar} />
      </div>
    </main>
  );
}
