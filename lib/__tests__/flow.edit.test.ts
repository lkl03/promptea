// v2.0.0 (Flujo v2) — pure edit operations on a flow (lib/flow/edit.ts):
// placeholder renumbering, the placement rule, moves, dependencies, add,
// remove, field edits, replace (regenerate/split) and the v1 → v2 migration.

import { describe, expect, test } from "vitest";
import { LANGS, type Lang } from "@/lib/domain";
import { basicDrafts, type BasicFamily } from "@/lib/flow/basic";
import {
  addStep,
  canPlaceAt,
  descendantsOf,
  editStepFields,
  migratePlan,
  missingMentions,
  moveStep,
  moveWithinRow,
  newKey,
  normalizePlan,
  removeStep,
  removedPlaceholder,
  renumberPlaceholders,
  replaceStep,
  sameNumbering,
  setDependencies,
  staleMentions,
} from "@/lib/flow/edit";
import { cleanDrafts } from "@/lib/flow/layout";
import { stepPlaceholder } from "@/lib/flow/placeholder";
import { assembleSteps } from "@/lib/flow/route";
import { FLOW_LIMITS, type FlowPlan, type FlowRoute } from "@/lib/flow/types";

const TASK = "Write a long task for testing the flow editor end to end";

function planOf(family: BasicFamily, lang: Lang = "en"): FlowPlan {
  const drafts = cleanDrafts(basicDrafts(TASK, lang, family))!;
  const { steps, levels } = assembleSteps(drafts, lang, TASK, "basic");
  return normalizePlan({ v: 2, lang, task: TASK, summary: "Summary.", steps, levels, source: "basic" });
}

const ROUTE: FlowRoute = { target: "claude", modelId: "claude-x", modelLabel: "Claude", productLabel: "Claude", reason: "", purpose: "text" };

/** A v2 step as v1 stored it: no key, gate, checks or origin. */
const v1Step = (step: FlowPlan["steps"][number]) => {
  const copy: Record<string, unknown> = { ...step };
  for (const k of ["key", "gate", "checks", "origin"]) delete copy[k];
  return copy;
};

/** Invariants every canonical plan keeps. */
function expectCanonical(plan: FlowPlan) {
  expect(plan.steps.map((s) => s.id)).toEqual(plan.steps.map((_, i) => i + 1));
  expect(plan.levels.flat()).toEqual(plan.steps.map((s) => s.id));
  for (const s of plan.steps) {
    for (const d of s.dependsOn) expect(d).toBeLessThan(s.id);
    expect(s.level).toBe(s.dependsOn.length === 0 ? 0 : 1 + Math.max(...s.dependsOn.map((d) => plan.steps[d - 1]!.level)));
  }
  expect(new Set(plan.steps.map((s) => s.key)).size).toBe(plan.steps.length);
}

describe("renumberPlaceholders", () => {
  test.each(LANGS)("swaps 1 ↔ 2 without collision and leaves other text alone (%s)", (lang) => {
    const text = `A ${stepPlaceholder(lang, 1)} B ${stepPlaceholder(lang, 2)} C [step 1] 1`;
    const out = renumberPlaceholders(text, lang, new Map([[1, 2], [2, 1]]));
    expect(out).toBe(`A ${stepPlaceholder(lang, 2)} B ${stepPlaceholder(lang, 1)} C [step 1] 1`);
  });

  test.each(LANGS)("a placeholder of a removed step becomes the removed marker (%s)", (lang) => {
    const out = renumberPlaceholders(`x ${stepPlaceholder(lang, 3)} y`, lang, new Map([[1, 1]]));
    expect(out).toBe(`x ${removedPlaceholder(lang)} y`);
  });

  test("another language's placeholder is untouched", () => {
    const text = `${stepPlaceholder("es", 1)} ${stepPlaceholder("en", 1)}`;
    expect(renumberPlaceholders(text, "en", new Map([[1, 5]]))).toBe(`${stepPlaceholder("es", 1)} ${stepPlaceholder("en", 5)}`);
  });
});

