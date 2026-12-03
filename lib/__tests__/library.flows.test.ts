// v2.0.0 (Flujo v2) — saved flows in the local-first Library
// (lib/library/flows.ts): parse, prune, favourites, the byte cap, search,
// replace-on-same-task, the v1 migration and blocked storage.

import { describe, expect, test } from "vitest";
import { basicDrafts } from "@/lib/flow/basic";
import { normalizePlan } from "@/lib/flow/edit";
import { cleanDrafts } from "@/lib/flow/layout";
import { assembleSteps } from "@/lib/flow/route";
import type { FlowPlan } from "@/lib/flow/types";
import {
  FLOW_LIBRARY_KEY,
  MAX_FLOWS,
  MAX_FLOW_BYTES,
  addFlow,
  loadFlows,
  parseFlows,
  pruneFlows,
  removeFlow,
  saveFlows,
  searchFlows,
  toggleFavoriteFlow,
  type FlowEntry,
} from "@/lib/library/flows";
import type { StorageLike } from "@/lib/library/store";

function planOf(task = "Write a customer guide on how to migrate their online store", lang: "en" | "es" = "en"): FlowPlan {
  const drafts = cleanDrafts(basicDrafts(task, lang, "writing"))!;
  const { steps, levels } = assembleSteps(drafts, lang, task, "basic");
  return normalizePlan({ v: 2, lang, task, summary: "S", steps, levels, source: "basic" });
}

/** A v2 step as v1 stored it: no key, gate, checks or origin. */
const v1Step = (step: FlowPlan["steps"][number]) => {
  const copy: Record<string, unknown> = { ...step };
  for (const k of ["key", "gate", "checks", "origin"]) delete copy[k];
  return copy;
};

function memory(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

const blocked: StorageLike = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => undefined,
};

describe("addFlow", () => {
  test("adds, then the same task + language replaces (keeps id, first date and favourite)", () => {
    const plan = planOf();
    const a = addFlow([], plan, [plan.steps[0]!.key], 1000, "id-1");
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.entry.done).toEqual([plan.steps[0]!.key]);
    const fav = toggleFavoriteFlow(a.entries, "id-1");
    const b = addFlow(fav, { ...plan, summary: "Edited" }, [], 2000, "id-2");
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(b.entries).toHaveLength(1);
    expect(b.entry).toMatchObject({ id: "id-1", createdAt: 1000, updatedAt: 2000, favorite: true });
    expect(b.entry.plan.summary).toBe("Edited");
    // Another language is another entry.
    const c = addFlow(b.entries, { ...plan, lang: "es" }, [], 3000, "id-3");
    expect(c.ok && c.entries).toHaveLength(2);
  });

  test(`refuses an entry over ${MAX_FLOW_BYTES} bytes`, () => {
    const plan = planOf();
    // Quotes double in JSON: five 6,000-character prompts of them are ~60 KB on their own.
    const huge = { ...plan, steps: plan.steps.map((s) => ({ ...s, prompt: `${s.prompt}
${'"'.repeat(6000)}` })) };
    const res = addFlow([], huge, [], 1, "big");
    expect(res).toEqual({ ok: false, reason: "too_large" });
  });

  test("garbage plans are refused", () => {
    expect(addFlow([], { nope: true } as unknown as FlowPlan, [], 1, "x")).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("list operations", () => {
  const many = (n: number): FlowEntry[] => {
    let entries: FlowEntry[] = [];
    for (let i = 0; i < n; i++) {
      const res = addFlow(entries, planOf(`Task number ${i} for the library suite, long enough`), [], i + 1, `id-${i}`);
      if (res.ok) entries = res.entries;
    }
    return entries;
  };

  test(`keeps ${MAX_FLOWS}, newest first, favourites never pruned`, () => {
    let entries = many(MAX_FLOWS);
    entries = toggleFavoriteFlow(entries, "id-0");
    const more = addFlow(entries, planOf("One more task that pushes the oldest out"), [], 999, "new");
    expect(more.ok).toBe(true);
    if (!more.ok) return;
    expect(more.entries).toHaveLength(MAX_FLOWS);
    expect(more.entries[0]!.id).toBe("new");
    expect(more.entries.some((e) => e.id === "id-0")).toBe(true);
    expect(more.entries.some((e) => e.id === "id-1")).toBe(false);
    expect(pruneFlows(more.entries)).toEqual(more.entries);
  });

  test("remove and search (accent-folded, task, titles and prompts)", () => {
    const res = addFlow([], planOf("Migrar la tienda de Ana's Café a otra plataforma", "es"), [], 1, "es-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(searchFlows(res.entries, "cafe")).toHaveLength(1);
    expect(searchFlows(res.entries, "CAFÉ")).toHaveLength(1);
    expect(searchFlows(res.entries, "zzz")).toHaveLength(0);
    expect(searchFlows(res.entries, res.entries[0]!.plan.steps[1]!.title.slice(0, 6))).toHaveLength(1);
    expect(searchFlows(res.entries, "", { favoritesOnly: true })).toHaveLength(0);
    expect(removeFlow(res.entries, "es-1")).toEqual([]);
  });
});

describe("storage", () => {
  test("round trip through a Storage", () => {
    const store = memory();
    const res = addFlow([], planOf(), [], 5, "a");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(saveFlows(store, res.entries)).toBe(true);
    expect(store.data.has(FLOW_LIBRARY_KEY)).toBe(true);
    expect(loadFlows(store)).toEqual(res.entries);
  });

  test("blocked or missing storage: an empty list, a failed save", () => {
    expect(loadFlows(blocked)).toEqual([]);
    expect(loadFlows(null)).toEqual([]);
    expect(saveFlows(blocked, [])).toBe(false);
    expect(saveFlows(null, [])).toBe(false);
  });

  test("parse: garbage, bad entries dropped, a v1 plan migrated", () => {
    expect(parseFlows(null)).toEqual([]);
    expect(parseFlows("{nope")).toEqual([]);
    expect(parseFlows(JSON.stringify({ entries: "x" }))).toEqual([]);
    const v2 = planOf();
    const v1 = { ...v2, v: undefined, steps: v2.steps.map(v1Step) };
    const raw = JSON.stringify({ entries: [{ id: "old", createdAt: 7, lang: "en", plan: v1, done: [2], favorite: true }, { id: "bad", plan: {} }, { plan: v2 }] });
    const list = parseFlows(raw);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "old", createdAt: 7, updatedAt: 7, favorite: true, done: ["s2"] });
    expect(list[0]!.plan.v).toBe(2);
    expect(list[0]!.plan.steps.every((s) => s.key)).toBe(true);
  });
});
