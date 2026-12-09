// v2.0.0 (Flujo v2) — the coordinator brief (lib/flow/brief.ts): pure and
// deterministic, every step named, parallel rows said, gates listed, the task
// verbatim, per-language punctuation, worker names when given.

import { describe, expect, test } from "vitest";
import { LANGS, PUNCT, type Lang } from "@/lib/domain";
import { basicDrafts } from "@/lib/flow/basic";
import { briefTitle, coordinatorBrief } from "@/lib/flow/brief";
import { normalizePlan } from "@/lib/flow/edit";
import { agentName, flowSlug } from "@/lib/flow/export/slug";
import { cleanDrafts } from "@/lib/flow/layout";
import { assembleSteps } from "@/lib/flow/route";
import { FLOW_LIMITS, type FlowPlan } from "@/lib/flow/types";

const TASKS: Record<Lang, string> = {
  es: "Escribir una guía para clientes sobre cómo migrar su tienda online",
  en: "Write a customer guide on how to migrate their online store",
  pt: "Escrever um guia para clientes sobre como migrar a loja online",
  zh: "为客户写一份关于如何迁移网店的指南",
};

function planOf(lang: Lang): FlowPlan {
  const task = TASKS[lang];
  const drafts = cleanDrafts(basicDrafts(task, lang, "writing"))!;
  const { steps, levels } = assembleSteps(drafts, lang, task, "basic");
  return normalizePlan({ v: 2, lang, task, summary: "S", steps, levels, source: "basic" });
}

const PARALLEL: Record<Lang, RegExp> = { es: /en paralelo/, en: /in parallel/, pt: /em paralelo/, zh: /并行/ };

describe("coordinatorBrief", () => {
  test.each(LANGS)("names every step, the parallel row, the gates; the task verbatim (%s)", (lang) => {
    const plan = planOf(lang);
    const brief = coordinatorBrief(plan);
    expect(brief).toContain(plan.task);
    for (const s of plan.steps) expect(brief).toContain(s.title);
    expect(brief).toMatch(PARALLEL[lang]);
    expect(brief.split("\n").filter((l) => l.startsWith("- "))).toHaveLength(plan.steps.length);
    expect(briefTitle(lang).length).toBeGreaterThan(0);
    // Punctuation of the language: the colon after the row labels.
    expect(brief).toContain(PUNCT[lang].colon.trim());
    if (lang === "zh") expect(brief).not.toMatch(/[A-Za-z] : /);
  });

  test("is deterministic", () => {
    expect(coordinatorBrief(planOf("en"))).toBe(coordinatorBrief(planOf("en")));
  });

  test("lists the gated steps and the hand-off rule", () => {
    const plan = planOf("en");
    const brief = coordinatorBrief(plan);
    expect(brief).toContain("after step 3, step 4 and step 5");
    expect(brief).toContain("[Output of step N]");
  });

  test("worker names (Claude Code subagents) appear for every step", () => {
    const plan = planOf("en");
    const slug = flowSlug(plan);
    const brief = coordinatorBrief(plan, "claude-code", { workerName: (s) => agentName(slug, s) });
    for (const s of plan.steps) expect(brief).toContain(agentName(slug, s));
  });

  test(`is cut at ${FLOW_LIMITS.maxBriefChars} characters`, () => {
    const plan = planOf("en");
    const huge = { ...plan, task: "x".repeat(4000), summary: "y".repeat(300), steps: plan.steps.map((s) => ({ ...s, output: "z".repeat(220), title: "t".repeat(90) })) };
    expect(coordinatorBrief(huge).length).toBeLessThanOrEqual(FLOW_LIMITS.maxBriefChars);
  });
});
