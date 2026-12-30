// lib/mcps/fromUrl/openapi.ts
//
// v2.2.0 — reads a site's OpenAPI document (3.x or Swagger 2.0, JSON) and keeps
// what a read-only MCP server can call without credentials: GET operations
// whose values go in the path or the query.
//
// Left out, and counted so the page can say so:
//   - every method other than GET (the server is read-only);
//   - operations that need a key, a token or a login (the server has none),
//     and the ones that ARE a login (a password or a token as a parameter);
//   - operations with a required header or cookie, or a parameter this cannot
//     describe;
//   - an API on a host that is not the site's.
//
// The document is somebody else's text. Names are rebuilt from strict
// patterns, and a description that tries to instruct the model is dropped:
// tool descriptions are read by the model of whoever installs the server.
//
// Pure: no network.

import { containsInjection } from "@/lib/engine/sanitize";
import { SITE_LIMITS, sameSite, siteHost, type ToolBinding } from "@/lib/mcps/creator/binding";
import { CREATOR_LIMITS, CREATOR_TOOL_RE, PARAM_NAME_RE, paramName, toolName, type CreatorParam, type CreatorTool, type ParamType } from "@/lib/mcps/creator/spec";
import { cleanText } from "@/lib/mcps/schema";

export const MAX_API_TOOLS = 6;
const MAX_PATHS = 400;
/** A parameter that carries a credential, or an operation that signs in or out: not for a server that never signs in. */
const CREDENTIAL_PARAM = /^(?:pass(?:word|wd)?|pwd|secret|token|access[_-]?token|refresh[_-]?token|api[_-]?key|apikey|auth(?:orization)?|client[_-]?secret|session(?:[_-]?id)?|otp|code)$/i;
const SIGN_IN_PATH = /(?:^|\/)(?:log-?in|log-?out|sign-?in|sign-?out|sign-?up|signup|register|auth|oauth2?|token|session|authorize)(?:\/|$)/i;

export type ApiSkips = { notGet: number; needsAuth: number; unsupported: number; overLimit: number };

export type ApiFacts =
  | { ok: true; title: string; baseUrl: string; tools: CreatorTool[]; operations: number; skipped: ApiSkips }
  | { ok: false; reason: "not_openapi" | "yaml" | "no_server" | "other_site" | "no_operations"; skipped?: ApiSkips };

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** Free text of the document as a description: cleaned, cut, and empty when it tries to instruct the model. */
function describe(v: unknown, max: number): string {
  const text = cleanText(str(v)).slice(0, max);
  return text && !containsInjection(text) ? text : "";
}

function deref(doc: Json, node: unknown): Json | null {
  if (!isObj(node)) return null;
  const ref = str(node.$ref);
  if (!ref) return node;
  if (!ref.startsWith("#/")) return null;
  let cur: unknown = doc;
  for (const part of ref.slice(2).split("/")) {
    if (!isObj(cur)) return null;
    cur = cur[part.replace(/~1/g, "/").replace(/~0/g, "~")];
  }
  // One level only: a reference to a reference is not followed.
  return isObj(cur) && !cur.$ref ? cur : null;
}

/** True when a `security` value asks for something (a non-empty list with at least one non-empty requirement and no empty alternative). */
function demandsAuth(security: unknown): boolean | null {
  if (!Array.isArray(security)) return null;
  if (security.length === 0) return false;
  return !security.some((req) => isObj(req) && Object.keys(req).length === 0);
}

