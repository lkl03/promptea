// v2.1.0 — the promptea-mcp package: every tool over a real MCP connection
// (in-memory transport), reusing the site's modules rather than copies of them.

import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { InMemoryTransport, type JSONRPCMessage } from "@modelcontextprotocol/server";

import { CHECK_WEIGHTS } from "@/lib/agentReady/checks";
import { categoryScores, levelOf, totalScore } from "@/lib/agentReady/score";
import { CHECK_IDS, type Audit, type CheckId, type CheckResult, type CheckStatus } from "@/lib/agentReady/types";
import { analyzePrompt } from "@/lib/engine";
import { PACK_TEMPLATES, allPackTemplates } from "@/lib/prompts/packs";

import { MAX_PROMPT_CHARS, PACKAGE_NAME, PACKAGE_VERSION, TOOL_NAMES, createPrompteaServer, type PrompteaServerOptions } from "../src/server";

const PKG_DIR = path.resolve(__dirname, "..");
const T0 = new Date("2026-12-01T12:00:00Z");

function makeAudit(failing: Partial<Record<CheckId, CheckStatus>> = {}, origin = "https://shop.example.com"): Audit {
  const checks: CheckResult[] = CHECK_IDS.map((id) => {
    const status = failing[id] ?? "pass";
    const weight = CHECK_WEIGHTS[id];
    return { id, category: id.split(".")[0] as CheckResult["category"], status, weight, points: status === "pass" ? weight : status === "warn" ? weight / 2 : 0, code: status === "pass" ? "ok" : "missing", evidence: { status: 404 } };
  });
  const score = totalScore(checks);
  return {
    schema: 1, requestedUrl: `${origin}/`, pageUrl: `${origin}/`, origin, scannedAt: T0.toISOString(), stack: "next-app", score, level: levelOf(score),
    categories: categoryScores(checks), checks,
    agentView: { title: "Shop", description: "", lang: "en", words: 300, htmlBytes: 4000, textBytes: 1600, htmlTokens: 1000, textTokens: 400, markdownTokens: null, headings: [], jsonLdTypes: [], links: 3, text: "", markdown: "" },
    humanView: { frameable: true, scripts: 2, images: 1, imagesWithAlt: 1, forms: 0, landmarks: ["main"], textRatio: 0.4 },
    requests: 12, durationMs: 900,
  };
}

const OPEN = { "markdown.negotiation": "fail", "bots.signals": "fail", "discovery.llms": "warn" } as const;

type Reply = { id: number; result?: { content?: Array<{ text: string }>; isError?: boolean; tools?: Array<{ name: string; inputSchema: { properties?: Record<string, unknown> } }> } & Record<string, unknown>; error?: { code: number; message: string } };

/** A minimal MCP client: JSON-RPC over the SDK's in-memory transport. */
async function connect(options: PrompteaServerOptions = {}) {
  const [client, serverSide] = InMemoryTransport.createLinkedPair();
  const pending = new Map<number, (r: Reply) => void>();
  client.onmessage = (m: JSONRPCMessage) => {
    const msg = m as unknown as Reply;
    if (typeof msg.id === "number") pending.get(msg.id)?.(msg);
  };
  await client.start();
  const server = createPrompteaServer(options);
  await server.connect(serverSide);
  let next = 1;
  const request = (method: string, params: Record<string, unknown> = {}) =>
    new Promise<Reply>((resolve) => {
      const id = next++;
      pending.set(id, resolve);
      void client.send({ jsonrpc: "2.0", id, method, params } as JSONRPCMessage);
    });
  const init = await request("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  await client.send({ jsonrpc: "2.0", method: "notifications/initialized" } as JSONRPCMessage);
  const tool = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await request("tools/call", { name, arguments: args });
    if (r.error) return { protocolError: r.error, isError: true as const, data: undefined as never };
    const text = r.result?.content?.[0]?.text ?? "null";
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { text }; // the SDK answers invalid arguments in plain text
    }
    return { isError: r.result?.isError === true, data };
  };
  return { init, request, tool, close: () => server.close() };
}

let open: Array<{ close: () => Promise<void> }> = [];
async function client(options: PrompteaServerOptions = {}) {
  const c = await connect(options);
  open.push(c);
  return c;
}
afterEach(async () => {
  await Promise.all(open.map((c) => c.close()));
  open = [];
});

describe("promptea-mcp — the server", () => {
  it("initializes as promptea-mcp and lists its nine tools", async () => {
    const c = await client();
    expect(c.init.result?.serverInfo).toEqual({ name: PACKAGE_NAME, version: PACKAGE_VERSION });
    const list = await c.request("tools/list");
    expect(list.result?.tools?.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort());
    const audit = list.result?.tools?.find((t) => t.name === "get_audit");
    expect(Object.keys(audit?.inputSchema.properties ?? {})).toEqual(["session"]);
  });
});

