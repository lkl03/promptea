// lib/mcps/types.ts
//
// v2.1.0 — the MCP directory's data model. One document per MCP server in the
// Firestore collection `mcp_servers` (submissions), plus the hand-checked seed
// entries in lib/mcps/seed.ts. Pure types and constants: safe on the client.
//
// Nothing reaches a public page unless `status` is "approved". Since v2.1.4 a
// submission gets there by passing the automatic checks (lib/mcps/checks.ts);
// "pending" is an entry that stopped passing them, and "rejected" one a person
// took down (the review route or the Firebase console), which stays down.

import type { Lang } from "@/lib/domain";

/** How a client talks to the server: a local process (stdio) or a URL (Streamable HTTP). */
export const MCP_TRANSPORTS = ["stdio", "http"] as const;
export type McpTransport = (typeof MCP_TRANSPORTS)[number];

export const MCP_CATEGORIES = ["dev-tools", "browser", "files", "data", "web", "docs", "memory", "productivity", "ai", "other"] as const;
export type McpCategory = (typeof MCP_CATEGORIES)[number];

/** The clients the detail page writes an install config for. */
export const MCP_CLIENTS = ["claude-code", "claude-desktop", "cursor", "vscode", "codex", "windsurf", "gemini-cli", "chatgpt"] as const;
export type McpClient = (typeof MCP_CLIENTS)[number];

export const MCP_CLIENT_NAMES: Readonly<Record<McpClient, string>> = {
  "claude-code": "Claude Code",
  "claude-desktop": "Claude Desktop",
  cursor: "Cursor",
  vscode: "VS Code",
  codex: "Codex",
  windsurf: "Windsurf",
  "gemini-cli": "Gemini CLI",
  chatgpt: "ChatGPT",
};

/**
 * Clients that only connect to a remote server (a URL). ChatGPT has no way to
 * start a local process: its help center says it "connects to remote MCP
 * servers" (checked 2026-12-15).
 */
export const MCP_REMOTE_ONLY_CLIENTS: readonly McpClient[] = ["chatgpt"];

export const clientFits = (client: McpClient, transport: McpTransport): boolean => transport === "http" || !MCP_REMOTE_ONLY_CLIENTS.includes(client);

/** Every client that can use a server with this transport. */
export const clientsFor = (transport: McpTransport): McpClient[] => MCP_CLIENTS.filter((c) => clientFits(c, transport));

/**
 * How sure the directory is that a server works in a client:
 *  - config:     Promptea writes the config in the client's documented format.
 *  - documented: the server's own README gives instructions for that client.
 *  - tested:     Promptea connected the server in that client and listed its tools.
 */
export const MCP_COMPAT_LEVELS = ["config", "documented", "tested"] as const;
export type McpCompatLevel = (typeof MCP_COMPAT_LEVELS)[number];
export type McpCompat = Partial<Record<McpClient, Exclude<McpCompatLevel, "config">>>;

export const MCP_STATUSES = ["pending", "approved", "rejected"] as const;
export type McpStatus = (typeof MCP_STATUSES)[number];

export type McpTool = {
  name: string;
  description: string;
};

/**
 * How to start the server. stdio: the command and its arguments, plus the names
 * of the environment variables it needs (names only: a value is never stored,
 * the configs show a placeholder). http: the server's URL, plus the name of an
 * optional or required header (again a placeholder, never a value).
 */
export type McpInstall =
  | { transport: "stdio"; command: string; args: string[]; env?: string[] }
  | { transport: "http"; url: string; header?: string };

export type McpEntry = {
  /** Stable id: the seed's slug, or the Firestore document id of a submission. */
  id: string;
  slug: string;
  name: string;
  /** As written by the author (submissions) or in English (seeds). */
  description: string;
  /** Seeds only: the description in the other interface languages. */
  descriptions?: Partial<Record<Lang, string>>;
  author: string;
  /** https://github.com/{owner}/{repo}, optionally /tree/{ref}/{path} for a monorepo folder. */
  repoUrl: string;
  /** SPDX id when known ("MIT", "Apache-2.0"); free text otherwise. */
  license: string;
  transport: McpTransport;
  install: McpInstall;
  tools: McpTool[];
  /** Total tools when `tools` lists only the main ones (GitHub's server has 100+). */
  toolCount?: number;
  category: McpCategory;
  clients: McpClient[];
  /** Clients with more evidence than a generated config (see MCP_COMPAT_LEVELS). */
  compat?: McpCompat;
  status: McpStatus;
  /** Promptea checked the entry against its repository (README, license, install command). */
  verified: boolean;
  /** Where the entry comes from: the hand-checked list in code, or the public form. */
  source: "seed" | "submission";
  /** Seeds: day the facts were last checked against the repository. Submissions: day the automatic checks last passed (YYYY-MM-DD). */
  checkedAt?: string;
  /** ISO instant the submission was approved. */
  approvedAt?: string;
};

/** What a listing card needs: no install details, no tool descriptions. */
export type McpCard = Pick<
  McpEntry,
  "slug" | "name" | "description" | "author" | "license" | "transport" | "category" | "clients" | "verified" | "source"
> & { toolCount: number; toolNames: string[]; approvedAt?: string; compat?: McpCompat };

/** The level for one client, or null when the entry does not list that client. */
export function compatLevel(e: Pick<McpEntry, "clients" | "compat">, client: McpClient): McpCompatLevel | null {
  if (!e.clients.includes(client)) return null;
  return e.compat?.[client] ?? "config";
}

/** The entry's description in `lang` when it has one (seeds), else as written. */
export function describe(e: Pick<McpEntry, "description" | "descriptions">, lang: Lang): string {
  return e.descriptions?.[lang] ?? e.description;
}

export function toCard(e: McpEntry, lang: Lang): McpCard {
  return {
    slug: e.slug,
    name: e.name,
    description: describe(e, lang),
    author: e.author,
    license: e.license,
    transport: e.transport,
    category: e.category,
    clients: e.clients,
    verified: e.verified,
    source: e.source,
    toolCount: e.toolCount ?? e.tools.length,
    toolNames: e.tools.slice(0, 12).map((t) => t.name),
    ...(e.approvedAt ? { approvedAt: e.approvedAt } : {}),
    ...(e.compat && Object.keys(e.compat).length ? { compat: e.compat } : {}),
  };
}

export const isTransport = (v: unknown): v is McpTransport => typeof v === "string" && (MCP_TRANSPORTS as readonly string[]).includes(v);
export const isCategory = (v: unknown): v is McpCategory => typeof v === "string" && (MCP_CATEGORIES as readonly string[]).includes(v);
export const isClient = (v: unknown): v is McpClient => typeof v === "string" && (MCP_CLIENTS as readonly string[]).includes(v);
