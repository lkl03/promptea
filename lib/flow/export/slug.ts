// lib/flow/export/slug.ts
//
// v2.0.0 (Flujo v2) — file and agent names for the exports. ASCII kebab case
// from the task's first words (accents folded); a task with no Latin letters
// (Chinese) falls back to `flow-<hash6>`, stable for the same task.

import type { FlowPlan, FlowStep } from "../types";

/** Lowercase ASCII words joined by dashes, at most `max` characters, no dash at the ends. */
export function kebab(text: string, max: number): string {
  const ascii = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (ascii.length <= max) return ascii;
  const cut = ascii.slice(0, max);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash > max / 2 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, "");
}

/** FNV-1a, 32 bits, as 6 hex characters. */
function hash6(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 6);
}

/** Short connector words a cut slug should not end on ("…-a-csv-a-la"). */
const TRAILING_STOPWORDS = new Set([
  "a", "al", "la", "las", "el", "los", "lo", "de", "del", "en", "y", "o", "u", "con", "para", "por", "su", "sus", "mi", "mis", "un", "una",
  "the", "to", "of", "an", "and", "or", "for", "with", "on", "my", "our", "your", "into",
  "as", "os", "da", "das", "do", "dos", "e", "em", "no", "na", "nos", "nas", "ao", "aos", "um", "uma", "meu", "minha", "com",
]);

/** The flow's slug: first words of the task (max 32 characters), or `flow-<hash6>`. */
export function flowSlug(plan: Pick<FlowPlan, "task">): string {
  const words = plan.task.trim().split(/\s+/).slice(0, 6).join(" ");
  const parts = kebab(words, 32).split("-");
  while (parts.length > 2 && TRAILING_STOPWORDS.has(parts[parts.length - 1]!)) parts.pop();
  const slug = parts.join("-");
  return slug.length >= 3 ? slug : `flow-${hash6(plan.task.trim())}`;
}

/** `step-<n>-<kebab(title)>`, or `step-<n>` when the title has no Latin letters. */
export function stepSlug(step: Pick<FlowStep, "id" | "title">): string {
  const title = kebab(step.title, 28);
  return title ? `step-${step.id}-${title}` : `step-${step.id}`;
}

/** A Claude Code subagent name: `^[a-z0-9-]{1,64}$`, unique per step. */
export function agentName(slug: string, step: Pick<FlowStep, "id" | "title">): string {
  const full = `${slug}-${stepSlug(step)}`;
  if (full.length <= 64) return full;
  const base = `${slug.slice(0, 64 - `-step-${step.id}`.length)}`.replace(/-+$/g, "");
  return `${base}-step-${step.id}`;
}

/** The first words of the task, for descriptions ("the “Add Google sign-in…” flow"). */
export function taskHead(task: string, max = 60): string {
  const flat = task.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}
