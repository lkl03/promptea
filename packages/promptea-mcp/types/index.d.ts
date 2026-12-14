// Types of the programmatic entry (dist/index.js). Written by hand: the
// implementation is bundled from the Promptea repository, see build.mjs.

import type { McpServer } from "@modelcontextprotocol/server";

export declare const PACKAGE_NAME: "promptea-mcp";
export declare const PACKAGE_VERSION: string;
export declare const MAX_PROMPT_CHARS: number;
export declare const MAX_SESSIONS: number;
export declare const INSTRUCTIONS: string;
export declare const TOOL_NAMES: readonly [
  "analyze_prompt",
  "list_templates",
  "get_template",
  "audit_site",
  "get_audit",
  "list_fixes",
  "get_fix",
  "mark_fix_done",
  "recheck",
];
export type PrompteaToolName = (typeof TOOL_NAMES)[number];

export type PrompteaServerOptions = {
  /** Deadlines in ms: tool (fast tools), scan (one site scan), recheck (audit_site and recheck, whole tool). */
  deadlines?: Partial<{ tool: number; recheck: number; scan: number; request: number }>;
  /** Audits kept in memory (default MAX_SESSIONS); saving one more drops the oldest. */
  maxSessions?: number;
  now?: () => Date;
  /** Replaces the site scanner, for tests. Must resolve to a Promptea Agent-Ready audit. */
  runAudit?: (url: string) => Promise<unknown>;
};

/** A new MCP server with all of Promptea's tools. Each server keeps its own audits in memory. */
export declare function createPrompteaServer(options?: PrompteaServerOptions): McpServer;
