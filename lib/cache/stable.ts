// lib/cache/stable.ts
//
// v2.1.6 — unstable_cache with a key that does not depend on the bundler.
//
// Next.js builds the key of unstable_cache from `cb.toString()` plus keyParts
// (next/dist/server/web/spec-extension/unstable-cache.js). `cb.toString()` is the
// COMPILED text of the function, and the bundler emits the same source twice when
// it is used by pages and by route handlers (two module graphs), with different
// minified names. The two copies got two keys: two caches, each with its own
// window. That is how the X feed called Buffer 24 times a day instead of 12.
//
// Here the function answers toString() with its own name, so every copy, in every
// bundle and every deployment, shares one entry. The flip side: the code is no
// longer part of the key, so a change in the SHAPE of the result must bump the
// version in keyParts.
//
// Second trap, also from that file: an unstable_cache called INSIDE another one
// never reads its cache (it only writes). Do not nest them.

import "server-only";

import { unstable_cache } from "next/cache";

export function stableCache<A extends unknown[], R>(fn: (...args: A) => Promise<R>, keyParts: string[], options: { revalidate: number | false; tags?: string[] }): (...args: A) => Promise<R> {
  const label = `stable:${keyParts.join("/")}`;
  const named = (...args: A) => fn(...args);
  Object.defineProperty(named, "toString", { value: () => label });
  return unstable_cache(named, keyParts, options);
}
