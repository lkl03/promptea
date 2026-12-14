// lib/mcps/autofill.ts
//
// v2.1.0 — fills the MCP form from a repository's README.md, package.json and
// LICENSE. Text in, suggestions out: JSON.parse and regular expressions only.
// Nothing here runs, imports, installs or evaluates anything from the
// repository (a test scans lib/mcps for eval, Function and child_process).
//
// Every value is a suggestion the submitter reviews and edits before sending,
// and a person reviews it again before the entry is public. Pure: it runs in
// the visitor's browser (lib/mcps/fetchRepo.ts), so Promptea's server never
// fetches a URL a visitor typed.

import { cleanText, COMMAND_RE, ENV_NAME_RE, SUBMISSION_LIMITS, TOOL_NAME_RE } from "./schema";
import type { McpCategory, McpInstall, McpTool, McpTransport } from "./types";

export type RepoFiles = {
  readme?: string | null;
  packageJson?: string | null;
  license?: string | null;
};

export type Autofill = {
  name?: string;
  description?: string;
  author?: string;
  license?: string;
  transport?: McpTransport;
  install?: McpInstall;
  tools: McpTool[];
  category?: McpCategory;
  /** Which files the suggestions came from, for the form's note. */
  found: { readme: boolean; packageJson: boolean; license: boolean };
};

const L = SUBMISSION_LIMITS;

