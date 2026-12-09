// lib/flow/brief.ts
//
// v2.0.0 (Flujo v2) — the coordinator brief: the plan written for whoever (or
// whatever agent) coordinates the workers. Pure and deterministic: no AI call,
// no cost. Used by the markdown export, the Claude Code command, the Codex
// AGENTS.md section and the Orca coordinator file.
//
// Sections: role (the coordinator keeps the full context, each worker gets
// only its step), the main task verbatim and the summary, the plan row by row
// (which steps run in parallel, what each waits for, who does it, what it
// hands over), the gates, the hand-off rule and what "done" means.

import { PUNCT, type Lang } from "@/lib/domain";
import { stepPlaceholder } from "./placeholder";
import { joinIds } from "./markdown";
import { FLOW_LIMITS, type FlowPlan, type FlowStep } from "./types";

export type BriefTarget = "generic" | "claude-code" | "codex" | "orca";

type Copy = {
  title: string;
  role: (n: number) => string;
  task: string;
  summary: string;
  plan: string;
  row: (r: number) => string;
  first: string;
  parallel: (ids: string) => string;
  waits: (ids: string) => string;
  worker: string;
  ai: string;
  handsOver: string;
  gates: (ids: string) => string;
  noGates: string;
  handoff: (sample: string) => string;
  done: (ids: string) => string;
  step: (n: number) => string;
  and: string;
};

const COPY: Record<Lang, Copy> = {
  es: {
    title: "Brief del coordinador",
    role: (n) =>
      `Coordinás ${n} trabajadores para la tarea principal de abajo. Vos tenés todo el contexto; cada trabajador recibe solo las instrucciones de su paso. No hagas los pasos vos: delegalos, revisá lo que vuelve y pasalo al paso siguiente.`,
    task: "Tarea principal",
    summary: "Resumen",
    plan: "Plan, fila por fila",
    row: (r) => `Fila ${r}`,
    first: "arranca desde la tarea principal",
    parallel: (ids) => `${ids} van en paralelo`,
    waits: (ids) => `espera a ${ids}`,
    worker: "trabajador",
    ai: "IA sugerida",
    handsOver: "entrega",
    gates: (ids) =>
      `Validación: después de ${ids}, corré el chequeo de ese paso antes de pasar su resultado. Si algo NO CUMPLE, devolvé las correcciones al mismo trabajador una sola vez; si vuelve a fallar, avisame a mí.`,
    noGates: "Validación: revisá cada resultado antes de pasarlo al paso siguiente.",
    handoff: (sample) => `Traspaso: reemplazá cada ${sample} por el resultado exacto de ese paso. Nunca lo resumas ni lo reescribas.`,
    done: (ids) => `Listo cuando: devolvé el resultado final de ${ids} y una línea de estado por paso.`,
    step: (n) => `paso ${n}`,
    and: "y",
  },
  en: {
    title: "Coordinator brief",
    role: (n) =>
      `You coordinate ${n} workers for the main task below. You keep the full context; each worker gets only its own step's instructions. Do not do the steps yourself: delegate them, check what comes back and pass it on to the next step.`,
    task: "Main task",
    summary: "Summary",
    plan: "Plan, row by row",
    row: (r) => `Row ${r}`,
    first: "starts from the main task",
    parallel: (ids) => `${ids} run in parallel`,
    waits: (ids) => `waits for ${ids}`,
    worker: "worker",
    ai: "suggested AI",
    handsOver: "hands over",
    gates: (ids) =>
      `Validation: after ${ids}, run that step's check before passing its output on. On FAIL, send the fixes back to the same worker once; if it fails again, escalate to me.`,
    noGates: "Validation: check every result before passing it on to the next step.",
    handoff: (sample) => `Hand-off: replace every ${sample} with the exact output of that step. Never summarize or rewrite it.`,
    done: (ids) => `Done when: return the final output of ${ids} plus a one-line status per step.`,
    step: (n) => `step ${n}`,
    and: "and",
  },
  pt: {
    title: "Briefing do coordenador",
    role: (n) =>
      `Você coordena ${n} trabalhadores para a tarefa principal abaixo. Você tem todo o contexto; cada trabalhador recebe só as instruções da sua etapa. Não faça as etapas você mesmo: delegue, confira o que volta e passe para a etapa seguinte.`,
    task: "Tarefa principal",
    summary: "Resumo",
    plan: "Plano, linha por linha",
    row: (r) => `Linha ${r}`,
    first: "começa pela tarefa principal",
    parallel: (ids) => `${ids} rodam em paralelo`,
    waits: (ids) => `espera ${ids}`,
    worker: "trabalhador",
    ai: "IA sugerida",
    handsOver: "entrega",
    gates: (ids) =>
      `Validação: depois de ${ids}, rode a checagem dessa etapa antes de passar o resultado. Se algo FALHAR, devolva as correções ao mesmo trabalhador uma única vez; se falhar de novo, me avise.`,
    noGates: "Validação: confira cada resultado antes de passá-lo para a etapa seguinte.",
    handoff: (sample) => `Repasse: substitua cada ${sample} pelo resultado exato dessa etapa. Nunca o resuma nem o reescreva.`,
    done: (ids) => `Pronto quando: devolva o resultado final de ${ids} e uma linha de status por etapa.`,
    step: (n) => `etapa ${n}`,
    and: "e",
  },
  zh: {
    title: "协调者简报",
    role: (n) => `你负责为下面的主任务协调${n}个执行者。完整的上下文由你掌握；每个执行者只拿到自己那一步的指令。不要亲自完成这些步骤：把它们分派出去，检查返回的结果，再交给下一步。`,
    task: "主任务",
    summary: "概要",
    plan: "计划（逐行）",
    row: (r) => `第${r}行`,
    first: "从主任务开始",
    parallel: (ids) => `${ids}并行进行`,
    waits: (ids) => `等待${ids}`,
    worker: "执行者",
    ai: "推荐AI",
    handsOver: "交付",
    gates: (ids) => `验证：${ids}完成后，先运行该步骤的检查，再把结果交出去。如有不通过，把修改意见退回给同一个执行者一次；如果再次不通过，交给我处理。`,
    noGates: "验证：每个结果交给下一步之前都要检查。",
    handoff: (sample) => `交接：把每个${sample}替换为该步骤的原始结果。绝不要概括或改写。`,
    done: (ids) => `完成标准：交回${ids}的最终结果，并为每一步写一行状态。`,
    step: (n) => `第${n}步`,
    and: "和",
  },
};

