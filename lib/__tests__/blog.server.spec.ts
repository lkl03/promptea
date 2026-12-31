// lib/blog/server.ts — the two guarantees this module owns:
//   1. Idempotency: a retried publish cannot create a second article and can
//      never overwrite an already-public one.
//   2. Visibility: drafts and archived posts never escape to a public reader.
// Firestore is fully mocked, including a transaction that enforces
// reads-before-writes the way the real client does.

import { beforeEach, describe, expect, test, vi } from "vitest";

// `server-only` is a build-time guard with no runtime resolution under Vitest.
// Existing route specs avoid it by mocking the whole admin module; this suite
// imports lib/blog/server.ts directly, so the guard is stubbed here instead.
vi.mock("server-only", () => ({}));

vi.mock("firebase-admin/firestore", () => {
  class Timestamp {
    constructor(private readonly d: Date) {}
    static fromDate(d: Date) {
      return new Timestamp(d);
    }
    toDate() {
      return this.d;
    }
  }
  return {
    Timestamp,
    FieldValue: { serverTimestamp: () => "SERVER_TS" },
  };
});

type DocData = Record<string, unknown>;

/** Documents the fake Firestore currently holds, keyed by id. */
let store = new Map<string, DocData>();
let writes: Array<{ id: string; data: DocData }> = [];
let available = true;

function makeSnap(id: string) {
  const data = store.get(id);
  return { id, exists: data !== undefined, data: () => data, ref: { id } };
}

function querySnapFor(predicate: (d: DocData) => boolean) {
  const docs = [...store.entries()]
    .filter(([, d]) => predicate(d))
    .map(([id, d]) => ({ id, data: () => d, ref: { id } }));
  return { docs, empty: docs.length === 0 };
}

/** Field paths the last select() asked for, so a test can inspect the mask. */
let lastSelect: string[] | null = null;

/** What Firestore returns for a field mask: only the listed (dotted) paths. */
function project(d: DocData, paths: string[] | null): DocData {
  if (!paths) return d;
  const out: DocData = {};
  for (const path of paths) {
    const keys = path.split(".");
    let src: unknown = d;
    for (const k of keys) src = (src as DocData | undefined)?.[k];
    if (src === undefined) continue;
    let dst = out;
    keys.slice(0, -1).forEach((k) => {
      dst[k] = (dst[k] as DocData | undefined) ?? {};
      dst = dst[k] as DocData;
    });
    dst[keys[keys.length - 1]] = src;
  }
  return out;
}

/** Minimal chainable query supporting the operators lib/blog/server.ts uses. */
function makeQuery(filters: Array<(d: DocData) => boolean> = [], limitN = Infinity, mask: string[] | null = null) {
  const q = {
    where(field: string, op: string, value: unknown) {
      const f = (d: DocData) => {
        const actual = field.split(".").reduce<unknown>((acc, k) => (acc as DocData)?.[k], d);
        if (op === "in") return (value as unknown[]).includes(actual);
        if (op === "array-contains") return Array.isArray(actual) && actual.includes(value);
        if (op === "array-contains-any")
          return Array.isArray(actual) && (value as unknown[]).some((v) => actual.includes(v));
        return actual === value;
      };
      return makeQuery([...filters, f], limitN, mask);
    },
    orderBy() {
      return q;
    },
    startAfter() {
      return q;
    },
    limit(n: number) {
      return makeQuery(filters, n, mask);
    },
    select(...paths: string[]) {
      lastSelect = paths;
      return makeQuery(filters, limitN, paths);
    },
    async get() {
      const snap = querySnapFor((d) => filters.every((f) => f(d)));
      const docs = snap.docs.slice(0, limitN).map((doc) => ({ ...doc, data: () => project(doc.data() as DocData, mask) }));
      return { ...snap, docs };
    },
  };
  return q;
}

const fakeDb = {
  collection() {
    return {
      doc: (id: string) => ({
        id,
        get: async () => makeSnap(id),
        set: async (data: DocData) => {
          store.set(id, { ...(store.get(id) ?? {}), ...data });
          writes.push({ id, data });
        },
      }),
      where: (field: string, op: string, value: unknown) => makeQuery().where(field, op, value),
    };
  },
  async runTransaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
    let wroteAlready = false;
    const tx = {
      async get(target: { get: () => Promise<unknown> }) {
        if (wroteAlready) throw new Error("Firestore transactions require all reads before writes");
        return target.get();
      },
      set(ref: { id: string }, data: DocData) {
        wroteAlready = true;
        store.set(ref.id, data);
        writes.push({ id: ref.id, data });
      },
    };
    return fn(tx);
  },
};

