// v1.9.1 — the markdown twin of the AI Daily index (/{lang}/blog.md).

import { describe, expect, it } from "vitest";

import type { ArticleListing } from "@/lib/blog/types";
import { BLOG_INDEX_MARKDOWN_MAX, blogIndexMarkdown } from "@/lib/seo/markdown";

const article = (i: number, lang: "es" | "en" | "zh" = "en"): ArticleListing =>
  ({
    slug: `story-${i}`,
    lang,
    title: `Story [${i}] title`,
    deck: `Deck of\nstory ${i}.`,
    publishedAt: `2026-11-${String(10 + (i % 18)).padStart(2, "0")}T12:00:00.000Z`,
    updatedAt: null,
    eventDate: "2026-11-01",
  }) as unknown as ArticleListing;

const opts = { title: "AI Daily", description: "One verified AI story every morning.", fallbackUpdated: "2026-11-08", updatedOf: (a: ArticleListing) => a.publishedAt ?? a.eventDate };

describe("blogIndexMarkdown", () => {
  it("lists the newest stories, one line each, linked to their own twins", () => {
    const md = blogIndexMarkdown([article(1), article(2)], "en", "https://www.promptea.me/en/blog", opts);
    expect(md.startsWith("# AI Daily\n")).toBe(true);
    expect(md).toContain("## Latest stories");
    // Brackets are dropped from the link text and the deck stays on one line.
    expect(md).toMatch(/^- 2026-11-11 — \[Story 1 title\]\(https?:\/\/[^)]+\/en\/blog\/story-1\.md\): Deck of story 1\.$/m);
    expect(md).toContain("/en/sources.md)");
    // The header carries the date of the newest story, not the fallback.
    expect(md).toContain("2026-11-12");
    expect(md).not.toContain("2026-11-08");
  });

  it("says which language a story is in when it is not the page's (pt lists English stories)", () => {
    const md = blogIndexMarkdown([article(1, "en")], "pt", "https://www.promptea.me/pt/blog", opts);
    expect(md).toContain("/en/blog/story-1.md) (English):");
    expect(md).toContain("## Últimas notícias");
  });

  it("caps the list and says so when there is nothing to list", () => {
    const many = Array.from({ length: BLOG_INDEX_MARKDOWN_MAX + 9 }, (_, i) => article(i));
    const md = blogIndexMarkdown(many, "en", "https://www.promptea.me/en/blog", opts);
    expect(md.split("\n").filter((l) => l.startsWith("- ")).length).toBe(BLOG_INDEX_MARKDOWN_MAX);
    const empty = blogIndexMarkdown([], "es", "https://www.promptea.me/es/blog", opts);
    expect(empty).toContain("Las notas no están disponibles ahora.");
    expect(empty).not.toContain("## ");
  });
});
