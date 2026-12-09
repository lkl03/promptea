// lib/flow/edit.ts
//
// v2.0.0 (Flujo v2) — pure edit operations on a FlowPlan. Every function
// returns a NEW plan (or a reason it cannot), never mutates its input.
//
// The model. A step's `id` is its position in the CANONICAL order: rows top to
// bottom (level), and inside a row the order the visitor chose. That is the
// reading order of the tree, and it is always a valid run order, because a
// step's dependencies sit on lower rows. Placeholders inside the prompts are
// literal localized text ("[Output of step 2]"), so every edit that changes
// ids rewrites them; `key` never changes, so drag ids and "done" survive.
//
// One internal pipeline does that for every operation: plan → nodes (deps as
// keys, each node remembers its old id) → the operation → `rebuild` (levels,
// stable sort by row, new ids, placeholders rewritten in ONE pass with a
// callback, so a 1↔2 swap cannot collide, gates and rows recomputed).
//
// Routing (the best AI per step) needs the matcher and its model registry,
// which stay on the server: new or rewritten steps arrive here with their
// route already set (POST /api/flow/step), and edits keep the route until the
// client re-routes them through the same endpoint.

import { isLang, type Lang } from "@/lib/domain";
import { placeholderPattern, stepPlaceholder } from "./placeholder";
import { computeGates } from "./checks";
import { clampBlock, clampChecks, clampLine, groupByLevel, normalizeDependencies } from "./layout";
import { FLOW_LIMITS, FLOW_NOTICES, type FlowPlan, type FlowRoute, type FlowStep, type FlowStepDraft, type FlowStepOrigin } from "./types";

type L = Record<Lang, string>;

/** Text left where a removed step's output used to be pasted. */
const REMOVED: L = {
  es: "[Resultado del paso eliminado]",
  en: "[Output of the removed step]",
  pt: "[Resultado da etapa removida]",
  zh: "[已删除步骤的结果]",
};

export function removedPlaceholder(lang: Lang): string {
  return REMOVED[lang];
}

type Node = Omit<FlowStep, "id" | "level" | "gate" | "dependsOn"> & {
  /** Id in the plan this node came from (null for a new node). */
  oldId: number | null;
  depKeys: string[];
  /** Old ids this node's prompt uses with another meaning (split: N = the first half). */
  idOverrides?: Map<number, string>;
};

function toNodes(plan: FlowPlan): Node[] {
  const keyOf = new Map(plan.steps.map((s) => [s.id, s.key]));
  return plan.steps.map((step) => {
    const { id, level: _level, gate: _gate, dependsOn, ...rest } = step;
    void _level;
    void _gate;
    return { ...rest, oldId: id, depKeys: dependsOn.map((d) => keyOf.get(d)).filter((k): k is string => Boolean(k)) };
  });
}

/** Rewrite every placeholder of `lang` through `map` (old id → new id); unknown ids become the removed marker. */
export function renumberPlaceholders(prompt: string, lang: Lang, map: ReadonlyMap<number, number>): string {
  return prompt.replace(placeholderPattern(lang), (match, raw: string) => {
    const next = map.get(Number(raw));
    return next === undefined ? REMOVED[lang] : stepPlaceholder(lang, next);
  });
}

