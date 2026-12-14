// v2.1.0 — the MCP creator's output really works: the generated project is
// written to a scratch folder under node_modules/.cache (so the SDK and zod
// resolve from this repository), type-checked and compiled with TypeScript,
// started with `node dist/index.js` and driven over stdio like a client:
// initialize, tools/list (names, schemas, hints) and tools/call.

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { generateProject } from "@/lib/mcps/creator/generate";
import { CreatorSpecSchema, EXAMPLE_SPEC, type CreatorSpec } from "@/lib/mcps/creator/spec";

const ROOT = path.join(process.cwd(), "node_modules", ".cache", `promptea-mcp-creator-${process.pid}`);

// The example plus every parameter type and a tool that changes things.
const SPEC = CreatorSpecSchema.parse({
  ...EXAMPLE_SPEC,
  tools: [
    ...EXAMPLE_SPEC.tools,
    {
      name: "save_note",
      description: 'Saves a note. Quotes " and backticks ` stay text.',
      readOnly: false,
      params: [
        { name: "text", type: "string", description: "The note", required: true },
        { name: "pinned", type: "boolean", description: "", required: false },
        { name: "tags", type: "string[]", description: "Labels", required: false },
        { name: "score", type: "number", description: "0 to 1", required: false },
      ],
    },
    { name: "ping", description: "No parameters at all.", readOnly: true, params: [] },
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

let child: ChildProcessWithoutNullStreams;
let buffer = "";
let stderr = "";
const lines: string[] = [];
const waiting = new Map<number, (msg: { result?: Record<string, unknown>; error?: unknown }) => void>();
let diagnostics: string[] = [];

function request(id: number, method: string, params: Record<string, unknown> = {}) {
  return new Promise<{ result?: Record<string, unknown>; error?: unknown }>((resolve, reject) => {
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

describe("generated MCP server", () => {
  it("type-checks and compiles with no errors", () => {
    expect(diagnostics).toEqual([]);
  });

  it("answers initialize over stdio", async () => {
    const init = await request(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
    expect(init.result).toMatchObject({ serverInfo: { name: "weather-mcp", version: "0.1.0" }, instructions: SPEC.description });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  });

  it("lists every tool with its schema and hints", async () => {
    const list = await request(2, "tools/list");
    const tools = (list.result?.tools ?? []) as Array<{ name: string; title?: string; description: string; inputSchema: { properties?: Record<string, { type?: string; enum?: string[]; items?: unknown; description?: string }>; required?: string[] }; annotations?: { readOnlyHint?: boolean } }>;
    expect(tools.map((t) => t.name)).toEqual(["get_forecast", "get_alerts", "save_note", "ping"]);
    const forecast = tools[0]!;
    expect(forecast.title).toBe("Get forecast");
    expect(forecast.annotations?.readOnlyHint).toBe(true);
    expect(forecast.inputSchema.required).toEqual(["city"]);
    expect(forecast.inputSchema.properties?.units?.enum).toEqual(["metric", "imperial"]);
    expect(forecast.inputSchema.properties?.days?.type).toBe("integer");
    const save = tools[2]!;
    expect(save.description).toBe('Saves a note. Quotes " and backticks ` stay text.');
    expect(save.annotations?.readOnlyHint).toBe(false);
    expect(save.inputSchema.properties?.tags?.type).toBe("array");
    expect(save.inputSchema.properties?.pinned?.type).toBe("boolean");
    expect(tools[3]!.inputSchema.properties ?? {}).toEqual({});
  });

  it("a call answers 'not implemented' as a tool error; bad input is rejected", async () => {
    const call = await request(3, "tools/call", { name: "get_forecast", arguments: { city: "Rosario", units: "metric" } });
    expect(call.result).toMatchObject({ isError: true, content: [{ type: "text", text: expect.stringContaining("get_forecast is not implemented yet") }] });
    const bad = await request(4, "tools/call", { name: "get_forecast", arguments: { units: "kelvin" } });
    const isRejected = Boolean(bad.error) || (bad.result as { isError?: boolean } | undefined)?.isError === true;
    expect(isRejected).toBe(true);
  });

  it("stdout carries nothing but protocol messages", () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(JSON.parse(l)).toMatchObject({ jsonrpc: "2.0" });
  });
});
