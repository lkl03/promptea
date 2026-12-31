// lib/mcps/creator/spec.ts
//
// v2.1.0 — what the MCP creator (/mcps/new) builds a server from: a name, a
// description, the tools and their parameters, and the environment variables
// the server will read. Pure (zod only): the page validates with it before
// generating the files, and the AI suggestion route cleans Claude's answer
// with the same rules.
//
// Names end up inside generated TypeScript, so they are restricted to safe
// shapes (snake_case tools, camelCase-ish params, UPPER_CASE env vars); free
// text only ever reaches the code as a JSON string literal (generate.ts).

import { z } from "zod";

import { cleanText, ENV_NAME_RE } from "@/lib/mcps/schema";
import { BindingSchema, SiteSchema, bindingUrls, paramsMatchBinding, sameSite, siteHost, type SiteSpec, type ToolBinding } from "./binding";

export const PARAM_TYPES = ["string", "number", "integer", "boolean", "enum", "string[]"] as const;
export type ParamType = (typeof PARAM_TYPES)[number];

/**
 * v2.1.1 — the MCP Lab's block kinds (lib/mcps/creator/blocks.ts has what each
 * one is). Listed here because the tool schema below accepts them.
 */
export const BLOCK_KINDS = ["read_file", "write_file", "call_api", "search", "fetch_page", "transform", "database", "notify", "custom"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

export const CREATOR_LIMITS = {
  idea: 1200,
  minIdea: 12,
  name: 40,
  description: 300,
  tools: 12,
  toolDescription: 300,
  params: 8,
  paramDescription: 200,
  enumValues: 12,
  enumValue: 40,
  env: 6,
} as const;

const L = CREATOR_LIMITS;

/** An npm package name without a scope, also the server's key in client configs. */
export const PACKAGE_NAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
/** snake_case: the convention MCP clients show best, and safe in any generated identifier. */
export const CREATOR_TOOL_RE = /^[a-z][a-z0-9_]{0,47}$/;
export const PARAM_NAME_RE = /^[a-z][a-zA-Z0-9_]{0,39}$/;
const RESERVED_PARAMS = new Set(["constructor", "prototype", "toString", "valueOf", "hasOwnProperty"]);

export type CreatorParam = {
  name: string;
  type: ParamType;
  description: string;
  required: boolean;
  /** Allowed values, for type "enum". */
  values?: string[];
};

export type CreatorTool = {
  name: string;
  description: string;
  /** Only reads (no changes anywhere): clients may run it without asking. */
  readOnly: boolean;
  params: CreatorParam[];
  /** v2.1.1: the Lab block the tool started from; carries its implementation note into the project. */
  kind?: BlockKind;
  /** v2.2.0: what the tool reads from the server's site. A tool with one is generated working, not as a stub. */
  binding?: ToolBinding;
};

export type CreatorSpec = {
  name: string;
  description: string;
  tools: CreatorTool[];
  env: string[];
  /** v2.2.0: the website the server was made for (lib/mcps/fromUrl). Needed by every tool with a binding. */
  site?: SiteSpec;
};

const text = (max: number, min = 0) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(min).max(max));

export const ParamSchema = z
  .object({
    name: z.string().trim().regex(PARAM_NAME_RE).refine((n) => !RESERVED_PARAMS.has(n), "reserved"),
    type: z.enum(PARAM_TYPES),
    description: text(L.paramDescription),
    required: z.boolean(),
    values: z.array(text(L.enumValue, 1)).max(L.enumValues).optional(),
  })
  .superRefine((p, ctx) => {
    if (p.type !== "enum") return;
    const values = p.values ?? [];
    if (values.length === 0) ctx.addIssue({ code: "custom", path: ["values"], message: "enum_needs_values" });
    if (new Set(values).size !== values.length) ctx.addIssue({ code: "custom", path: ["values"], message: "duplicate_values" });
  })
  .transform((p) => (p.type === "enum" ? p : { ...p, values: undefined }));

