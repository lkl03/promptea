// v1.9.3 — the Agent-Ready score in two halves: core signals (standards the web
// has used for years) and emerging signals (conventions made for agents since
// 2023). Same checks and same total as before; the split only regroups them.

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { reportFacts, ruleSummary } from "@/lib/agentReady/report";
import { REPORT_SYSTEM, reportCopy, reportDynamicRules } from "@/lib/agentReady/reportAi";
import { categoryScores, levelOf, tierScores, totalScore } from "@/lib/agentReady/score";
import { CHECK_IDS, TIERS, type Audit, type CheckId, type CheckResult, type CheckStatus } from "@/lib/agentReady/types";
import { CHECK_TIER, CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { LANGS } from "@/lib/domain";
import { resolveMarkdown } from "@/lib/seo/mdResolve";
import { agentReadyCopy, tierPoints, weightsText } from "@/lib/seo/content/agentReadyContent";

function checksWith(open: Partial<Record<CheckId, CheckStatus>>): CheckResult[] {
  return CHECK_IDS.map((id) => {
    const status = open[id] ?? "pass";
    const weight = CHECK_WEIGHTS[id];
    return { id, category: id.split(".")[0] as CheckResult["category"], status, weight, points: status === "pass" ? weight : status === "warn" ? weight / 2 : 0, code: status === "pass" ? "ok" : "missing", evidence: {} };
  });
}

function auditWith(open: Partial<Record<CheckId, CheckStatus>>): Audit {
  const checks = checksWith(open);
  const score = totalScore(checks);
  return {
    schema: 1, requestedUrl: "https://site.example/", pageUrl: "https://site.example/", origin: "https://site.example", scannedAt: "2026-12-02T12:00:00.000Z", stack: "generic", score, level: levelOf(score),
    categories: categoryScores(checks), checks,
    agentView: { title: "", description: "", lang: "en", words: 900, htmlBytes: 100_000, textBytes: 9_000, htmlTokens: 25_000, textTokens: 2_250, markdownTokens: null, headings: [], jsonLdTypes: [], links: 10, text: "", markdown: null },
    humanView: { frameable: false, scripts: 10, images: 4, imagesWithAlt: 4, forms: 0, landmarks: ["main"], textRatio: 0.09 },
    requests: 12, durationMs: 1000,
  };
}

// What each suggested site lost in the scans of 2026-12-02 (docs/release/v1.9.2/release-report.md).
const SITES = {
  "vercel.com": { "content.weight": "warn", "markdown.twin": "warn", "markdown.alternate": "fail", "bots.signals": "fail", "api.mcp": "warn", "api.webmcp": "fail", "bots.ai-rules": "warn" },
  "developers.cloudflare.com": { "structured.types": "warn", "bots.ai-rules": "warn" },
  "eterlab.co": { "api.catalog": "fail", "api.openapi": "fail", "api.mcp": "fail", "api.skills": "fail" },
  "stripe.com": {
    "markdown.negotiation": "fail", "markdown.twin": "warn", "markdown.alternate": "fail",
    "api.catalog": "fail", "api.openapi": "fail", "api.mcp": "fail", "api.webmcp": "fail", "api.skills": "fail",
    "bots.signals": "fail", "bots.ai-rules": "warn", "discovery.links": "fail", "content.semantics": "warn", "content.weight": "warn",
  },
  // v1.9.3 hotfix — the two AI labs' home pages: no JSON-LD, no markdown, nothing for agents yet
  // (checked by hand with curl on 2026-12-02; their docs sites score higher).
  "anthropic.com": {
    "markdown.negotiation": "fail", "markdown.twin": "fail", "markdown.alternate": "fail", "structured.jsonld": "fail", "structured.types": "fail",
    "api.catalog": "fail", "api.openapi": "fail", "api.mcp": "fail", "api.webmcp": "fail", "api.skills": "fail",
    "bots.ai-rules": "warn", "bots.signals": "fail", "discovery.links": "fail", "discovery.llms": "fail",
  },
  "openai.com": {
    "content.semantics": "warn", "content.weight": "warn",
    "markdown.negotiation": "fail", "markdown.twin": "fail", "markdown.alternate": "fail", "structured.jsonld": "fail", "structured.types": "fail",
    "api.catalog": "fail", "api.openapi": "fail", "api.mcp": "fail", "api.webmcp": "fail", "api.skills": "fail",
    "bots.ai-rules": "warn", "bots.signals": "fail", "discovery.links": "fail", "discovery.llms": "fail",
  },
} as const satisfies Record<string, Partial<Record<CheckId, CheckStatus>>>;

const scores = (open: Partial<Record<CheckId, CheckStatus>>) => {
  const checks = checksWith(open);
  const [core, emerging] = tierScores(checks);
  return { total: totalScore(checks), core: core.score, emerging: emerging.score };
};

describe("which check is which", () => {
  it("every check has a half; core is worth 52 and emerging 48", () => {
    expect(Object.keys(CHECK_TIER).sort()).toEqual([...CHECK_IDS].sort());
    expect(TIERS.map(tierPoints)).toEqual([52, 48]);
    expect(tierPoints("core") + tierPoints("emerging")).toBe(100);
  });

  it("core is the long-standing web; everything written for agents is emerging", () => {
    // Pinned on purpose: moving a check between halves changes every score, so it must be a decision.
    expect(CHECK_IDS.filter((id) => CHECK_TIER[id] === "core")).toEqual([
      "content.text", "content.semantics", "content.meta", "content.weight",
      "structured.jsonld", "structured.types", "structured.social",
      "bots.robots", "discovery.sitemap",
    ]);
    for (const id of CHECK_IDS.filter((x) => x.startsWith("markdown.") || x.startsWith("api."))) expect(CHECK_TIER[id], id).toBe("emerging");
  });
});

describe("tierScores", () => {
  it("regroups the checks without changing the total", () => {
    for (const open of [{}, ...Object.values(SITES)]) {
      const checks = checksWith(open);
      const halves = tierScores(checks);
      expect(halves.reduce((s, h) => s + h.points, 0)).toBe(checks.reduce((s, c) => s + c.points, 0));
      expect(halves.reduce((s, h) => s + h.max, 0)).toBe(100);
    }
    expect(scores({})).toEqual({ total: 100, core: 100, emerging: 100 });
  });

  it("reads the suggested sites as the owner saw them: solid basics, the gap in the new signals", () => {
    expect(scores(SITES["vercel.com"])).toEqual({ total: 83, core: 97, emerging: 67 });
    expect(scores(SITES["developers.cloudflare.com"])).toEqual({ total: 95, core: 93, emerging: 96 });
    expect(scores(SITES["eterlab.co"])).toEqual({ total: 87, core: 100, emerging: 73 });
    expect(scores(SITES["stripe.com"])).toEqual({ total: 56, core: 91, emerging: 18 });
    expect(scores(SITES["anthropic.com"])).toEqual({ total: 39, core: 71, emerging: 4 });
    expect(scores(SITES["openai.com"])).toEqual({ total: 35, core: 63, emerging: 4 });
  });

  it("works from the checks alone, so audits saved before v1.9.3 get it too", () => {
    const old = checksWith(SITES["vercel.com"]).map(({ id, weight, points }) => ({ id, weight, points }));
    expect(tierScores(old).map((h) => h.score)).toEqual([97, 67]);
    expect(tierScores([]).map((h) => h.score)).toEqual([0, 0]);
  });
});

describe("the report", () => {
  it("tells the model both halves and the half of each check", () => {
    const facts = reportFacts(auditWith(SITES["vercel.com"]), []);
    expect(facts.tiers).toEqual([
      { tier: "core", score: 97, points: 50.5, max: 52 },
      { tier: "emerging", score: 67, points: 32, max: 48 },
    ]);
    expect(facts.checks.find((c) => c.id === "api.mcp")?.tier).toBe("emerging");
    expect(REPORT_SYSTEM).toContain("`core` checks");
    expect(REPORT_SYSTEM).toContain("- content.text (12 points, core)");
    expect(REPORT_SYSTEM).toContain("- api.mcp (5 points, emerging)");
    // In each language the model names the halves as the interface does, in lower case mid-sentence
    // (the first production summary wrote "Las Señales básicas").
    expect(reportDynamicRules("es")).toContain(`"señales básicas" (core) and "señales nuevas" (emerging)`);
    expect(reportDynamicRules("en")).toContain(`"core signals" (core) and "emerging signals" (emerging)`);
    for (const lang of LANGS) {
      const names = agentReadyCopy(lang).score.tiers.names;
      expect(reportDynamicRules(lang), lang).toContain(`"${names.core.toLocaleLowerCase(lang)}" (core)`);
      expect(reportDynamicRules(lang), lang).toContain(`"${names.emerging.toLocaleLowerCase(lang)}" (emerging)`);
    }
    // Numbers exactly: it wrote 17 for 17.5 open points.
    expect(REPORT_SYSTEM).toContain("never rounded");
  });

  it("the rule writer says where the gap is when the basics are solid", () => {
    for (const lang of LANGS) {
      const vercel = ruleSummary(auditWith(SITES["vercel.com"]), [], reportCopy(lang));
      const gap = reportCopy(lang).rules.tiersGap.replace("{core}", "97").replace("{emerging}", "67");
      expect(vercel.overview, lang).toContain(gap);
      // Weak on both halves: the plain sentence, not "the basics are solid".
      const weak = auditWith(Object.fromEntries(CHECK_IDS.filter((id) => !id.startsWith("structured.")).map((id) => [id, "fail"])));
      const plain = reportCopy(lang).rules.tiers.replace("{core}", String(tierScores(weak.checks)[0].score)).replace("{emerging}", "0");
      expect(ruleSummary(weak, [], reportCopy(lang)).overview, lang).toContain(plain);
    }
  });
});

describe("copy", () => {
  it("names and explains both halves in every language", () => {
    for (const lang of LANGS) {
      const t = agentReadyCopy(lang).score.tiers;
      for (const tier of TIERS) {
        expect(t.names[tier].length, `${lang} ${tier}`).toBeGreaterThan(2);
        expect(t.hints[tier].length, `${lang} ${tier}`).toBeGreaterThan(30);
        expect(t.short[tier], `${lang} ${tier}`).toBeTruthy();
      }
      for (const k of ["{name}", "{score}", "{points}", "{max}"]) expect(t.aria, lang).toContain(k);
      expect(t.note, lang).toContain("{core}");
      expect(t.note, lang).toContain("{emerging}");
    }
  });

  it("says the real points of each half, in the reference text, the FAQ and the markdown twin", async () => {
    for (const lang of LANGS) {
      const c = agentReadyCopy(lang);
      const text = weightsText(lang);
      expect(text, lang).not.toContain("{");
      expect(text, lang).toContain("52");
      expect(text, lang).toContain("48");
      const faq = c.faq[2];
      expect(faq.a, lang).toContain("52");
      expect(faq.a, lang).toContain("48");
      const twin = (await resolveMarkdown(lang, ["agent-ready"]))!;
      expect(twin.body, lang).toContain(text);
      expect(twin.body, lang).toContain(`(5, ${c.score.tiers.short.emerging})`);
    }
  });
});