describe("normalizePlan", () => {
  test.each(["code", "writing", "research", "general"] as const)("is idempotent and canonical (%s)", (family) => {
    const plan = planOf(family);
    expectCanonical(plan);
    expect(normalizePlan(plan)).toEqual(plan);
  });

  test("newKey is unused and deterministic", () => {
    const plan = planOf("writing");
    const k = newKey(plan);
    expect(plan.steps.some((s) => s.key === k)).toBe(false);
    expect(newKey(plan)).toBe(k);
    expect(newKey(plan, [k])).not.toBe(k);
  });
});

describe("placing and moving", () => {
  // writing: [[1],[2,3],[4],[5]]; 4 uses 1 and 2, 5 uses 3 and 4.
  test("canPlaceAt only accepts the step's own row and says why otherwise", () => {
    const plan = planOf("writing");
    const s3 = plan.steps[2]!;
    expect(canPlaceAt(plan, s3.key, 1)).toEqual({ ok: true });
    expect(canPlaceAt(plan, s3.key, 2)).toEqual({ ok: true });
    expect(canPlaceAt(plan, s3.key, 0)).toEqual({ ok: false, reason: "needs", id: 1 });
    expect(canPlaceAt(plan, s3.key, 4)).toEqual({ ok: false, reason: "neededBy", id: 5 });
    const s4 = plan.steps[3]!;
    expect(canPlaceAt(plan, s4.key, 1)).toMatchObject({ ok: false, reason: "needs", id: 2 });
  });

  test("moveStep respects the topological order (null when illegal)", () => {
    const plan = planOf("writing");
    expect(moveStep(plan, plan.steps[3]!.key, 0)).toBeNull();
    expect(moveStep(plan, plan.steps[0]!.key, 4)).toBeNull();
    expect(moveStep(plan, plan.steps[2]!.key, 2)).toBe(plan);
  });

  test("moveWithinRow swaps parallel siblings, keeps rows, renumbers ids and placeholders", () => {
    const plan = planOf("writing");
    const [k2, k3] = [plan.steps[1]!.key, plan.steps[2]!.key];
    const next = moveWithinRow(plan, k3, -1)!;
    expectCanonical(next);
    expect(next.levels).toEqual(plan.levels);
    expect(next.steps[1]!.key).toBe(k3);
    expect(next.steps[2]!.key).toBe(k2);
    // Step 4 used old step 2 (now 3): its deps and its prompt follow.
    const s4 = next.steps.find((s) => s.key === plan.steps[3]!.key)!;
    expect(s4.dependsOn).toEqual([1, 3]);
    expect(s4.prompt).toContain(stepPlaceholder("en", 3));
    expect(missingMentions(s4, "en")).toEqual([]);
    expect(moveWithinRow(next, k3, -1)).toBeNull();
  });
});

describe("dependencies", () => {
  test("setDependencies drops self and cycles, appends a missing placeholder", () => {
    const plan = planOf("writing");
    const s3 = plan.steps[2]!;
    // 5 uses 3, so 3 may not use 5; 3 may not use itself.
    const next = setDependencies(plan, s3.key, [1, 2, 3, 5])!;
    expectCanonical(next);
    const moved = next.steps.find((s) => s.key === s3.key)!;
    expect(moved.dependsOn.map((id) => next.steps[id - 1]!.key).sort()).toEqual([plan.steps[0]!.key, plan.steps[1]!.key].sort());
    expect(missingMentions(moved, "en")).toEqual([]);
    expect(moved.origin).toBe("edited");
    // It now waits for step 2: it moved down a row.
    expect(moved.level).toBe(2);
  });

  test("removing a dependency leaves the text and staleMentions warns", () => {
    const plan = planOf("writing");
    const s4 = plan.steps[3]!;
    const next = setDependencies(plan, s4.key, [1])!;
    const after = next.steps.find((s) => s.key === s4.key)!;
    expect(staleMentions(after, "en").length).toBeGreaterThan(0);
  });

  test("descendantsOf follows the graph", () => {
    const plan = planOf("writing");
    expect([...descendantsOf(plan, plan.steps[0]!.key)].sort()).toEqual(plan.steps.slice(1).map((s) => s.key).sort());
    expect(descendantsOf(plan, plan.steps[4]!.key).size).toBe(0);
  });
});

