// lib/flow/checks.ts
//
// v2.0.0 (Flujo v2) — validation gates and acceptance criteria. Pure.
//
// A gate is ATTACHED to the step that ends a branch; it is not an extra step
// (the tree stays ≤ 6 steps and needs no new placeholders). Before that step's
// output is passed on, it is checked against the step's criteria. In the
// exports each gate becomes a validator: a Claude Code checker subagent, a
// Codex check prompt, an Orca gate.
//
// Which steps end a branch. A step gets a gate when
//   (a) nothing depends on it (a leaf: the final output, or a side result), or
//   (b) it is a real input of a join: a later step needs it AND another step
//       that is not one of its own ancestors or descendants.
// Dependencies are read through their transitive reduction: in the writing
// template step 4 uses [1, 2], but 1 is already an ancestor of 2, so 4 just
// continues 2's branch and is not a join. That keeps gates where a branch
// really ends: code/research gate 2, 3 and 4; writing/general gate 3, 4 and 5.
// A parallel step whose branch goes on (writing's step 2) is checked at the
// end of its branch, not in the middle.

import type { Lang } from "@/lib/domain";
import { stepPlaceholder } from "./placeholder";
import { clampChecks } from "./layout";
import type { FlowStepDraft } from "./types";

export { clampChecks };

type L = Record<Lang, string>;

/** Every ancestor id of each step (index-aligned), from normalized dependencies. */
export function ancestorsOf(deps: readonly number[][]): Set<number>[] {
  const out: Set<number>[] = [];
  deps.forEach((d, index) => {
    const set = new Set<number>();
    for (const id of d) {
      set.add(id);
      for (const a of out[id - 1] ?? []) set.add(a);
    }
    out[index] = set;
  });
  return out;
}

/** Dependencies without the redundant (transitive) edges, index-aligned. */
export function reducedDependencies(deps: readonly number[][]): number[][] {
  const anc = ancestorsOf(deps);
  return deps.map((d) => d.filter((id) => !d.some((other) => other !== id && anc[other - 1]?.has(id))));
}

/** The gate flag of each step (index-aligned). */
export function computeGates(deps: readonly number[][]): boolean[] {
  const reduced = reducedDependencies(deps);
  return deps.map((_, index) => {
    const id = index + 1;
    const dependents = deps.map((d, i) => (d.includes(id) ? i : -1)).filter((i) => i >= 0);
    if (dependents.length === 0) return true;
    return dependents.some((i) => reduced[i]!.includes(id) && reduced[i]!.length > 1);
  });
}

const DEFAULT_CHECKS: L[] = [
  {
    es: "Entrega lo que el paso promete: {output}",
    en: "Delivers what the step promises: {output}",
    pt: "Entrega o que a etapa promete: {output}",
    zh: "交付了这一步承诺的内容：{output}",
  },
  {
    es: "Conserva sin cambios los datos, nombres y restricciones que recibió",
    en: "Keeps every fact, name and constraint it was given unchanged",
    pt: "Mantém sem alterações os dados, nomes e restrições que recebeu",
    zh: "原样保留收到的所有事实、名称和约束",
  },
  {
    es: "Respeta el formato que pide el prompt",
    en: "Follows the format the prompt asks for",
    pt: "Respeita o formato que o prompt pede",
    zh: "符合提示词要求的格式",
  },
];

/** Criteria for a step that has none (an older plan, or a planner that skipped them). */
export function defaultChecks(step: Pick<FlowStepDraft, "output">, lang: Lang): string[] {
  const output = step.output.replace(/[.。]\s*$/, "").trim();
  return clampChecks(DEFAULT_CHECKS.map((c, i) => (i === 0 && !output ? "" : c[lang].replace("{output}", output))));
}

/** The step's own criteria, or the defaults when it has none. */
export function checksOf(step: Pick<FlowStepDraft, "output" | "checks">, lang: Lang): string[] {
  const own = clampChecks(step.checks ?? []);
  return own.length > 0 ? own : defaultChecks(step, lang);
}

const CHECK_PROMPT: Record<Lang, { intro: string; criteria: string; result: string }> = {
  es: {
    intro:
      "Revisá el resultado de abajo contra estos criterios, uno por uno: marcá CUMPLE o NO CUMPLE con el motivo. Si algo no cumple, devolvé la versión corregida completa; si todo cumple, devolvé el resultado sin cambios.",
    criteria: "Criterios",
    result: "Resultado",
  },
  en: {
    intro:
      "Check the result below against these criteria, one by one: mark PASS or FAIL with the reason. If anything fails, return the full corrected version; if everything passes, return the result unchanged.",
    criteria: "Criteria",
    result: "Result",
  },
  pt: {
    intro:
      "Confira o resultado abaixo contra estes critérios, um por um: marque PASSA ou FALHA com o motivo. Se algo falhar, devolva a versão corrigida completa; se tudo passar, devolva o resultado sem mudanças.",
    criteria: "Critérios",
    result: "Resultado",
  },
  zh: {
    intro: "请逐条对照以下标准检查下面的结果：每条标记“通过”或“不通过”并说明原因。如有不通过，请给出完整的修正版本；如果全部通过，请原样返回结果。",
    criteria: "标准",
    result: "结果",
  },
};

/**
 * The validator prompt of a gate: deterministic, in the plan's language. The
 * result slot is the step's own placeholder, so the person (or the exported
 * coordinator) pastes the step's output there.
 */
export function buildCheckPrompt(step: Pick<FlowStepDraft, "output" | "checks"> & { id: number }, lang: Lang): string {
  const c = CHECK_PROMPT[lang];
  const colon = lang === "zh" ? "：" : ":";
  const criteria = checksOf(step, lang)
    .map((line) => `- ${line}`)
    .join("\n");
  return `${c.intro}\n\n${c.criteria}${colon}\n${criteria}\n\n${c.result}${colon}\n${stepPlaceholder(lang, step.id)}`;
}