describe("promptea-mcp — prompts", () => {
  const PROMPT = "write a blog post about coffee";

  it("analyze_prompt returns the site's own analysis of the prompt", async () => {
    const c = await client();
    const { isError, data } = await c.tool("analyze_prompt", { prompt: PROMPT, target: "gpt", lang: "es", purpose: "text" });
    expect(isError).toBe(false);
    const site = analyzePrompt(PROMPT, "gpt", "es", "text", { format: "checklist" });
    expect(data.score).toBe(site.score);
    expect(data.optimizedPrompt).toBe(site.optimizedPrompt);
    expect(data.findings).toEqual(site.findings);
    expect(data.optimizedScore).toBe(site.meta.optimizedScore ?? site.score);
    expect(data.engineVersion).toBe(site.meta.engineVersion);
  });

  it("analyze_prompt defaults to claude, text and English", async () => {
    const c = await client();
    const { data } = await c.tool("analyze_prompt", { prompt: PROMPT });
    expect(data).toMatchObject({ target: "claude", purpose: "text" });
    expect(data.score).toBe(analyzePrompt(PROMPT, "claude", "en", "text", { format: "checklist" }).score);
  });

  it("analyze_prompt refuses a prompt over the site's limit, and an unknown target", async () => {
    const c = await client();
    const long = await c.tool("analyze_prompt", { prompt: "a".repeat(MAX_PROMPT_CHARS + 1) });
    expect(long).toMatchObject({ isError: true, data: { text: expect.stringContaining("Input validation error") } });
    const target = await c.tool("analyze_prompt", { prompt: PROMPT, target: "skynet" });
    expect(target).toMatchObject({ isError: true, data: { text: expect.stringContaining("target") } });
    const ok = await c.tool("analyze_prompt", { prompt: "a ".repeat(MAX_PROMPT_CHARS / 2) });
    expect(ok.isError).toBe(false);
  });

  it("list_templates lists the 36 templates of the six packs, in the asked language", async () => {
    const c = await client();
    const all = await c.tool("list_templates");
    expect(all.data.count).toBe(36);
    expect(all.data.templates).toHaveLength(allPackTemplates().length);
    const code = await c.tool("list_templates", { pack: "code", lang: "es" });
    expect(code.data.count).toBe(6);
    expect(code.data.templates.map((t: { title: string }) => t.title)).toEqual(PACK_TEMPLATES.code.map((t) => t.title.es));
  });

  it("get_template returns the pack page's prompt, and an error for an unknown id", async () => {
    const c = await client();
    const first = PACK_TEMPLATES.data[0];
    const { data } = await c.tool("get_template", { id: first.id, lang: "zh" });
    expect(data).toMatchObject({ id: first.id, pack: "data", title: first.title.zh, prompt: first.prompt.zh });
    const missing = await c.tool("get_template", { id: "code-nope" });
    expect(missing).toMatchObject({ isError: true, data: { error: "unknown_template" } });
  });
});