const clip = (s: string, max: number) => {
  const t = cleanText(s);
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

/** Markdown inline syntax → plain text (links keep their label). */
export function stripMarkdown(s: string): string {
  return s
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]{0,400}>/g, " ")
    .replace(/!\[[^\]]{0,300}\]\([^)]{0,600}\)/g, " ")
    .replace(/\[([^\]]{0,300})\]\([^)]{0,600}\)/g, "$1")
    .replace(/\[([^\]]{0,300})\]\[[^\]]{0,100}\]/g, "$1")
    .replace(/[`*_~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

type PackageJson = {
  name?: unknown;
  description?: unknown;
  author?: unknown;
  license?: unknown;
  keywords?: unknown;
  bin?: unknown;
  private?: unknown;
};

function parsePackageJson(text: string | null | undefined): PackageJson | null {
  if (!text) return null;
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as PackageJson) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

function authorOf(v: unknown): string | undefined {
  if (typeof v === "string") return v.replace(/\s*[<(].*$/, "").trim() || undefined; // "Name <mail> (url)"
  if (v && typeof v === "object" && "name" in v) return str((v as { name: unknown }).name);
  return undefined;
}

/** The license a LICENSE file's text states, as an SPDX id. */
export function detectLicense(text: string | null | undefined): string | undefined {
  if (!text) return undefined;
  const t = text.slice(0, 4000);
  if (/Apache License[\s\S]{0,40}Version 2\.0/i.test(t)) return "Apache-2.0";
  if (/^\s*MIT License/im.test(t) || /Permission is hereby granted, free of charge/i.test(t)) return "MIT";
  if (/ISC License/i.test(t) || /Permission to use, copy, modify, and\/or distribute this software for any purpose/i.test(t)) return "ISC";
  if (/Mozilla Public License,? (?:Version|v\.?) ?2\.0/i.test(t)) return "MPL-2.0";
  if (/GNU AFFERO GENERAL PUBLIC LICENSE[\s\S]{0,80}Version 3/i.test(t)) return "AGPL-3.0";
  if (/GNU LESSER GENERAL PUBLIC LICENSE[\s\S]{0,80}Version 3/i.test(t)) return "LGPL-3.0";
  if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,80}Version 3/i.test(t)) return "GPL-3.0";
  if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,80}Version 2/i.test(t)) return "GPL-2.0";
  if (/Redistribution and use in source and binary forms/i.test(t)) {
    return /Neither the name/i.test(t) ? "BSD-3-Clause" : "BSD-2-Clause";
  }
  if (/This is free and unencumbered software released into the public domain/i.test(t)) return "Unlicense";
  return undefined;
}

/**
 * The README's first H1 (`# Name` or a setext title), without badges. Code
 * blocks are skipped: a `# comment` in a shell example is not a title. A README
 * with no H1 that opens with an H2 (`## Playwright MCP`) uses that.
 */
export function readmeTitle(md: string): string | undefined {
  const text = md.replace(/```[\s\S]*?```/g, "\n").replace(/~~~[\s\S]*?~~~/g, "\n");
  const atx = text.match(/^#[ \t]+(.+?)[ \t#]*$/m);
  const setext = text.match(/^([^\n#>].{0,120})\n=+[ \t]*$/m);
  // Only when the README opens with it: a "## Install" after an intro is a section, not a name.
  const h2First = text.trimStart().match(/^##[ \t]+([^\n]+?)[ \t#]*(?:\r?\n|$)/)?.[1];
  const raw = atx?.[1] ?? setext?.[1] ?? h2First;
  const title = raw ? stripMarkdown(raw) : "";
  return title || undefined;
}

/** The README's first prose paragraph: not a heading, badge, image, quote, list, table, HTML or code. */
export function readmeSummary(md: string): string | undefined {
  const noCode = md.replace(/```[\s\S]*?```/g, "\n\n").replace(/~~~[\s\S]*?~~~/g, "\n\n");
  for (const block of noCode.split(/\n[ \t]*\n/)) {
    const b = block.trim();
    if (!b || /^(#|=|-{3,}|\||>|[-*+] |\d+\. |<|!\[|\[!\[)/.test(b)) continue;
    const text = stripMarkdown(b);
    if (text.length >= 30 && /[a-z]/i.test(text)) return text;
  }
  return undefined;
}

/** The fenced code blocks, with their info string. */
export function codeBlocks(md: string): Array<{ lang: string; code: string }> {
  const out: Array<{ lang: string; code: string }> = [];
  const re = /^(```|~~~)[ \t]*([\w+-]*)[^\n]*\n([\s\S]*?)^\1[ \t]*$/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md)) && out.length < 80) out.push({ lang: m[2].toLowerCase(), code: m[3] });
  return out;
}

/** JSON with comments and trailing commas, as READMEs often write it. Null when it is not JSON. */
export function looseJson(code: string): unknown {
  const stripped = code
    .replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*/g, (_m, s: string | undefined) => s ?? "")
    .replace(/("(?:[^"\\]|\\.)*")|\/\*[\s\S]*?\*\//g, (_m, s: string | undefined) => s ?? "")
    .replace(/,(\s*[}\]])/g, "$1");
  try {
    return JSON.parse(stripped);
  } catch {
    return null;
  }
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** The first server of an `mcpServers` / `servers` / `mcp.servers` config. */
function firstServer(v: unknown): Obj | null {
  if (!isObj(v)) return null;
  const holder = (isObj(v.mcpServers) && v.mcpServers) || (isObj(v.servers) && v.servers) || (isObj(v.mcp) && isObj(v.mcp.servers) && v.mcp.servers) || null;
  if (!holder) return null;
  for (const server of Object.values(holder)) if (isObj(server)) return server;
  return null;
}

function installFromServer(s: Obj): McpInstall | null {
  const url = str(s.url) ?? str(s.serverUrl);
  if (url && /^https:\/\//i.test(url) && url.length <= L.url) {
    const headers = isObj(s.headers) ? Object.keys(s.headers) : [];
    const header = headers.find((h) => /^[A-Za-z0-9-]{1,64}$/.test(h));
    return { transport: "http", url, ...(header ? { header } : {}) };
  }
  const command = str(s.command);
  if (!command || !COMMAND_RE.test(command)) return null;
  const args = Array.isArray(s.args) ? s.args.filter((a): a is string => typeof a === "string" && a.length <= L.arg).slice(0, L.args) : [];
  const env = isObj(s.env) ? Object.keys(s.env).filter((k) => ENV_NAME_RE.test(k)).slice(0, L.env) : [];
  return { transport: "stdio", command, args, ...(env.length ? { env } : {}) };
}

/** Splits a shell command line into words (single and double quotes; no expansion). */
export function shellWords(line: string): string[] {
  const words: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) && words.length < 40) words.push(m[1] ?? m[2] ?? m[3]);
  return words;
}

/** `claude mcp add [flags] name [-- ] command args…` or `… --transport http name url`. */
function installFromClaudeAdd(line: string): McpInstall | null {
  const words = shellWords(line.replace(/\\\n/g, " ").trim());
  const at = words.findIndex((w, i) => w === "add" && words[i - 1] === "mcp" && words[i - 2] === "claude");
  if (at < 0) return null;
  const rest = words.slice(at + 1);
  const env: string[] = [];
  let transport: McpTransport = "stdio";
  let header: string | undefined;
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const w = rest[i];
    if (w === "--") {
      positional.push(...rest.slice(i + 1));
      break;
    }
    if (w === "--transport" || w === "-t") {
      transport = rest[++i] === "http" || rest[i] === "sse" ? "http" : "stdio";
    } else if (w === "-e" || w === "--env") {
      const name = (rest[++i] ?? "").split("=")[0];
      if (ENV_NAME_RE.test(name)) env.push(name);
    } else if (w === "-H" || w === "--header") {
      const name = (rest[++i] ?? "").split(":")[0].trim();
      if (/^[A-Za-z0-9-]{1,64}$/.test(name)) header = name;
    } else if (w === "-s" || w === "--scope") {
      i++;
    } else if (!w.startsWith("-") || positional.length) {
      positional.push(w);
    }
  }
  // positional: [name, command|url, ...args]
  const [, target, ...args] = positional;
  if (!target) return null;
  if (transport === "http") {
    return /^https:\/\//i.test(target) && target.length <= L.url ? { transport: "http", url: target, ...(header ? { header } : {}) } : null;
  }
  if (!COMMAND_RE.test(target)) return null;
  return { transport: "stdio", command: target, args: args.filter((a) => a.length <= L.arg).slice(0, L.args), ...(env.length ? { env } : {}) };
}

/** The install command the README documents: a client config first, then a `claude mcp add` line. */
export function readmeInstall(md: string): McpInstall | null {
  const blocks = codeBlocks(md);
  for (const b of blocks) {
    if (b.lang && !["json", "jsonc", "json5", "js"].includes(b.lang)) continue;
    const server = firstServer(looseJson(b.code));
    const install = server && installFromServer(server);
    if (install) return install;
  }
  for (const b of blocks) {
    for (const line of b.code.replace(/\\\r?\n/g, " ").split(/\r?\n/)) {
      if (!/\bclaude\s+mcp\s+add\b/.test(line)) continue;
      const install = installFromClaudeAdd(line);
      if (install) return install;
    }
  }
  return null;
}

/**
 * Tools the README lists, inside sections whose heading mentions tools:
 * `- **name** - description`, `- \`name\`: description`, `### \`name\``
 * (description from the next paragraph), or a table row `| \`name\` | description |`.
 */
export function readmeTools(md: string): McpTool[] {
  const tools: McpTool[] = [];
  const seen = new Set<string>();
  const add = (name: string, description: string) => {
    if (!TOOL_NAME_RE.test(name) || seen.has(name) || tools.length >= L.tools) return;
    // A tool name has a separator or is all lowercase; this drops "Example", "Note"…
    if (!/[_-]/.test(name) && name !== name.toLowerCase()) return;
    seen.add(name);
    tools.push({ name, description: clip(stripMarkdown(description), L.toolDescription) });
  };

  const lines = md.replace(/```[\s\S]*?```/g, "").split(/\r?\n/);
  let inTools = false;
  let toolsLevel = 0;
  // Indent of the first tool item under the current heading. A deeper item is a
  // tool's parameter (`  - \`query\` (required): …`), not another tool.
  let itemIndent: number | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = line.match(/^(#{1,6})[ \t]+(.+)$/);
    if (heading) {
      itemIndent = null;
      const level = heading[1].length;
      const title = heading[2];
      if (/\btools?\b|herramientas|capabilit/i.test(stripMarkdown(title))) {
        inTools = true;
        toolsLevel = level;
        continue;
      }
      if (inTools && level <= toolsLevel) inTools = false;
      if (inTools) {
        const h = title.match(/^`([^`]+)`\s*$/) ?? title.match(/^([a-z][a-z0-9]*(?:[_-][a-z0-9]+)+)\s*$/);
        if (h) {
          const next = lines.slice(i + 1, i + 6).find((l) => l.trim() && !/^#/.test(l)) ?? "";
          add(h[1], next.replace(/^[-*+]\s+/, ""));
        }
      }
      continue;
    }
    if (!inTools) continue;
    const item =
      line.match(/^\s*[-*+]\s+\*\*`?([A-Za-z0-9_.-]+)`?\*\*\s*(?:[-–—:]\s*)?(.*)$/) ??
      line.match(/^\s*[-*+]\s+`([A-Za-z0-9_.-]+)`\s*(?:\([^)]*\))?\s*(?:[-–—:]\s*)?(.*)$/);
    if (item) {
      const indent = (line.match(/^[ \t]*/)?.[0] ?? "").replace(/\t/g, "    ").length;
      if (itemIndent === null) itemIndent = indent;
      if (indent > itemIndent) continue;
      let description = item[2];
      if (!description.trim()) description = (lines[i + 1] ?? "").replace(/^\s*[-*+]\s+/, "");
      add(item[1], description);
      continue;
    }
    const row = line.match(/^\s*\|\s*`?([A-Za-z0-9_.-]+)`?\s*\|\s*([^|]*)\|/);
    if (row && !/^-+$/.test(row[1])) add(row[1], row[2]);
  }
  return tools;
}

const CATEGORY_HINTS: Array<[McpCategory, RegExp]> = [
  ["browser", /\b(browser|playwright|puppeteer|chrom(e|ium)|selenium|devtools)\b/i],
  ["files", /\b(file ?system|filesystem|files|directory|directories)\b/i],
  ["data", /\b(database|postgres|mysql|sqlite|mongo|redis|sql|bigquery|supabase|firestore|snowflake)\b/i],
  ["memory", /\b(memory|knowledge graph|remember)\b/i],
  ["docs", /\b(documentation|docs)\b/i],
  ["web", /\b(fetch|scrap|crawl|web search|search engine|http requests?)\b/i],
  ["dev-tools", /\b(github|gitlab|git|ci|pull requests?|issues|code review|sentry|docker|kubernetes)\b/i],
  ["productivity", /\b(slack|notion|calendar|gmail|email|jira|linear|todo|trello|drive)\b/i],
  ["ai", /\b(prompts?|llm|embeddings?|model|ai)\b/i],
];

export function guessCategory(...texts: Array<string | undefined>): McpCategory | undefined {
  const text = texts.filter(Boolean).join(" ");
  if (!text) return undefined;
  return CATEGORY_HINTS.find(([, re]) => re.test(text))?.[0];
}

/** A display name from an npm package name: "@scope/server-foo-mcp" → "server-foo-mcp". */
const packageDisplayName = (n: string) => n.replace(/^@[^/]+\//, "");

export function autofill(files: RepoFiles, repoName: string): Autofill {
  const pkg = parsePackageJson(files.packageJson);
  const md = files.readme ?? "";

  const name = readmeTitle(md) ?? (str(pkg?.name) ? packageDisplayName(str(pkg?.name)!) : undefined) ?? repoName;
  const description = str(pkg?.description) ?? readmeSummary(md);
  const license = str(pkg?.license) ?? detectLicense(files.license);

  let install: McpInstall | undefined = (md && readmeInstall(md)) || undefined;
  const pkgName = str(pkg?.name);
  if (!install && pkgName && pkg?.bin && pkg.private !== true && /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(pkgName)) {
    install = { transport: "stdio", command: "npx", args: ["-y", pkgName] };
  }

  const keywords = Array.isArray(pkg?.keywords) ? pkg.keywords.filter((k): k is string => typeof k === "string").join(" ") : "";
  return {
    name: clip(name, L.name),
    description: description ? clip(description, L.description) : undefined,
    author: authorOf(pkg?.author) ? clip(authorOf(pkg?.author)!, L.author) : undefined,
    license: license ? clip(license, L.license) : undefined,
    transport: install?.transport,
    install,
    tools: md ? readmeTools(md) : [],
    category: guessCategory(name, description, keywords),
    found: { readme: !!files.readme, packageJson: !!pkg, license: !!files.license },
  };
}
