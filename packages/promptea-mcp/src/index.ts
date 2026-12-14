// packages/promptea-mcp/src/index.ts — the programmatic entry: build the server
// and connect it to any MCP transport (the CLI uses stdio).

export {
  INSTRUCTIONS,
  MAX_PROMPT_CHARS,
  MAX_SESSIONS,
  PACKAGE_NAME,
  PACKAGE_VERSION,
  TOOL_NAMES,
  createPrompteaServer,
  type PrompteaServerOptions,
  type PrompteaToolName,
} from "./server";
