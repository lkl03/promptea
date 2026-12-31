// lib/mcps/creator/lab.ts
//
// v2.1.1 — the MCP Lab's state, apart from its React component so it can be
// tested: the canvas as a draft (rows with stable keys), how blocks and
// suggestions are added to it, what is still missing before the project can be
// generated, the guide's progress, and the example call the preview shows.
//
// Pure: no React, no DOM, no network.

import type { Lang } from "@/lib/domain";
import { ENV_NAME_RE } from "@/lib/mcps/schema";
import { siteHost, type ToolBinding } from "./binding";
import { BLOCKS, blockTool, guessKind, uniqueToolName } from "./blocks";
import { CREATOR_LIMITS, CreatorSpecSchema, PACKAGE_NAME_RE, type BlockKind, type CreatorSpec, type CreatorTool, type ParamType } from "./spec";

const L = CREATOR_LIMITS;

export type ParamRow = { key: number; name: string; type: ParamType; description: string; required: boolean; values: string };
export type ToolRow = {
  key: number;
  /** The icon and colour of the block on the canvas. */
  kind: BlockKind;
  /** True when the tool was dropped from the palette: its block's note goes into the project. */
  fromBlock: boolean;
  name: string;
  description: string;
  readOnly: boolean;
  params: ParamRow[];
  /**
   * v2.2.0: what the tool reads from the draft's site. A row with one is
   * generated working; its parameters and "read-only" are fixed, because the
   * generated code reads them by name.
   */
  binding?: ToolBinding;
};
export type Draft = { name: string; description: string; env: string[]; tools: ToolRow[]; /** v2.2.0: the website the bound tools read. */ site?: { origin: string } };

export const EMPTY_DRAFT: Draft = { name: "", description: "", env: [], tools: [] };

let nextKey = 0;
export const newKey = () => ++nextKey;

export const emptyParam = (): ParamRow => ({ key: newKey(), name: "", type: "string", description: "", required: false, values: "" });

function rowFromTool(t: CreatorTool, fromBlock: boolean): ToolRow {
  return {
    key: newKey(),
    kind: t.kind ?? guessKind(t.name),
    fromBlock,
    name: t.name,
    description: t.description,
    readOnly: t.readOnly,
    params: t.params.map((p) => ({ key: newKey(), name: p.name, type: p.type, description: p.description, required: p.required, values: (p.values ?? []).join(", ") })),
    ...(t.binding ? { binding: t.binding } : {}),
  };
}

/** "api key" → "API_KEY"; "" when nothing usable is left. */
export function envName(input: string): string {
  const name = input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, "_")
    .replace(/^[^A-Z]+|_+$/g, "");
  return ENV_NAME_RE.test(name) ? name : "";
}

/** `env` plus `more`, without repeats, at most the limit. */
export function mergeEnv(env: readonly string[], more: readonly string[]): string[] {
  const out = [...env];
  for (const e of more) if (e && !out.includes(e) && out.length < L.env) out.push(e);
  return out;
}

export const canAddTool = (d: Draft) => d.tools.length < L.tools;

/** The draft with a palette block inserted at `index` (default: the end). Null when the canvas is full. */
export function addBlock(d: Draft, kind: BlockKind, lang: Lang, index?: number): { draft: Draft; row: ToolRow; index: number } | null {
  if (!canAddTool(d)) return null;
  const tool = blockTool(kind, lang, d.tools.map((t) => t.name));
  const row = rowFromTool(tool, true);
  const at = Math.max(0, Math.min(index ?? d.tools.length, d.tools.length));
  const tools = [...d.tools.slice(0, at), row, ...d.tools.slice(at)];
  return { draft: { ...d, tools, env: mergeEnv(d.env, BLOCKS[kind].env) }, row, index: at };
}

/**
 * The draft with a suggestion's tools added after the ones already there (an
 * AI answer, the example). Nothing on the canvas is replaced: the name and the
 * description are only filled when they are empty, and a tool whose name is
 * taken gets the next free one. Returns how many tools were added.
 */
