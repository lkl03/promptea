// lib/blog/server.ts
//
// v1.4.0 — server-only Firestore access for AI Daily.
//
// Mirrors the module shape already used by lib/telemetry/server.ts: a private
// collection constant, one exported async function per operation, fully typed
// inputs, no Firestore calls inlined into route handlers.
//
// Two invariants this module owns:
//   * Idempotency. The document id is derived from the editorial date, so a
//     retried routine run addresses the same document. Creation happens inside
//     a transaction that refuses to overwrite an already-published article.
//   * Public visibility. Every read path filters to published/corrected. A
//     draft or archived article is never returned to a page, the sitemap or
//     the feed.

import "server-only";

import { FieldValue, Timestamp } from "firebase-admin/firestore";
import type { Query } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { blogDevFixture, blogDevFixtureEnabled } from "@/lib/blog/dev-fixture";
import {
  ARTICLE_LANGS,
  BLOG_AUTHOR,
  PUBLIC_BLOG_STATUSES,
  isPubliclyVisible,
} from "@/lib/domain";
import type { ArticleLang, BlogEdition } from "@/lib/domain";
import { editionDocId, editorialDate, morningEditionDay } from "@/lib/blog/dates";
import { readingMinutes } from "@/lib/blog/render";
import type {
  ArticleCard,
  ArticleListing,
  BlogPost,
  PublicArticle,
  PublishPayload,
} from "@/lib/blog/types";

const COLLECTION = "blog_posts";
const RUNS_COLLECTION = "blog_runs";

/** How the routine's editorial method is disclosed on every article. */
const EDITORIAL_METHOD = "ai-assisted-research-with-source-verification";

// ---------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------

function tsToIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  // A serverTimestamp that has not yet resolved reads back as null.
  return null;
}

function normalizePost(id: string, raw: Record<string, unknown>): BlogPost | null {
  const locales = raw.locales as BlogPost["locales"] | undefined;
  if (!locales?.en || !locales?.es) return null;

  return {
    id,
    canonicalSlug: String(raw.canonicalSlug ?? ""),
    status: raw.status as BlogPost["status"],
    // Documents written before v1.4.1 have no edition; they are all daily.
    edition: (raw.edition as BlogPost["edition"]) ?? "daily",
    eventDate: String(raw.eventDate ?? ""),
    coveredFrom: (raw.coveredFrom as string | null) ?? null,
    coveredTo: (raw.coveredTo as string | null) ?? null,
    backdateReason: (raw.backdateReason as string | null) ?? null,
    publishedAt: tsToIso(raw.publishedAt),
    updatedAt: tsToIso(raw.updatedAt),
    importance: raw.importance as BlogPost["importance"],
    category: raw.category as BlogPost["category"],
    tags: (raw.tags as string[]) ?? [],
    companies: (raw.companies as string[]) ?? [],
    models: (raw.models as string[]) ?? [],
    author: String(raw.author ?? BLOG_AUTHOR),
    editorialMethod: String(raw.editorialMethod ?? EDITORIAL_METHOD),
    locales,
    sources: (raw.sources as BlogPost["sources"]) ?? [],
    image: (raw.image as BlogPost["image"]) ?? null,
    digestItems: (raw.digestItems as BlogPost["digestItems"]) ?? [],
    singleSourceJustification: (raw.singleSourceJustification as string | null) ?? null,
    correction: (raw.correction as BlogPost["correction"]) ?? null,
    readingMinutes: 0,
  };
}

/** Project a stored post into the public, locale-specific shape a page renders. */
export function toPublicArticle(post: BlogPost, lang: ArticleLang): PublicArticle | null {
  if (!isPubliclyVisible(post.status)) return null;
  const content = post.locales[lang];
  if (!content) return null;

  return {
    canonicalSlug: post.canonicalSlug,
    slug: content.slug,
    lang,
    status: post.status as "published" | "corrected",
    title: content.title,
    deck: content.deck,
    summary: content.summary,
    body: content.body,
    whyItMatters: content.whyItMatters,
    keyTakeaways: content.keyTakeaways,
    seoTitle: content.seoTitle,
    metaDescription: content.metaDescription,
    edition: post.edition,
    eventDate: post.eventDate,
    coveredFrom: post.coveredFrom,
    coveredTo: post.coveredTo,
    backdateReason: post.backdateReason,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    category: post.category,
    importance: post.importance,
    tags: post.tags,
    companies: post.companies,
    models: post.models,
    author: post.author,
    sources: post.sources,
    image: post.image,
    digestItems: post.digestItems,
    singleSourceJustification: post.singleSourceJustification,
    correction: post.correction
      ? {
          // Corrections carry es/en notes; the Chinese page shows the English one.
          note: lang === "es" ? post.correction.noteEs : post.correction.noteEn,
          correctedAt: post.correction.correctedAt,
        }
      : null,
    readingMinutes: readingMinutes(content.body),
    alternateSlugs: {
      en: post.locales.en.slug,
      es: post.locales.es.slug,
      ...(post.locales.zh ? { zh: post.locales.zh.slug } : {}),
    },
  };
}

