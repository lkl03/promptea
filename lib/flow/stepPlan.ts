// lib/flow/stepPlan.ts
//
// v2.0.0 (Flujo v2) — regenerate or split ONE step of a flow. Server-only.
//
//   1. Claude rewrites the step (budget feature "flow_step": its own per-visitor
//      quota, 30 a day by default, so it never eats the 12 flows a day);
//   2. when Claude is not available: "split" falls back to a deterministic
//      pair (the step as a first pass + a review against its criteria);
//      "regenerate" has no honest fallback, so it answers with a notice and
//      the page disables the button until the next plan.
// The drafts come back in the frame of the target step N (lib/flow/edit.ts
// replaceStep): inputs keep their placeholders, the second half of a split
// names the first half with placeholder N. Placeholders outside that set are
// replaced by the removed marker, and a missing input placeholder is appended,
// so a sloppy answer can never wire a step to the wrong output.
// Never throws.

import { z } from "zod";
import type { Lang } from "@/lib/domain";
import { neutralizeInjection } from "@/lib/engine/sanitize";
import { callClaudeJson } from "@/lib/ai/claude";
import type { BudgetStore } from "@/lib/ai/budget";
import { placeholderPattern, stepPlaceholder } from "./placeholder";
import { buildCheckPrompt, checksOf } from "./checks";
import { removedPlaceholder } from "./edit";
import { clampBlock, clampChecks, clampLine } from "./layout";
import { FLOW_DEFAULT_MODEL, noticeFor } from "./plan";
import { FLOW_STEP_JSON_SCHEMA, FLOW_STEP_SYSTEM, flowStepDynamicRules, flowStepUserMessage, type StepAction, type StepOutline } from "./stepPrompt";
import { FLOW_LIMITS, type FlowNotice, type FlowStepDraft } from "./types";

export type StepDraft = Omit<FlowStepDraft, "dependsOn">;

export type RebuildArgs = {
  action: StepAction;
  task: string;
  lang: Lang;
  stepId: number;
  steps: StepOutline[];
  prompt: string;
  checks?: string[];
  note?: string;
  userKey: string | null;
  llmAllowed: boolean;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  store?: BudgetStore;
  env?: Record<string, string | undefined>;
};

export type RebuildResult = { drafts: StepDraft[]; source: "ai" | "basic"; notice?: FlowNotice; model?: string };

/** Model, output cap, effort and timeout of a step rewrite (env-tunable, clamped). */
export function flowStepCallConfig(env: Record<string, string | undefined> = process.env) {
  const n = (name: string, fallback: number, min: number, max: number) => {
    const v = Number(env[name]);
    return Number.isFinite(v) && v > 0 ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;
  };
  return {
    model: (env.AI_FLOW_STEP_MODEL ?? env.AI_FLOW_MODEL ?? "").trim() || FLOW_DEFAULT_MODEL,
    maxTokens: n("AI_FLOW_STEP_MAX_TOKENS", 1500, 500, 4000),
    timeoutMs: n("AI_FLOW_STEP_TIMEOUT_MS", 20_000, 5_000, 55_000),
  };
}

const AiStepSchema = z.object({
  steps: z
    .array(z.object({ title: z.string(), goal: z.string(), prompt: z.string(), output: z.string(), checks: z.array(z.string()).max(8).optional() }))
    .min(1)
    .max(2),
});

/**
 * Keep only the placeholders a draft may use; append the inputs it forgot.
 * `allowed` = the target's inputs (+ N for the second half of a split).
 */
export function wireDraft(prompt: string, lang: Lang, allowed: readonly number[], required: readonly number[], labels: ReadonlyMap<number, string>): string {
  const ok = new Set(allowed);
  let text = prompt.replace(placeholderPattern(lang), (m, raw: string) => (ok.has(Number(raw)) ? m : removedPlaceholder(lang)));
  const mentioned = new Set([...text.matchAll(placeholderPattern(lang))].map((m) => Number(m[1])));
  const colon = lang === "zh" ? "：" : ":";
  const missing = required.filter((id) => !mentioned.has(id));
  if (missing.length > 0) {
    text = `${text}\n\n${missing.map((id) => `${labels.get(id) || stepPlaceholder(lang, id)}${colon}\n${stepPlaceholder(lang, id)}`).join("\n\n")}`;
  }
  return clampBlock(text, FLOW_LIMITS.maxPromptChars);
}

/** Parse Claude's answer for this action; null when it is not usable. */
export function parseAiStep(text: string, args: Pick<RebuildArgs, "action" | "lang" | "stepId" | "steps">): StepDraft[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = AiStepSchema.safeParse(raw);
  if (!parsed.success) return null;
  const want = args.action === "split" ? 2 : 1;
  if (parsed.data.steps.length !== want) return null;
  const target = args.steps[args.stepId - 1];
  if (!target) return null;
  const inputs = target.dependsOn;
  const labels = new Map(inputs.map((id) => [id, args.steps[id - 1]?.title ?? ""]));
  labels.set(args.stepId, clampLine(parsed.data.steps[0]!.title, FLOW_LIMITS.maxTitleChars));
  const drafts = parsed.data.steps.map((s, i) => {
    const second = args.action === "split" && i === 1;
    const allowed = second ? [...inputs, args.stepId] : inputs;
    const required = second ? [args.stepId] : inputs;
    return {
      title: clampLine(s.title, FLOW_LIMITS.maxTitleChars),
      goal: clampLine(s.goal, FLOW_LIMITS.maxGoalChars),
      prompt: wireDraft(s.prompt, args.lang, allowed, required, labels),
      // The second half of a split (and a regenerated step) keeps the promised output.
      output: clampLine(second || args.action === "regenerate" ? target.output || s.output : s.output, FLOW_LIMITS.maxOutputChars),
      checks: clampChecks(s.checks ?? []),
    };
  });
  if (drafts.some((d) => !d.title || d.prompt.length < 20)) return null;
  return drafts;
}