export const CreatorToolSchema = z
  .object({
    name: z.string().trim().regex(CREATOR_TOOL_RE),
    description: text(L.toolDescription, 1),
    readOnly: z.boolean(),
    params: z.array(ParamSchema).max(L.params),
    kind: z.enum(BLOCK_KINDS).optional(),
    binding: BindingSchema.optional(),
  })
  .superRefine((t, ctx) => {
    const names = t.params.map((p) => p.name);
    if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", path: ["params"], message: "duplicate_params" });
    // A tool that reads a site only reads: it is never offered as one that changes things.
    if (t.binding && !t.readOnly) ctx.addIssue({ code: "custom", path: ["readOnly"], message: "binding_is_read_only" });
    if (t.binding && !paramsMatchBinding(t.binding, t.params)) ctx.addIssue({ code: "custom", path: ["binding"], message: "binding_params_mismatch" });
  });

export const CreatorSpecSchema = z
  .object({
    name: z.string().trim().regex(PACKAGE_NAME_RE),
    description: text(L.description, 1),
    tools: z.array(CreatorToolSchema).min(1).max(L.tools),
    env: z.array(z.string().trim().regex(ENV_NAME_RE)).max(L.env),
    site: SiteSchema.optional(),
  })
  .superRefine((s, ctx) => {
    // v2.2.0: bound tools need the site, and every address they read must belong to it.
    const originHost = s.site ? siteHost(s.site.origin) : null;
    s.tools.forEach((t, i) => {
      if (!t.binding) return;
      if (!originHost) ctx.addIssue({ code: "custom", path: ["tools", i, "binding"], message: "binding_needs_site" });
      else if (bindingUrls(t.binding).some((u) => !sameSite(siteHost(u) ?? "", originHost))) ctx.addIssue({ code: "custom", path: ["tools", i, "binding"], message: "binding_other_site" });
    });
    const names = s.tools.map((t) => t.name);
    if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", path: ["tools"], message: "duplicate_tools" });
    if (new Set(s.env).size !== s.env.length) ctx.addIssue({ code: "custom", path: ["env"], message: "duplicate_env" });
  });

/** "Weather API helper!" → "weather-api-helper" (a valid PACKAGE_NAME_RE, or ""). */
export function packageName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, L.name)
    .replace(/-+$/g, "");
}

/** "Get forecast" / "getForecast" / "get-forecast" → "get_forecast" (or ""). */
export function toolName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^[^a-z]+|_+$/g, "")
    .slice(0, 48)
    .replace(/_+$/g, "");
}

/** "Start date" / "start-date" → "startDate"; "" when nothing usable is left. */
export function paramName(input: string): string {
  const words = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
  while (words.length && /^[0-9]/.test(words[0]!)) words[0] = words[0]!.replace(/^[0-9]+/, "") || "";
  const cleaned = words.filter(Boolean);
  if (!cleaned.length) return "";
  const out = cleaned[0] + cleaned.slice(1).map((w) => w[0]!.toUpperCase() + w.slice(1)).join("");
  return out.slice(0, 40);
}

/** "get_forecast" → "GetForecast". */
export function pascal(snake: string): string {
  return snake
    .split("_")
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join("");
}

/** The example the page starts with (and the empty-state "try an example"). */
export const EXAMPLE_SPEC: CreatorSpec = {
  name: "weather-mcp",
  description: "Current weather and forecasts for any city, from a public weather API.",
  tools: [
    {
      name: "get_forecast",
      description: "The forecast for a city for the next few days.",
      readOnly: true,
      params: [
        { name: "city", type: "string", description: "City name, for example Buenos Aires", required: true },
        { name: "days", type: "integer", description: "How many days, 1 to 7", required: false },
        { name: "units", type: "enum", description: "Temperature units", required: false, values: ["metric", "imperial"] },
      ],
    },
    {
      name: "get_alerts",
      description: "Active weather alerts for a city.",
      readOnly: true,
      params: [{ name: "city", type: "string", description: "City name", required: true }],
    },
  ],
  env: ["WEATHER_API_KEY"],
};