function baseUrlOf(doc: Json, specUrl: string): string | null {
  let raw = "";
  if (str(doc.swagger)) {
    const host = str(doc.host);
    const schemes = Array.isArray(doc.schemes) ? doc.schemes.map(str) : [];
    const scheme = schemes.includes("https") || schemes.length === 0 ? "https" : schemes[0];
    raw = host ? `${scheme}://${host}${str(doc.basePath)}` : new URL(str(doc.basePath) || "/", specUrl).toString();
  } else {
    const servers = Array.isArray(doc.servers) ? doc.servers : [];
    const first = isObj(servers[0]) ? servers[0] : null;
    let url = first ? str(first.url) : "/";
    if (first && isObj(first.variables)) {
      for (const [name, v] of Object.entries(first.variables)) {
        if (isObj(v) && typeof v.default === "string") url = url.split(`{${name}}`).join(v.default);
      }
    }
    if (/[{}]/.test(url)) return null;
    try {
      raw = new URL(url || "/", specUrl).toString();
    } catch {
      return null;
    }
  }
  try {
    const u = new URL(raw);
    u.hash = "";
    u.search = "";
    const out = u.toString().replace(/\/+$/, "");
    return siteHost(out) ? out : null;
  } catch {
    return null;
  }
}

function paramType(p: Json, doc: Json): { type: ParamType; values?: string[] } | null {
  const schema = deref(doc, p.schema) ?? p; // Swagger 2.0 keeps the type on the parameter itself
  const type = str(schema.type);
  if (Array.isArray(schema.enum) && schema.enum.length > 0 && (type === "string" || type === "")) {
    const values = schema.enum.map((v) => cleanText(String(v))).filter((v) => v && v.length <= CREATOR_LIMITS.enumValue);
    if (values.length === schema.enum.length && values.length <= CREATOR_LIMITS.enumValues && new Set(values).size === values.length && !values.some(containsInjection)) {
      return { type: "enum", values };
    }
    return { type: "string" };
  }
  if (type === "string" || type === "") return { type: "string" };
  if (type === "integer") return { type: "integer" };
  if (type === "number") return { type: "number" };
  if (type === "boolean") return { type: "boolean" };
  if (type === "array") {
    const items = deref(doc, schema.items);
    return items && (str(items.type) === "string" || str(items.type) === "") ? { type: "string[]" } : null;
  }
  return null;
}

function unique(base: string, taken: Set<string>, re: RegExp, max: number): string {
  if (base && !taken.has(base)) return base;
  for (let n = 2; n < 60; n++) {
    const candidate = `${base.slice(0, max - String(n).length - 1)}_${n}`;
    if (re.test(candidate) && !taken.has(candidate)) return candidate;
  }
  return "";
}

/**
 * The GET operations of an OpenAPI document as tools that already work.
 * `originHost` is the site the server is made for: the API must be on it.
 */
