// lib/mcps/slug.ts
//
// v2.1.0 — URL slugs of the MCP directory (/[lang]/mcps/[slug]). Pure.

import { SEED_SLUGS } from "./seed";

export const SLUG_MAX = 48;
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;

/** Paths under /mcps that are pages of their own, so no entry may take them. */
export const ROUTE_SLUGS: ReadonlySet<string> = new Set(["submit", "new", "create", "edit", "admin", "api", "search"]);

/** "Chrome DevTools MCP" → "chrome-devtools-mcp". Empty when nothing usable is left. */
export function slugify(input: string): string {
  return (input ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^@[a-z0-9._-]+\//, "") // npm scope
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

/** True when a submission may not use `slug`: a seed's, a route's, or malformed. */
export function isReservedSlug(slug: string): boolean {
  return SEED_SLUGS.has(slug) || ROUTE_SLUGS.has(slug) || !SLUG_RE.test(slug);
}

/**
 * The slug a submission gets: its name's, else its repository's; prefixed with
 * the owner when that one is taken (a seed or a route), so a submission named
 * "GitHub" by someone else becomes "someone-github".
 */
export function submissionSlug(name: string, owner: string, repo: string): string {
  const base = slugify(name) || slugify(repo) || "mcp-server";
  if (!isReservedSlug(base)) return base;
  const prefixed = slugify(`${owner}-${base}`);
  return isReservedSlug(prefixed) ? slugify(`${owner}-${repo}-mcp`) : prefixed;
}
