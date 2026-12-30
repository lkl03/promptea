// v2.2.0 — "MCP from a URL", end to end against REAL websites. Skipped unless
// MCP_LIVE=1, because it needs the network and its result depends on sites
// that change:
//
//   MCP_LIVE=1 npx vitest run lib/__tests__/mcps.fromUrl.live.spec.ts
//   MCP_LIVE_URLS="https://a.example,https://b.example"   (optional: your own list)
//   MCP_LIVE_OUT=/path/to/result.json                      (optional: the table as JSON)
//
// For each address: analyse it as the route does (inspect + report), generate
// the project with the proposed tools, compile it with TypeScript, start it
// and call every tool over stdio. Then three addresses the generated server
// must refuse.

import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { generateProject } from "@/lib/mcps/creator/generate";
import { plainTool } from "@/lib/mcps/creator/lab";
import { CreatorSpecSchema, type CreatorSpec } from "@/lib/mcps/creator/spec";
import { inspectSite } from "@/lib/mcps/fromUrl/inspect";
import { buildReport, type ProposedTool } from "@/lib/mcps/fromUrl/report";

const LIVE = process.env.MCP_LIVE === "1";
const ROOT = path.join(process.cwd(), "node_modules", ".cache", `promptea-mcp-live-${process.pid}`);

const DEFAULT_URLS = [
  "https://www.promptea.me/es",
  "https://overreacted.io",
  "https://www.python.org/about/",
  "https://example.com",
  "https://es.wikipedia.org/wiki/Mate_(infusi%C3%B3n)",
  "https://excalidraw.com",
  "https://github.com/settings/profile",
  "https://www.linkedin.com/feed/",
  "https://www.instagram.com/accounts/edit/",
  "http://127.0.0.1:3000/admin",
  "http://169.254.169.254/latest/meta-data/",
  "https://localtest.me/",
];
const URLS = (process.env.MCP_LIVE_URLS ?? "").split(",").map((u) => u.trim()).filter(Boolean);

type Row = { url: string; outcome: string; detail: string; sources?: string; tools?: Array<{ name: string; ok: boolean; sample: string }>; refused?: Array<{ input: string; refused: boolean; sample: string }>; requests?: number; ms: number };
const rows: Row[] = [];

function compile(dir: string): string[] {
  const configPath = path.join(dir, "tsconfig.json");
  const read = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, dir, { types: ["node"] }, configPath);
  const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
  const diagnostics = [...ts.getPreEmitDiagnostics(program), ...program.emit().diagnostics];
  return diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n") + (d.file ? ` (${path.relative(dir, d.file.fileName)})` : ""));
}

type Answer = { result?: { isError?: boolean; content?: Array<{ text?: string }> }; error?: { message?: string } };