export function readOpenApi(body: string, specUrl: string, originHost: string): ApiFacts {
  const head = body.trimStart().slice(0, 200);
  if (!head.startsWith("{")) return { ok: false, reason: /^(openapi|swagger)\s*:/m.test(body.slice(0, 2000)) ? "yaml" : "not_openapi" };
  let doc: Json;
  try {
    const parsed: unknown = JSON.parse(body);
    if (!isObj(parsed)) return { ok: false, reason: "not_openapi" };
    doc = parsed;
  } catch {
    return { ok: false, reason: "not_openapi" };
  }
  if (!(str(doc.openapi).startsWith("3.") || str(doc.swagger) === "2.0") || !isObj(doc.paths)) return { ok: false, reason: "not_openapi" };

  const baseUrl = baseUrlOf(doc, specUrl);
  if (!baseUrl) return { ok: false, reason: "no_server" };
  if (!sameSite(siteHost(baseUrl) ?? "", originHost)) return { ok: false, reason: "other_site" };

  const globalAuth = demandsAuth(doc.security) === true;
  const skipped: ApiSkips = { notGet: 0, needsAuth: 0, unsupported: 0, overLimit: 0 };
  const tools: CreatorTool[] = [];
  const taken = new Set<string>();
  let operations = 0;

  for (const [path, rawItem] of Object.entries(doc.paths).slice(0, MAX_PATHS)) {
    const item = deref(doc, rawItem);
    if (!item) continue;
    for (const method of ["post", "put", "patch", "delete"]) if (isObj(item[method])) skipped.notGet += 1;
    const op = item.get;
    if (!isObj(op)) continue;
    operations += 1;
    const auth = demandsAuth(op.security);
    if (auth === true || (auth === null && globalAuth)) {
      skipped.needsAuth += 1;
      continue;
    }
    if (path.length > SITE_LIMITS.apiPath || !/^\/[A-Za-z0-9._~!$&'()*+,;=:@%/{}-]*$/.test(path)) {
      skipped.unsupported += 1;
      continue;
    }

    // Path-level parameters first; the operation's own replace them by name and place.
    const merged = new Map<string, Json>();
    let broken = false;
    for (const raw of [...(Array.isArray(item.parameters) ? item.parameters : []), ...(Array.isArray(op.parameters) ? op.parameters : [])]) {
      const p = deref(doc, raw);
      if (!p || !str(p.name) || !str(p.in)) {
        broken = true;
        break;
      }
      merged.set(`${str(p.in)}:${str(p.name)}`, p);
    }
    if (broken) {
      skipped.unsupported += 1;
      continue;
    }
    if (SIGN_IN_PATH.test(path) || Array.from(merged.values()).some((p) => CREDENTIAL_PARAM.test(str(p.name)))) {
      skipped.needsAuth += 1;
      continue;
    }

    const params: CreatorParam[] = [];
    const bound: Array<{ name: string; in: "path" | "query"; key: string }> = [];
    const names = new Set<string>();
    let ok = true;
    const ordered = Array.from(merged.values()).sort((a, b) => Number(b.in === "path" || b.required === true) - Number(a.in === "path" || a.required === true));
    for (const p of ordered) {
      const where = str(p.in);
      const required = where === "path" || p.required === true;
      if (where !== "path" && where !== "query") {
        if (required) ok = false; // a required header or cookie: the server cannot send one
        continue;
      }
      const key = str(p.name);
      const typed = paramType(p, doc);
      const name = unique(paramName(key), names, PARAM_NAME_RE, 40);
      if (!typed || !name || !PARAM_NAME_RE.test(name) || key.length > SITE_LIMITS.apiKey || !/^[A-Za-z0-9._[\]-]+$/.test(key)) {
        if (required) ok = false;
        continue;
      }
      if (params.length >= SITE_LIMITS.apiParams) {
        if (required) ok = false;
        continue;
      }
      names.add(name);
      params.push({ name, type: typed.type, description: describe(p.description, CREATOR_LIMITS.paramDescription), required, ...(typed.values ? { values: typed.values } : {}) });
      bound.push({ name, in: where, key });
    }
    const placeholders = Array.from(path.matchAll(/\{([^{}]+)\}/g)).map((m) => m[1]!);
    const pathKeys = bound.filter((b) => b.in === "path").map((b) => b.key);
    if (!ok || placeholders.some((k) => !pathKeys.includes(k)) || pathKeys.some((k) => !placeholders.includes(k))) {
      skipped.unsupported += 1;
      continue;
    }
    if (tools.length >= MAX_API_TOOLS) {
      skipped.overLimit += 1;
      continue;
    }

    const words = path.replace(/\{[^{}]+\}/g, " ").replace(/[^A-Za-z0-9]+/g, " ").trim();
    const fromId = toolName(str(op.operationId));
    const base = fromId && fromId.length >= 3 ? fromId : toolName(`get ${words || "root"}`);
    const name = unique(base, taken, CREATOR_TOOL_RE, 48);
    if (!name || !CREATOR_TOOL_RE.test(name)) {
      skipped.unsupported += 1;
      continue;
    }
    taken.add(name);
    const binding: ToolBinding = { type: "api_get", baseUrl, path, params: bound };
    tools.push({
      name,
      description: describe(op.summary, CREATOR_LIMITS.toolDescription) || describe(op.description, CREATOR_LIMITS.toolDescription) || `GET ${path}`,
      readOnly: true,
      kind: "call_api",
      params,
      binding,
    });
  }

  if (tools.length === 0) return { ok: false, reason: "no_operations", skipped };
  const info = isObj(doc.info) ? doc.info : {};
  return { ok: true, title: describe(info.title, 120), baseUrl, tools, operations, skipped };
}
