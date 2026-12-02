// lib/agentReady/report.ts
//
// v1.9.1 — the executive summary of an audit, for the printable report.
//
// Two writers produce the same shape (ReportSummary):
//   - a language model (lib/agentReady/reportAi.ts, through the one gate with
//     the spend cap), which is given ONLY the facts below;
//   - the rules in this file, which need nothing and always work. The report
//     never depends on the model: no key, budget reached, the visitor's quota
//     used up, a provider error or an answer that fails validation all end in
//     the rule-written summary, and the report says which one it is.
//
// What the model sees (reportFacts): the score, the level, the stack, the two
// halves of the score (v1.9.3: core and emerging signals), each category's points, each check's id / status / points / result code and the
// NUMERIC or boolean values of its evidence, the page's token counts, and the
// order of the plan. Nothing from the audited page's text travels: no title,
// no headings, no URL, no evidence strings. So the page cannot instruct the
// model, and the summary cannot quote the page.
//
// What comes back is validated (checkAiSummary): the schema, no links, and
// priorities that are checks open in THIS audit; over-long strings are cut. It
// is rendered as plain text.
//
// Pure: no network, no env, no server-only imports. The report page uses the
// rule writer in the browser for an audit that was not saved.

import { z } from "zod";

import { tierScores } from "./score";
import { CHECK_IDS, type Audit, type CheckId, type CheckResult } from "./types";
import { CHECK_EFFORT, CHECK_TIER } from "./weights";

export type ReportSummary = {
  headline: string;
  overview: string;
  strengths: string[];
  priorities: Array<{ id: CheckId; why: string }>;
  nextSteps: string[];
};

/** Why a report was written by the rules although AI was asked for. */
export type ReportNotice = "no_ai" | "quota" | "budget" | "error";

export type StoredReport = {
  summary: ReportSummary;
  source: "ai" | "rules";
  notice?: ReportNotice;
  model?: string;
  /** `audit.scannedAt` of the audit this was written for: a re-scan makes it stale. */
  auditAt: string;
  createdAt: string;
};

/** What the sheet has room for. The model is told these; an answer past them is cut, not refused. */
export const REPORT_LIMITS = { headline: 180, overview: 800, item: 300, maxStrengths: 4, maxPriorities: 5, maxSteps: 4 } as const;

const gainOf = (c: Pick<CheckResult, "weight" | "points">) => c.weight - c.points;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Open checks in the order they would be worked on: the plan first, then most points to gain. */
export function reportOrder(audit: Audit, plan: readonly CheckId[]): CheckResult[] {
  const open = audit.checks.filter((c) => c.status !== "pass");
  const byId = new Map(open.map((c) => [c.id, c]));
  const planned = plan.map((id) => byId.get(id)).filter((c): c is CheckResult => c !== undefined);
  const rest = open.filter((c) => !plan.includes(c.id)).sort((a, b) => gainOf(b) - gainOf(a) || CHECK_IDS.indexOf(a.id) - CHECK_IDS.indexOf(b.id));
  return [...planned, ...rest];
}

/** Numbers and booleans only: a string in the evidence may come from the audited page. */
function numericEvidence(evidence: Record<string, unknown>): Record<string, number | boolean> {
  const out: Record<string, number | boolean> = {};
  for (const [k, v] of Object.entries(evidence)) {
    if (!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(k)) continue;
    if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = round1(v);
    if (Object.keys(out).length >= 8) break;
  }
  return out;
}

export type ReportFacts = ReturnType<typeof reportFacts>;