/** Ids a prompt mentions through placeholders, in order of first mention. */
export function mentionedIds(prompt: string, lang: Lang): number[] {
  const out: number[] = [];
  for (const m of prompt.matchAll(placeholderPattern(lang))) {
    const id = Number(m[1]);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** Earlier steps the prompt still mentions although the step no longer uses them (a warning, not an error). */
export function staleMentions(step: Pick<FlowStep, "id" | "prompt" | "dependsOn">, lang: Lang): number[] {
  return mentionedIds(step.prompt, lang).filter((id) => id !== step.id && !step.dependsOn.includes(id));
}

/** Dependencies the prompt never mentions: the visitor would not know where to paste them. */
export function missingMentions(step: Pick<FlowStep, "prompt" | "dependsOn">, lang: Lang): number[] {
  const mentioned = new Set(mentionedIds(step.prompt, lang));
  return step.dependsOn.filter((id) => !mentioned.has(id));
}

function rebuild(plan: FlowPlan, nodes: Node[]): FlowPlan {
  const lang = plan.lang;
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const memo = new Map<string, number>();
  const levelOf = (key: string, trail: Set<string> = new Set()): number => {
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (trail.has(key)) return 0; // a cycle cannot be built by the operations below; stay finite anyway
    trail.add(key);
    const deps = (byKey.get(key)?.depKeys ?? []).filter((d) => byKey.has(d) && d !== key);
    const level = deps.length === 0 ? 0 : 1 + Math.max(...deps.map((d) => levelOf(d, trail)));
    trail.delete(key);
    memo.set(key, level);
    return level;
  };
  const order = nodes
    .map((n, i) => ({ n, i, level: levelOf(n.key) }))
    .sort((a, b) => a.level - b.level || a.i - b.i);
  const idOfKey = new Map(order.map((o, i) => [o.n.key, i + 1]));
  const idMap = new Map<number, number>();
  for (const { n } of order) if (n.oldId !== null) idMap.set(n.oldId, idOfKey.get(n.key)!);

  const steps: FlowStep[] = order.map(({ n, level }, i) => {
    const { oldId: _oldId, depKeys, idOverrides, ...rest } = n;
    void _oldId;
    let map: ReadonlyMap<number, number> = idMap;
    if (idOverrides && idOverrides.size > 0) {
      const local = new Map(idMap);
      for (const [old, key] of idOverrides) {
        const id = idOfKey.get(key);
        if (id !== undefined) local.set(old, id);
      }
      map = local;
    }
    const dependsOn = [...new Set(depKeys.filter((k) => byKey.has(k) && k !== n.key).map((k) => idOfKey.get(k)!))].sort((a, b) => a - b);
    return { ...rest, id: i + 1, level, dependsOn, prompt: renumberPlaceholders(n.prompt, lang, map), gate: false };
  });
  const gates = computeGates(steps.map((s) => s.dependsOn));
  steps.forEach((s, i) => (s.gate = gates[i]!));
  return { ...plan, steps, levels: groupByLevel(steps.map((s) => s.level)) };
}

/** Re-derive ids, rows, gates and placeholders from the current order (idempotent on a canonical plan). */
export function normalizePlan(plan: FlowPlan): FlowPlan {
  return rebuild(plan, toNodes(plan));
}

/** A key no step of the plan uses. Deterministic: `x<n>` above the highest number in use. */
export function newKey(plan: Pick<FlowPlan, "steps">, taken: readonly string[] = []): string {
  const keys = [...plan.steps.map((s) => s.key), ...taken];
  const max = keys.reduce((m, k) => Math.max(m, Number(/(\d+)$/.exec(k)?.[1] ?? 0)), 0);
  return `x${max + 1}`;
}

const stepByKey = (plan: FlowPlan, key: string) => plan.steps.find((s) => s.key === key);

/** Every step that (directly or not) uses this one. */
export function descendantsOf(plan: FlowPlan, key: string): Set<string> {
  const out = new Set<string>();
  const start = stepByKey(plan, key);
  if (!start) return out;
  const queue = [start.id];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const s of plan.steps) {
      if (s.dependsOn.includes(id) && !out.has(s.key)) {
        out.add(s.key);
        queue.push(s.id);
      }
    }
  }
  return out;
}

// ── Moving ──────────────────────────────────────────────────────────────────

export type PlaceCheck =
  | { ok: true }
  /** A step it uses would come after it. */
  | { ok: false; reason: "needs"; id: number }
  /** A step that uses it would come before it. */
  | { ok: false; reason: "neededBy"; id: number }
  /** Rows follow the dependencies: a step changes row by changing what it uses. */
  | { ok: false; reason: "row" };

