// lib/flow/export/orca.ts
//
// v2.0.0 (Flujo v2) — the flow for Orca (orca.dev), labelled EXPERIMENTAL in
// the UI. Orca runs CLI agents (Claude Code, Codex…) in their own worktrees
// under a coordinator agent; its orchestration CLI is experimental and has no
// task-file import, so the export is a brief for Orca's coordinator agent plus
// one spec per task (and per gate). The coordinator reads the CLI's JSON
// answers itself; we never guess their shape. Commands as documented on
// 2026-12-02 (`orca orchestration run-create / task-create / worker-start /
// check / gate-create`): the brief tells the agent to re-read the current
// flags first. Orca is named only as an export target: no logo, no look.

import { coordinatorBrief } from "../brief";
import { buildCheckPrompt } from "../checks";
import type { FlowPlan, FlowStep } from "../types";
import { EXPORT_COPY, checkOutPath, outPath, toFileRefs } from "./refs";
import type { ExportFile } from "./index";

/** `claude` when the step's suggested AI is Claude, `codex` otherwise. */
export function orcaAgent(step: Pick<FlowStep, "route">): "claude" | "codex" {
  return step.route.target === "claude" ? "claude" : "codex";
}

export function orcaFiles(plan: FlowPlan, slug: string): ExportFile[] {
  const c = EXPORT_COPY[plan.lang];
  const dir = `.promptea/flows/${slug}`;
  const brief = coordinatorBrief(plan, "orca", { workerName: (s) => `${slug}-step-${s.id} (--agent ${orcaAgent(s)})` });
  const procedure = c.orcaSteps(slug).map((line, i) => `${i + 1}. ${line}`);
  const coordinator = [`# ORCA_COORDINATOR`, "", c.orcaIntro, "", brief, "", "## Orca", "", ...procedure, "", c.orcaAgent, ""].join("\n");
  const files: ExportFile[] = [{ path: `${dir}/ORCA_COORDINATOR.md`, content: coordinator }];
  for (const step of plan.steps) {
    files.push({
      path: `${dir}/tasks/step-${step.id}.md`,
      content: `# ${step.title}\n\n${toFileRefs(step.prompt, plan.lang, slug)}\n\n${c.writeTo(outPath(slug, step.id))}\n`,
    });
  }
  for (const step of plan.steps.filter((s) => s.gate)) {
    files.push({
      path: `${dir}/tasks/check-${step.id}.md`,
      content: `${toFileRefs(buildCheckPrompt(step, plan.lang), plan.lang, slug)}\n\n${c.writeTo(checkOutPath(slug, step.id))}\n`,
    });
  }
  return files;
}