describe("adding, removing, editing", () => {
  test(`addStep caps at ${FLOW_LIMITS.maxEditedSteps}`, () => {
    let plan = planOf("writing");
    const step = { title: "New", goal: "Goal.", prompt: "Do the new thing with care, please.", output: "It.", checks: [], route: ROUTE };
    while (plan.steps.length < FLOW_LIMITS.maxEditedSteps) {
      const next = addStep(plan, plan.steps[0]!.key, step);
      expect(next).not.toBeNull();
      plan = next!;
      expectCanonical(plan);
    }
    expect(addStep(plan, null, step)).toBeNull();
  });

  test("a new step after X uses X and lands below it", () => {
    const plan = planOf("research");
    const after = plan.steps[0]!;
    const key = newKey(plan);
    const next = addStep(plan, after.key, { title: "New", goal: "", prompt: "Something long enough here.", output: "", checks: [], route: ROUTE }, key)!;
    const added = next.steps.find((s) => s.key === key)!;
    expect(added.dependsOn).toEqual([next.steps.find((s) => s.key === after.key)!.id]);
    expect(added.level).toBe(1);
    expect(added.origin).toBe("edited");
  });

  test("removeStep is blocked by dependents unless rewired", () => {
    const plan = planOf("writing");
    const s2 = plan.steps[1]!;
    const blocked = removeStep(plan, s2.key);
    expect(blocked).toEqual({ ok: false, reason: "dependents", ids: [4] });
    const rewired = removeStep(plan, s2.key, true);
    expect(rewired.ok).toBe(true);
    if (!rewired.ok) return;
    expectCanonical(rewired.plan);
    expect(rewired.plan.steps).toHaveLength(4);
    const old4 = rewired.plan.steps.find((s) => s.key === plan.steps[3]!.key)!;
    // It inherits step 2's input (step 1) and its prompt no longer names a missing step.
    expect(old4.dependsOn).toEqual([1]);
    expect(missingMentions(old4, "en")).toEqual([]);
  });

  test("a flow keeps at least 2 steps", () => {
    let plan = planOf("research");
    plan = (removeStep(plan, plan.steps[3]!.key) as { plan: FlowPlan }).plan;
    plan = (removeStep(plan, plan.steps[2]!.key, true) as { plan: FlowPlan }).plan;
    expect(plan.steps).toHaveLength(2);
    expect(removeStep(plan, plan.steps[1]!.key)).toEqual({ ok: false, reason: "min" });
  });

  test("editStepFields clamps and marks the step edited", () => {
    const plan = planOf("code");
    const k = plan.steps[1]!.key;
    const next = editStepFields(plan, k, { title: "x".repeat(500), checks: ["- one", "one", "two"] })!;
    const s = next.steps.find((x) => x.key === k)!;
    expect(s.title.length).toBeLessThanOrEqual(FLOW_LIMITS.maxTitleChars);
    expect(s.checks).toEqual(["one", "two"]);
    expect(s.origin).toBe("edited");
  });
});

