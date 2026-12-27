// v2.1.7 — cached Firestore reads and the bundles that make them.
//
// Next.js compiles a module once for pages and once for route handlers, and the
// compiled text is part of unstable_cache's key: a function read from both sides
// has two caches. These tests keep the shared list on stableCache, and fail if a
// function on plain unstable_cache starts being read from the other side too.

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

vi.mock("server-only", () => ({}));
// Next's server sets this global when it starts; next/cache needs it.
await vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks");
  (globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;
});

const ROOT = join(__dirname, "..", "..");
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

describe("the community MCP list has one cache entry", () => {
  const g = globalThis as unknown as { __incrementalCache?: unknown };
  const keys: string[] = [];

  beforeEach(() => {
    const store = new Map<string, unknown>();
    keys.length = 0;
    g.__incrementalCache = {
      isOnDemandRevalidate: false,
      generateSimpleCacheKey: async (k: string) => k,
      get: async (k: string) => (store.has(k) ? { value: store.get(k), isStale: false } : null),
      set: async (k: string, value: unknown) => void (keys.push(k), store.set(k, value)),
    };
  });
  afterEach(() => {
    delete g.__incrementalCache;
    vi.resetModules();
  });

  test("its key has no compiled code, and a second instance does not read again", async () => {
    let reads = 0;
    for (let i = 0; i < 2; i++) {
      vi.resetModules();
      const { setMcpStoreForTests } = await import("@/lib/mcps/server");
      setMcpStoreForTests({ listApprovedCards: async () => (reads++, []) } as never);
      const { loadCommunityCards } = await import("@/lib/mcps/cached");
      expect(await loadCommunityCards()).toEqual([]);
      setMcpStoreForTests(null);
    }
    expect(reads).toBe(1);
    expect(keys).toEqual(["stable:mcp-community-cards-v2-mcp-community-cards-v2-[]"]);
  });
});

describe("functions on plain unstable_cache are read from one side only", () => {
  const walk = (dir: string): string[] =>
    readdirSync(join(ROOT, dir)).flatMap((n) => {
      const rel = join(dir, n);
      if (statSync(join(ROOT, rel)).isDirectory()) return n === "__tests__" ? [] : walk(rel);
      return /\.tsx?$/.test(n) ? [rel] : [];
    });
  const files = ["app", "lib", "components"].flatMap(walk);
  const resolve = (from: string, spec: string) => {
    const base = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? join(dirname(from), spec) : null;
    if (!base) return null;
    return [".ts", ".tsx", "/index.ts", "/index.tsx"].map((e) => join(base + e)).find((f) => existsSync(join(ROOT, f))) ?? null;
  };
  /** file → the names it takes from each project module ("*" when it takes all of it). */
  const imports = new Map(
    files.map((f) => {
      const out: Array<{ target: string; names: string[] }> = [];
      for (const m of read(f).matchAll(/^(?:import|export)\s+(?!type\b)([^;]*?)\s+from\s+"([^"]+)"/gm)) {
        const target = resolve(f, m[2]);
        const named = /\{([^}]*)\}/.exec(m[1]);
        if (target) out.push({ target, names: named ? named[1].split(",").map((s) => s.trim().split(/\s+as\s+/)[0]) : ["*"] });
      }
      return [f, out] as const;
    })
  );
  /** Which side of the app reaches a file. */
  const reach = (side: "page" | "route") => {
    const entry = side === "page" ? /[\\/](page|layout)\.tsx$/ : /[\\/](route|sitemap)\.ts$/;
    const seen = new Set<string>();
    const queue = files.filter((f) => f.startsWith("app") && entry.test(f));
    for (let f = queue.pop(); f; f = queue.pop()) {
      if (seen.has(f)) continue;
      seen.add(f);
      queue.push(...(imports.get(f) ?? []).map((i) => i.target));
    }
    return seen;
  };
  const sides = { page: reach("page"), route: reach("route") };
  const sidesOf = (mod: string, name: string) =>
    (["page", "route"] as const).filter((side) => [...sides[side]].some((f) => imports.get(f)!.some((i) => i.target === join(mod) && (i.names.includes(name) || i.names.includes("*")))));

  test("the walk sees the known shared list on both sides", () => {
    expect(sidesOf("lib/mcps/cached.ts", "loadCommunityCards")).toEqual(["route"]);
    expect(sidesOf("lib/mcps/cached.ts", "loadDirectoryCards")).toEqual(["page"]); // it calls loadCommunityCards
  });

  test.each([
    ["lib/blog/cached.ts", "loadPublishedCards", ["page"]],
    ["lib/blog/cached.ts", "loadArticleListing", ["route"]],
    ["lib/blog/cached.ts", "loadRecentArticles", ["route"]],
    ["lib/blog/feedRoute.ts", "feedResponse", ["route"]],
    ["lib/mcps/cached.ts", "loadMcpEntry", ["page"]],
  ])("%s %s", (mod, name, expected) => {
    expect(sidesOf(mod, name), `${name} is now read from both sides: move its cache to stableCache (${relative(ROOT, join(ROOT, mod))})`).toEqual(expected);
  });

  test("a new use of plain unstable_cache has to be added above", () => {
    const count = Object.fromEntries(files.map((f) => [f.replace(/\\/g, "/"), (read(f).match(/^const \w+ = unstable_cache\(/gm) ?? []).length] as const).filter(([, n]) => n));
    expect(count).toEqual({ "lib/blog/cached.ts": 3, "lib/blog/feedRoute.ts": 1, "lib/mcps/cached.ts": 1 });
  });
});