vi.mock("@/lib/firebase/admin", () => ({
  getAdminFirestore: () => {
    if (!available) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 missing");
    return fakeDb;
  },
}));

import {
  getArticleBySlug,
  listPublishedArticles,
  listAllPublishedArticles,
  listArticleListings,
  listPublishedCards,
  publishPost,
  toPublicArticle,
} from "@/lib/blog/server";
import { addDays, dailyDocId, dailyIdempotencyKey, editionDocId, editorialDate } from "@/lib/blog/dates";
import type { BlogPost } from "@/lib/blog/types";

const TODAY = editorialDate();

function content(slug: string) {
  return {
    slug,
    title: "A sufficiently long headline for validation",
    deck: "A deck that comfortably clears the minimum length rule.",
    summary: "A summary that comfortably clears the minimum length requirement for this schema.",
    body: [{ type: "paragraph" as const, text: "Body text." }],
    whyItMatters: ["It changes something."],
    keyTakeaways: ["A takeaway."],
    seoTitle: "An SEO title",
    metaDescription:
      "A meta description that is comfortably longer than the fifty character minimum.",
  };
}

function payload(overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: dailyIdempotencyKey(TODAY),
    routineRunId: "run-1",
    canonicalSlug: "a-story",
    status: "published" as const,
    eventDate: TODAY,
    importance: "P1" as const,
    category: "model-release" as const,
    tags: [],
    companies: [],
    models: [],
    locales: { en: content("a-story"), es: content("una-historia") },
    sources: [
      {
        title: "Official announcement",
        publisher: "Vendor",
        url: "https://vendor.example/post",
        sourceType: "announcement" as const,
        primary: true,
        publishedAt: TODAY,
        accessedAt: TODAY,
      },
    ],
    dryRun: false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(overrides as any),
  };
}

function storedPost(over: Partial<Record<string, unknown>> = {}) {
  return {
    canonicalSlug: "a-story",
    slugIndex: ["a-story", "una-historia"],
    status: "published",
    eventDate: TODAY,
    importance: "P1",
    category: "model-release",
    tags: [],
    companies: [],
    models: [],
    author: "Promptea Editorial",
    editorialMethod: "ai-assisted-research-with-source-verification",
    locales: { en: content("a-story"), es: content("una-historia") },
    sources: [],
    image: null,
    digestItems: [],
    singleSourceJustification: null,
    correction: null,
    publishedAt: null,
    updatedAt: null,
    publication: { routineRunId: "run-1", idempotencyKey: "k", emailSent: false, emailSentAt: null },
    ...over,
  };
}