/** May the step go to this 0-based position of the run order? Only inside its own row. */
export function canPlaceAt(plan: FlowPlan, key: string, index: number): PlaceCheck {
  const step = stepByKey(plan, key);
  if (!step) return { ok: false, reason: "row" };
  const positions = plan.steps.map((s, i) => (s.level === step.level ? i : -1)).filter((i) => i >= 0);
  const start = positions[0]!;
  const end = positions[positions.length - 1]!;
  if (index >= start && index <= end) return { ok: true };
  if (index < start) {
    const blocking = plan.steps.filter((s, i) => i >= index && step.dependsOn.includes(s.id));
    const last = blocking[blocking.length - 1];
    return last ? { ok: false, reason: "needs", id: last.id } : { ok: false, reason: "row" };
  }
  const blocking = plan.steps.find((s, i) => i <= index && s.dependsOn.includes(step.id));
  return blocking ? { ok: false, reason: "neededBy", id: blocking.id } : { ok: false, reason: "row" };
}

/** Move a step to a 0-based position of the run order. Null when the position is not allowed. */
export function moveStep(plan: FlowPlan, key: string, toIndex: number): FlowPlan | null {
  const from = plan.steps.findIndex((s) => s.key === key);
  if (from < 0) return null;
  const to = Math.max(0, Math.min(plan.steps.length - 1, Math.trunc(toIndex)));
  if (to === from) return plan;
  if (!canPlaceAt(plan, key, to).ok) return null;
  const nodes = toNodes(plan);
  const [moved] = nodes.splice(from, 1);
  nodes.splice(to, 0, moved!);
  return rebuild(plan, nodes);
}

/** Swap with the previous (-1) or next (+1) step of the same row. Null at the row's edge. */
export function moveWithinRow(plan: FlowPlan, key: string, dir: -1 | 1): FlowPlan | null {
  const step = stepByKey(plan, key);
  if (!step) return null;
  const row = plan.steps.filter((s) => s.level === step.level);
  const at = row.findIndex((s) => s.key === key);
  const other = row[at + dir];
  if (!other) return null;
  return moveStep(plan, key, plan.steps.indexOf(other));
}

// ── Dependencies ────────────────────────────────────────────────────────────

/**
 * Set what a step uses (by id). Self-references, unknown ids and anything that
 * already uses this step (a cycle) are dropped. A new dependency whose
 * placeholder the prompt does not mention gets one appended, under the
 * dependency's title; a removed one leaves the text (staleMentions warns).
 */
export function setDependencies(plan: FlowPlan, key: string, depIds: readonly number[]): FlowPlan | null {
  const step = stepByKey(plan, key);
  if (!step) return null;
  const blocked = descendantsOf(plan, key);
  const allowed = new Set(plan.steps.filter((s) => s.key !== key && !blocked.has(s.key)).map((s) => s.id));
  const next = [...new Set(depIds.map((d) => Math.trunc(Number(d))))].filter((d) => allowed.has(d)).sort((a, b) => a - b);
  const colon = plan.lang === "zh" ? "：" : ":";
  const mentioned = new Set(mentionedIds(step.prompt, plan.lang));
  const additions = next
    .filter((id) => !mentioned.has(id))
    .map((id) => `${plan.steps[id - 1]!.title}${colon}\n${stepPlaceholder(plan.lang, id)}`);
  const keyOf = new Map(plan.steps.map((s) => [s.id, s.key]));
  const nodes = toNodes(plan).map((n) =>
    n.key === key
      ? {
          ...n,
          depKeys: next.map((id) => keyOf.get(id)!),
          prompt: additions.length > 0 ? clampBlock(`${n.prompt}\n\n${additions.join("\n\n")}`, FLOW_LIMITS.maxPromptChars) : n.prompt,
          origin: "edited" as const,
        }
      : n
  );
  return rebuild(plan, nodes);
}

// ── Adding, removing, editing ───────────────────────────────────────────────

export type NewStep = Omit<FlowStepDraft, "dependsOn"> & { route: FlowRoute };

