// lib/mcps/install.ts
//
// v2.1.0 — the install config of an MCP server for each client, as each
// client's own documentation writes it. Pure: the detail page renders these
// strings and the copy button copies them unchanged.
//
// Secrets never appear: an environment variable or a header is shown with a
// placeholder (YOUR_…) that the reader replaces in their own config.

import { clientFits, type McpClient, type McpEntry, type McpInstall } from "./types";

export type SnippetFormat = "shell" | "json" | "toml" | "steps";

export type InstallSnippet = {
  client: McpClient;
  format: SnippetFormat;
  /** Where the config goes, when it is a file. */
  file?: string;
  code: string;
};

/** The key the server gets in each client's config ("chrome-devtools"). */
export function serverKey(slug: string): string {
  return slug.replace(/[^a-z0-9-]/g, "").slice(0, 48) || "mcp-server";
}

export function placeholder(name: string): string {
  return name.startsWith("YOUR_") ? name : `YOUR_${name}`;
}

function headerValue(header: string): string {
  return header.toLowerCase() === "authorization" ? "Bearer YOUR_API_KEY" : "YOUR_API_KEY";
}

/** Quotes a shell argument only when it needs it (POSIX shells and PowerShell both accept '…'). */
export function shellArg(a: string): string {
  return /^[A-Za-z0-9_\-.,/:@=+%]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`;
}

const json = (v: unknown) => JSON.stringify(v, null, 2);
// JSON string escapes are valid TOML basic-string escapes.
const tomlStr = (s: string) => JSON.stringify(s);
const tomlTable = (entries: Array<[string, string]>) => `{ ${entries.map(([k, v]) => `${tomlStr(k)} = ${tomlStr(v)}`).join(", ")} }`;

function envObject(install: Extract<McpInstall, { transport: "stdio" }>): Record<string, string> | undefined {
  if (!install.env?.length) return undefined;
  return Object.fromEntries(install.env.map((n) => [n, placeholder(n)]));
}

function stdioSnippet(client: McpClient, key: string, i: Extract<McpInstall, { transport: "stdio" }>): InstallSnippet {
  const env = envObject(i);
  const base = { command: i.command, args: i.args, ...(env ? { env } : {}) };
  switch (client) {
    case "claude-code": {
      const envFlags = (i.env ?? []).map((n) => `-e ${n}=${placeholder(n)} `).join("");
      return { client, format: "shell", code: `claude mcp add ${key} ${envFlags}-- ${[i.command, ...i.args].map(shellArg).join(" ")}` };
    }
    case "claude-desktop":
      return { client, format: "json", file: "claude_desktop_config.json", code: json({ mcpServers: { [key]: base } }) };
    case "cursor":
      return { client, format: "json", file: "~/.cursor/mcp.json", code: json({ mcpServers: { [key]: base } }) };
    case "windsurf":
      return { client, format: "json", file: "~/.codeium/windsurf/mcp_config.json", code: json({ mcpServers: { [key]: base } }) };
    case "vscode":
      return { client, format: "json", file: ".vscode/mcp.json", code: json({ servers: { [key]: { type: "stdio", ...base } } }) };
    case "codex": {
      const lines = [`[mcp_servers.${key}]`, `command = ${tomlStr(i.command)}`, `args = [${i.args.map(tomlStr).join(", ")}]`];
      if (env) lines.push(`env = ${tomlTable(Object.entries(env))}`);
      return { client, format: "toml", file: "~/.codex/config.toml", code: lines.join("\n") };
    }
    case "gemini-cli":
      return { client, format: "json", file: "~/.gemini/settings.json", code: json({ mcpServers: { [key]: base } }) };
    case "chatgpt":
      // Never reached: installSnippets drops remote-only clients for a local server.
      return { client, format: "steps", code: "" };
  }
}

function httpSnippet(client: McpClient, key: string, i: Extract<McpInstall, { transport: "http" }>): InstallSnippet {
  const headers = i.header ? { [i.header]: headerValue(i.header) } : undefined;
  switch (client) {
    case "claude-code": {
      const h = i.header ? ` --header ${shellArg(`${i.header}: ${headerValue(i.header)}`)}` : "";
      return { client, format: "shell", code: `claude mcp add --transport http ${key} ${shellArg(i.url)}${h}` };
    }
    case "claude-desktop":
      // Remote servers are added as a custom connector, not in the JSON file (which starts local processes).
      return { client, format: "steps", code: i.url };
    case "cursor":
      return { client, format: "json", file: "~/.cursor/mcp.json", code: json({ mcpServers: { [key]: { url: i.url, ...(headers ? { headers } : {}) } } }) };
    case "windsurf":
      return { client, format: "json", file: "~/.codeium/windsurf/mcp_config.json", code: json({ mcpServers: { [key]: { serverUrl: i.url, ...(headers ? { headers } : {}) } } }) };
    case "vscode":
      return { client, format: "json", file: ".vscode/mcp.json", code: json({ servers: { [key]: { type: "http", url: i.url, ...(headers ? { headers } : {}) } } }) };
    case "codex": {
      const lines = [`[mcp_servers.${key}]`, `url = ${tomlStr(i.url)}`];
      if (headers) lines.push(`http_headers = ${tomlTable(Object.entries(headers))}`);
      return { client, format: "toml", file: "~/.codex/config.toml", code: lines.join("\n") };
    }
    case "gemini-cli":
      // Gemini CLI: `httpUrl` is the streamable HTTP endpoint (`url` would mean SSE).
      return { client, format: "json", file: "~/.gemini/settings.json", code: json({ mcpServers: { [key]: { httpUrl: i.url, ...(headers ? { headers } : {}) } } }) };
    case "chatgpt":
      // Added in the ChatGPT interface, not in a file: the panel shows the steps and this URL.
      return { client, format: "steps", code: i.url };
  }
}

/** One snippet per client the entry supports, in the entry's client order (a remote-only client is skipped for a local server). */
export function installSnippets(e: Pick<McpEntry, "slug" | "install" | "clients">): InstallSnippet[] {
  const key = serverKey(e.slug);
  return e.clients.filter((c) => clientFits(c, e.install.transport)).map((c) => (e.install.transport === "stdio" ? stdioSnippet(c, key, e.install) : httpSnippet(c, key, e.install)));
}
