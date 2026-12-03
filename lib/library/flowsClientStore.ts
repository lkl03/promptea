"use client";

// lib/library/flowsClientStore.ts
//
// v2.0.0 (Flujo v2) — browser binding of the saved flows (lib/library/flows.ts),
// the twin of clientStore.ts: one in-memory copy hydrated from localStorage,
// exposed for useSyncExternalStore, synced across tabs through the storage
// event. The flow page (which saves) and the Library (which lists) agree.

import type { FlowPlan } from "@/lib/flow/types";
import { FLOW_LIBRARY_KEY, addFlow, loadFlows, removeFlow, saveFlows, toggleFavoriteFlow, type FlowEntry } from "./flows";

type Snapshot = { entries: FlowEntry[]; hydrated: boolean; saveFailed: boolean };

const SERVER: Snapshot = { entries: [], hydrated: false, saveFailed: false };

let snapshot = SERVER;
let started = false;
const listeners = new Set<() => void>();

function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function emit() {
  for (const l of listeners) l();
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  snapshot = { entries: loadFlows(local()), hydrated: true, saveFailed: false };
  window.addEventListener("storage", (e) => {
    if (e.key === FLOW_LIBRARY_KEY || e.key === null) {
      snapshot = { entries: loadFlows(local()), hydrated: true, saveFailed: false };
      emit();
    }
  });
}

function commit(entries: FlowEntry[]): boolean {
  const ok = saveFlows(local(), entries);
  snapshot = { entries: ok ? entries : snapshot.entries, hydrated: true, saveFailed: !ok };
  emit();
  return ok;
}

export function subscribeFlows(cb: () => void): () => void {
  start();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
export function getFlowsSnapshot(): Snapshot {
  start();
  return snapshot;
}
export function getFlowsServerSnapshot(): Snapshot {
  return SERVER;
}

export type SaveFlowOutcome = { ok: true; id: string } | { ok: false; reason: "too_large" | "invalid" | "storage" };

export const flowActions = {
  /** Explicit save (the "Save to Library" button). Same task + language updates the entry. */
  save(plan: FlowPlan, done: readonly string[]): SaveFlowOutcome {
    start();
    const result = addFlow(snapshot.entries, plan, done, Date.now(), crypto.randomUUID());
    if (!result.ok) return result;
    return commit(result.entries) ? { ok: true, id: result.entry.id } : { ok: false, reason: "storage" };
  },
  toggleFavorite(id: string) {
    start();
    commit(toggleFavoriteFlow(snapshot.entries, id));
  },
  remove(id: string) {
    start();
    commit(removeFlow(snapshot.entries, id));
  },
  clearAll() {
    start();
    commit([]);
  },
};