/** Add a step that uses `afterKey` (or the main task when null). Null at the 8-step cap. */
export function addStep(plan: FlowPlan, afterKey: string | null, step: NewStep, key = newKey(plan)): FlowPlan | null {
  if (plan.steps.length >= FLOW_LIMITS.maxEditedSteps) return null;
  if (afterKey !== null && !stepByKey(plan, afterKey)) return null;
  const nodes = toNodes(plan);
  const node: Node = {
    key,
    title: clampLine(step.title, FLOW_LIMITS.maxTitleChars),
    goal: clampLine(step.goal, FLOW_LIMITS.maxGoalChars),
    prompt: clampBlock(step.prompt, FLOW_LIMITS.maxPromptChars),
    output: clampLine(step.output, FLOW_LIMITS.maxOutputChars),
    checks: clampChecks(step.checks),
    route: step.route,
    origin: "edited",
    oldId: null,
    depKeys: afterKey ? [afterKey] : [],
  };
  const at = afterKey ? nodes.findIndex((n) => n.key === afterKey) + 1 : nodes.length;
  nodes.splice(at, 0, node);
  return rebuild(plan, nodes);
}

export type RemoveResult = { ok: true; plan: FlowPlan } | { ok: false; reason: "min" } | { ok: false; reason: "dependents"; ids: number[] };

/**
 * Remove a step. Blocked while other steps use it, unless `rewire`: then they
 * inherit what it used, and where their prompts pasted its output they now
 * get its inputs' placeholders (or the removed marker when it had none).
 */
export function removeStep(plan: FlowPlan, key: string, rewire = false): RemoveResult {
  const step = stepByKey(plan, key);
  if (!step || plan.steps.length <= FLOW_LIMITS.minSteps) return { ok: false, reason: "min" };
  const dependents = plan.steps.filter((s) => s.dependsOn.includes(step.id));
  if (dependents.length > 0 && !rewire) return { ok: false, reason: "dependents", ids: dependents.map((s) => s.id) };
  const own = placeholderPattern(plan.lang);
  const inherited = step.dependsOn.map((id) => stepPlaceholder(plan.lang, id)).join("\n");
  const keyOf = new Map(plan.steps.map((s) => [s.id, s.key]));
  const nodes = toNodes(plan)
    .filter((n) => n.key !== key)
    .map((n) => {
      if (!n.depKeys.includes(key)) return n;
      return {
        ...n,
        depKeys: [...n.depKeys.filter((k) => k !== key), ...step.dependsOn.map((id) => keyOf.get(id)!)],
        prompt: inherited ? n.prompt.replace(own, (m, raw: string) => (Number(raw) === step.id ? inherited : m)) : n.prompt,
        origin: "edited" as const,
      };
    });
  return { ok: true, plan: rebuild(plan, nodes) };
}

export type StepPatch = Partial<Pick<FlowStep, "title" | "goal" | "prompt" | "output" | "checks" | "route">>;

/** Edit a step's texts (and, from the server, its new route). Fields are clamped like the planner's. */
export function editStepFields(plan: FlowPlan, key: string, patch: StepPatch): FlowPlan | null {
  const step = stepByKey(plan, key);
  if (!step) return null;
  const textChanged = (["title", "goal", "prompt", "output", "checks"] as const).some((f) => f in patch);
  const next: FlowStep = {
    ...step,
    ...(patch.title !== undefined ? { title: clampLine(patch.title, FLOW_LIMITS.maxTitleChars) } : {}),
    ...(patch.goal !== undefined ? { goal: clampLine(patch.goal, FLOW_LIMITS.maxGoalChars) } : {}),
    ...(patch.prompt !== undefined ? { prompt: clampBlock(patch.prompt, FLOW_LIMITS.maxPromptChars) } : {}),
    ...(patch.output !== undefined ? { output: clampLine(patch.output, FLOW_LIMITS.maxOutputChars) } : {}),
    ...(patch.checks !== undefined ? { checks: clampChecks(patch.checks) } : {}),
    ...(patch.route ? { route: patch.route } : {}),
    ...(textChanged ? { origin: "edited" as const } : {}),
  };
  if (next.title.length === 0) next.title = step.title;
  return { ...plan, steps: plan.steps.map((s) => (s.key === key ? next : s)) };
}