type L = Record<Lang, string>;
const FIRST_PASS: L = { es: "primera versión", en: "first pass", pt: "primeira versão", zh: "初版" };
const REVIEW: L = { es: "Revisar", en: "Review", pt: "Revisar", zh: "复查" };
const REVIEW_GOAL: L = {
  es: "Revisar la primera versión contra sus criterios y dejarla corregida.",
  en: "Check the first pass against its criteria and fix it.",
  pt: "Revisar a primeira versão contra os critérios e deixá-la corrigida.",
  zh: "对照标准检查初版并修正。",
};
const DRAFT_OUTPUT: L = { es: "Una primera versión de: {o}", en: "A first pass at: {o}", pt: "Uma primeira versão de: {o}", zh: "初版：{o}" };
const REVIEW_CHECKS: L[] = [
  { es: "Cada criterio quedó marcado como cumple", en: "Every criterion is marked as passing", pt: "Cada critério ficou marcado como atende", zh: "每条标准都标记为通过" },
  { es: "Las correcciones están aplicadas en la versión final", en: "The fixes are applied in the final version", pt: "As correções estão aplicadas na versão final", zh: "修正已体现在最终版本中" },
];

/** The deterministic split: the step as a first pass, then a review against its criteria. */
export function basicSplit(args: Pick<RebuildArgs, "lang" | "stepId" | "steps" | "prompt" | "checks">): StepDraft[] {
  const lang = args.lang;
  const target = args.steps[args.stepId - 1]!;
  const sep = lang === "zh" ? "：" : ": ";
  const checks = checksOf({ output: target.output, checks: args.checks }, lang);
  const output = target.output.replace(/[.。]\s*$/, "");
  return [
    {
      title: clampLine(`${target.title} (${FIRST_PASS[lang]})`, FLOW_LIMITS.maxTitleChars),
      goal: target.goal,
      prompt: args.prompt,
      output: clampLine(DRAFT_OUTPUT[lang].replace("{o}", output), FLOW_LIMITS.maxOutputChars),
      checks,
    },
    {
      title: clampLine(`${REVIEW[lang]}${sep}${target.title}`, FLOW_LIMITS.maxTitleChars),
      goal: REVIEW_GOAL[lang],
      prompt: buildCheckPrompt({ id: args.stepId, output: target.output, checks }, lang),
      output: target.output,
      checks: REVIEW_CHECKS.map((c) => c[lang]),
    },
  ];
}

export async function rebuildStep(args: RebuildArgs): Promise<RebuildResult> {
  const env = args.env ?? process.env;
  const fallback = (notice: FlowNotice): RebuildResult =>
    args.action === "split" ? { drafts: basicSplit(args), source: "basic", notice } : { drafts: [], source: "basic", notice };

  if (!args.steps[args.stepId - 1]) return fallback("error");
  if (!args.llmAllowed) return fallback("no_ai");

  // Development only: a fixed "AI" answer so the page can be reviewed without a key.
  if (env.NODE_ENV === "development" && env.FLOW_DEV_FIXTURE === "1") {
    const model = `${FLOW_DEFAULT_MODEL} (fixture)`;
    if (args.action === "split") return { drafts: basicSplit(args), source: "ai", model };
    const target = args.steps[args.stepId - 1]!;
    return {
      drafts: [{ title: target.title, goal: target.goal, prompt: args.prompt, output: target.output, checks: checksOf({ output: target.output, checks: args.checks }, args.lang) }],
      source: "ai",
      model,
    };
  }

  const config = flowStepCallConfig(env);
  const outcome = await callClaudeJson({
    feature: "flow_step",
    model: config.model,
    systemCacheable: FLOW_STEP_SYSTEM,
    systemDynamic: flowStepDynamicRules(args.lang),
    messages: [
      {
        role: "user",
        content: flowStepUserMessage({
          action: args.action,
          task: neutralizeInjection(args.task).clean,
          steps: args.steps,
          stepId: args.stepId,
          prompt: neutralizeInjection(args.prompt).clean,
          note: args.note ? neutralizeInjection(args.note).clean : undefined,
          lang: args.lang,
        }),
      },
    ],
    jsonSchema: FLOW_STEP_JSON_SCHEMA,
    maxTokens: config.maxTokens,
    effort: "low",
    timeoutMs: config.timeoutMs,
    userKey: args.userKey,
    signal: args.signal,
    fetchImpl: args.fetchImpl,
    store: args.store,
    env,
  });
  if (!outcome.ok) return fallback(noticeFor(outcome.reason));
  const drafts = parseAiStep(outcome.text, args);
  if (!drafts) return fallback("error");
  return { drafts, source: "ai", model: outcome.model };
}
