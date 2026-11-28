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
// What the model sees (reportFacts): the score, the level, the stack, each
// category's points, each check's id / status / points / result code and the
// NUMERIC or boolean values of its evidence, the page's token counts, and the
// order of the plan. Nothing from the audited page's text travels: no title,
// no headings, no URL, no evidence strings. So the page cannot instruct the
// model, and the summary cannot quote the page.
//
// What comes back is validated (parseAiSummary): the schema, the lengths, and
// that every priority is a check that is open in THIS audit. It is rendered as
// plain text.
//
// Pure: no network, no env, no server-only imports. The report page uses the
// rule writer in the browser for an audit that was not saved.

import { z } from "zod";

import { CHECK_IDS, type Audit, type CheckId, type CheckResult } from "./types";
import { CHECK_EFFORT } from "./weights";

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

export const REPORT_LIMITS = { headline: 140, overview: 700, item: 240, maxStrengths: 4, maxPriorities: 5, maxSteps: 4 } as const;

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
    categories: audit.categories.map((c) => ({ category: c.category, points: round1(c.points), max: c.max })),
    checks: audit.checks.map((c) => ({
      id: c.id,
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
  rules: { headline: string; overview: string; overviewAll: string; strength: string; noStrength: string; priority: string; steps: string[]; stepsAll: string[] };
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
  return {
    headline: fill(copy.rules.headline, { score: audit.score, level: copy.levels[audit.level] }),
    overview: `${overview} ${copy.levelHints[audit.level]}`,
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

const line = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(3).max(max));

const AiSummarySchema = z.object({
  headline: line(REPORT_LIMITS.headline),
  overview: line(REPORT_LIMITS.overview),
  strengths: z.array(line(REPORT_LIMITS.item)).max(8),
  priorities: z.array(z.object({ id: z.string(), why: line(REPORT_LIMITS.item) })).max(10),
  nextSteps: z.array(line(REPORT_LIMITS.item)).min(1).max(8),
});

/** Links and markup have no place in a summary of numbers: an answer carrying them is not used. */
const SUSPECT = /https?:\/\/|www\.|<[a-z!/]|\]\(|javascript:/i;

/**
 * The model's answer, checked against this audit. Null when it is not usable:
 * not JSON, off schema, a line too long, a link or markup in it, a priority
 * that is not an open check of this audit (or none, when checks are open).
 */
export function parseAiSummary(text: string, audit: Audit): ReportSummary | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = AiSummarySchema.safeParse(raw);
  if (!parsed.success) return null;
  const s = parsed.data;
  if ([s.headline, s.overview, ...s.strengths, ...s.nextSteps, ...s.priorities.map((p) => p.why)].some((t) => SUSPECT.test(t))) return null;

  const open = new Set(audit.checks.filter((c) => c.status !== "pass").map((c) => c.id as string));
  const seen = new Set<string>();
  const priorities: ReportSummary["priorities"] = [];
  for (const p of s.priorities) {
    if (!open.has(p.id)) return null;
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    priorities.push({ id: p.id as CheckId, why: p.why });
  }
  if (open.size > 0 && priorities.length === 0) return null;
  return {
    headline: s.headline,
    overview: s.overview,
    strengths: s.strengths.slice(0, REPORT_LIMITS.maxStrengths),
    priorities: priorities.slice(0, REPORT_LIMITS.maxPriorities),
    nextSteps: s.nextSteps.slice(0, REPORT_LIMITS.maxSteps),
  };
}

/** A stored report still describes this audit (it was not re-scanned since). */
export function isFreshReport(report: StoredReport | undefined | null, audit: Audit): report is StoredReport {
  return Boolean(report && report.auditAt === audit.scannedAt);
}
