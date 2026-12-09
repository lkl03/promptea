// v2.0.0 (Flujo v2) — validation gates (lib/flow/checks.ts): the gate rule on
// the basic shapes, the template criteria in 4 languages, the check prompt,
// and `checks` in the planner's answer (optional, back-compatible).

import { describe, expect, test } from "vitest";
import { LANGS } from "@/lib/domain";
import { basicDrafts, basicStepCount, type BasicFamily } from "@/lib/flow/basic";
import { buildCheckPrompt, checksOf, computeGates, defaultChecks, reducedDependencies } from "@/lib/flow/checks";
import { clampChecks, cleanDrafts, normalizeDependencies } from "@/lib/flow/layout";
import { stepPlaceholder } from "@/lib/flow/placeholder";
import { parseAiFlow } from "@/lib/flow/plan";
import { FLOW_LIMITS } from "@/lib/flow/types";

const TASK = "Write a long enough task for the checks suite";
const gated = (family: BasicFamily) => {
  const drafts = cleanDrafts(basicDrafts(TASK, "en", family))!;
  return computeGates(normalizeDependencies(drafts))
    .map((g, i) => (g ? i + 1 : 0))
    .filter(Boolean);
};

describe("the gate rule", () => {
  test("code gates 2, 3 and 4", () => expect(gated("code")).toEqual([2, 3, 4]));
  test("writing gates 3, 4 and 5", () => expect(gated("writing")).toEqual([3, 4, 5]));
  test("research gates 2, 3 and 4", () => expect(gated("research")).toEqual([2, 3, 4]));
  test("general gates 3, 4 and 5", () => expect(gated("general")).toEqual([3, 4, 5]));

  test("a chain gates only its last step; a leaf is always gated", () => {
    expect(computeGates([[], [1], [2]])).toEqual([false, false, true]);
    expect(computeGates([[], [], [1, 2]])).toEqual([true, true, true]);
  });

  test("a redundant edge does not make a branch end (transitive reduction)", () => {
    // 3 uses 1 and 2, but 2 already uses 1: only 2 → 3 is a real join.
    expect(reducedDependencies([[], [1], [1, 2]])).toEqual([[], [1], [2]]);
    expect(computeGates([[], [1], [1, 2]])).toEqual([false, false, true]);
  });
});

describe("template criteria", () => {
  test.each(LANGS)("every basic template step has 2–3 checks (%s)", (lang) => {
    for (const family of ["code", "writing", "research", "general"] as const) {
      const drafts = basicDrafts(TASK, lang, family);
      expect(drafts).toHaveLength(basicStepCount(family));
      for (const d of drafts) {
        expect(d.checks!.length).toBeGreaterThanOrEqual(2);
        expect(d.checks!.length).toBeLessThanOrEqual(3);
        for (const c of d.checks!) {
          expect(c.trim()).toBe(c);
          expect(c.length).toBeGreaterThan(0);
          expect(c.length).toBeLessThanOrEqual(FLOW_LIMITS.maxCheckChars);
        }
      }
    }
  });

  test.each(LANGS)("a step without criteria gets the generic ones (%s)", (lang) => {
    const d = defaultChecks({ output: "A list" }, lang);
    expect(d.length).toBeGreaterThanOrEqual(2);
    expect(checksOf({ output: "A list", checks: [] }, lang)).toEqual(d);
    expect(checksOf({ output: "A list", checks: ["Own"] }, lang)).toEqual(["Own"]);
  });

  test("clampChecks strips bullets, duplicates, empties and caps", () => {
    expect(clampChecks(["- a", "• b", "a", "", "  ", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
    expect(clampChecks("nope")).toEqual([]);
    expect(clampChecks(["x".repeat(400)])[0]!.length).toBeLessThanOrEqual(FLOW_LIMITS.maxCheckChars);
  });
});

describe("buildCheckPrompt", () => {
  test.each(LANGS)("has the criteria and the step's own placeholder (%s)", (lang) => {
    const prompt = buildCheckPrompt({ id: 3, output: "x", checks: ["Alpha holds", "Beta holds"] }, lang);
    expect(prompt).toContain("- Alpha holds");
    expect(prompt).toContain("- Beta holds");
    expect(prompt.trimEnd().endsWith(stepPlaceholder(lang, 3))).toBe(true);
  });
});

describe("parseAiFlow and checks", () => {
  const step = (extra: Record<string, unknown> = {}) => ({ title: "T", goal: "G", prompt: "A prompt that is long enough to keep.", output: "O", dependsOn: [], ...extra });

  test("checks are optional", () => {
    const parsed = parseAiFlow(JSON.stringify({ summary: "S", steps: [step(), step({ dependsOn: [1] })] }));
    expect(parsed).not.toBeNull();
    expect(parsed!.drafts.every((d) => Array.isArray(d.checks ?? []))).toBe(true);
  });

  test("checks are kept and clamped", () => {
    const parsed = parseAiFlow(JSON.stringify({ summary: "S", steps: [step({ checks: ["- One", "Two", "One"] }), step({ dependsOn: [1], checks: ["Three"] })] }));
    expect(parsed!.drafts[0]!.checks).toEqual(["One", "Two"]);
    expect(parsed!.drafts[1]!.checks).toEqual(["Three"]);
  });
});
