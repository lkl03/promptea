// lib/__tests__/modelPrices.test.ts — v2.1.2. The list prices of /models/pricing:
// complete, sourced on the provider's own site, dated, and shown the same way in
// the page, the cards and the markdown twins.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminFirestore: () => {
    throw new Error("Firestore must not be used in these tests");
  },
}));

import { LANGS } from "@/lib/domain";
import { MODEL_PRICES, formatPrice, modelPrice, priceNotes, pricedModels, thousandRequests } from "@/lib/modelPrices";
import { getModelById } from "@/lib/models";
import { formatDay, isIsoDay, pricesCheckedAt } from "@/lib/seo/dates";
import { currentModels } from "@/lib/seo/facts";
import { pricingMarkdown } from "@/lib/seo/markdown";
import { staticMarkdownPaths } from "@/lib/seo/mdResolve";
import { staticSeoUrls } from "@/lib/seo/registry";
import { absUrl } from "@/lib/seo/site";

const OFFICIAL = ["developers.openai.com", "platform.claude.com", "aistudio.google.com", "docs.grok.com", "api-docs.deepseek.com", "platform.kimi.ai", "www.alibabacloud.com", "docs.z.ai", "platform.minimax.io", "docs.volcengine.com"];

describe("model prices", () => {
  it("every current model has a price, except Perplexity (billed by the underlying model)", () => {
    const missing = currentModels().filter((m) => !MODEL_PRICES[m.id]);
    expect(missing.filter((m) => m.target !== "perplexity").map((m) => m.id)).toEqual([]);
    expect(missing.length).toBeGreaterThan(0);
  });

  it("every price belongs to a registry model, has an official source and a date", () => {
    for (const [id, p] of Object.entries(MODEL_PRICES)) {
      expect(getModelById(id), id).not.toBeNull();
      expect(OFFICIAL, id).toContain(new URL(p.sourceUrl).hostname);
      expect(isIsoDay(p.checkedAt), id).toBe(true);
      expect(p.currency, id).toBe(id.startsWith("doubao") ? "CNY" : "USD");
      for (const r of [p, p.alt, p.next]) {
        if (!r) continue;
        expect(r.input, id).toBeGreaterThan(0);
        if (r.cached !== null) expect(r.cached, id).toBeLessThan(r.input);
      }
      expect(p.output, id).toBeGreaterThan(p.input);
    }
  });

  it("an announced change takes over on its day and stops being a note", () => {
    const before = modelPrice("gemini-3.8-flash", new Date("2026-12-31T23:00:00Z"))!;
    const after = modelPrice("gemini-3.8-flash", new Date("2027-01-01T00:00:00Z"))!;
    expect([before.input, before.output]).toEqual([0.75, 3.75]);
    expect(priceNotes(before, "en", formatDay).join()).toContain("$1.50 / $0.15 / $7.50");
    expect([after.input, after.cached, after.output]).toEqual([1.5, 0.15, 7.5]);
    expect(priceNotes(after, "en", formatDay)).toEqual([]);
  });

  it("formats amounts per language and currency, and never invents a missing one", () => {
    expect(formatPrice(0.075, "USD", "en")).toBe("$0.075");
    expect(formatPrice(1.5, "USD", "es")).toBe("US$1,50");
    expect(formatPrice(4, "USD", "pt")).toBe("US$4");
    expect(formatPrice(1.2, "CNY", "zh")).toBe("¥1.20");
    expect(formatPrice(null, "USD", "en")).toBe("—");
    expect(thousandRequests({ input: 4, cached: 0.2, output: 20 })).toBe(14);
  });
});

describe("/models/pricing", () => {
  it("is in the sitemap registry with its markdown twin, in the four languages", () => {
    for (const lang of LANGS) {
      const url = staticSeoUrls(lang).find((u) => u.path === `/${lang}/models/pricing`);
      expect(url?.markdown, lang).toBe(true);
      expect(url?.updated, lang).toBe(pricesCheckedAt());
    }
    expect(staticMarkdownPaths().some((p) => p.join("/").endsWith("models/pricing"))).toBe(true);
  });

  it("the twin lists every priced model once, with its source", () => {
    for (const lang of LANGS) {
      const md = pricingMarkdown(lang, absUrl(`/${lang}/models/pricing`));
      for (const m of pricedModels()) expect(md.split(`| [${m.label}](`).length - 1, `${lang} ${m.id}`).toBe(1);
      expect(md).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});
