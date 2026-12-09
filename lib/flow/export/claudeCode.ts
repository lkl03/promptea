// lib/flow/export/claudeCode.ts
//
// v2.0.0 (Flujo v2) — the flow as Claude Code files: one subagent per step
// (.claude/agents/<slug>-step-N-….md), a checker subagent for the gates, and a
// slash command (.claude/commands/<slug>.md) whose body is the coordinator
// brief. The main agent runs `/<slug>`, launches the steps of a row in
// parallel (several Task calls in one message), checks the gated outputs and
// hands each output on verbatim. Subagents get their inputs in the Task prompt,
// so their placeholders say "the coordinator pastes it here".
//
// Frontmatter per Claude Code's subagent and command formats (name,
// description, model; description, argument-hint). `model: inherit` always:
// the suggested AI of a step is a hint for chat use, not a Claude model pick.

import { coordinatorBrief } from "../brief";
import { checksOf } from "../checks";
import type { FlowPlan } from "../types";
import { EXPORT_COPY, toCoordinatorRefs } from "./refs";
import { agentName, taskHead } from "./slug";
import type { ExportFile } from "./index";

/** A double-quoted YAML scalar on one line. */
export function yamlString(text: string): string {
  return `"${text.replace(/\s+/g, " ").trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function checkerName(slug: string): string {
  return `${slug.slice(0, 56).replace(/-+$/g, "")}-checker`;
}

export function claudeCodeFiles(plan: FlowPlan, slug: string): ExportFile[] {
  const c = EXPORT_COPY[plan.lang];
  const colon = plan.lang === "zh" ? "：" : ":";
  const head = taskHead(plan.task);
  const files: ExportFile[] = [];

  for (const step of plan.steps) {
    const name = agentName(slug, step);
    const body = [
      "---",
      `name: ${name}`,
      `description: ${yamlString(c.agentDesc(step.id, head, step.goal))}`,
      "model: inherit",
      "---",
      c.workerIntro(step.id),
      "",
      toCoordinatorRefs(step.prompt, plan.lang),
      "",
      `## ${c.handBack}`,
      step.output,
      "",
      `## ${c.checkBefore}`,
      ...checksOf(step, plan.lang).map((line) => `- ${line}`),
      "",
    ].join("\n");
    files.push({ path: `.claude/agents/${name}.md`, content: body });
  }

  const checker = checkerName(slug);
  files.push({
    path: `.claude/agents/${checker}.md`,
    content: [
      "---",
      `name: ${checker}`,
      `description: ${yamlString(c.checkerDesc(slug))}`,
      "model: inherit",
      "---",
      CHECKER_BODY[plan.lang],
      "",
      c.checkerNote,
      "",
    ].join("\n"),
  });

  const gated = plan.steps.filter((s) => s.gate);
  const command = [
    "---",
    `description: ${yamlString(c.commandDesc(head))}`,
    `argument-hint: ${c.argHint}`,
    "---",
    coordinatorBrief(plan, "claude-code", { workerName: (s) => agentName(slug, s) }),
    "",
    c.launchParallel,
    c.afterGated(checker),
    "",
    ...(gated.length > 0
      ? [`## ${c.criteriaTitle}`, ...gated.flatMap((s) => [`${c.criteriaFor(s.id)}${colon}`, ...checksOf(s, plan.lang).map((l) => `- ${l}`)]), ""]
      : []),
    `${c.extraNotes}${colon}$ARGUMENTS`,
    "",
  ].join("\n");
  files.push({ path: `.claude/commands/${slug}.md`, content: command });
  return files;
}

const CHECKER_BODY: Record<FlowPlan["lang"], string> = {
  es: "Revisás el resultado de un paso contra sus criterios, uno por uno: marcá CUMPLE o NO CUMPLE con el motivo. Si algo no cumple, devolvé la versión corregida completa; si todo cumple, devolvé el resultado sin cambios. No agregues nada que no te pidieron.",
  en: "You check a step's result against its criteria, one by one: mark PASS or FAIL with the reason. If anything fails, return the full corrected version; if everything passes, return the result unchanged. Do not add anything you were not asked for.",
  pt: "Você confere o resultado de uma etapa contra seus critérios, um por um: marque PASSA ou FALHA com o motivo. Se algo falhar, devolva a versão corrigida completa; se tudo passar, devolva o resultado sem mudanças. Não acrescente nada que não foi pedido.",
  zh: "你负责逐条对照标准检查某一步的结果：每条标记“通过”或“不通过”并说明原因。如有不通过，给出完整的修正版本；如果全部通过，原样返回结果。不要添加未被要求的内容。",
};
