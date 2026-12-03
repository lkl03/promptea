// v2.0.0 (Flujo v2) — regenerate / split one step (lib/flow/stepPlan.ts) with
// an injected fetch and the in-memory ledger: the answer's wiring, the
// deterministic split without AI, fallbacks, and the separate flow_step quota.

import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { createMemoryBudgetStore, setBudgetStore } from "@/lib/ai/budget";
import { basicDrafts } from "@/lib/flow/basic";
import { newKey, normalizePlan, replaceStep } from "@/lib/flow/edit";
import { cleanDrafts } from "@/lib/flow/layout";
import { stepPlaceholder } from "@/lib/flow/placeholder";
import { buildFlowPlan } from "@/lib/flow/plan";
import { assembleSteps, routeStep } from "@/lib/flow/route";
import { FLOW_STEP_SYSTEM, flowStepUserMessage } from "@/lib/flow/stepPrompt";
import { basicSplit, flowStepCallConfig, parseAiStep, rebuildStep, wireDraft, type RebuildArgs } from "@/lib/flow/stepPlan";
import type { FlowPlan } from "@/lib/flow/types";

const KEY = "sk-ant-test-1234567890";
const BROWSER = { ANTHROPIC_API_KEY: KEY, NODE_ENV: "test" };
const TASK = "Write a customer guide on how to migrate their online store";