/** Routes computed by the server for some steps (by key). Steps not listed keep theirs. */
export function applyRoutes(plan: FlowPlan, routes: Readonly<Record<string, FlowRoute>>): FlowPlan {
  return { ...plan, steps: plan.steps.map((s) => (routes[s.key] ? { ...s, route: routes[s.key]! } : s)) };
}

/**
 * True when both plans number the same steps the same way: same keys at the
 * same ids, with the same dependencies. Drafts from POST /api/flow/step are
 * written in the numbering of the plan the request was made from, so they may
 * only be applied (replaceStep) to a plan for which this still holds. Text,
 * route or "done" changes keep it; a split, remove, add or reorder breaks it.
 */
export function sameNumbering(a: FlowPlan, b: FlowPlan): boolean {
  if (a === b) return true;
  if (a.steps.length !== b.steps.length) return false;
  const byId = new Map(b.steps.map((s) => [s.id, s]));
  return a.steps.every((s) => {
    const other = byId.get(s.id);
    return Boolean(other) && other!.key === s.key && other!.dependsOn.length === s.dependsOn.length && other!.dependsOn.every((d, i) => d === s.dependsOn[i]);
  });
}

export type RoutedDraft = Omit<FlowStepDraft, "dependsOn"> & { route: FlowRoute };

/**
 * Replace one step with the server's rewrite: one draft (regenerate) or two
 * (split). The drafts are written in the frame of the original step N: they
 * use the same placeholders for its inputs, and the second half of a split
 * names the first half's output with placeholder N. The second half (or the
 * regenerated step) keeps the original key and output contract, so every
 * step downstream keeps working; the first half gets a new key.
 */
export function replaceStep(plan: FlowPlan, key: string, drafts: readonly RoutedDraft[], newKeyFor = newKey(plan)): FlowPlan | null {
  const step = stepByKey(plan, key);
  if (!step || drafts.length < 1 || drafts.length > 2) return null;
  if (drafts.length === 2 && plan.steps.length >= FLOW_LIMITS.maxEditedSteps) return null;
  const clean = (d: RoutedDraft) => ({
    title: clampLine(d.title, FLOW_LIMITS.maxTitleChars) || step.title,
    goal: clampLine(d.goal, FLOW_LIMITS.maxGoalChars),
    prompt: clampBlock(d.prompt, FLOW_LIMITS.maxPromptChars),
    output: clampLine(d.output, FLOW_LIMITS.maxOutputChars) || step.output,
    checks: clampChecks(d.checks),
    route: d.route,
  });
  if (drafts.some((d) => clampBlock(d.prompt, FLOW_LIMITS.maxPromptChars).length < 20)) return null;
  const nodes = toNodes(plan);
  const at = nodes.findIndex((n) => n.key === key);
  const original = nodes[at]!;
  if (drafts.length === 1) {
    nodes[at] = { ...original, ...clean(drafts[0]!), origin: "regenerated" };
    return rebuild(plan, nodes);
  }
  const first: Node = { ...clean(drafts[0]!), key: newKeyFor, origin: "split", oldId: null, depKeys: [...original.depKeys] };
  const second: Node = {
    ...original,
    ...clean(drafts[1]!),
    origin: "split",
    depKeys: [newKeyFor, ...original.depKeys],
    idOverrides: new Map([[step.id, newKeyFor]]),
  };
  nodes.splice(at, 1, first, second);
  return rebuild(plan, nodes);
}

// ── Migration (sessionStorage v1, Library entries, flow.json) ───────────────

const str = (v: unknown): string => (typeof v === "string" ? v : "");