/** Everything the model is told about the audit. See the header: derived facts only. */
export function reportFacts(audit: Audit, plan: readonly CheckId[]) {
  return {
    score: audit.score,
    level: audit.level,
    stack: audit.stack,
    // v1.9.3 — core: standards the web has used for years; emerging: conventions for agents since 2023.
    tiers: tierScores(audit.checks).map((x) => ({ tier: x.tier, score: x.score, points: round1(x.points), max: x.max })),
    categories: audit.categories.map((c) => ({ category: c.category, points: round1(c.points), max: c.max })),
    checks: audit.checks.map((c) => ({
      id: c.id,
      tier: CHECK_TIER[c.id],
      status: c.status,
      points: round1(c.points),
      max: c.weight,
      effort: CHECK_EFFORT[c.id],
      // A fixed vocabulary set by the engine (lib/agentReady/checks.ts), never text from the page.
      code: /^[a-z][a-z0-9_]{0,39}$/.test(c.code) ? c.code : "unknown",
      evidence: numericEvidence(c.evidence as Record<string, unknown>),
    })),
    page: {
      words: audit.agentView.words,
      htmlTokens: audit.agentView.htmlTokens,
      textTokens: audit.agentView.textTokens,
      markdownTokens: audit.agentView.markdownTokens,
      structuredDataTypes: audit.agentView.jsonLdTypes.length,
      headings: audit.agentView.headings.length,
    },
    fixOrder: reportOrder(audit, plan).map((c) => c.id),
    planIsCustom: plan.length > 0,
  };
}

// ── The rule writer ──────────────────────────────────────────────────────────

/** The strings the rules fill in (the `agentReady` dictionary of the interface language). */
export type ReportCopy = {
  levels: Record<Audit["level"], string>;
  levelHints: Record<Audit["level"], string>;
  categories: Record<string, string>;
  effort: Record<"S" | "M" | "L", string>;
  rules: { headline: string; overview: string; overviewAll: string; strength: string; noStrength: string; priority: string; steps: string[]; stepsAll: string[]; tiers: string; tiersGap: string };
};

const fill = (template: string, vars: Record<string, string | number>): string => template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
const num = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(1));

export function ruleSummary(audit: Audit, plan: readonly CheckId[], copy: ReportCopy): ReportSummary {
  const order = reportOrder(audit, plan);
  const pass = audit.checks.filter((c) => c.status === "pass").length;
  const gain = order.reduce((s, c) => s + gainOf(c), 0);
  const strong = audit.categories
    .filter((c) => c.score >= 80)
    .sort((a, b) => b.points - a.points)
    .slice(0, 3);
  const overview = order.length === 0 ? copy.rules.overviewAll : fill(copy.rules.overview, { pass, open: order.length, gain: num(gain) });
  // v1.9.3 — the two halves. When the basics are solid and the gap is in the new conventions, say so:
  // that is a different message from "this site is weak".
  const [core, emerging] = tierScores(audit.checks);
  const tiers = fill(core.score >= 80 && emerging.score <= core.score - 20 ? copy.rules.tiersGap : copy.rules.tiers, { core: core.score, emerging: emerging.score });
  return {
    headline: fill(copy.rules.headline, { score: audit.score, level: copy.levels[audit.level] }),
    overview: `${overview} ${tiers} ${copy.levelHints[audit.level]}`,
    strengths: strong.length > 0 ? strong.map((c) => fill(copy.rules.strength, { category: copy.categories[c.category] ?? c.category, points: num(c.points), max: c.max })) : [copy.rules.noStrength],
    priorities: order.slice(0, 3).map((c) => ({ id: c.id, why: fill(copy.rules.priority, { n: num(gainOf(c)), effort: copy.effort[CHECK_EFFORT[c.id]] }) })),
    nextSteps: order.length === 0 ? copy.rules.stepsAll : copy.rules.steps,
  };
}

// ── The model's answer ───────────────────────────────────────────────────────

/** The JSON Schema the model's output is constrained to (structured output). */
export const REPORT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "overview", "strengths", "priorities", "nextSteps"],
  properties: {
    headline: { type: "string" },
    overview: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    priorities: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "why"],
        properties: { id: { type: "string", enum: [...CHECK_IDS] }, why: { type: "string" } },
      },
    },
    nextSteps: { type: "array", items: { type: "string" } },
  },
};

