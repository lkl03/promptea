"use client";

// components/flow/hooks.ts
//
// v2.0.0 (Flujo v2) — small client helpers shared by the flow components.

import { useEffect, useState } from "react";
import type { FlowPlan, FlowStep } from "@/lib/flow/types";

/** True while a media query matches. False during SSR and the first paint. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return matches;
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

/** The tree is a grid (with edges and draggable rows) from 768 px; below it is one column. */
export const useWideTree = () => useMediaQuery("(min-width: 768px)");

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Fill `{name}` slots. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

export const stepByKey = (plan: FlowPlan, key: string): FlowStep | undefined => plan.steps.find((s) => s.key === key);

/** Steps that share a row with this one (the row is the step's level). */
export const rowOf = (plan: FlowPlan, key: string): FlowStep[] => {
  const step = stepByKey(plan, key);
  return step ? plan.steps.filter((s) => s.level === step.level) : [];
};