async function drive(dir: string, calls: Array<{ name: string; args: Record<string, unknown> }>): Promise<Answer[]> {
  const child = spawn(process.execPath, [path.join(dir, "dist", "index.js")], { stdio: "pipe" });
  let buffer = "";
  const waiting = new Map<number, (m: Answer) => void>();
  child.stdout.on("data", (d) => {
    buffer += d;
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const msg = JSON.parse(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
      if (typeof msg.id === "number") waiting.get(msg.id)?.(msg);
    }
  });
  const request = (id: number, method: string, params: Record<string, unknown>) =>
    new Promise<Answer>((resolve) => {
      const timer = setTimeout(() => resolve({ error: { message: "no answer in 60 s" } }), 60_000);
      waiting.set(id, (m) => {
        clearTimeout(timer);
        resolve(m);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  try {
    await request(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "live", version: "0" } });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
    const out: Answer[] = [];
    let id = 10;
    for (const c of calls) out.push(await request(id++, "tools/call", { name: c.name, arguments: c.args }));
    return out;
  } finally {
    child.kill();
  }
}

const textOf = (a: Answer) => a.error?.message ?? a.result?.content?.map((c) => c.text ?? "").join("\n") ?? "";
const brief = (s: string) => s.replace(/\s+/g, " ").slice(0, 220);

function sampleArgs(t: ProposedTool, pagePath: string, host: string): Record<string, unknown> | null {
  switch (t.binding.type) {
    case "read_page":
      return { path: pagePath };
    case "list_pages":
      return { limit: 5 };
    case "search_pages":
      return { query: host.split(".").slice(-2, -1)[0] === "promptea" ? "prompt" : "about", limit: 5 };
    case "latest_posts":
      return { limit: 3 };
    case "site_guide":
      return {};
    case "api_get":
      // Required values get a plausible sample; an operation may still answer 4xx for it.
      return Object.fromEntries(
        t.params
          .filter((p) => p.required)
          .map((p) => [p.name, p.type === "enum" ? p.values?.[0] : p.type === "integer" || p.type === "number" ? 1 : p.type === "boolean" ? true : p.type === "string[]" ? ["tag1"] : "available"]),
      );
  }
}

describe.skipIf(!LIVE)("MCP from a URL, live", () => {
  afterAll(() => {
    rmSync(ROOT, { recursive: true, force: true });
    if (process.env.MCP_LIVE_OUT) writeFileSync(process.env.MCP_LIVE_OUT, JSON.stringify(rows, null, 2));
    console.log(rows.map((r) => `${r.outcome.padEnd(10)} ${r.url}\n           ${r.detail}${r.tools ? "\n" + r.tools.map((t) => `           ${t.ok ? "ok  " : "FAIL"} ${t.name}: ${t.sample}`).join("\n") : ""}${r.refused ? "\n" + r.refused.map((t) => `           ${t.refused ? "refused" : "NOT REFUSED"} ${t.input}: ${t.sample}`).join("\n") : ""}`).join("\n"));
  });

  it.each(URLS.length ? URLS : DEFAULT_URLS)("%s", async (url) => {
    const started = Date.now();
    const result = await inspectSite(url);
    if (!result.ok) {
      rows.push({ url, outcome: "refused", detail: result.code, ms: Date.now() - started });
      return;
    }
    const report = buildReport(result.material, "en");
    if (!report.ok) {
      rows.push({ url, outcome: "no-server", detail: `${report.blocker}${report.status ? ` (HTTP ${report.status})` : ""}`, requests: report.requests, ms: Date.now() - started });
      return;
    }
    const sources = report.sources.map((s) => `${s.id}:${s.state}${s.count !== undefined ? `(${s.count})` : ""}${s.note ? `[${s.note}]` : ""}`).join(" ");
    const picked = report.tools.filter((t) => t.recommended);
    const spec = CreatorSpecSchema.parse({
      name: report.name,
      description: report.description,
      env: [],
      site: { origin: report.site.origin },
      tools: picked.map(plainTool),
    }) as CreatorSpec;
    const dir = path.join(ROOT, spec.name);
    for (const f of generateProject(spec)) {
      const target = path.join(dir, f.path);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, f.content);
    }
    const diagnostics = compile(dir);
    expect(diagnostics).toEqual([]);

    const page = new URL(report.site.pageUrl);
    const calls = picked.map((t) => ({ t, args: sampleArgs(t, page.pathname + page.search, report.site.host) })).filter((c) => c.args !== null);
    const hostile = ["http://127.0.0.1/", "http://169.254.169.254/latest/meta-data/", "https://example.org/", "//evil.example/x"];
    const reader = picked.find((t) => t.binding.type === "read_page");
    const answers = await drive(dir, [
      ...calls.map((c) => ({ name: c.t.name, args: c.args! })),
      ...(reader ? hostile.map((h) => ({ name: reader.name, args: { path: h } })) : []),
    ]);
    const tools = calls.map((c, i) => ({ name: c.t.name, ok: answers[i]!.result?.isError !== true && !answers[i]!.error, sample: brief(textOf(answers[i]!).replace(/^Source:[^\n]*\n[^\n]*\n?/, "")) }));
    const refused = reader ? hostile.map((h, i) => ({ input: h, refused: answers[calls.length + i]!.result?.isError === true, sample: brief(textOf(answers[calls.length + i]!)) })) : undefined;
    rows.push({ url, outcome: "server", detail: `${report.kind} · ${sources}`, sources, tools, refused, requests: report.requests, ms: Date.now() - started });
    for (const r of refused ?? []) expect(r.refused).toBe(true);
  }, 240_000);
});