describe("promptea-mcp — Agent-Ready", () => {
  it("audits a site, then walks the fixes: list, get, mark done, recheck", async () => {
    let now = T0;
    const runAudit = vi.fn(async () => makeAudit(OPEN));
    const c = await client({ runAudit, now: () => now });

    const audit = await c.tool("audit_site", { url: "shop.example.com" });
    expect(audit.isError).toBe(false);
    expect(runAudit).toHaveBeenCalledWith("https://shop.example.com/");
    expect(audit.data.session).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(audit.data).toMatchObject({ site: "https://shop.example.com", fixes: { open: 3, done: 0 } });
    const session = audit.data.session as string;

    const again = await c.tool("get_audit", { session });
    expect(again.data.score).toBe(audit.data.score);

    const fixes = await c.tool("list_fixes", { session });
    const first = fixes.data.fixes[0].id as string;
    expect(Object.keys(OPEN)).toContain(first);

    const fix = await c.tool("get_fix", { session, id: first });
    expect(fix.isError).toBe(false);
    expect(fix.data.id).toBe(first);

    const done = await c.tool("mark_fix_done", { session, id: first });
    expect(done.isError).toBe(false);
    expect((await c.tool("get_audit", { session })).data.fixes.done).toBe(1);

    now = new Date(T0.getTime() + 60_000);
    runAudit.mockResolvedValueOnce(makeAudit({ "bots.signals": "fail" }));
    const re = await c.tool("recheck", { session });
    expect(re.isError).toBe(false);
    expect(runAudit).toHaveBeenLastCalledWith("https://shop.example.com/");
    expect(re.data.score).toBeGreaterThan(re.data.scoreBefore);
    expect(re.data.changed.map((x: { id: string }) => x.id).sort()).toEqual(["discovery.llms", "markdown.negotiation"]);

    // The same limits as on the site: one recheck every 20 seconds.
    const soon = await c.tool("recheck", { session });
    expect(soon).toMatchObject({ isError: true, data: { error: "too_soon" } });
    expect(runAudit).toHaveBeenCalledTimes(2);
  });

  it("refuses private, local and non-http URLs without scanning anything", async () => {
    const runAudit = vi.fn(async () => makeAudit());
    const c = await client({ runAudit });
    for (const url of ["http://localhost:3000", "http://127.0.0.1/", "http://169.254.169.254/latest/meta-data", "file:///etc/passwd", "http://intranet.corp/", "http://10.0.0.8/"]) {
      const out = await c.tool("audit_site", { url });
      expect(out.isError, url).toBe(true);
      expect(out.data.error, url).toBe("scan_failed");
    }
    expect(runAudit).not.toHaveBeenCalled();
  });

  it("answers a scan that never finishes with scan_timeout, and keeps nothing", async () => {
    const c = await client({ runAudit: () => new Promise<Audit>(() => {}), deadlines: { scan: 80, recheck: 400 } });
    const started = Date.now();
    const out = await c.tool("audit_site", { url: "https://slow.example.com" });
    expect(Date.now() - started).toBeLessThan(1500);
    expect(out).toMatchObject({ isError: true, data: { error: "scan_timeout" } });
  });

  it("answers an unknown or malformed session with session_not_found", async () => {
    const c = await client();
    for (const session of ["nope", "AAAAAAAAAAAAAAAAAAAAAA"]) {
      const out = await c.tool("list_fixes", { session });
      expect(out, session).toMatchObject({ isError: true, data: { error: "session_not_found" } });
    }
  });

  it("keeps at most maxSessions audits: the oldest goes first", async () => {
    const c = await client({ runAudit: async () => makeAudit(OPEN), maxSessions: 2 });
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) ids.push((await c.tool("audit_site", { url: "https://shop.example.com" })).data.session);
    expect((await c.tool("get_audit", { session: ids[0] })).data.error).toBe("session_not_found");
    expect((await c.tool("get_audit", { session: ids[2] })).isError).toBe(false);
  });

  it("does not share audits between two servers", async () => {
    const a = await client({ runAudit: async () => makeAudit(OPEN) });
    const b = await client();
    const { data } = await a.tool("audit_site", { url: "https://shop.example.com" });
    expect((await b.tool("get_audit", { session: data.session })).data.error).toBe("session_not_found");
  });
});

describe("promptea-mcp — package metadata", () => {
  const pkg = JSON.parse(readFileSync(path.join(PKG_DIR, "package.json"), "utf8"));

  it("is ready for npm: name, version, bin, exports, files, engines, MIT", () => {
    expect(pkg.name).toBe(PACKAGE_NAME);
    expect(pkg.version).toBe(PACKAGE_VERSION);
    expect(pkg.private).toBeUndefined();
    expect(pkg.license).toBe("MIT");
    expect(pkg.type).toBe("module");
    expect(pkg.bin).toEqual({ "promptea-mcp": "dist/cli.js" });
    expect(pkg.exports["."]).toEqual({ types: "./types/index.d.ts", import: "./dist/index.js" });
    expect(pkg.files).toEqual(["dist", "types", "README.md", "LICENSE"]);
    expect(pkg.engines.node).toBe(">=20");
    expect(Object.keys(pkg.dependencies).sort()).toEqual(["@modelcontextprotocol/server", "zod"]);
    expect(readFileSync(path.join(PKG_DIR, "LICENSE"), "utf8")).toMatch(/^MIT License/);
  });

  it("documents every tool and the four clients in the README", () => {
    const readme = readFileSync(path.join(PKG_DIR, "README.md"), "utf8");
    for (const name of TOOL_NAMES) expect(readme, name).toContain(`\`${name}\``);
    for (const client of ["### Claude Code", "### Claude Desktop", "### Cursor", "### Codex"]) expect(readme).toContain(client);
  });

  it("declares the same tools in its hand-written types", () => {
    const types = readFileSync(path.join(PKG_DIR, "types/index.d.ts"), "utf8");
    for (const name of TOOL_NAMES) expect(types, name).toContain(`"${name}"`);
  });
});
