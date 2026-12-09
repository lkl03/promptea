// lib/flow/types.ts
//
// v1.8.9 — Prompt flow: one main task at the top, split into a short tree of
// steps (sub-prompts). Steps on the same level can run in parallel; a step
// that depends on others comes below them. Each step carries a ready-to-paste
// prompt and the AI that fits it best (routed by Promptea's own deterministic
// matcher, not by the LLM).
//
// v2.0.0 (Flujo v2) adds, on the same DAG:
//   - a stable `key` per step (ids still follow the reading order and renumber
//     on every edit; keys never change, so drag ids and "done" survive edits);
//   - acceptance criteria per step (`checks`) and a validation gate attached to
//     every step that ends a branch (`gate`, lib/flow/checks.ts);
//   - `route.agentic`: the matcher saw a coding-agent task (exports turn those
//     steps into agent workers);
//   - `origin`: where the step's text came from (edits, regenerate, split);
//   - `source: "example"`: the prearmed examples (lib/flow/examples.ts).
//
// Shared by the API routes, the server planner and the client view: plain
// data, no server imports.

import type { Lang, PromptPurpose, TargetAI } from "@/lib/domain";

/** Version stamped on every plan since Flujo v2 (sessionStorage, Library, flow.json). */
export const FLOW_SCHEMA_VERSION = 2;

export const FLOW_LIMITS = {
  /** Characters of the main task the planner accepts. */
  maxTaskChars: 4000,
  minTaskChars: 12,
  minSteps: 2,
  maxSteps: 6,
  /** v2: a plan the visitor edits (split, add) may grow to this many steps. */
  maxEditedSteps: 8,
  maxTitleChars: 90,
  maxGoalChars: 260,
  /** What the planner is asked to stay under… */
  targetPromptChars: 2600,
  /** …and the hard cut (a first step can carry the whole 4,000-character task). */
  maxPromptChars: 6000,
  maxOutputChars: 220,
  maxSummaryChars: 320,
  /** v2: acceptance criteria per step, and characters per criterion. */
  maxChecks: 4,
  maxCheckChars: 160,
  /** v2: the coordinator brief (lib/flow/brief.ts) is cut here. */
  maxBriefChars: 8000,
} as const;

/** One step as the planner (AI or basic) writes it. `id` is its 1-based position. */
export type FlowStepDraft = {
  title: string;
  goal: string;
  prompt: string;
  output: string;
  /** Ids of EARLIER steps whose output this step needs. Empty = starts from the main task. */
  dependsOn: number[];
  /** v2: 2–4 short, verifiable acceptance criteria for this step's output (optional for back-compat). */
  checks?: string[];
};

export type FlowRoute = {
  target: TargetAI;
  modelId: string;
  modelLabel: string;
  productLabel: string;
  /** One short reason in the page language. */
  reason: string;
  /** Analyzer purpose for the "improve this step" handoff. */
  purpose: PromptPurpose;
  /** v2: the matcher saw a coding-agent task (Claude Code / Codex): exports make it an agent worker. */
  agentic?: boolean;
};

export type FlowStepOrigin = "ai" | "basic" | "example" | "edited" | "regenerated" | "split";

export type FlowStep = FlowStepDraft & {
  /** 1-based position in reading order (level, then column). Renumbers on edits. */
  id: number;
  /** v2: stable identity (drag ids, "done" state). Never reused inside a plan. */
  key: string;
  /** 0 = runs first (right under the main task). */
  level: number;
  route: FlowRoute;
  /** v2: the step ends a branch, so its output is validated before it is passed on. */
  gate: boolean;
  /** v2: where the step's text came from. */
  origin?: FlowStepOrigin;
};

/** Why the plan is the basic (non-AI) one. */
export const FLOW_NOTICES = ["no_ai", "budget", "quota", "busy", "error"] as const;
export type FlowNotice = (typeof FLOW_NOTICES)[number];

export type FlowSource = "ai" | "basic" | "example";

export type FlowPlan = {
  /** v2 schema marker (FLOW_SCHEMA_VERSION). */
  v: 2;
  lang: Lang;
  task: string;
  summary: string;
  steps: FlowStep[];
  /** Step ids per level, top to bottom. */
  levels: number[][];
  source: FlowSource;
  /** Claude model id when `source` is "ai". */
  model?: string;
  /** Set when `source` is "basic": why the AI did not write it. */
  notice?: FlowNotice;
  /** Set when `source` is "example": which prearmed example (lib/flow/examples.ts). */
  exampleId?: string;
};