/** Whitespace collapsed; a string past its limit is cut at the last sentence or word that fits. */
function tidy(value: string, max: number): string {
  const s = value.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"));
  if (sentence >= max * 0.5) return cut.slice(0, sentence + 1).trim();
  const word = cut.lastIndexOf(" ");
  return `${(word >= max * 0.5 ? cut.slice(0, word) : cut.slice(0, max - 1)).trim()}…`;
}

const text = z.string().max(4000);
const AiSummarySchema = z.object({
  headline: text,
  overview: text,
  strengths: z.array(text).max(12),
  priorities: z.array(z.object({ id: z.string().max(60), why: text })).max(21),
  nextSteps: z.array(text).max(12),
});

/** A link has no place in a summary of numbers: an answer carrying one is not used. */
const SUSPECT = /https?:\/\/|www\.|\]\(|javascript:/i;

export type AiSummaryRejection = "not_json" | "off_schema" | "link" | "empty" | "no_priority";
export type AiSummaryVerdict = { ok: true; summary: ReportSummary } | { ok: false; reason: AiSummaryRejection };

/**
 * The model's answer, checked against this audit.
 *
 * Refused (and the rule-written summary is used): not JSON, off schema, a link
 * in it, an empty headline / overview / next steps, or no usable priority
 * while checks are open.
 *
 * Repaired rather than refused (v1.9.1, after the first real answers in
 * production were all refused): a string past its limit is cut at a sentence or
 * a word, a list past its limit is cut, and a priority that is not an open
 * check of this audit is dropped. The schema the model is given cannot express
 * lengths, and a long sentence is not a reason to throw away a good summary.
 */
export function checkAiSummary(answer: string, audit: Audit): AiSummaryVerdict {
  let raw: unknown;
  try {
    raw = JSON.parse(answer);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  const parsed = AiSummarySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "off_schema" };
  const s = parsed.data;
  if ([s.headline, s.overview, ...s.strengths, ...s.nextSteps, ...s.priorities.map((p) => p.why)].some((t) => SUSPECT.test(t))) return { ok: false, reason: "link" };

  const lines = (items: string[], max: number) =>
    items
      .map((x) => tidy(x, REPORT_LIMITS.item))
      .filter((x) => x.length >= 3)
      .slice(0, max);
  const headline = tidy(s.headline, REPORT_LIMITS.headline);
  const overview = tidy(s.overview, REPORT_LIMITS.overview);
  const nextSteps = lines(s.nextSteps, REPORT_LIMITS.maxSteps);
  if (headline.length < 3 || overview.length < 3 || nextSteps.length === 0) return { ok: false, reason: "empty" };

  const open = new Set(audit.checks.filter((c) => c.status !== "pass").map((c) => c.id as string));
  const seen = new Set<string>();
  const priorities: ReportSummary["priorities"] = [];
  for (const p of s.priorities) {
    const why = tidy(p.why, REPORT_LIMITS.item);
    if (!open.has(p.id) || seen.has(p.id) || why.length < 3) continue;
    seen.add(p.id);
    priorities.push({ id: p.id as CheckId, why });
  }
  if (open.size > 0 && priorities.length === 0) return { ok: false, reason: "no_priority" };
  return { ok: true, summary: { headline, overview, strengths: lines(s.strengths, REPORT_LIMITS.maxStrengths), priorities: priorities.slice(0, REPORT_LIMITS.maxPriorities), nextSteps } };
}

/** checkAiSummary() without the reason: the summary, or null. */
export function parseAiSummary(answer: string, audit: Audit): ReportSummary | null {
  const v = checkAiSummary(answer, audit);
  return v.ok ? v.summary : null;
}

/** A stored report still describes this audit (it was not re-scanned since). */
export function isFreshReport(report: StoredReport | undefined | null, audit: Audit): report is StoredReport {
  return Boolean(report && report.auditAt === audit.scannedAt);
}
