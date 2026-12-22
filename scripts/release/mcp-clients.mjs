// scripts/release/mcp-clients.mjs — v2.1.3
//
// Connects the directory's MCP servers in real clients, with the exact config
// the directory shows (lib/mcps/install.ts), and lists the tools each client got.
// The result is evidence for docs/release/*/mcp-tests.md ("Tested by Promptea").
//
//   node scripts/release/mcp-clients.mjs --client=codex --bin=<path to codex.js> [--only=time,git] [--json=out.json]
//   node scripts/release/mcp-clients.mjs --client=claude-code [--only=time]
//
// - Every server runs in its own empty folder, with an empty config home, so
//   nothing of the person's own setup is read or changed.
// - Children get a short list of environment variables, never the whole
//   environment: a key on this machine cannot reach a third-party server.
// - Placeholders (YOUR_…) stay as the directory writes them. Only folder paths are replaced.
// - Codex: no model and no account. Its app server reports the tools of each
//   configured server, and calls one read-only tool (CALLS below).
// - Claude Code: one short `claude -p` run per server, with only that server.
//   Connecting and listing need no account; the tool call needs a signed-in CLI.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s)).map(([k, v]) => [k, v ?? true]));
const client = args.client ?? "codex";
const only = typeof args.only === "string" ? args.only.split(",") : null;
const TIMEOUT = Number(args.timeout ?? 200_000);

/** One read-only call per server. A server that is not here is only listed. */
const CALLS = {
  promptea: ["list_templates", {}],
  filesystem: ["list_allowed_directories", {}],
  memory: ["read_graph", {}],
  "sequential-thinking": ["sequentialthinking", { thought: "test", nextThoughtNeeded: false, thoughtNumber: 1, totalThoughts: 1 }],
  context7: ["resolve-library-id", { query: "react hooks", libraryName: "react" }],
  "microsoft-learn": ["microsoft_docs_search", { query: "azure functions" }],
  exa: ["web_search_exa", { query: "model context protocol" }],
  "chrome-devtools": ["list_pages", {}],
  playwright: ["browser_navigate", { url: "https://example.com" }],
  time: ["get_current_time", { timezone: "UTC" }],
  fetch: ["fetch", { url: "https://example.com" }],
  git: ["git_status", { repo_path: "@repo" }],
  markitdown: ["convert_to_markdown", { uri: "data:text/html,<h1>Hi</h1>" }],
};

const root = mkdtempSync(join(tmpdir(), "mcp-clients-"));
const slash = (p) => p.replaceAll("\\", "/");
// npx reuses an old copy it already has, so each run starts with an empty npm
// cache: the test gets what a person installing today gets.
const npmCache = join(root, "npm-cache");
const npxVersion = (install) => {
  if (install.transport !== "stdio" || install.command !== "npx") return undefined;
  const pkg = install.args.find((a) => !a.startsWith("-")).replace(/(?<=.)@[^/@]*$/, "");
  const base = join(npmCache, "_npx");
  for (const d of existsSync(base) ? readdirSync(base) : []) {
    const f = join(base, d, "node_modules", pkg, "package.json");
    if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")).version;
  }
};

async function loadDirectory() {
  const entry = join(root, "dir.mjs");
  await build({
    stdin: { contents: `export { SEED_MCPS } from "./lib/mcps/seed"; export { installSnippets, serverKey } from "./lib/mcps/install";`, resolveDir: process.cwd(), loader: "ts" },
    bundle: true, platform: "node", format: "esm", outfile: entry, logLevel: "error", tsconfig: "tsconfig.json",
  });
  return import(pathToFileURL(entry).href);
}

const KEEP = ["PATH", "Path", "PATHEXT", "SYSTEMROOT", "SystemRoot", "SystemDrive", "WINDIR", "windir", "ComSpec", "COMSPEC", "TEMP", "TMP", "TMPDIR", "USERPROFILE", "HOME", "HOMEDRIVE", "HOMEPATH", "APPDATA", "LOCALAPPDATA", "ProgramData", "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432", "LANG", "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE"];
const baseEnv = Object.fromEntries(KEEP.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]));
baseEnv.npm_config_cache = npmCache;

function kill(child) {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
  else child.kill("SIGKILL");
}