/**
 * v1.8.8 — the projection a reader of `lang` gets: the story's own text in that
 * language, or, for zh, the English text when the story has no Chinese version
 * (everything published before the routines started writing zh).
 */
export function toPublicArticleFor(post: BlogPost, lang: ArticleLang): PublicArticle | null {
  return toPublicArticle(post, lang) ?? (lang === "zh" ? toPublicArticle(post, "en") : null);
}

function toCard(article: PublicArticle): ArticleCard {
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
    hasZh: Boolean(article.alternateSlugs.zh),
  };
}

/** Every slug this post occupies, so collisions are one query instead of three. */
function slugIndexFor(payload: Pick<PublishPayload, "canonicalSlug" | "locales">): string[] {
  return Array.from(
    new Set([
      payload.canonicalSlug,
      payload.locales.en.slug,
      payload.locales.es.slug,
      ...(payload.locales.zh ? [payload.locales.zh.slug] : []),
    ])
  );
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

const publicStatuses = [...PUBLIC_BLOG_STATUSES];

/**
 * Newest-first page of published articles for one locale.
 * `cursorPublishedAt` is the ISO publishedAt of the last item on the previous
 * page — keyset pagination, so it stays correct as new articles are added.
 */
export async function listPublishedArticles(opts: {
  lang: ArticleLang;
  limit: number;
  cursorPublishedAt?: string | null;
}): Promise<{ cards: ArticleCard[]; nextCursor: string | null }> {
  // Development only (never in production builds): lib/blog/dev-fixture.ts.
  if (blogDevFixtureEnabled()) return { cards: blogDevFixture(opts.lang).slice(0, opts.limit).map(toCard), nextCursor: null };
  const db = getAdminFirestore();

  let query: Query = db
    .collection(COLLECTION)
    .where("status", "in", publicStatuses)
    .orderBy("publishedAt", "desc");

  if (opts.cursorPublishedAt) {
    const cursor = new Date(opts.cursorPublishedAt);
    if (!Number.isNaN(cursor.getTime())) {
      query = query.startAfter(Timestamp.fromDate(cursor));
    }
  }

  // Fetch one extra to know whether another page exists without a count query.
  const snap = await query.limit(opts.limit + 1).get();

  const cards: ArticleCard[] = [];
  for (const doc of snap.docs.slice(0, opts.limit)) {
    const post = normalizePost(doc.id, doc.data());
    if (!post) continue;
    const article = toPublicArticleFor(post, opts.lang);
    if (article) cards.push(toCard(article));
  }

  const hasMore = snap.docs.length > opts.limit;
  const last = cards[cards.length - 1];
  return {
    cards,
    nextCursor: hasMore && last?.publishedAt ? last.publishedAt : null,
  };
}

/**
 * Resolve one article by its locale slug.
 *
 * Uses the denormalized `slugIndex` array so a single-field index serves the
 * lookup, then filters in memory — the result set is at most one document.
 * Returns null for drafts and archived posts so they 404 publicly.
 */
export async function getArticleBySlug(lang: ArticleLang, slug: string): Promise<PublicArticle | null> {
  if (blogDevFixtureEnabled()) return blogDevFixture(lang).find((a) => a.slug === slug) ?? null;
  const db = getAdminFirestore();

  const snap = await db
    .collection(COLLECTION)
    .where("slugIndex", "array-contains", slug)
    .limit(5)
    .get();

  for (const doc of snap.docs) {
    const post = normalizePost(doc.id, doc.data());
    if (!post) continue;
    // The slug must be THIS locale's slug — not the other locale's, and not
    // only the canonical one, so each locale has exactly one valid URL.
    // v1.8.8: under /zh a story without Chinese text is read by its English
    // slug, in English (the page says so and canonicalizes to /en).
    let article = post.locales[lang]?.slug === slug ? toPublicArticle(post, lang) : null;
    // /zh/blog/<english-slug>: the Chinese text when the story has one (the page
    // canonicalizes to its zh slug), else the English text.
    if (!article && lang === "zh" && post.locales.en.slug === slug) article = toPublicArticleFor(post, "zh");
    if (article) return article;
  }

  return null;
}

/** Every published article, for the sitemap and the RSS feed. */
export async function listAllPublishedArticles(lang: ArticleLang, max = 500): Promise<PublicArticle[]> {
  if (blogDevFixtureEnabled()) return blogDevFixture(lang).slice(0, max);
  const db = getAdminFirestore();

  const snap = await db
    .collection(COLLECTION)
    .where("status", "in", publicStatuses)
    .orderBy("publishedAt", "desc")
    .limit(max)
    .get();

  const out: PublicArticle[] = [];
  for (const doc of snap.docs) {
    const post = normalizePost(doc.id, doc.data());
    if (!post) continue;
    const article = toPublicArticleFor(post, lang);
    if (article) out.push(article);
  }
  return out;
}

/**
 * v1.9.1 hotfix — one listing row: the card plus its public status (the home
 * marquee checks it). Small and JSON-serializable, so it can live in the Next
 * data cache (lib/blog/cached.ts).
 */
export type BlogListItem = ArticleCard & { status: PublicArticle["status"] };

export function toListItem(article: PublicArticle): BlogListItem {
  return { ...toCard(article), status: article.status };
}

/** Story-level fields a card needs; the locale text is added per language. */
const CARD_FIELDS = [
  "canonicalSlug",
  "status",
  "edition",
  "eventDate",
  "publishedAt",
  "category",
  "importance",
  "tags",
  "companies",
  "models",
  "image",
] as const;

/**
 * The field mask for the cards of `lang`. A card shows one language (zh falls
 * back to en), so only that language's text is read — the body only for the
 * reading time — plus every locale's slug for hreflang and `hasZh`. The full
 * document (three bodies, sources, digest items) is ~22 KB; Firestore bills the
 * transfer of every byte it returns, and before this mask the AI Daily index
 * downloaded every published story in full on every request.
 */
function cardFieldMask(lang: ArticleLang): string[] {
  const text = (l: ArticleLang) => ["slug", "title", "deck", "body"].map((f) => `locales.${l}.${f}`);
  return Array.from(
    new Set([
      ...CARD_FIELDS,
      ...text(lang),
      ...(lang === "zh" ? text("en") : []),
      ...ARTICLE_LANGS.map((l) => `locales.${l}.slug`),
    ])
  );
}

/**
 * v1.9.1 hotfix — the newest published stories of one language as list rows,
 * reading only the fields a card renders. Same query and order as
 * listAllPublishedArticles; throws on a Firestore failure (callers decide how
 * to degrade, and the data cache must not keep a failure).
 */
export async function listPublishedCards(lang: ArticleLang, max = 400): Promise<BlogListItem[]> {
  if (blogDevFixtureEnabled()) return blogDevFixture(lang).slice(0, max).map(toListItem);
  const db = getAdminFirestore();

  const snap = await db
    .collection(COLLECTION)
    .where("status", "in", publicStatuses)
    .orderBy("publishedAt", "desc")
    .limit(max)
    .select(...cardFieldMask(lang))
    .get();

  const out: BlogListItem[] = [];
  for (const doc of snap.docs) {
    const post = normalizePost(doc.id, doc.data());
    if (!post) continue;
    const article = toPublicArticleFor(post, lang);
    if (article) out.push(toListItem(article));
  }
  return out;
}

/** Story-level and text fields of a listing row (sitemap, llms.txt, markdown index): no long texts. */
const LISTING_TEXT_FIELDS = ["slug", "title", "deck", "summary", "seoTitle", "metaDescription"] as const;

function listingFieldMask(lang: ArticleLang): string[] {
  const text = (l: ArticleLang) => LISTING_TEXT_FIELDS.map((f) => `locales.${l}.${f}`);
  return Array.from(
    new Set([
      ...CARD_FIELDS,
      "updatedAt",
      "coveredFrom",
      "coveredTo",
      "backdateReason",
      "author",
      "singleSourceJustification",
      "correction",
      ...text(lang),
      ...(lang === "zh" ? text("en") : []),
      ...ARTICLE_LANGS.map((l) => `locales.${l}.slug`),
    ])
  );
}

/**
 * v2.1.2 — the newest published stories without their long texts, through a
 * field mask. Read via lib/blog/cached.ts (loadArticleListing), never directly
 * from a route. Throws on a Firestore failure.
 */
export async function listArticleListings(lang: ArticleLang, max = 500): Promise<ArticleListing[]> {
  const strip = (a: PublicArticle): ArticleListing => {
    const row: Partial<PublicArticle> = { ...a };
    for (const k of ["body", "whyItMatters", "keyTakeaways", "sources", "digestItems", "readingMinutes"] as const) delete row[k];
    return row as ArticleListing;
  };
  if (blogDevFixtureEnabled()) return blogDevFixture(lang).slice(0, max).map(strip);

  const snap = await getAdminFirestore()
    .collection(COLLECTION)
    .where("status", "in", publicStatuses)
    .orderBy("publishedAt", "desc")
    .limit(max)
    .select(...listingFieldMask(lang))
    .get();

  const out: ArticleListing[] = [];
  for (const doc of snap.docs) {
    const post = normalizePost(doc.id, doc.data());
    if (!post) continue;
    // The mask leaves the bodies out; the projection computes a reading time from them.
    for (const l of ARTICLE_LANGS) {
      const content = post.locales[l];
      if (content) content.body ??= [];
    }
    // A story without Chinese text still comes back as English under zh.
    const article = toPublicArticleFor(post, lang);
    if (article) out.push(strip(article));
  }
  return out;
}

/**
 * v1.8.8 — the newest publishedAt per edition, for the routine health check
 * (lib/ops/routineHealth.ts). Reuses the (status, publishedAt desc) query that
 * the sitemap already needs, so it requires no new index; editions that do
 * not appear in the newest `scan` posts come back as null.
 */
export async function latestPublishedAtByEdition(scan = 150): Promise<Partial<Record<BlogEdition, string>>> {
  const db = getAdminFirestore();
  const snap = await db
    .collection(COLLECTION)
    .where("status", "in", publicStatuses)
    .orderBy("publishedAt", "desc")
    .limit(scan)
    // v1.9.1 hotfix: two small fields instead of 150 full stories.
    .select("edition", "publishedAt")
    .get();

  const out: Partial<Record<BlogEdition, string>> = {};
  for (const doc of snap.docs) {
    const raw = doc.data();
    // Documents written before v1.4.1 have no edition; they are all daily.
    const edition = ((raw.edition as BlogEdition | undefined) ?? "daily") as BlogEdition;
    const at = tsToIso(raw.publishedAt);
    if (!at || out[edition]) continue;
    out[edition] = at;
  }
  return out;
}

/** Read one post by its editorial date and edition, regardless of status. */
export async function getPostByDate(
  date: string,
  edition: BlogPost["edition"] = "daily"
): Promise<BlogPost | null> {
  const db = getAdminFirestore();
  const snap = await db.collection(COLLECTION).doc(editionDocId(date, edition)).get();
  if (!snap.exists) return null;
  return normalizePost(snap.id, snap.data() as Record<string, unknown>);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export type PublishOutcome =
  | { outcome: "published"; id: string; canonicalSlug: string }
  | { outcome: "already_published"; id: string; canonicalSlug: string }
  | { outcome: "slug_conflict"; conflictingId: string; slug: string };

/**
 * Create today's article, exactly once.
 *
 * The whole operation runs in a transaction: it reads the target document and
 * the slug index, then writes only if nothing conflicts. A retry after a
 * network failure therefore cannot produce a second article, and a routine bug
 * cannot silently rewrite a published story.
 */
export async function publishPost(
  payload: PublishPayload,
  meta: { publishedAtDate?: Date }
): Promise<PublishOutcome> {
  const db = getAdminFirestore();
  // Keyed by edition as well as date, so a Saturday can carry both the weekly
  // recap and a breaking daily story without either overwriting the other.
  // v2.1.5: a morning story about the evening before lives in the document of the
  // morning it runs; keyed by event date it would collide with yesterday's.
  const keyDay = payload.edition === "daily-morning" ? morningEditionDay(payload.eventDate, payload.eventAt) : payload.eventDate;
  const docId = editionDocId(keyDay, payload.edition);
  const ref = db.collection(COLLECTION).doc(docId);
  const slugIndex = slugIndexFor(payload);
  const now = meta.publishedAtDate ?? new Date();

  return db.runTransaction(async (tx) => {
    // ---- all reads first (Firestore transaction requirement) ----
    const existing = await tx.get(ref);
    const collisions = await tx.get(
      db.collection(COLLECTION).where("slugIndex", "array-contains-any", slugIndex)
    );

    if (existing.exists) {
      const current = existing.data() as Record<string, unknown>;
      const status = current.status as string;
      // Never overwrite an already-public article from a routine retry.
      if (isPubliclyVisible(status)) {
        return {
          outcome: "already_published" as const,
          id: docId,
          canonicalSlug: String(current.canonicalSlug ?? payload.canonicalSlug),
        };
      }
    }

    for (const doc of collisions.docs) {
      if (doc.id === docId) continue;
      const other = doc.data() as Record<string, unknown>;
      const otherSlugs = (other.slugIndex as string[]) ?? [];
      const hit = slugIndex.find((s) => otherSlugs.includes(s));
      if (hit) {
        return { outcome: "slug_conflict" as const, conflictingId: doc.id, slug: hit };
      }
    }

    // ---- writes ----
    const doc = {
      canonicalSlug: payload.canonicalSlug,
      slugIndex,
      status: payload.status,
      edition: payload.edition,
      eventDate: payload.eventDate,
      eventAt: payload.eventAt ?? null,
      coveredFrom: payload.coveredFrom ?? null,
      coveredTo: payload.coveredTo ?? null,
      backdateReason: payload.allowBackdate ? (payload.backdateReason ?? null) : null,

      importance: payload.importance,
      category: payload.category,
      tags: payload.tags,
      companies: payload.companies,
      models: payload.models,

      author: BLOG_AUTHOR,
      editorialMethod: EDITORIAL_METHOD,

      locales: payload.locales,
      sources: payload.sources,
      singleSourceJustification: payload.singleSourceJustification ?? null,
      image: payload.image ?? null,
      digestItems: payload.digestItems ?? [],
      correction: null,

      publication: {
        routineRunId: payload.routineRunId,
        idempotencyKey: payload.idempotencyKey,
        // Reserved for the newsletter release; nothing sends email today.
        emailSent: false,
        emailSentAt: null,
      },

      publishedAt: payload.status === "published" ? Timestamp.fromDate(now) : null,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    };

    tx.set(ref, doc);

    return { outcome: "published" as const, id: docId, canonicalSlug: payload.canonicalSlug };
  });
}

/**
 * Apply a correction to an already-published article.
 * Keeps the same document, same canonical URL and same publishedAt; moves the
 * status to `corrected`, stamps `updatedAt`, and records a visible note.
 * History is never rewritten silently.
 */
export async function applyCorrection(input: {
  canonicalSlug: string;
  noteEn: string;
  noteEs: string;
}): Promise<{ ok: boolean; id?: string }> {
  const db = getAdminFirestore();

  const snap = await db
    .collection(COLLECTION)
    .where("canonicalSlug", "==", input.canonicalSlug)
    .limit(1)
    .get();

  if (snap.empty) return { ok: false };

  const ref = snap.docs[0].ref;
  await ref.set(
    {
      status: "corrected",
      correction: {
        noteEn: input.noteEn,
        noteEs: input.noteEs,
        correctedAt: Timestamp.fromDate(new Date()),
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true, id: snap.docs[0].id };
}

// ---------------------------------------------------------------------------
// Run log — privacy-safe operational record of each routine execution.
// Deliberately stores no scraped source bodies, no secrets and no reasoning.
// ---------------------------------------------------------------------------

export async function recordRun(input: {
  runId: string;
  status: string;
  edition?: string | null;
  slot?: "morning" | "evening" | null;
  candidateCount?: number;
  selectedCategory?: string | null;
  selectedImportance?: string | null;
  sourceCount?: number;
  articleId?: string | null;
  errorCode?: string | null;
  deduplicatedAgainst?: string | null;
}): Promise<{ ok: true }> {
  const db = getAdminFirestore();
  const date = editorialDate();

  await db
    .collection(RUNS_COLLECTION)
    .doc(`${date}_${input.runId}`)
    .set(
      {
        runId: input.runId,
        date,
        status: input.status,
        edition: input.edition ?? null,
        slot: input.slot ?? null,
        candidateCount: input.candidateCount ?? null,
        selectedCategory: input.selectedCategory ?? null,
        selectedImportance: input.selectedImportance ?? null,
        sourceCount: input.sourceCount ?? null,
        articleId: input.articleId ?? null,
        errorCode: input.errorCode ?? null,
        deduplicatedAgainst: input.deduplicatedAgainst ?? null,
        completedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  return { ok: true };
}
