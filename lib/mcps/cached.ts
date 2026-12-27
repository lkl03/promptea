// lib/mcps/cached.ts
//
// v2.1.0 — the MCP directory as pages read it: the hand-checked seeds (code,
// no read) merged with the approved community entries (Firestore, through the
// Next data cache, shared by every function instance).
//
// Cost: one query of approved cards per hour, plus one small query per
// detail slug per hour. A slug that is not in the cached cards never reaches
// Firestore, so crawling made-up URLs costs nothing. A review calls
// revalidateMcpDirectory() so an approval shows up right away.
//
// When Firestore fails the directory still lists the seeds; the failure is
// never cached (the cached function throws).

import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { stableCache } from "@/lib/cache/stable";
import type { Lang } from "@/lib/domain";
import { sortCards } from "./filter";
import { SEED_MCPS } from "./seed";
import { getMcpStore } from "./server";
import { SLUG_RE } from "./slug";
import { toCard, type McpCard, type McpEntry } from "./types";

export const MCP_DIRECTORY_TAG = "mcp-directory";
export const MCP_REVALIDATE_SECONDS = 60 * 60;

// v2.1.7: stableCache, because two bundles read this list (the /mcps pages and
// sitemap.xml) and each one had its own copy: two queries an hour, not one.
// Only the pages read the entry below, so it has a single copy as it is.
const cachedCommunityCards = stableCache(() => getMcpStore().listApprovedCards(), ["mcp-community-cards-v2"], {
  revalidate: MCP_REVALIDATE_SECONDS,
  tags: [MCP_DIRECTORY_TAG],
});

const cachedCommunityEntry = unstable_cache((slug: string) => getMcpStore().getApproved(slug), ["mcp-community-entry-v1"], {
  revalidate: MCP_REVALIDATE_SECONDS,
  tags: [MCP_DIRECTORY_TAG],
});

const SEED_BY_SLUG = new Map(SEED_MCPS.map((e) => [e.slug, e]));

/** Approved community cards, or [] when the store is unreachable. Seeds' slugs win. */
export async function loadCommunityCards(): Promise<McpCard[]> {
  try {
    const cards = await cachedCommunityCards();
    const seen = new Set<string>();
    return cards.filter((c) => {
      if (SEED_BY_SLUG.has(c.slug) || seen.has(c.slug)) return false;
      seen.add(c.slug);
      return true;
    });
  } catch {
    return [];
  }
}

/** Every listed MCP as a card in `lang`: verified first, then by name. */
export async function loadDirectoryCards(lang: Lang): Promise<McpCard[]> {
  const community = await loadCommunityCards();
  return sortCards([...SEED_MCPS.map((e) => toCard(e, lang)), ...community]);
}

/** One listed MCP by slug (a seed or an approved submission), or null. */
export async function loadMcpEntry(slug: string): Promise<McpEntry | null> {
  const seed = SEED_BY_SLUG.get(slug);
  if (seed) return seed;
  if (!SLUG_RE.test(slug)) return null;
  const community = await loadCommunityCards();
  if (!community.some((c) => c.slug === slug)) return null;
  try {
    const entry = await cachedCommunityEntry(slug);
    return entry && entry.status === "approved" ? entry : null;
  } catch {
    return null;
  }
}

/** After a review: the listing and detail pages read the store again now. */
export function revalidateMcpDirectory(): void {
  try {
    revalidateTag(MCP_DIRECTORY_TAG, { expire: 0 });
  } catch {
    // Outside a request scope (tests, scripts) there is nothing to revalidate.
  }
}