export type BriefOptions = {
  /** The worker that does a step (subagent name, Orca worker…). Omitted: no worker field. */
  workerName?: (step: FlowStep) => string;
};

/** The localized section title ("Coordinator brief"). */
export function briefTitle(lang: Lang): string {
  return COPY[lang].title;
}

export function coordinatorBrief(plan: FlowPlan, target: BriefTarget = "generic", opts: BriefOptions = {}): string {
  const c = COPY[plan.lang];
  const colon = PUNCT[plan.lang].colon;
  const sep = plan.lang === "zh" ? "；" : "; ";
  const ids = (list: readonly number[]) => joinIds(list, plan.lang, c.and, c.step);
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  const lines: string[] = [c.role(plan.steps.length), "", `${c.task}${colon}`, plan.task, ""];
  if (plan.summary) lines.push(`${c.summary}${colon}${plan.summary}`, "");

  lines.push(`${c.plan}${colon}`);
  plan.levels.forEach((row, r) => {
    const head = row.length > 1 ? c.parallel(ids(row)) : ids(row);
    lines.push(`${c.row(r + 1)}${colon}${head}`);
    for (const id of row) {
      const step = byId.get(id);
      if (!step) continue;
      const parts = [
        step.dependsOn.length > 0 ? c.waits(ids(step.dependsOn)) : c.first,
        ...(opts.workerName ? [`${c.worker}${colon}${opts.workerName(step)}`] : []),
        `${c.ai}${colon}${step.route.productLabel}`,
        `${c.handsOver}${colon}${step.output}`,
      ];
      const label = c.step(step.id);
      const cap = plan.lang === "zh" ? label : label.charAt(0).toUpperCase() + label.slice(1);
      lines.push(`- ${cap} · ${step.title} (${parts.join(sep)})`);
    }
  });
  lines.push("");

  const gated = plan.steps.filter((s) => s.gate).map((s) => s.id);
  lines.push(gated.length > 0 ? c.gates(ids(gated)) : c.noGates);
  lines.push(c.handoff(stepPlaceholder(plan.lang, 1).replace("1", "N")));
  const last = plan.levels[plan.levels.length - 1] ?? [];
  const leaves = plan.steps.filter((s) => !plan.steps.some((o) => o.dependsOn.includes(s.id))).map((s) => s.id);
  lines.push(c.done(ids(leaves.length > 0 ? leaves : last)));
  void target;

  const text = lines.join("\n");
  return text.length <= FLOW_LIMITS.maxBriefChars ? text : `${text.slice(0, FLOW_LIMITS.maxBriefChars - 1).trimEnd()}…`;
}
