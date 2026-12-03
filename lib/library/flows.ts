// lib/library/flows.ts
//
// v2.0.0 (Flujo v2) — saved prompt flows in the local-first Library: ONLY in
// this browser's localStorage, next to the saved analyses (lib/library/
// store.ts) but under their own key, so neither format can break the other.
// Flows are saved on purpose (an explicit "Save to Library" click), never
// automatically. Pure functions over an injected Storage, like store.ts.
//
// Limits: MAX_FLOWS entries (favourites never pruned, up to MAX_FLOWS) and a
// byte cap per entry (MAX_FLOW_BYTES of JSON): six steps of 6,000-character
// prompts plus criteria is about 45 KB, so 60 KB leaves room, and the whole
// list stays around 1.2 MB, far under the ~5 MB quota. Every stored plan goes
// through migratePlan, so older or hand-edited entries come back canonical.

import { isLang, type Lang } from "@/lib/domain";
import { migratePlan } from "@/lib/flow/edit";
import type { FlowPlan } from "@/lib/flow/types";
import { makeTitle, type StorageLike } from "./store";

export const FLOW_LIBRARY_KEY = "promptea:library:flows:v1";
export const MAX_FLOWS = 20;
export const MAX_FLOW_BYTES = 60_000;

export type FlowEntry = {
  id: string;
  /** Epoch ms of the first save. */
  createdAt: number;
  /** Epoch ms of the last save. */
  updatedAt: number;
  lang: Lang;
  /** First words of the task (derived). */
  title: string;
  plan: FlowPlan;
  /** Keys of the steps marked done. */
  done: string[];
  favorite: boolean;
};

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function parseEntry(raw: unknown): FlowEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const migrated = migratePlan(o.plan, o.done);
  if (!migrated) return null;
  const createdAt = num(o.createdAt);
  return {
    id: o.id.slice(0, 64),
    createdAt,
    updatedAt: num(o.updatedAt) || createdAt,
    lang: isLang(o.lang) ? o.lang : migrated.plan.lang,
    title: makeTitle(migrated.plan.task),
    plan: migrated.plan,
    done: migrated.done,
    favorite: o.favorite === true,
  };
}

export function sortFlows(entries: FlowEntry[]): FlowEntry[] {
  return [...entries].sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
}

/** Keep every favourite plus the newest others, MAX_FLOWS in total. */
export function pruneFlows(entries: FlowEntry[]): FlowEntry[] {
  const sorted = sortFlows(entries);
  const favs = sorted.filter((e) => e.favorite).slice(0, MAX_FLOWS);
  const rest = sorted.filter((e) => !e.favorite).slice(0, Math.max(0, MAX_FLOWS - favs.length));
  return sortFlows([...favs, ...rest]);
}

export function parseFlows(raw: string | null): FlowEntry[] {
  if (!raw) return [];
  try {
    const o = JSON.parse(raw) as { entries?: unknown };
    const list = Array.isArray(o.entries) ? o.entries.map(parseEntry).filter((e): e is FlowEntry => e !== null) : [];
    return pruneFlows(list);
  } catch {
    return [];
  }
}

export function loadFlows(storage: StorageLike | null): FlowEntry[] {
  try {
    return parseFlows(storage?.getItem(FLOW_LIBRARY_KEY) ?? null);
  } catch {
    return [];
  }
}

/** False when the write failed (quota, blocked storage). */
export function saveFlows(storage: StorageLike | null, entries: FlowEntry[]): boolean {
  try {
    if (!storage) return false;
    storage.setItem(FLOW_LIBRARY_KEY, JSON.stringify({ entries }));
    return true;
  } catch {
    return false;
  }
}

export type AddFlowResult = { ok: true; entries: FlowEntry[]; entry: FlowEntry } | { ok: false; reason: "too_large" | "invalid" };

/**
 * Save a flow. The same task in the same language REPLACES its entry (keeping
 * its id, first save date and favourite), so saving again after edits updates
 * it instead of cluttering the list. Over MAX_FLOW_BYTES → refused.
 */
export function addFlow(entries: FlowEntry[], plan: FlowPlan, done: readonly string[], now: number, id: string): AddFlowResult {
  const migrated = migratePlan(plan, [...done]);
  if (!migrated) return { ok: false, reason: "invalid" };
  const prev = entries.find((e) => e.plan.task === migrated.plan.task && e.lang === migrated.plan.lang);
  const entry: FlowEntry = {
    id: prev?.id ?? id,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
    lang: migrated.plan.lang,
    title: makeTitle(migrated.plan.task),
    plan: migrated.plan,
    done: migrated.done,
    favorite: prev?.favorite ?? false,
  };
  if (JSON.stringify(entry).length > MAX_FLOW_BYTES) return { ok: false, reason: "too_large" };
  return { ok: true, entry, entries: pruneFlows([entry, ...entries.filter((e) => e.id !== entry.id)]) };
}

export function toggleFavoriteFlow(entries: FlowEntry[], id: string): FlowEntry[] {
  return pruneFlows(entries.map((e) => (e.id === id ? { ...e, favorite: !e.favorite } : e)));
}

export function removeFlow(entries: FlowEntry[], id: string): FlowEntry[] {
  return entries.filter((e) => e.id !== id);
}

/** Case- and accent-insensitive search over the task, the step titles and the prompts. */
export function searchFlows(entries: FlowEntry[], query: string, opts: { favoritesOnly?: boolean } = {}): FlowEntry[] {
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = fold(query.trim());
  return entries.filter((e) => {
    if (opts.favoritesOnly && !e.favorite) return false;
    if (!q) return true;
    const text = [e.plan.task, ...e.plan.steps.flatMap((s) => [s.title, s.prompt])].join("\n");
    return fold(text).includes(q);
  });
}
