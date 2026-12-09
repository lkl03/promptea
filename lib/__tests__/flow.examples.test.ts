// v2.0.0 (Flujo v2) — the prearmed examples (lib/flow/examples.ts): every
// example in 4 languages passes cleanDrafts, has a parallel row and checks,
// leaves no template tokens, and its guide links back to it.

import { describe, expect, test } from "vitest";
import { LANGS } from "@/lib/domain";
import { FLOW_EXAMPLE_IDS, exampleChips, exampleDrafts, exampleGuide, exampleLabel, examplePlan, isFlowExampleId } from "@/lib/flow/examples";
import { cleanDrafts } from "@/lib/flow/layout";
import { missingMentions, normalizePlan, staleMentions } from "@/lib/flow/edit";
import { guides } from "@/lib/seo/content/guides";

describe.each(FLOW_EXAMPLE_IDS)("example %s", (id) => {
  test.each(LANGS)("%s: clean, parallel, checked, wired", (lang) => {
    const drafts = exampleDrafts(id, lang);
    const clean = cleanDrafts(drafts);
    expect(clean).not.toBeNull();
    expect(clean).toHaveLength(drafts.length);
    const plan = examplePlan(id, lang);
    expect(plan.v).toBe(2);
    expect(plan.source).toBe("example");
    expect(plan.exampleId).toBe(id);
    expect(plan.lang).toBe(lang);
    expect(plan.levels.some((row) => row.length > 1)).toBe(true);
    expect(plan.steps.some((s) => s.gate)).toBe(true);
    for (const s of plan.steps) {
      expect(s.checks!.length).toBeGreaterThanOrEqual(2);
      expect(s.origin).toBe("example");
      expect(missingMentions(s, lang)).toEqual([]);
      expect(staleMentions(s, lang)).toEqual([]);
    }
    const text = JSON.stringify(plan);
    expect(text).not.toMatch(/\{(task|TASK|n|steps|s\d)\}/);
    expect(normalizePlan(plan)).toEqual(plan);
    expect(exampleLabel(id, lang).length).toBeGreaterThan(0);
  });

  test("its guide exists and points back", () => {
    const guide = guides.find((g) => g.slug === exampleGuide(id));
    expect(guide).toBeDefined();
    expect(guide!.flowExample).toBe(id);
  });
});

test("ids, chips and the guard agree", () => {
  for (const lang of LANGS) expect(exampleChips(lang).map((c) => c.id)).toEqual([...FLOW_EXAMPLE_IDS]);
  expect(isFlowExampleId("prompt-chaining")).toBe(true);
  expect(isFlowExampleId("nope")).toBe(false);
  expect(isFlowExampleId(undefined)).toBe(false);
  // Every guide that names an example names a real one.
  for (const g of guides) if (g.flowExample) expect(isFlowExampleId(g.flowExample)).toBe(true);
});
