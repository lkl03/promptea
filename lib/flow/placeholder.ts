// lib/flow/placeholder.ts
//
// v1.8.9 / v2.0.0 — the literal, localized placeholder a step prompt uses for
// an earlier step's output ("[Output of step 2]"), and a regex that finds
// them. Its own tiny module so client code (lib/flow/edit.ts, the Library)
// never pulls the basic templates into the bundle.

import type { Lang } from "@/lib/domain";

/** "[Output of step 2]" in each language. */
export function stepPlaceholder(lang: Lang, id: number): string {
  // v2.0.0: lib/flow/edit.ts rewrites these when steps renumber (placeholderPattern below).
  switch (lang) {
    case "es":
      return `[Resultado del paso ${id}]`;
    case "pt":
      return `[Resultado da etapa ${id}]`;
    case "zh":
      return `[第${id}步的结果]`;
    default:
      return `[Output of step ${id}]`;
  }
}

/**
 * v2.0.0: a global regex for the placeholders of one language; group 1 is the
 * step id. Built from stepPlaceholder itself so the two cannot drift.
 */
export function placeholderPattern(lang: Lang): RegExp {
  const sample = stepPlaceholder(lang, 987654);
  const [before, after] = sample.split("987654") as [string, string];
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${esc(before)}(\\d{1,3})${esc(after)}`, "g");
}