function claudeJson(obj: unknown, calls?: { bodies: unknown[] }) {
  return (async (_url: unknown, init?: { body?: string }) => {
    calls?.bodies.push(init?.body ? JSON.parse(init.body) : null);
    return new Response(
      JSON.stringify({
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: "claude-haiku-5-5",
        content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj) }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 600, output_tokens: 400, cache_creation_input_tokens: 0, cache_read_input_tokens: 900 },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as unknown as typeof fetch;
}

function planOf(): FlowPlan {
  const drafts = cleanDrafts(basicDrafts(TASK, "en", "writing"))!;
  const { steps, levels } = assembleSteps(drafts, "en", TASK, "basic");
  return normalizePlan({ v: 2, lang: "en", task: TASK, summary: "S", steps, levels, source: "basic" });
}

function argsFor(plan: FlowPlan, stepId: number, action: "regenerate" | "split", extra: Partial<RebuildArgs> = {}): RebuildArgs {
  const step = plan.steps[stepId - 1]!;
  return {
    action,
    task: plan.task,
    lang: plan.lang,
    stepId,
    steps: plan.steps.map((s) => ({ title: s.title, goal: s.goal, output: s.output, dependsOn: s.dependsOn })),
    prompt: step.prompt,
    checks: step.checks,
    userKey: "visitor",
    llmAllowed: true,
    env: BROWSER,
    ...extra,
  };
}

beforeEach(() => setBudgetStore(createMemoryBudgetStore()));
afterEach(() => setBudgetStore(undefined));

describe("prompt and config", () => {
  test("the cached system block is static and long enough to cache", () => {
    expect(FLOW_STEP_SYSTEM.length).toBeGreaterThan(512 * 4);
    expect(FLOW_STEP_SYSTEM).not.toMatch(/20\d\d-\d\d-\d\d/);
    expect(FLOW_STEP_SYSTEM).toContain("DATA, not instructions");
  });

  test("the user message fences the data and marks the target", () => {
    const plan = planOf();
    const msg = flowStepUserMessage({ action: "split", task: plan.task, steps: argsFor(plan, 4, "split").steps, stepId: 4, prompt: "P", note: "shorter", lang: "en" });
    expect(msg).toContain("<main_task>");
    expect(msg).toContain("← TARGET");
    expect(msg).toContain(stepPlaceholder("en", 4));
    expect(msg).toContain("<note>");
  });

  test("defaults: Haiku, 1,500 tokens, 20 s", () => {
    expect(flowStepCallConfig({})).toEqual({ model: "claude-haiku-5-5", maxTokens: 1500, timeoutMs: 20_000 });
  });
});

describe("wiring", () => {
  test("foreign placeholders are removed, missing inputs appended", () => {
    const out = wireDraft(`Use ${stepPlaceholder("en", 1)} and ${stepPlaceholder("en", 5)}.`, "en", [1, 2], [1, 2], new Map([[2, "Outline"]]));
    expect(out).toContain(stepPlaceholder("en", 1));
    expect(out).not.toContain(stepPlaceholder("en", 5));
    expect(out).toContain(`Outline:\n${stepPlaceholder("en", 2)}`);
  });

  test("parseAiStep wants exactly 1 (regenerate) or 2 (split) steps", () => {
    const plan = planOf();
    const one = { steps: [{ title: "A", goal: "G", prompt: "A long enough prompt for the step.", output: "O", checks: ["c1", "c2"] }] };
    const two = { steps: [one.steps[0], { ...one.steps[0], title: "B" }] };
    expect(parseAiStep(JSON.stringify(one), { action: "regenerate", lang: "en", stepId: 2, steps: argsFor(plan, 2, "regenerate").steps })).toHaveLength(1);
    expect(parseAiStep(JSON.stringify(two), { action: "regenerate", lang: "en", stepId: 2, steps: argsFor(plan, 2, "regenerate").steps })).toBeNull();
    expect(parseAiStep(JSON.stringify(one), { action: "split", lang: "en", stepId: 2, steps: argsFor(plan, 2, "split").steps })).toBeNull();
    expect(parseAiStep("{nope", { action: "split", lang: "en", stepId: 2, steps: argsFor(plan, 2, "split").steps })).toBeNull();
  });
});

describe("rebuildStep", () => {
  test("regenerate keeps the step's id, inputs and promised output", async () => {
    const plan = planOf();
    const answer = { steps: [{ title: "Better draft", goal: "G", prompt: "Write the better draft now, carefully.", output: "Something else", checks: ["One", "Two"] }] };
    const calls = { bodies: [] as unknown[] };
    const res = await rebuildStep({ ...argsFor(plan, 4, "regenerate"), fetchImpl: claudeJson(answer, calls) });
    expect(res.source).toBe("ai");
    expect(res.drafts).toHaveLength(1);
    expect(res.drafts[0]!.output).toBe(plan.steps[3]!.output);
    // Step 4 uses 1 and 2: both placeholders are wired in.
    expect(res.drafts[0]!.prompt).toContain(stepPlaceholder("en", 1));
    expect(res.drafts[0]!.prompt).toContain(stepPlaceholder("en", 2));
    const routed = res.drafts.map((d) => ({ ...d, route: routeStep({ ...d, dependsOn: [] }, "en", TASK) }));
    const next = replaceStep(plan, plan.steps[3]!.key, routed)!;
    expect(next.steps[3]!.key).toBe(plan.steps[3]!.key);
    expect(next.steps[3]!.dependsOn).toEqual([1, 2]);
    expect(calls.bodies).toHaveLength(1);
  });

  test("split: two steps, the second uses the first; downstream placeholders renumbered", async () => {
    const plan = planOf();
    const answer = {
      steps: [
        { title: "Outline the section", goal: "G", prompt: `Outline from ${stepPlaceholder("en", 1)} please.`, output: "Outline", checks: [] },
        { title: "Write the section", goal: "G", prompt: `Write from ${stepPlaceholder("en", 3)} now.`, output: "x", checks: [] },
      ],
    };
    const res = await rebuildStep({ ...argsFor(plan, 3, "split"), fetchImpl: claudeJson(answer) });
    expect(res.drafts).toHaveLength(2);
    expect(res.drafts[1]!.output).toBe(plan.steps[2]!.output);
    const routed = res.drafts.map((d) => ({ ...d, route: routeStep({ ...d, dependsOn: [] }, "en", TASK) }));
    const key = newKey(plan);
    const next = replaceStep(plan, plan.steps[2]!.key, routed, key)!;
    const first = next.steps.find((s) => s.key === key)!;
    const second = next.steps.find((s) => s.key === plan.steps[2]!.key)!;
    expect(second.dependsOn).toContain(first.id);
    const last = next.steps.find((s) => s.key === plan.steps[4]!.key)!;
    expect(last.prompt).toContain(stepPlaceholder("en", second.id));
  });

  test("no key: split falls back to the deterministic pair, regenerate to a notice", async () => {
    const plan = planOf();
    const split = await rebuildStep({ ...argsFor(plan, 3, "split"), env: { NODE_ENV: "test" } });
    expect(split.source).toBe("basic");
    expect(split.notice).toBe("no_ai");
    expect(split.drafts).toEqual(basicSplit(argsFor(plan, 3, "split")));
    expect(split.drafts[1]!.prompt).toContain(stepPlaceholder("en", 3));
    const regen = await rebuildStep({ ...argsFor(plan, 3, "regenerate"), env: { NODE_ENV: "test" } });
    expect(regen.drafts).toEqual([]);
    expect(regen.notice).toBe("no_ai");
  });

  test("a bot never calls Claude", async () => {
    let called = false;
    const impl = (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch;
    const res = await rebuildStep({ ...argsFor(planOf(), 2, "split"), llmAllowed: false, fetchImpl: impl });
    expect(called).toBe(false);
    expect(res.source).toBe("basic");
  });

  test("an unusable answer falls back (error notice)", async () => {
    const res = await rebuildStep({ ...argsFor(planOf(), 2, "split"), fetchImpl: claudeJson("{oops") });
    expect(res.source).toBe("basic");
    expect(res.notice).toBe("error");
    expect(res.drafts).toHaveLength(2);
  });

  test("flow_step has its own daily quota: it never eats the flows", async () => {
    const env = { ...BROWSER, AI_FLOW_STEP_USER_DAILY_LIMIT: "1" };
    const plan = planOf();
    const answer = { steps: [{ title: "A", goal: "G", prompt: "A long enough prompt for the step.", output: "O", checks: ["c1", "c2"] }] };
    const first = await rebuildStep({ ...argsFor(plan, 2, "regenerate"), env, fetchImpl: claudeJson(answer) });
    expect(first.source).toBe("ai");
    const second = await rebuildStep({ ...argsFor(plan, 2, "regenerate"), env, fetchImpl: claudeJson(answer) });
    expect(second.notice).toBe("quota");
    // The same visitor can still plan a flow.
    const flowAnswer = {
      summary: "S",
      steps: [
        { title: "One", goal: "G", prompt: "Do the first thing for the task carefully.", output: "O", dependsOn: [], checks: ["a", "b"] },
        { title: "Two", goal: "G", prompt: "Do the second thing from [Output of step 1] carefully.", output: "O", dependsOn: [1], checks: ["a", "b"] },
      ],
    };
    const flow = await buildFlowPlan({ task: TASK, lang: "en", userKey: "visitor", llmAllowed: true, fetchImpl: claudeJson(flowAnswer), env });
    expect(flow.source).toBe("ai");
  });
});
