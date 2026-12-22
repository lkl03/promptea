// v2.1.0 — the MCP Hub in the index of public content and in the navigation:
// the directory and the creator are core pages, the hand-checked servers are
// listed one by one, the form (noindex) and community entries are not, and
// llms.txt names the section. Also: the store is one per process, so the API
// routes and the pages (separate bundles in Next) see the same memory store.

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminFirestore: () => {
    throw new Error("Firestore must not be used in these tests");
  },
}));

import { FUNCTIONS, functionById, functionHref } from "@/lib/functions";
import { relatedCards } from "@/lib/mcps/filter";
import { SEED_MCPS } from "@/lib/mcps/seed";
import { describe as describeMcp } from "@/lib/mcps/types";
import { mcpGraph, registryPageGraph } from "@/lib/seo/pageGraphs";
import { buildLlmsTxt } from "@/lib/seo/llms";
import { CORE_PAGES, communityMcpUrls, staticSeoUrls } from "@/lib/seo/registry";
import type { McpCard } from "@/lib/mcps/types";
import { LOCALES } from "@/lib/seo/site";

describe("MCP Hub: navigation", () => {
  it("is a tool of the hub, marked new, linking to the directory", () => {
    const f = functionById("mcps");
    expect(f?.tier).toBe("tools");
    expect(f?.badge).toBe("new");
    expect(functionHref("es", f as { path: string })).toBe("/es/mcps");
    // Only one function carries the "new" marker.
    expect(FUNCTIONS.filter((x) => x.badge === "new").map((x) => x.id)).toEqual(["mcps"]);
  });
});

describe("MCP Hub: index of public content", () => {
  for (const lang of LOCALES) {
    const urls = staticSeoUrls(lang);
    const paths = urls.map((u) => u.path);

    it(`${lang}: lists the directory, the creator and every hand-checked server`, () => {
      expect(paths).toContain(`/${lang}/mcps`);
      expect(paths).toContain(`/${lang}/mcps/new`);
      for (const e of SEED_MCPS) {
        const u = urls.find((x) => x.path === `/${lang}/mcps/${e.slug}`);
        expect(u, e.slug).toBeDefined();
        expect(u!.section).toBe("mcps");
        expect(u!.description).toBe(describeMcp(e, lang));
        expect(u!.title).toContain(e.name);
      }
    });

    it(`${lang}: leaves out the form, which is noindex`, () => {
      expect(paths).not.toContain(`/${lang}/mcps/submit`);
    });

    it(`${lang}: llms.txt has the MCP servers section with each server`, () => {
      const txt = buildLlmsTxt({ lang, articles: [], editions: [], benchmarks: null });
      const heading = { en: "## MCP servers", es: "## Servidores MCP", pt: "## Servidores MCP", zh: "## MCP服务器" }[lang];
      expect(txt).toContain(heading);
      for (const e of SEED_MCPS) expect(txt, e.slug).toContain(`/${lang}/mcps/${e.slug})`);
    });
  }

  it("core pages: the directory and the creator, dated and described in every language", () => {
    for (const id of ["mcps", "mcps-new"]) {
      const p = CORE_PAGES.find((x) => x.id === id);
      expect(p, id).toBeDefined();
      expect(p!.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const lang of LOCALES) {
        expect(p!.title[lang].trim().length, `${id} ${lang}`).toBeGreaterThan(0);
        expect(p!.description[lang].length, `${id} ${lang}`).toBeGreaterThan(50);
      }
    }
  });
});

describe("MCP store: one per process", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("a second copy of the module (another Next bundle) gets the same store", async () => {
    vi.stubEnv("MCP_STORE", "memory");
    vi.resetModules();
    const a = await import("@/lib/mcps/server");
    a.setMcpStoreForTests(null);
    const first = a.getMcpStore();
    vi.resetModules();
    const b = await import("@/lib/mcps/server");
    expect(b.getMcpStore()).toBe(first);
    b.setMcpStoreForTests(null);
    // Two cold imports of the store and its dependencies: past 5 s on a busy machine.
  }, 30_000);
});

describe("v2.1.1: community MCPs in the sitemap", () => {
  const card = (over: Partial<McpCard>): McpCard => ({
    slug: "weather-mcp", name: "Weather", description: "Forecasts.", author: "acme", license: "MIT", transport: "stdio",
    category: "web", clients: [], verified: true, source: "submission", toolCount: 2, toolNames: [], approvedAt: "2026-12-20T10:00:00.000Z", ...over,
  });
  it("lists a verified, approved entry dated by its approval", () => {
    const [u] = communityMcpUrls("es", [card({})]);
    expect(u).toMatchObject({ path: "/es/mcps/weather-mcp", section: "mcps", updated: "2026-12-20T10:00:00.000Z" });
  });
  it("leaves out unverified (noindex) entries, undated ones and seeds", () => {
    expect(communityMcpUrls("en", [card({ verified: false }), card({ approvedAt: undefined }), card({ source: "seed" })])).toEqual([]);
  });
});

// ── v2.1.2 ────────────────────────────────────────────────────────────────

describe("MCP Hub: structured data and related servers", () => {
  const card = (slug: string, category: string, transport: string, verified = true) =>
    ({ slug, name: slug, category, transport, verified, toolCount: 1, description: slug }) as unknown as McpCard;

  it("each server's graph is a SoftwareSourceCode with its breadcrumb", () => {
    for (const lang of LOCALES) {
      const e = SEED_MCPS[0];
      const g = mcpGraph(e, lang, e.name) as { "@graph": Array<Record<string, unknown>> };
      const code = g["@graph"].find((n) => n["@type"] === "SoftwareSourceCode");
      expect(code?.name).toBe(e.name);
      expect(JSON.stringify(g)).toContain(`/${lang}/mcps/${e.slug}`);
      expect(g["@graph"].some((n) => n["@type"] === "BreadcrumbList")).toBe(true);
    }
  });

  it("the directory's graph lists its servers in order", () => {
    const g = registryPageGraph("es", "/es/mcps", { collection: true, items: SEED_MCPS.map((e) => ({ name: e.name, path: `/es/mcps/${e.slug}` })) }) as {
      "@graph": Array<Record<string, unknown>>;
    };
    const list = g["@graph"].find((n) => n["@type"] === "ItemList") as { itemListElement: Array<{ position: number }> };
    expect(list.itemListElement.map((x) => x.position)).toEqual(SEED_MCPS.map((_, i) => i + 1));
  });

  it("related servers: same category first, never itself, never an unverified one", () => {
    const cards = [card("a", "code", "stdio"), card("b", "data", "stdio"), card("c", "code", "http"), card("d", "code", "stdio", false), card("e", "design", "http")];
    expect(relatedCards(cards, cards[0]).map((c) => c.slug)).toEqual(["c", "b"]);
    expect(relatedCards(cards, cards[0], 1)).toHaveLength(1);
  });
});
