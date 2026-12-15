// lib/mcps/shareHost.ts
//
// v2.1.1 — mcp.promptea.me, a short address for sharing the MCP section. It
// serves no page of its own: every request to that host is redirected to the
// directory on the main site (/{lang}/mcps…), so there is one canonical URL,
// one sitemap and one set of hreflang, and the subdomain never competes with
// them in search.
//
//   mcp.promptea.me                → /{lang}/mcps        (lang from Accept-Language)
//   mcp.promptea.me/playwright     → /{lang}/mcps/playwright
//   mcp.promptea.me/new            → /{lang}/mcps/new
//   mcp.promptea.me/es/submit      → /es/mcps/submit
//   mcp.promptea.me/es/mcps/new    → /es/mcps/new
//
// The "Share this section" button only hands out the short address when
// NEXT_PUBLIC_MCP_SHARE_URL is set, so a deploy made before the domain exists
// in Vercel and DNS shares the directory's own URL instead of a dead link.
//
// Pure: no Next import, safe on the client and in the proxy.

import { LOCALES, type Locale } from "@/lib/seo/site";

/** Hosts that only redirect to the directory. */
export const MCP_SHARE_HOSTS: readonly string[] = ["mcp.promptea.me", "mcps.promptea.me"];

/** Where the redirect lands when the configured site URL is unusable (unset, or itself a share host). */
export const MCP_SHARE_FALLBACK_ORIGIN = "https://www.promptea.me";

/** `Host` header → is this the share host? Ignores the port and letter case. */
export function isMcpShareHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return MCP_SHARE_HOSTS.includes(host.trim().toLowerCase().replace(/:\d+$/, ""));
}

/**
 * The path on the main site a share-host path stands for, and the locale the
 * path names (null: negotiate it). Never returns a path outside /{lang}/mcps.
 */
export function mcpSharePath(pathname: string): { locale: Locale | null; rest: string } {
  const parts = pathname.split("/").filter(Boolean);
  let locale: Locale | null = null;
  if (parts.length && (LOCALES as readonly string[]).includes(parts[0])) locale = parts.shift() as Locale;
  if (parts[0] === "mcps") parts.shift();
  return { locale, rest: parts.length ? `/mcps/${parts.join("/")}` : "/mcps" };
}

/** The absolute URL a request to the share host is redirected to. */
export function mcpShareTarget(input: { pathname: string; search?: string; negotiated: Locale; siteUrl: string }): string {
  const { locale, rest } = mcpSharePath(input.pathname);
  let origin = MCP_SHARE_FALLBACK_ORIGIN;
  try {
    const u = new URL(input.siteUrl);
    if (u.protocol === "https:" && !isMcpShareHost(u.host)) origin = u.origin;
  } catch {
    // Not a URL: keep the fallback.
  }
  return `${origin}/${locale ?? input.negotiated}${rest}${input.search ?? ""}`;
}

/**
 * What the share button hands out: the short address when it is configured
 * (https only), else the directory's own URL in the visitor's language.
 */
export function mcpShareUrl(lang: Locale, env: { shareUrl?: string; siteUrl?: string } = {}): string {
  const raw = (env.shareUrl ?? "").trim().replace(/\/+$/, "");
  if (/^https:\/\/[a-z0-9.-]+$/i.test(raw)) return raw;
  const site = (env.siteUrl ?? "").trim().replace(/\/+$/, "") || MCP_SHARE_FALLBACK_ORIGIN;
  return `${site}/${lang}/mcps`;
}