/** Folder placeholders become this test's own folder. */
function fillPaths(code, dir) {
  return code.replaceAll("/path/to/git/repo", slash(dir)).replace(/\/(?:path\/to|Users\/you)[^\s"']*/g, slash(dir));
}

async function runCodex(slug, snippet, dir) {
  const home = join(dir, ".codex-home");
  mkdirSync(home);
  writeFileSync(join(home, "config.toml"), fillPaths(snippet.code, dir) + "\nstartup_timeout_sec = 180\n");
  const child = spawn(process.execPath, [args.bin, "app-server"], { cwd: dir, env: { ...baseEnv, CODEX_HOME: home }, stdio: ["pipe", "pipe", "pipe"] });
  const waiting = new Map();
  let buf = "", err = "", id = 0;
  child.stderr.on("data", (d) => (err += d));
  child.stdout.on("data", (d) => {
    buf += d;
    for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) {
      let m;
      try { m = JSON.parse(buf.slice(0, i)); } catch { continue; }
      if (args.debug) console.error(slug, JSON.stringify(m).slice(0, 300));
      if (m.id !== undefined && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
    }
  });
  const send = (o) => child.stdin.write(JSON.stringify(o) + "\n");
  const ask = (method, params) => new Promise((res, rej) => {
    const n = ++id;
    const t = setTimeout(() => rej(new Error(`timeout: ${method}`)), TIMEOUT);
    waiting.set(n, (m) => { clearTimeout(t); if (m.error) rej(new Error(m.error.message)); else res(m.result); });
    send({ id: n, method, params });
  });
  try {
    await ask("initialize", { clientInfo: { name: "promptea-mcp-clients", version: "1.0.0" }, capabilities: { experimentalApi: true } });
    send({ method: "initialized" });
    const status = await ask("mcpServerStatus/list", {});
    const s = status.data?.[0];
    const tools = Object.keys(s?.tools ?? {});
    const out = { tools, auth: s?.authStatus, version: s?.serverInfo?.version };
    if (tools.length && CALLS[slug]) {
      const [tool, a] = CALLS[slug];
      const argsFor = JSON.parse(JSON.stringify(a).replaceAll("@repo", slash(dir)));
      try {
        const th = await ask("thread/start", { cwd: dir });
        const r = await ask("mcpServer/tool/call", { threadId: th.thread.id, server: s.name, tool, arguments: argsFor });
        out.call = { tool, ok: !r.isError, text: JSON.stringify(r.content ?? r).slice(0, 160) };
      } catch (e) { out.call = { tool, ok: false, text: e.message.slice(0, 200) }; }
    }
    if (!tools.length) out.error = err.trim().split("\n").slice(-3).join(" ").slice(0, 400);
    return out;
  } finally { kill(child); }
}

async function runClaude(slug, snippet, dir) {
  const code = fillPaths(snippet.code, dir).replace("claude mcp add ", "claude mcp add -s project ");
  const add = spawnSync(code, { cwd: dir, shell: process.platform === "win32" ? "bash" : true, encoding: "utf8" });
  if (add.status !== 0) return { tools: [], error: (add.stderr || add.stdout).slice(0, 300) };
  const [tool] = CALLS[slug] ?? [];
  const prompt = tool ? `Call the MCP tool ${tool} exactly once with harmless read-only arguments (${JSON.stringify(CALLS[slug][1]).replaceAll("@repo", slash(dir))}). Then answer DONE.` : "Do not call any tool. Answer DONE.";
  const a = ["-p", "--model", "haiku", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--mcp-config", ".mcp.json", "--tools", "", "--no-session-persistence"];
  if (tool) a.push("--allowedTools", `mcp__${snippet.key}__${tool}`);
  const r = spawnSync("claude", a, { cwd: dir, shell: process.platform === "win32", encoding: "utf8", input: prompt, timeout: TIMEOUT * 2, env: { ...process.env, npm_config_cache: npmCache, MCP_TIMEOUT: "180000", MCP_CONNECTION_NONBLOCKING: "0" }, maxBuffer: 1e8 });
  const lines = r.stdout.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const init = lines.find((l) => l.type === "system" && l.subtype === "init");
  const uses = lines.flatMap((l) => (l.type === "assistant" ? l.message.content.filter((c) => c.type === "tool_use" && c.name.startsWith("mcp__")) : []));
  const results = lines.flatMap((l) => (l.type === "user" && Array.isArray(l.message.content) ? l.message.content.filter((c) => c.type === "tool_result") : []));
  const hit = uses.map((u) => ({ u, res: results.find((x) => x.tool_use_id === u.id) }))[0];
  return {
    status: init?.mcp_servers?.[0]?.status,
    tools: (init?.tools ?? []).filter((t) => t.startsWith("mcp__")).map((t) => t.split("__").slice(2).join("__")),
    ...(hit ? { call: { tool: hit.u.name.split("__").pop(), ok: Boolean(hit.res) && !hit.res.is_error, text: JSON.stringify(hit.res?.content ?? "").slice(0, 160) } } : {}),
    ...(init ? {} : { error: (r.stderr || r.stdout).slice(0, 300) }),
  };
}

const { SEED_MCPS, installSnippets, serverKey } = await loadDirectory();
const out = {};
for (const e of SEED_MCPS) {
  if (only && !only.includes(e.slug)) continue;
  const found = installSnippets(e).find((s) => s.client === client);
  if (!found) continue;
  const snippet = { ...found, key: serverKey(e.slug) };
  const dir = join(root, e.slug);
  mkdirSync(dir);
  spawnSync("git", ["init", "-q"], { cwd: dir });
  let r;
  try { r = await (client === "codex" ? runCodex : runClaude)(e.slug, snippet, dir); }
  catch (x) { r = { tools: [], error: x.message.slice(0, 300) }; }
  const listed = e.toolCount ?? e.tools.length;
  const seen = new Set(r.tools);
  const npm = npxVersion(e.install);
  out[e.slug] = { ...r, ...(npm ? { npm } : {}), directory: listed, missing: e.tools.map((t) => t.name).filter((n) => r.tools.length && !seen.has(n)) };
  console.log(`${r.tools.length ? "OK  " : "FAIL"} ${e.slug.padEnd(20)} tools ${r.tools.length} (directory ${listed}) call ${r.call ? `${r.call.tool} ${r.call.ok ? "ok" : `ERROR ${r.call.text}`}` : "-"} ${r.status ?? r.auth ?? ""} ${npm ? `npm ${npm}` : (r.version ?? "")} ${out[e.slug].missing.length ? `missing: ${out[e.slug].missing.join(",")}` : ""} ${r.error ?? ""}`);
}
if (typeof args.json === "string") writeFileSync(args.json, JSON.stringify(out, null, 2));
try { rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.warn(`left behind: ${root}`); }