function parseRoute(v: unknown): FlowRoute | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (typeof o.target !== "string" || typeof o.productLabel !== "string" || typeof o.modelId !== "string") return null;
  return {
    target: o.target as FlowRoute["target"],
    modelId: o.modelId,
    modelLabel: str(o.modelLabel) || o.productLabel,
    productLabel: o.productLabel,
    reason: str(o.reason),
    purpose: (str(o.purpose) || "general") as FlowRoute["purpose"],
    agentic: o.agentic === true,
  };
}

const ORIGINS: readonly FlowStepOrigin[] = ["ai", "basic", "example", "edited", "regenerated", "split"];

/**
 * Accept a stored plan of any version (v1: no keys, gates or checks) and
 * return a canonical v2 plan plus the "done" keys. `done` may be v1 ids
 * (numbers) or v2 keys (strings). Anything unusable → null.
 */
export function migratePlan(raw: unknown, done: unknown = []): { plan: FlowPlan; done: string[] } | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (!isLang(o.lang) || typeof o.task !== "string" || !Array.isArray(o.steps)) return null;
  const lang = o.lang;
  const rawSteps = o.steps.slice(0, FLOW_LIMITS.maxEditedSteps) as unknown[];
  const keys = new Set<string>();
  const steps: FlowStep[] = [];
  for (const [i, s] of rawSteps.entries()) {
    if (!s || typeof s !== "object") return null;
    const r = s as Record<string, unknown>;
    const route = parseRoute(r.route);
    const title = clampLine(str(r.title), FLOW_LIMITS.maxTitleChars);
    const prompt = clampBlock(str(r.prompt), FLOW_LIMITS.maxPromptChars);
    if (!route || !title || !prompt) return null;
    let key = typeof r.key === "string" && /^[a-z0-9]{1,12}$/i.test(r.key) ? r.key : `s${i + 1}`;
    if (keys.has(key)) key = `m${i + 1}`;
    keys.add(key);
    steps.push({
      id: i + 1,
      key,
      title,
      goal: clampLine(str(r.goal), FLOW_LIMITS.maxGoalChars),
      prompt,
      output: clampLine(str(r.output), FLOW_LIMITS.maxOutputChars),
      dependsOn: Array.isArray(r.dependsOn) ? (r.dependsOn as number[]) : [],
      checks: clampChecks(r.checks),
      level: 0,
      route,
      gate: false,
      ...(ORIGINS.includes(r.origin as FlowStepOrigin) ? { origin: r.origin as FlowStepOrigin } : {}),
    });
  }
  if (steps.length < FLOW_LIMITS.minSteps) return null;
  // v1 ids are positions and deps only point backwards: normalize, then let the pipeline order rows.
  const deps = normalizeDependencies(steps);
  steps.forEach((s, i) => (s.dependsOn = deps[i]!));
  const source = o.source === "ai" || o.source === "example" ? o.source : "basic";
  const base: FlowPlan = {
    v: 2,
    lang,
    task: clampBlock(o.task, FLOW_LIMITS.maxTaskChars),
    summary: clampLine(str(o.summary), FLOW_LIMITS.maxSummaryChars),
    steps,
    levels: [],
    source,
    ...(typeof o.model === "string" ? { model: o.model.slice(0, 80) } : {}),
    ...((FLOW_NOTICES as readonly string[]).includes(o.notice as string) ? { notice: o.notice as FlowPlan["notice"] } : {}),
    ...(typeof o.exampleId === "string" ? { exampleId: o.exampleId.slice(0, 40) } : {}),
  };
  const plan = normalizePlan(base);
  const doneList = Array.isArray(done) ? done : [];
  const byOldId = new Map(steps.map((s) => [s.id, s.key]));
  const validKeys = new Set(plan.steps.map((s) => s.key));
  const doneKeys = doneList
    .map((d) => (typeof d === "number" ? byOldId.get(d) : typeof d === "string" ? d : undefined))
    .filter((k): k is string => typeof k === "string" && validKeys.has(k));
  return { plan, done: [...new Set(doneKeys)] };
}
