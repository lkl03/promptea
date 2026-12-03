// components/flow/FlowStaticTree.tsx
//
// v2.0.0 (Flujo v2) — a server-rendered, read-only flow tree for the page's
// "An example flow" section: real, visible content without JavaScript (the
// same rows, cards and CSS trunk as the interactive tree, no buttons). The
// example is one of the prearmed plans (lib/flow/examples.ts).

import { PUNCT } from "@/lib/domain";
import { checksOf } from "@/lib/flow/checks";
import { joinIds } from "@/lib/flow/markdown";
import type { FlowPlan } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import type { FlowDict } from "@/lib/uiDict";

const fill = (template: string, vars: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

export default function FlowStaticTree({ plan, dict, copy }: { plan: FlowPlan; dict: FlowDict; copy: FlowUiCopy }) {
  const colon = PUNCT[plan.lang].colon;
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  const stepName = (n: number) => fill(dict.stepLabel, { n });
  const parallel = new Set(plan.levels.filter((r) => r.length > 1).flat());
  return (
    <div className="flow-tree flow-tree-static">
      <div className="flow-root-card surface mx-auto max-w-3xl p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{dict.rootLabel}</p>
        <p className="mt-2 break-words font-title text-base font-semibold leading-snug">{plan.task}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{plan.summary}</p>
      </div>
      <ol className="flow-levels">
        {plan.levels.map((row, i) => (
          <li key={i} className="flow-level">
            <ul
              className="flow-row"
              data-parallel={row.length > 1 ? "true" : undefined}
              data-joins={row.length > 1 && i < plan.levels.length - 1 ? "true" : undefined}
              style={{ ["--flow-cols" as string]: Math.min(row.length, 3) }}
            >
              {row.map((id) => {
                const step = byId.get(id);
                if (!step) return null;
                return (
                  <li key={id} className="flow-node-wrap">
                    <article className="flow-node surface-soft flex h-full flex-col p-4">
                      <header className="flex items-start gap-2.5">
                        <span className="flow-node-num" aria-hidden="true">
                          {step.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
                            {stepName(step.id)}
                            {parallel.has(step.id) ? <span className="ml-2 normal-case tracking-normal text-ink-muted">· {dict.parallelTag}</span> : null}
                          </p>
                          <h3 className="mt-0.5 break-words font-title text-sm font-semibold leading-snug">{step.title}</h3>
                        </div>
                      </header>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.goal}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="badge badge-accent">
                          {dict.bestAi}
                          {colon}
                          {step.route.productLabel}
                        </span>
                        {step.dependsOn.length > 0 ? (
                          <span className="badge badge-neutral">{fill(dict.usesLabel, { steps: joinIds(step.dependsOn, plan.lang, dict.and, stepName) })}</span>
                        ) : null}
                      </div>
                      {step.gate ? (
                        <div className="flow-gate flow-gate-static mt-3">
                          <p className="flow-gate-summary">{copy.gateLabel}</p>
                          <ul className="flow-gate-body mt-1.5 space-y-1">
                            {checksOf(step, plan.lang).map((c) => (
                              <li key={c} className="flow-gate-check text-xs leading-relaxed text-ink-muted">
                                {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