export function mergeSuggestion(d: Draft, s: Pick<CreatorSpec, "name" | "description" | "tools" | "env">): { draft: Draft; added: number } {
  const tools = [...d.tools];
  let added = 0;
  for (const t of s.tools) {
    if (tools.length >= L.tools) break;
    tools.push(rowFromTool({ ...t, name: uniqueToolName(t.name, tools.map((x) => x.name)) }, false));
    added += 1;
  }
  return { draft: { name: d.name || s.name, description: d.description || s.description, env: mergeEnv(d.env, s.env), tools }, added };
}

/** v2.2.0 — a tool as the spec takes it, without the fields a report adds to it. */
export function plainTool(tool: CreatorTool): CreatorTool {
  const { name, description, readOnly, params, kind, binding } = tool;
  return { name, description, readOnly, params, ...(kind ? { kind } : {}), ...(binding ? { binding } : {}) };
}

/**
 * v2.2.0 — the draft with the tools proposed for a website (lib/mcps/fromUrl)
 * added. A server reads ONE site: when the draft already has tools of another
 * site, those are taken out first (`replaced`). Hand-made blocks stay. The name
 * and the description are only filled when they are empty.
 */
export function applySite(d: Draft, s: { origin: string; name: string; description: string; tools: readonly CreatorTool[] }): { draft: Draft; added: number; replaced: number } {
  const sameSite = d.site?.origin === s.origin;
  const kept = sameSite ? d.tools : d.tools.filter((t) => !t.binding);
  const replaced = d.tools.length - kept.length;
  // The same reading twice (the site analysed again) is not added again.
  const have = new Set(kept.flatMap((t) => (t.binding ? [JSON.stringify(t.binding)] : [])));
  const fresh = s.tools.filter((t) => t.binding && !have.has(JSON.stringify(t.binding)));
  const merged = mergeSuggestion({ ...d, tools: kept }, { name: s.name, description: s.description, tools: fresh, env: [] });
  return { draft: { ...merged.draft, site: { origin: s.origin } }, added: merged.added, replaced };
}

/** The host the draft's bound tools read, or "". */
export const draftSiteHost = (d: Draft): string => (d.site && d.tools.some((t) => t.binding) ? (siteHost(d.site.origin) ?? "") : "");

/** The tool at `from` moved to `to`. */
export function moveTool(d: Draft, from: number, to: number): Draft {
  if (from === to || from < 0 || to < 0 || from >= d.tools.length || to >= d.tools.length) return d;
  const tools = [...d.tools];
  const [row] = tools.splice(from, 1);
  tools.splice(to, 0, row!);
  return { ...d, tools };
}

/** What the spec schema checks, from the draft. */
export function toRaw(d: Draft) {
  const bound = Boolean(d.site) && d.tools.some((t) => t.binding);
  return {
    name: d.name.trim(),
    description: d.description,
    env: d.env,
    ...(bound ? { site: d.site } : {}),
    tools: d.tools.map((t) => ({
      name: t.name.trim(),
      description: t.description,
      readOnly: t.readOnly,
      ...(t.fromBlock ? { kind: t.kind } : {}),
      ...(bound && t.binding ? { binding: t.binding } : {}),
      params: t.params.map((p) => ({
        name: p.name.trim(),
        type: p.type,
        description: p.description,
        required: p.required,
        ...(p.type === "enum"
          ? {
              values: p.values
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
            }
          : {}),
      })),
    })),
  };
}

export type LabIssue =
  | { id: "name" | "description" | "tools" | "env" }
  | { id: `tools.${number}.name` | `tools.${number}.description`; tool: number }
  | { id: `tools.${number}.params.${number}`; tool: number; param: number };

const repeats = (names: string[]): number[] => names.flatMap((n, i) => (n && names.indexOf(n) !== names.lastIndexOf(n) ? [i] : []));

