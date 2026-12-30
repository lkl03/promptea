// lib/mcps/creator/binding.ts
//
// v2.2.0 — a tool that already works. The MCP Lab builds stubs: each tool
// answers "not implemented" until someone writes its logic. A tool made from a
// URL (lib/mcps/fromUrl) is different: it carries a BINDING, which says what it
// reads from the site (a page, the sitemap, a feed, the site's guide, a GET of
// its API), and the generated project implements it (generate.ts, with the
// runtime in ./runtime).
//
// A binding fixes the tool's parameters, because the implementation reads them
// by name. Its addresses must belong to the site the server was made for: the
// generated server refuses any other host anyway, and checking here keeps a
// project from being generated with tools that can never answer.
//
// Pure (zod only): safe on the client.

import { z } from "zod";

import type { CreatorParam } from "./spec";

export const BINDING_TYPES = ["read_page", "list_pages", "search_pages", "latest_posts", "site_guide", "api_get"] as const;
export type BindingType = (typeof BINDING_TYPES)[number];

export const SITE_LIMITS = { url: 600, apiPath: 300, apiParams: 8, apiKey: 80 } as const;

/** A DNS name with a dot: no IP literal, no port, no single-label host. */
const HOST_RE = /^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const NUMERIC_HOST_RE = /^[0-9.]+$/;

/** The host of a public-looking http(s) address without port or credentials, or null. */
export function siteHost(input: string): string | null {
  if (typeof input !== "string" || input.length > SITE_LIMITS.url || /[\s\u0000-\u001f<>"'`\\]/.test(input)) return null;
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password || url.port !== "") return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!HOST_RE.test(host) || NUMERIC_HOST_RE.test(host)) return null;
  return host;
}

const bare = (host: string) => host.replace(/^www\./, "");

/** The same site: the host itself, its www twin, or a subdomain of it. */
export function sameSite(host: string, originHost: string): boolean {
  const base = bare(originHost.toLowerCase());
  const h = host.toLowerCase();
  return h === base || h === `www.${base}` || h.endsWith(`.${base}`);
}

const SiteUrl = z
  .string()
  .max(SITE_LIMITS.url)
  .refine((u) => siteHost(u) !== null, "bad_site_url");

/** "/pets/{petId}": a path of plain segments and {placeholders}. */
const API_PATH_RE = /^\/(?:[A-Za-z0-9._~!$&'()*+,;=:@%-]+|\{[A-Za-z0-9._-]{1,60}\})?(?:\/(?:[A-Za-z0-9._~!$&'()*+,;=:@%-]+|\{[A-Za-z0-9._-]{1,60}\})?)*$/;

const ApiParam = z.object({
  /** The tool parameter the value comes from. */
  name: z.string().regex(/^[a-z][a-zA-Z0-9_]{0,39}$/),
  in: z.enum(["path", "query"]),
  /** The name the API knows it by: a placeholder of the path or a query key. */
  key: z
    .string()
    .min(1)
    .max(SITE_LIMITS.apiKey)
    .regex(/^[A-Za-z0-9._[\]-]+$/),
});

export const BindingSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("read_page") }),
  z.object({ type: z.literal("list_pages"), sitemap: SiteUrl }),
  z.object({ type: z.literal("search_pages"), sitemap: SiteUrl }),
  z.object({ type: z.literal("latest_posts"), feed: SiteUrl }),
  z.object({ type: z.literal("site_guide"), url: SiteUrl }),
  z
    .object({
      type: z.literal("api_get"),
      baseUrl: SiteUrl,
      path: z.string().max(SITE_LIMITS.apiPath).regex(API_PATH_RE),
      params: z.array(ApiParam).max(SITE_LIMITS.apiParams),
    })
    .superRefine((b, ctx) => {
      const names = b.params.map((p) => p.name);
      if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", path: ["params"], message: "duplicate_params" });
      const placeholders = Array.from(b.path.matchAll(/\{([^{}]+)\}/g)).map((m) => m[1]!);
      const pathKeys = b.params.filter((p) => p.in === "path").map((p) => p.key);
      if (placeholders.some((k) => !pathKeys.includes(k)) || pathKeys.some((k) => !placeholders.includes(k))) {
        ctx.addIssue({ code: "custom", path: ["path"], message: "path_params_mismatch" });
      }
    }),
]);

export type ToolBinding = z.infer<typeof BindingSchema>;

export const SiteSchema = z.object({
  /** "https://www.example.com": the site the server reads. */
  origin: z
    .string()
    .max(SITE_LIMITS.url)
    .refine((u) => {
      const host = siteHost(u);
      if (!host) return false;
      const url = new URL(u);
      return url.pathname === "/" && !url.search && !url.hash && u === url.origin;
    }, "bad_origin"),
});
export type SiteSpec = z.infer<typeof SiteSchema>;

/** Every address a binding makes the server fetch (none for read_page: its path is the tool's input). */
export function bindingUrls(b: ToolBinding): string[] {
  switch (b.type) {
    case "read_page":
      return [];
    case "list_pages":
    case "search_pages":
      return [b.sitemap];
    case "latest_posts":
      return [b.feed];
    case "site_guide":
      return [b.url];
    case "api_get":
      return [b.baseUrl];
  }
}

type FixedParam = Pick<CreatorParam, "name" | "type" | "required">;

/**
 * The parameters a bound tool must have, by name and type (descriptions are
 * free). For api_get the types come from the API's own document, so only the
 * names and which ones are required (the path's) are fixed.
 */
export function bindingParams(b: ToolBinding): FixedParam[] | { names: string[]; required: string[] } {
  switch (b.type) {
    case "read_page":
      return [
        { name: "path", type: "string", required: true },
        { name: "offset", type: "integer", required: false },
        { name: "includeLinks", type: "boolean", required: false },
      ];
    case "list_pages":
      return [
        { name: "filter", type: "string", required: false },
        { name: "limit", type: "integer", required: false },
      ];
    case "search_pages":
      return [
        { name: "query", type: "string", required: true },
        { name: "limit", type: "integer", required: false },
      ];
    case "latest_posts":
      return [
        { name: "limit", type: "integer", required: false },
        { name: "query", type: "string", required: false },
      ];
    case "site_guide":
      return [{ name: "offset", type: "integer", required: false }];
    case "api_get":
      return { names: b.params.map((p) => p.name), required: b.params.filter((p) => p.in === "path").map((p) => p.name) };
  }
}

/** True when a tool's parameters are the ones its binding reads. */
export function paramsMatchBinding(b: ToolBinding, params: ReadonlyArray<Pick<CreatorParam, "name" | "type" | "required">>): boolean {
  const want = bindingParams(b);
  if (Array.isArray(want)) {
    return want.length === params.length && want.every((w) => params.some((p) => p.name === w.name && p.type === w.type && p.required === w.required));
  }
  const names = params.map((p) => p.name);
  return want.names.length === names.length && want.names.every((n) => names.includes(n)) && want.required.every((n) => params.find((p) => p.name === n)?.required === true);
}

/** The hosts a generated server may talk to: the site's, its www twin, and the hosts of its tools' addresses. */
export function allowedHosts(site: SiteSpec, bindings: readonly ToolBinding[]): string[] {
  const origin = siteHost(site.origin);
  if (!origin) return [];
  const base = bare(origin);
  const hosts = new Set<string>([origin, base, `www.${base}`]);
  for (const b of bindings) {
    for (const u of bindingUrls(b)) {
      const h = siteHost(u);
      if (h && sameSite(h, origin)) hosts.add(h);
    }
  }
  return Array.from(hosts);
}
