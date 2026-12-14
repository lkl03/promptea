// v2.1.0 — the built package, as a client starts it: `node dist/cli.js` over stdio.
// Builds into a scratch folder inside the package (so the SDK resolves from the
// repository's node_modules), talks JSON-RPC over the child's stdin/stdout, and
// checks that stdout carries nothing but protocol messages.

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PACK_TEMPLATES } from "@/lib/prompts/packs";

const PKG_DIR = path.resolve(__dirname, "..");
const OUT = path.join(PKG_DIR, `.test-dist-${process.pid}`);

type Built = { outdir: string; inputs: string[]; bytes: Record<string, number> };
let built: Built;
let child: ChildProcessWithoutNullStreams;
let stdout = "";
let stderr = "";
const waiting = new Map<number, (msg: { result?: Record<string, unknown>; error?: unknown }) => void>();

function send(msg: Record<string, unknown>) {
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
}

function request(id: number, method: string, params: Record<string, unknown> = {}) {
  return new Promise<{ result?: Record<string, unknown>; error?: unknown }>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no answer to ${method}; stderr: ${stderr}`)), 15_000);
    waiting.set(id, (m) => {
      clearTimeout(timer);
      resolve(m);
    });
    send({ id, method, params });
  });
}

beforeAll(async () => {
  const { buildPackage } = (await import(path.join(PKG_DIR, "build.mjs"))) as { buildPackage: (outdir: string) => Promise<Built> };
  built = await buildPackage(OUT);
  child = spawn(process.execPath, [path.join(OUT, "cli.js")], { stdio: "pipe" });
  child.stderr.on("data", (d) => (stderr += d));
  child.stdout.on("data", (d) => {
    stdout += d;
    let nl: number;
    while ((nl = stdout.indexOf("\n")) >= 0) {
      const line = stdout.slice(0, nl);
      stdout = stdout.slice(nl + 1);
      lines.push(line);
      const msg = JSON.parse(line);
      if (typeof msg.id === "number") waiting.get(msg.id)?.(msg);
    }
  });
}, 60_000);

const lines: string[] = [];

afterAll(() => {
  if (child && child.exitCode === null) child.kill();
  rmSync(OUT, { recursive: true, force: true });
});

describe("promptea-mcp — the built CLI over stdio", () => {
  it("bundles only Promptea's own modules: no third-party code, no environment variables", () => {
    expect(built.inputs.some((p) => p.includes("node_modules"))).toBe(false);
    expect(built.inputs).toEqual(expect.arrayContaining(["lib/engine/index.ts", "lib/prompts/packs/index.ts", "lib/agentReady/mcp.ts", "lib/agentReady/memoryStore.ts"]));
    // Nothing that holds or reads configuration: the Firebase client, the stores, the AI providers.
    for (const p of built.inputs) expect(p).not.toMatch(/lib\/(firebase|ai|telemetry)\/|lib\/agentReady\/store\.ts$|lib\/refine\/(adaptive|judge|providers)/);
    const index = readFileSync(path.join(OUT, "index.js"), "utf8");
    expect(index).not.toMatch(/process\.env/);
    const cli = readFileSync(path.join(OUT, "cli.js"), "utf8");
    expect(cli.startsWith("#!/usr/bin/env node\n")).toBe(true);
    expect(cli).toContain('import("./index.js")');
  });

  it("initializes, lists the tools and answers analyze_prompt and get_template", async () => {
    const init = await request(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "cli-test", version: "1" } });
    expect(init.result?.serverInfo).toMatchObject({ name: "promptea-mcp" });
    send({ method: "notifications/initialized" });

    const list = await request(2, "tools/list");
    expect((list.result?.tools as Array<{ name: string }>).map((t) => t.name)).toContain("analyze_prompt");

    const analysis = await request(3, "tools/call", { name: "analyze_prompt", arguments: { prompt: "summarize this article in 3 bullets" } });
    const data = JSON.parse((analysis.result?.content as Array<{ text: string }>)[0].text);
    expect(data.score).toBeGreaterThan(0);
    expect(typeof data.optimizedPrompt).toBe("string");

    const t = PACK_TEMPLATES.study[0];
    const tpl = await request(4, "tools/call", { name: "get_template", arguments: { id: t.id } });
    expect(JSON.parse((tpl.result?.content as Array<{ text: string }>)[0].text).prompt).toBe(t.prompt.en);
  });

  it("writes nothing but JSON-RPC messages to stdout", () => {
    expect(lines.length).toBeGreaterThanOrEqual(4);
    for (const line of lines) expect(JSON.parse(line)).toMatchObject({ jsonrpc: "2.0" });
    expect(stdout).toBe("");
  });

  it("exits when the client closes stdin", async () => {
    const exited = new Promise<number | null>((resolve) => child.once("exit", (code) => resolve(code)));
    child.stdin.end();
    const code = await Promise.race([exited, new Promise<string>((r) => setTimeout(() => r("still running"), 10_000))]);
    expect(code).not.toBe("still running");
  });
});