describe("lib/blog/server — idempotency", () => {
  beforeEach(() => {
    store = new Map();
    writes = [];
    available = true;
  });

  test("publishing uses a document id derived from the editorial date", async () => {
    const res = await publishPost(payload(), {});
    expect(res.outcome).toBe("published");
    expect(writes).toHaveLength(1);
    expect(writes[0].id).toBe(dailyDocId(TODAY));
    expect(store.has(dailyDocId(TODAY))).toBe(true);
  });

  test("a retry after a successful publish does NOT create a second article", async () => {
    await publishPost(payload(), {});
    const retry = await publishPost(payload({ routineRunId: "run-2" }), {});

    expect(retry.outcome).toBe("already_published");
    expect(store.size).toBe(1);
    // The second call must not have written anything.
    expect(writes).toHaveLength(1);
  });

  test("v2.1.5: last night's story is stored under the morning it runs, next to yesterday's edition", async () => {
    // Fixed Tuesday: on a Monday, all of Sunday belongs to that morning (v2.1.8).
    const day = "2026-12-22";
    const yesterday = addDays(day, -1);
    const morning = (over: Record<string, unknown>) => payload({ edition: "daily-morning", eventDate: yesterday, ...over });
    await publishPost(morning({ canonicalSlug: "yesterday-morning", locales: { en: content("yesterday-morning"), es: content("ayer-a-la-manana") } }), {});
    const res = await publishPost(morning({ eventAt: `${yesterday}T22:30:00-03:00` }), {});

    expect(res).toMatchObject({ outcome: "published", id: editionDocId(day, "daily-morning") });
    expect(store.size).toBe(2);
    expect(store.get(editionDocId(day, "daily-morning"))).toMatchObject({ eventDate: yesterday, eventAt: `${yesterday}T22:30:00-03:00` });
  });

  test("v2.1.8: a Sunday story is stored under Monday, and a disclosed late one under its own date", async () => {
    const sunday = "2026-12-27";
    const morning = (over: Record<string, unknown>) => payload({ edition: "daily-morning", eventDate: sunday, ...over });
    expect(await publishPost(morning({}), {})).toMatchObject({ outcome: "published", id: editionDocId("2026-12-28", "daily-morning") });
    const late = morning({
      canonicalSlug: "late-story",
      locales: { en: content("late-story"), es: content("nota-tardia") },
      allowBackdate: true,
      backdateReason: "It surfaced late, after the edition.",
    });
    expect(await publishPost(late, {})).toMatchObject({ outcome: "published", id: editionDocId(sunday, "daily-morning") });
  });

  test("a retry never overwrites the published content", async () => {
    await publishPost(payload(), {});
    const before = JSON.stringify(store.get(dailyDocId(TODAY)));

    await publishPost(
      payload({ locales: { en: content("hijacked"), es: content("secuestrado") } }),
      {}
    );

    expect(JSON.stringify(store.get(dailyDocId(TODAY)))).toBe(before);
  });

  test("a draft may be upgraded to published for the same day", async () => {
    await publishPost(payload({ status: "draft" }), {});
    expect(store.get(dailyDocId(TODAY))?.status).toBe("draft");

    const res = await publishPost(payload({ status: "published" }), {});
    expect(res.outcome).toBe("published");
    expect(store.get(dailyDocId(TODAY))?.status).toBe("published");
  });

  test("a slug already used by a different article → slug_conflict, no write", async () => {
    store.set("ai-daily_2026-01-01", storedPost({ canonicalSlug: "a-story" }));
    const res = await publishPost(payload(), {});

    expect(res.outcome).toBe("slug_conflict");
    if (res.outcome === "slug_conflict") {
      expect(res.conflictingId).toBe("ai-daily_2026-01-01");
      expect(res.slug).toBe("a-story");
    }
    expect(writes).toHaveLength(0);
  });

  test("the stored document records both locale slugs for collision lookups", async () => {
    await publishPost(payload(), {});
    const doc = store.get(dailyDocId(TODAY)) as { slugIndex: string[] };
    expect(doc.slugIndex).toContain("a-story");
    expect(doc.slugIndex).toContain("una-historia");
  });

  test("email fields are stored inert — nothing in this release sends mail", async () => {
    await publishPost(payload(), {});
    const doc = store.get(dailyDocId(TODAY)) as { publication: Record<string, unknown> };
    expect(doc.publication.emailSent).toBe(false);
    expect(doc.publication.emailSentAt).toBeNull();
  });
});

describe("lib/blog/server — public visibility", () => {
  beforeEach(() => {
    store = new Map();
    writes = [];
    available = true;
  });

  test("a draft is not reachable by slug", async () => {
    store.set("ai-daily_x", storedPost({ status: "draft" }));
    expect(await getArticleBySlug("en", "a-story")).toBeNull();
  });

  test("an archived article is not reachable by slug", async () => {
    store.set("ai-daily_x", storedPost({ status: "archived" }));
    expect(await getArticleBySlug("en", "a-story")).toBeNull();
  });

  test("a published article resolves for its own locale slug only", async () => {
    store.set("ai-daily_x", storedPost({ status: "published" }));

    const en = await getArticleBySlug("en", "a-story");
    expect(en?.slug).toBe("a-story");

    // The Spanish slug must not resolve under /en/ — one URL per locale.
    expect(await getArticleBySlug("en", "una-historia")).toBeNull();

    const es = await getArticleBySlug("es", "una-historia");
    expect(es?.slug).toBe("una-historia");
    expect(await getArticleBySlug("es", "a-story")).toBeNull();
  });

  test("a corrected article stays publicly visible", async () => {
    store.set(
      "ai-daily_x",
      storedPost({
        status: "corrected",
        correction: { noteEn: "Fixed a figure.", noteEs: "Corregimos una cifra.", correctedAt: null },
      })
    );
    const article = await getArticleBySlug("en", "a-story");
    expect(article?.status).toBe("corrected");
    expect(article?.correction?.note).toBe("Fixed a figure.");
  });

  test("the feed lists only published and corrected articles", async () => {
    store.set("a", storedPost({ status: "published", canonicalSlug: "p", slugIndex: ["p"] }));
    store.set("b", storedPost({ status: "draft", canonicalSlug: "d", slugIndex: ["d"] }));
    store.set("c", storedPost({ status: "archived", canonicalSlug: "x", slugIndex: ["x"] }));
    store.set("d", storedPost({ status: "corrected", canonicalSlug: "c", slugIndex: ["c"] }));

    const { cards } = await listPublishedArticles({ lang: "en", limit: 10 });
    expect(cards).toHaveLength(2);
  });
});