describe("replaceStep (regenerate / split)", () => {
  test("regenerate keeps the key, id and deps", () => {
    const plan = planOf("writing");
    const s4 = plan.steps[3]!;
    const next = replaceStep(plan, s4.key, [{ title: "Better", goal: "G", prompt: `New prompt ${stepPlaceholder("en", 1)} ${stepPlaceholder("en", 2)}`, output: "", checks: ["a", "b"], route: ROUTE }])!;
    const s = next.steps.find((x) => x.key === s4.key)!;
    expect(s.id).toBe(4);
    expect(s.dependsOn).toEqual([1, 2]);
    expect(s.output).toBe(s4.output);
    expect(s.origin).toBe("regenerated");
  });

  test("split: the second half uses the first, downstream placeholders follow", () => {
    const plan = planOf("writing");
    const s3 = plan.steps[2]!;
    const key = newKey(plan);
    const next = replaceStep(
      plan,
      s3.key,
      [
        { title: "First half", goal: "", prompt: `Draft it from ${stepPlaceholder("en", 1)} please`, output: "Draft", checks: [], route: ROUTE },
        { title: "Second half", goal: "", prompt: `Finish ${stepPlaceholder("en", 3)} now, completely`, output: "", checks: [], route: ROUTE },
      ],
      key
    )!;
    expectCanonical(next);
    expect(next.steps).toHaveLength(6);
    const first = next.steps.find((s) => s.key === key)!;
    const second = next.steps.find((s) => s.key === s3.key)!;
    expect(second.dependsOn).toContain(first.id);
    expect(second.prompt).toContain(stepPlaceholder("en", first.id));
    // Old step 5 used old step 3: it now uses the second half, under its new id.
    const last = next.steps.find((s) => s.key === plan.steps[4]!.key)!;
    expect(last.dependsOn).toContain(second.id);
    expect(last.prompt).toContain(stepPlaceholder("en", second.id));
  });

  test("two answers drafted from the same plan: the second is refused, never cross-wired", () => {
    const base = planOf("code");
    const half = (title: string, n: number) => ({ title, goal: "", prompt: `Work on ${stepPlaceholder("en", n)} carefully, then report.`, output: "Out", checks: [], route: ROUTE });
    // Split of step 1 lands first; the split of step 5 was drafted in base's numbering.
    const afterFirst = replaceStep(base, base.steps[0]!.key, [half("A", 1), half("B", 1)])!;
    expect(sameNumbering(base, afterFirst)).toBe(false);
    // Text or route changes keep the numbering, so those answers still apply.
    const routed = { ...base, steps: base.steps.map((s) => ({ ...s, route: ROUTE })) };
    expect(sameNumbering(base, routed)).toBe(true);
    // A reorder inside a row renumbers too.
    const row = base.levels.find((r) => r.length > 1);
    if (row) {
      const moved = moveWithinRow(base, base.steps[row[0]! - 1]!.key, 1);
      if (moved && moved !== base) expect(sameNumbering(base, moved)).toBe(false);
    }
  });

  test("split refused at the cap", () => {
    let plan = planOf("writing");
    while (plan.steps.length < FLOW_LIMITS.maxEditedSteps) plan = addStep(plan, null, { title: "N", goal: "", prompt: "Long enough prompt text.", output: "", checks: [], route: ROUTE })!;
    const d = { title: "A", goal: "", prompt: "Long enough prompt text.", output: "", checks: [], route: ROUTE };
    expect(replaceStep(plan, plan.steps[0]!.key, [d, d])).toBeNull();
  });
});

describe("migratePlan", () => {
  test("a v1 sessionStorage payload becomes v2 with keys, gates and done keys", () => {
    const v2 = planOf("writing");
    const v1 = {
      lang: "en",
      task: v2.task,
      summary: v2.summary,
      source: "ai",
      model: "claude-haiku-5-5",
      levels: v2.levels,
      steps: v2.steps.map(v1Step),
    };
    const out = migratePlan(v1, [1, 3])!;
    expect(out.plan.v).toBe(2);
    expect(out.plan.source).toBe("ai");
    expect(out.plan.steps.map((s) => s.key)).toEqual(["s1", "s2", "s3", "s4", "s5"]);
    expect(out.plan.steps.map((s) => s.gate)).toEqual(v2.steps.map((s) => s.gate));
    expect(out.done).toEqual(["s1", "s3"]);
    expectCanonical(out.plan);
  });

  test("v2 keys round-trip and unknown done keys are dropped", () => {
    const plan = planOf("code");
    const out = migratePlan(JSON.parse(JSON.stringify(plan)), [plan.steps[0]!.key, "nope"])!;
    expect(out.plan).toEqual(plan);
    expect(out.done).toEqual([plan.steps[0]!.key]);
  });

  test.each([null, 42, "x", {}, { lang: "xx", task: "t", steps: [] }, { lang: "en", task: "t", steps: [{ title: "only" }] }])("garbage → null (%j)", (raw) => {
    expect(migratePlan(raw)).toBeNull();
  });
});
