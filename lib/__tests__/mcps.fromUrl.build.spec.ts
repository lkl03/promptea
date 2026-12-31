// v2.2.0 — a server generated from a URL really builds and runs: the project
// (with src/site.ts, src/parse.ts and src/ip.ts) is written under
// node_modules/.cache, type-checked and compiled with its own strict tsconfig,
// started with `node dist/index.js` and driven over stdio. No network: the
// calls made here are the ones the server must refuse before any request, and
// a stub next to them. Reading real sites is in mcps.fromUrl.live.spec.ts.

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { generateProject } from "@/lib/mcps/creator/generate";
import { CreatorSpecSchema, type CreatorSpec } from "@/lib/mcps/creator/spec";

const ROOT = path.join(process.cwd(), "node_modules", ".cache", `promptea-mcp-site-${process.pid}`);

const SPEC = CreatorSpecSchema.parse({
  name: "example-mcp",
  description: "Reads the website www.example.com: its pages. Read-only.",
  env: [],
  site: { origin: "https://www.example.com" },
  tools: [
    {
      name: "read_page",
      description: "Reads a page of www.example.com.",
      readOnly: true,
      kind: "fetch_page",
      params: [
        { name: "path", type: "string", description: "Path", required: true },
        { name: "offset", type: "integer", description: "", required: false },
        { name: "includeLinks", type: "boolean", description: "", required: false },
      ],
      binding: { type: "read_page" },
    },
    {
      name: "search_pages",
      description: "Finds pages by words in their address.",
      readOnly: true,
      params: [
        { name: "query", type: "string", description: "", required: true },
        { name: "limit", type: "integer", description: "", required: false },
      ],
      binding: { type: "search_pages", sitemap: "https://www.example.com/sitemap.xml" },
    },
    { name: "get_site_guide", description: "The site's llms.txt.", readOnly: true, params: [{ name: "offset", type: "integer", description: "", required: false }], binding: { type: "site_guide", url: "https://www.example.com/llms.txt" } },
    {
      name: "get_item",
      description: "One item of the API.",
      readOnly: true,
      params: [
        { name: "itemId", type: "string", description: "", required: true },
        { name: "tags", type: "string[]", description: "", required: false },
      ],
      binding: { type: "api_get", baseUrl: "https://www.example.com/api", path: "/items/{item-id}", params: [{ name: "itemId", in: "path", key: "item-id" }, { name: "tags", in: "query", key: "tags[]" }] },
    },
    { name: "save_note", description: "Saves a note.", readOnly: false, params: [{ name: "text", type: "string", description: "", required: true }] },
  ],
}) as CreatorSpec;

function compile(dir: string): string[] {
  const configPath = path.join(dir, "tsconfig.json");
  const read = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, dir, { types: ["node"] }, configPath);
  const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
  const diagnostics = [...ts.getPreEmitDiagnostics(program), ...program.emit().diagnostics];
  return diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n") + (d.file ? ` (${path.relative(dir, d.file.fileName)})` : ""));
}

type Answer = { result?: { isError?: boolean; content?: Array<{ type: string; text: string }>; tools?: Array<{ name: string; annotations?: { readOnlyHint?: boolean }; inputSchema: { required?: string[] } }> }; error?: unknown };
let child: ChildProcessWithoutNullStreams;
let buffer = "";
let stderr = "";
const lines: string[] = [];
const waiting = new Map<number, (msg: Answer) => void>();
let diagnostics: string[] = [];

function request(id: number, method: string, params: Record<string, unknown> = {}) {
  return new Promise<Answer>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no answer to ${method}; stderr: ${stderr}`)), 15_000);
    waiting.set(id, (m) => {
      clearTimeout(timer);
      resolve(m);
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

beforeAll(() => {
  const dir = path.join(ROOT, SPEC.name);
  for (const f of generateProject(SPEC)) {
    const target = path.join(dir, f.path);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, f.content);
  }
  diagnostics = compile(dir);
  if (diagnostics.length) return;
  child = spawn(process.execPath, [path.join(dir, "dist", "index.js")], { stdio: "pipe" });
  child.stderr.on("data", (d) => (stderr += d));
  child.stdout.on("data", (d) => {
    buffer += d;
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      lines.push(line);
      const msg = JSON.parse(line);
      if (typeof msg.id === "number") waiting.get(msg.id)?.(msg);
    }
  });
}, 120_000);

afterAll(() => {
  if (child && child.exitCode === null) child.kill();
  rmSync(ROOT, { recursive: true, force: true });
});

describe("MCP server generated from a URL", () => {
  it("type-checks and compiles under the project's own strict settings", () => {
    expect(diagnostics).toEqual([]);
  });

  it("starts and lists its tools, all read-only except the hand-made one", async () => {
    const init = await request(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
    expect(init.result).toMatchObject({ serverInfo: { name: "example-mcp" } });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
    const list = await request(2, "tools/list");
    const tools = list.result?.tools ?? [];
    expect(tools.map((t) => t.name)).toEqual(["read_page", "search_pages", "get_site_guide", "get_item", "save_note"]);
    expect(tools.map((t) => t.annotations?.readOnlyHint)).toEqual([true, true, true, true, false]);
    expect(tools[0]!.inputSchema.required).toEqual(["path"]);
  });

  it("refuses, as a tool error and before any request, every address that is not its site", async () => {
    let id = 10;
    for (const bad of ["http://127.0.0.1/", "http://169.254.169.254/latest/meta-data/", "http://localhost:8080/admin", "https://evil.example.net/", "//evil.example.net/x", "https://www.example.com@evil.example.net/", "file:///etc/passwd"]) {
      const res = await request(id++, "tools/call", { name: "read_page", arguments: { path: bad } });
      expect(res.result?.isError, bad).toBe(true);
      expect(res.result?.content?.[0]?.text ?? "", bad).toMatch(/only reads www\.example\.com|Only http and https|user or a password|default ports/);
    }
  });

  it("validates input, and the hand-made tool is still a stub", async () => {
    const missing = await request(30, "tools/call", { name: "read_page", arguments: {} });
    expect(Boolean(missing.error) || missing.result?.isError === true).toBe(true);
    const empty = await request(31, "tools/call", { name: "search_pages", arguments: { query: "   " } });
    expect(empty.result).toMatchObject({ isError: true, content: [{ type: "text", text: expect.stringContaining("one or more words") }] });
    const dots = await request(32, "tools/call", { name: "get_item", arguments: { itemId: ".." } });
    expect(dots.result).toMatchObject({ isError: true, content: [{ type: "text", text: expect.stringContaining("not valid") }] });
    const stub = await request(33, "tools/call", { name: "save_note", arguments: { text: "hi" } });
    expect(stub.result).toMatchObject({ isError: true, content: [{ type: "text", text: expect.stringContaining("save_note is not implemented yet") }] });
  });

  it("stdout carries nothing but protocol messages", () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(JSON.parse(l)).toMatchObject({ jsonrpc: "2.0" });
  });
});