describe("lib/blog/server — public projection", () => {
  const post: BlogPost = {
    id: "ai-daily_x",
    canonicalSlug: "a-story",
    status: "published",
    edition: "daily",
    eventDate: TODAY,
    coveredFrom: null,
    coveredTo: null,
    backdateReason: null,
    publishedAt: "2026-08-08T12:00:00.000Z",
    updatedAt: null,
    importance: "P1",
    category: "model-release",
    tags: ["openai"],
    companies: [],
    models: [],
    author: "Promptea Editorial",
    editorialMethod: "ai-assisted-research-with-source-verification",
    locales: { en: content("a-story"), es: content("una-historia") },
    sources: [],
    image: null,
    digestItems: [],
    singleSourceJustification: null,
    correction: null,
    readingMinutes: 0,
  };

  test("internal editorial metadata never reaches the public shape", () => {
    const article = toPublicArticle(post, "en");
    expect(article).not.toBeNull();
    const serialized = JSON.stringify(article);
    expect(serialized).not.toContain("routineRunId");
    expect(serialized).not.toContain("idempotencyKey");
    expect(serialized).not.toContain("slugIndex");
    expect(article).not.toHaveProperty("publication");
    expect(article).not.toHaveProperty("editorialMethod");
  });

  test("alternate slugs are exposed for hreflang", () => {
    const article = toPublicArticle(post, "en");
    expect(article?.alternateSlugs).toEqual({ en: "a-story", es: "una-historia" });
  });

  test("reading time is computed, never trusted from storage", () => {
    const article = toPublicArticle(post, "en");
    expect(article?.readingMinutes).toBeGreaterThanOrEqual(1);
  });

  test("a draft yields no public projection at all", () => {
    expect(toPublicArticle({ ...post, status: "draft" }, "en")).toBeNull();
    expect(toPublicArticle({ ...post, status: "archived" }, "en")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// v1.8.8 — stories with Chinese text (locales.zh)
// ---------------------------------------------------------------------------

function zhContent(slug: string) {
  return {
    slug,
    title: "一个足够长的中文标题，用于通过校验",
    deck: "一段足够长的中文导语，用来满足最小长度的规则要求。",
    summary: "一段足够长的中文摘要，用来满足这个结构对摘要最小长度的要求，所以这里多写了一些内容。",
    body: [{ type: "paragraph" as const, text: "正文内容。" }],
    whyItMatters: ["它改变了一些事情。"],
    keyTakeaways: ["一个要点。"],
    seoTitle: "关于新模型的一个中文SEO标题",
    metaDescription: "一段中文的元描述，长度需要超过五十个字符，所以这里多写一些内容来满足这个最小长度的规则要求，并保持自然。",
  };
}

describe("lib/blog/server — Chinese text (v1.8.8)", () => {
  beforeEach(() => {
    store = new Map();
    writes = [];
    available = true;
  });

  test("a story with zh resolves under /zh by its zh slug, in Chinese", async () => {
    store.set("ai-daily_x", storedPost({ slugIndex: ["a-story", "una-historia"], locales: { en: content("a-story"), es: content("una-historia"), zh: zhContent("a-story") } }));
    const zh = await getArticleBySlug("zh", "a-story");
    expect(zh?.lang).toBe("zh");
    expect(zh?.title).toContain("中文标题");
    expect(zh?.alternateSlugs).toEqual({ en: "a-story", es: "una-historia", zh: "a-story" });
  });

  test("a story without zh still opens under /zh by its English slug, in English", async () => {
    store.set("ai-daily_x", storedPost());
    const view = await getArticleBySlug("zh", "a-story");
    expect(view?.lang).toBe("en");
    expect(view?.alternateSlugs.zh).toBeUndefined();
    // …and never by the Spanish slug.
    expect(await getArticleBySlug("zh", "una-historia")).toBeNull();
  });

  test("under /zh, the English slug of a story whose zh slug differs opens the Chinese text", async () => {
    store.set("ai-daily_x", storedPost({ slugIndex: ["a-story", "una-historia", "zhong-wen-gu-shi"], locales: { en: content("a-story"), es: content("una-historia"), zh: zhContent("zhong-wen-gu-shi") } }));
    expect((await getArticleBySlug("zh", "a-story"))?.slug).toBe("zhong-wen-gu-shi");
    expect((await getArticleBySlug("zh", "zhong-wen-gu-shi"))?.lang).toBe("zh");
    // The Chinese slug is not an English or Spanish URL.
    expect(await getArticleBySlug("en", "zhong-wen-gu-shi")).toBeNull();
  });

  test("the /zh listing mixes Chinese stories and (older) English ones, story by story", async () => {
    store.set("ai-daily_a", storedPost({ canonicalSlug: "new", locales: { en: content("new"), es: content("nuevo"), zh: zhContent("new") } }));
    store.set("ai-daily_b", storedPost({ canonicalSlug: "old", locales: { en: content("old"), es: content("viejo") } }));
    const { cards } = await listPublishedArticles({ lang: "zh", limit: 10 });
    const bySlug = Object.fromEntries(cards.map((c) => [c.slug, c]));
    expect(bySlug.new?.lang).toBe("zh");
    expect(bySlug.new?.hasZh).toBe(true);
    expect(bySlug.old?.lang).toBe("en");
    expect(bySlug.old?.hasZh).toBe(false);
  });

  test("publishing with zh stores it and indexes its slug for collisions", async () => {
    const out = await publishPost(payload({ locales: { en: content("a-story"), es: content("una-historia"), zh: zhContent("zhong-wen") } }) as never, {});
    expect(out.outcome).toBe("published");
    const doc = writes.at(-1)?.data as { slugIndex: string[]; locales: { zh?: { slug: string } } };
    expect(doc.slugIndex).toContain("zhong-wen");
    expect(doc.locales.zh?.slug).toBe("zhong-wen");
  });

  test("a payload without zh is stored exactly as before", async () => {
    await publishPost(payload() as never, {});
    const doc = writes.at(-1)?.data as { slugIndex: string[]; locales: Record<string, unknown> };
    expect(doc.slugIndex).toEqual(["a-story", "una-historia"]);
    expect(Object.keys(doc.locales).sort()).toEqual(["en", "es"]);
  });
});

describe("lib/blog/server — field-masked listing rows (v1.9.1 hotfix)", () => {
  beforeEach(() => {
    store = new Map();
    writes = [];
    available = true;
    lastSelect = null;
  });

  function seed() {
    store.set("a", storedPost({ status: "published", canonicalSlug: "p", slugIndex: ["p"], publishedAt: null, locales: { en: content("p-en"), es: content("p-es"), zh: zhContent("p-zh") } }));
    store.set("b", storedPost({ status: "draft", canonicalSlug: "d", slugIndex: ["d"] }));
    store.set("c", storedPost({ status: "corrected", canonicalSlug: "c", slugIndex: ["c"], locales: { en: content("c-en"), es: content("c-es") } }));
  }

  test("rows are the same cards the full read builds, plus their status", async () => {
    seed();
    for (const lang of ["en", "es", "zh"] as const) {
      const { cards } = await listPublishedArticles({ lang, limit: 10 });
      const rows = await listPublishedCards(lang, 10);
      expect(rows.map(({ status: _s, ...card }) => (void _s, card))).toEqual(cards);
      expect(rows.map((r) => r.status).sort()).toEqual(["corrected", "published"]);
    }
  });

  test("the mask never asks for sources, digest items or another language's body", async () => {
    seed();
    await listPublishedCards("es", 10);
    expect(lastSelect).not.toBeNull();
    const mask = lastSelect ?? [];
    expect(mask).toContain("locales.es.body");
    expect(mask).not.toContain("locales.en.body");
    expect(mask).not.toContain("locales.zh.body");
    expect(mask.some((f) => f.startsWith("sources") || f.startsWith("digestItems") || f === "locales")).toBe(false);
  });

  test("under /zh the mask carries the English text for the fallback", async () => {
    seed();
    const rows = await listPublishedCards("zh", 10);
    expect(lastSelect).toContain("locales.en.body");
    expect(Object.fromEntries(rows.map((r) => [r.canonicalSlug, r.lang]))).toEqual({ p: "zh", c: "en" });
  });

  test("v2.1.2: listings are the full articles minus their long texts, with no body in the mask", async () => {
    seed();
    const LONG = ["body", "whyItMatters", "keyTakeaways", "sources", "digestItems", "readingMinutes"];
    for (const lang of ["en", "es", "zh"] as const) {
      const full = (await listAllPublishedArticles(lang)).map((a) => Object.fromEntries(Object.entries(a).filter(([k]) => !LONG.includes(k))));
      expect(await listArticleListings(lang)).toEqual(full);
      expect((lastSelect ?? []).some((p) => /body|sources|digestItems|whyItMatters|keyTakeaways/.test(p))).toBe(false);
    }
  });

  test("a Firestore failure throws (the data cache must not keep it)", async () => {
    available = false;
    await expect(listPublishedCards("en", 10)).rejects.toThrow();
  });
});
