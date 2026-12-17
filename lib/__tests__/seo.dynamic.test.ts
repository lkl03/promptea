import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const listArticleListings = vi.fn();
const listPublicEditions = vi.fn();
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: () => {} }));
vi.mock("@/lib/blog/server", () => ({
  listArticleListings: (...a: unknown[]) => listArticleListings(...a),
  listPublishedCards: vi.fn(),
}));
vi.mock("@/lib/newsletter/server", () => ({ listPublicEditions: (...a: unknown[]) => listPublicEditions(...a) }));
vi.mock("@/lib/benchmarks/server", () => ({ getBenchmarks: vi.fn(async () => ({ status: "unavailable" })) }));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminFirestore: () => {
    throw new Error("not configured");
  },
}));

import {
  clearSeoMemo,
  loadArticles,
  loadBenchmarksAsOf,
  loadBenchmarksSnapshot,
  loadEditions,
  SEO_MEMO_FAILURE_TTL_MS,
  SEO_MEMO_TTL_MS,
} from "@/lib/seo/dynamic";

describe("SEO dynamic loaders", () => {
  beforeEach(() => {
    clearSeoMemo();
    listArticleListings.mockReset();
    listPublicEditions.mockReset();
    vi.useRealTimers();
  });

  it("degrades to empty when the database is down, never throws", async () => {
    listArticleListings.mockRejectedValue(new Error("down"));
    listPublicEditions.mockRejectedValue(new Error("down"));
    expect(await loadArticles("en")).toEqual([]);
    expect(await loadEditions()).toEqual([]);
    expect(await loadBenchmarksAsOf()).toBeNull();
    expect(await loadBenchmarksSnapshot()).toBeNull();
  });

  it("issues one query for concurrent callers (sitemap + llms + md share it)", async () => {
    listArticleListings.mockResolvedValue([{ slug: "a" }]);
    const [a, b, c] = await Promise.all([loadArticles("es"), loadArticles("es"), loadArticles("es")]);
    expect(a).toEqual(b);
    expect(c).toHaveLength(1);
    expect(listArticleListings).toHaveBeenCalledTimes(1);
    await loadArticles("en");
    expect(listArticleListings).toHaveBeenCalledTimes(2);
  });

  it("different sizes share one read", async () => {
    listArticleListings.mockResolvedValue([{ slug: "a" }, { slug: "b" }]);
    expect(await loadArticles("en", 1)).toEqual([{ slug: "a" }]);
    expect(await loadArticles("en")).toEqual([{ slug: "a" }, { slug: "b" }]);
    expect(listArticleListings).toHaveBeenCalledTimes(1);
  });

  it("re-queries after the TTL and retries a failure much sooner", async () => {
    vi.useFakeTimers();
    listPublicEditions.mockResolvedValueOnce([]).mockResolvedValue([{ editionId: "x" }]);
    await loadEditions();
    vi.advanceTimersByTime(SEO_MEMO_TTL_MS - 1);
    await loadEditions();
    expect(listPublicEditions).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2);
    expect(await loadEditions()).toHaveLength(1);
    expect(listPublicEditions).toHaveBeenCalledTimes(2);

    clearSeoMemo();
    listArticleListings.mockReset();
    listArticleListings.mockRejectedValueOnce(new Error("x")).mockResolvedValue([{ slug: "ok" }]);
    expect(await loadArticles("en")).toEqual([]);
    vi.advanceTimersByTime(SEO_MEMO_FAILURE_TTL_MS + 1);
    expect(await loadArticles("en")).toHaveLength(1);
  });
});
