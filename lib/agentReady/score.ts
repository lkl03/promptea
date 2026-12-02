// lib/agentReady/score.ts
//
// v1.9.0 — from check results to a 0–100 score, per-category scores and a level.
// v1.9.3 — and the two halves of the score (tierScores).

import { CATEGORIES, TIERS, type CategoryScore, type CheckResult, type Level, type TierScore } from "./types";
import { CHECK_TIER } from "./weights";

export function categoryScores(checks: readonly CheckResult[]): CategoryScore[] {
  return CATEGORIES.map((category) => {
    const own = checks.filter((c) => c.category === category);
    const max = own.reduce((s, c) => s + c.weight, 0);
    const points = own.reduce((s, c) => s + c.points, 0);
    return { category, points, max, score: max === 0 ? 0 : Math.round((points / max) * 100) };
  });
}

/**
 * v1.9.3 — the score split in two: established standards (core) and conventions made for
 * agents (emerging), each 0–100 over its own points. Pure and derived from the checks, so
 * it works for audits saved before v1.9.3. The total stays what it was: the sum of both.
 */
export function tierScores(checks: readonly Pick<CheckResult, "id" | "weight" | "points">[]): TierScore[] {
  return TIERS.map((tier) => {
    const own = checks.filter((c) => CHECK_TIER[c.id] === tier);
    const max = own.reduce((s, c) => s + c.weight, 0);
    const points = own.reduce((s, c) => s + c.points, 0);
    return { tier, points, max, score: max === 0 ? 0 : Math.round((points / max) * 100) };
  });
}

export function totalScore(checks: readonly CheckResult[]): number {
  const max = checks.reduce((s, c) => s + c.weight, 0);
  return max === 0 ? 0 : Math.round((checks.reduce((s, c) => s + c.points, 0) / max) * 100);
}

/** invisible < 40 ≤ readable < 60 ≤ friendly < 80 ≤ ready */
export function levelOf(score: number): Level {
  if (score >= 80) return "ready";
  if (score >= 60) return "friendly";
  if (score >= 40) return "readable";
  return "invisible";
}