/**
 * The spec when the draft is complete, and otherwise what is missing, in the
 * order of the canvas: the server's fields, then each block (its name, its
 * description, each parameter).
 */
export function checkDraft(d: Draft): { spec: CreatorSpec | null; issues: LabIssue[] } {
  const raw = toRaw(d);
  const parsed = CreatorSpecSchema.safeParse(raw);
  if (parsed.success) return { spec: parsed.data as CreatorSpec, issues: [] };

  const paths = new Set<string>();
  for (const issue of parsed.error.issues) {
    const p = issue.path.map(String);
    if (p[0] === "tools" && p[2] === "params" && p[3] !== undefined) paths.add(p.slice(0, 4).join("."));
    else if (p[0] === "tools" && p[1] !== undefined && (p[2] === "name" || p[2] === "description")) paths.add(p.slice(0, 3).join("."));
    else if (p[0] === "tools" && p[1] === undefined && raw.tools.length === 0) paths.add("tools");
    else if (p[0] === "name" || p[0] === "description" || p[0] === "env") paths.add(p[0]);
  }
  // Repeated names: every copy is marked, not the list.
  repeats(raw.tools.map((t) => t.name)).forEach((i) => paths.add(`tools.${i}.name`));
  raw.tools.forEach((t, ti) => repeats(t.params.map((p) => p.name)).forEach((pi) => paths.add(`tools.${ti}.params.${pi}`)));

  const issues: LabIssue[] = [];
  for (const id of ["name", "description", "tools", "env"] as const) if (paths.has(id)) issues.push({ id });
  raw.tools.forEach((t, ti) => {
    if (paths.has(`tools.${ti}.name`)) issues.push({ id: `tools.${ti}.name`, tool: ti });
    if (paths.has(`tools.${ti}.description`)) issues.push({ id: `tools.${ti}.description`, tool: ti });
    t.params.forEach((_, pi) => {
      if (paths.has(`tools.${ti}.params.${pi}`)) issues.push({ id: `tools.${ti}.params.${pi}`, tool: ti, param: pi });
    });
  });
  // A schema failure this function has no line for must still block the download.
  if (!issues.length) issues.push({ id: "tools" });
  return { spec: null, issues };
}

export const GUIDE_STEPS = 5;

/**
 * The guide's step: 1 name the server, 2 add blocks, 3 tune them, 4 look at
 * the result, 5 download; 6 when everything is done.
 */
export function guideStep(input: { draft: Draft; valid: boolean; sawPreview: boolean; downloaded: boolean }): number {
  const { draft } = input;
  if (!PACKAGE_NAME_RE.test(draft.name.trim()) || !draft.description.trim()) return 1;
  if (draft.tools.length === 0) return 2;
  if (!input.valid) return 3;
  if (!input.sawPreview) return 4;
  if (!input.downloaded) return 5;
  return 6;
}

const SAMPLE: ReadonlyArray<readonly [RegExp, string]> = [
  [/url|link|website/i, "https://example.com"],
  [/path|file/i, "notes/todo.md"],
  [/city/i, "Buenos Aires"],
  [/query|search|^q$/i, "release notes"],
  [/table|collection/i, "orders"],
  [/message|text|content|body/i, "Hello from the Lab"],
];

/** Arguments a model could send to a tool: every required parameter, and the optional ones with a number or a list. */
export function exampleArgs(tool: CreatorTool): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const p of tool.params) {
    if (!p.required && (p.type === "string" || p.type === "boolean" || p.type === "string[]")) continue;
    if (p.type === "string") out[p.name] = SAMPLE.find(([re]) => re.test(p.name))?.[1] ?? "example";
    else if (p.type === "integer") out[p.name] = 5;
    else if (p.type === "number") out[p.name] = 1.5;
    else if (p.type === "boolean") out[p.name] = true;
    else if (p.type === "enum") out[p.name] = p.values?.[0] ?? "";
    else out[p.name] = ["example"];
  }
  return out;
}
