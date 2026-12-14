// v2.1.0 — the MCP server never hangs.
//
// The case that hung: Firestore accepts the connection and never answers. A tool
// call then waited past Vercel's 60 s limit (more than 75 s in the reproduction,
// with no answer at all), because nothing between the agent and firebase-admin had
// a deadline. The first test reproduces it with the real firebase-admin client
// against a socket that accepts and stays silent; the rest pin each deadline.

import net from "node:net";
import { generateKeyPairSync } from "node:crypto";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET as sessionGet } from "@/app/api/agent-ready/session/[id]/route";
import { POST as mcpPost } from "@/app/api/mcp/[session]/route";
import { DeadlineError, withDeadline } from "@/lib/async/deadline";
import { CHECK_WEIGHTS } from "@/lib/agentReady/checks";
import { MCP_DEADLINES, recheck, runTool, setMcpDeadlines, type ToolDeps } from "@/lib/agentReady/mcp";
import { MCP_TIMEOUT_CODE, guardEventStream, requestIds } from "@/lib/agentReady/mcpHttp";
import { SafeFetchError } from "@/lib/agentReady/net/safeFetch";
import { categoryScores, levelOf, totalScore } from "@/lib/agentReady/score";
import { createSession, newSessionId } from "@/lib/agentReady/session";
import { createFirestoreAuditStore, createMemoryAuditStore, setAuditStore, STORE_DEADLINE_MS, type AuditStore } from "@/lib/agentReady/store";
import { CHECK_IDS, type Audit, type CheckResult } from "@/lib/agentReady/types";

function makeAudit(): Audit {
  const checks: CheckResult[] = CHECK_IDS.map((id) => ({ id, category: id.split(".")[0] as CheckResult["category"], status: "fail", weight: CHECK_WEIGHTS[id], points: 0, code: "missing", evidence: {} }));
  const score = totalScore(checks);
  return {
    schema: 1, requestedUrl: "https://shop.example.com/", pageUrl: "https://shop.example.com/", origin: "https://shop.example.com", scannedAt: new Date().toISOString(), stack: "next-app", score, level: levelOf(score),
    categories: categoryScores(checks), checks,
    agentView: { title: "", description: "", lang: "en", words: 1, htmlBytes: 1, textBytes: 1, htmlTokens: 1, textTokens: 1, markdownTokens: null, headings: [], jsonLdTypes: [], links: 0, text: "", markdown: null },
    humanView: { frameable: true, scripts: 0, images: 0, imagesWithAlt: 0, forms: 0, landmarks: [], textRatio: 0 },
    requests: 1, durationMs: 1,
  };
}

const NEVER = () => new Promise<never>(() => {});

let ip = 0;
function rpc(sessionId: string, method: string, params: unknown = {}, id: number | string = 1) {
  return mcpPost(
    new Request(`https://www.promptea.me/api/mcp/${sessionId}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18", "x-forwarded-for": `203.0.113.${++ip % 250}` },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    }),
    { params: Promise.resolve({ session: sessionId }) },
  );
}

async function message(res: Response) {
  const text = await res.text();
  const data = text.split("\n").find((l) => l.startsWith("data: "));
  return JSON.parse(data ? data.slice(6) : text) as { id?: unknown; result?: { content?: Array<{ text: string }>; isError?: boolean }; error?: { code: number; message: string } };
}

const toolError = (m: Awaited<ReturnType<typeof message>>) => {
  expect(m.result?.isError).toBe(true);
  return JSON.parse(m.result!.content![0].text) as { error: string; message: string };
};

/** Time a call took, so a regression shows as a number and not as a stuck run. */
async function timed<T>(work: Promise<T>): Promise<{ value: T; ms: number }> {
  const t0 = Date.now();
  const value = await work;
  return { value, ms: Date.now() - t0 };
}

afterEach(() => {
  setMcpDeadlines(undefined);
  setAuditStore(undefined);
});

describe("the case that hung: Firestore accepts the connection and never answers", () => {
  // Every deadline in this block is short on purpose; production uses STORE_DEADLINE_MS.
  const DEADLINE = 400;
  const sockets: net.Socket[] = [];
  let hole: net.Server;

  beforeAll(async () => {
    hole = net.createServer((socket) => {
      sockets.push(socket); // accept, read, never answer
    });
    await new Promise<void>((resolve) => hole.listen(0, "127.0.0.1", () => resolve()));
    const { port } = hole.address() as net.AddressInfo;
    // A throwaway key only so firebase-admin builds its credential; with the emulator host set it never signs anything.
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", `127.0.0.1:${port}`);
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_BASE64", Buffer.from(JSON.stringify({ type: "service_account", project_id: "demo-promptea-hang", client_email: "hang@demo-promptea-hang.iam.gserviceaccount.com", private_key: privateKey })).toString("base64"));
  });

  afterAll(async () => {
    for (const s of sockets) s.destroy();
    await new Promise<void>((resolve) => hole.close(() => resolve()));
    const { getAdminFirestore } = await import("@/lib/firebase/admin");
    await withDeadline(() => getAdminFirestore().terminate(), 2_000, "terminate").catch(() => undefined);
    const g = globalThis as { __PROMPTEA_ADMIN_APP__?: unknown; __PROMPTEA_ADMIN_DB__?: unknown };
    delete g.__PROMPTEA_ADMIN_DB__;
    delete g.__PROMPTEA_ADMIN_APP__;
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    setAuditStore(createFirestoreAuditStore({ deadlineMs: DEADLINE }));
    vi.spyOn(console, "error").mockImplementation(() => {}); // the routes log each timeout on purpose
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("tools/call answers with a timeout error instead of hanging", async () => {
    const { value: res, ms } = await timed(rpc(newSessionId(), "tools/call", { name: "get_audit", arguments: {} }, 7));
    expect(res.status).toBe(200);
    const m = await message(res);
    expect(m.id).toBe(7);
    expect(toolError(m)).toMatchObject({ error: "timeout", message: expect.stringContaining("did not answer in time") });
    expect(ms).toBeLessThan(DEADLINE + 2_500);
  }, 15_000);

  it("a write that timed out tells the agent it may have been saved", async () => {
    const m = await message(await rpc(newSessionId(), "tools/call", { name: "mark_fix_done", arguments: { id: "bots.signals" } }));
    expect(toolError(m)).toMatchObject({ error: "timeout", message: expect.stringContaining("may still have been saved") });
  }, 15_000);

  it("the session route answers 503 instead of hanging", async () => {
    const id = newSessionId();
    const { value: res } = await timed(sessionGet(new Request(`https://www.promptea.me/api/agent-ready/session/${id}`), { params: Promise.resolve({ id }) }));
    expect(res.status).toBe(503);
  }, 15_000);

  it("a stuck scan reservation no longer holds every later scan of the instance", async () => {
    const store = createFirestoreAuditStore({ deadlineMs: DEADLINE });
    const now = new Date();
    // Before: the first transaction never settled, and the second waited behind it for good.
    const { value, ms } = await timed(Promise.all([store.reserveScan("a", now), store.reserveScan("b", now)]));
    // Fails open, as an unavailable store always has: the per-instance rate limit stays in front.
    expect(value).toEqual([{ ok: true }, { ok: true }]);
    expect(ms).toBeLessThan(2 * DEADLINE + 2_500);
  }, 15_000);
});

describe("every tool has a deadline", () => {
  const memory = createMemoryAuditStore();
  const stuck: AuditStore = { ...memory, get: NEVER, update: NEVER, peek: NEVER };

  it("runTool settles with a typed timeout when the work never settles", async () => {
    const deps: ToolDeps = { store: stuck, runAudit: NEVER, deadlines: { tool: 60, recheck: 80 } };
    for (const tool of ["get_audit", "list_fixes", "get_fix"] as const) {
      const out = await runTool(deps, tool, NEVER);
      expect(out).toEqual({ ok: false, error: { error: "timeout", message: expect.stringContaining("Try again") } });
    }
    const write = await runTool(deps, "mark_fix_done", NEVER);
    expect(write.ok || write.error.message).toContain("may still have been saved");
    const { value, ms } = await timed(runTool(deps, "recheck", NEVER));
    expect(value.ok).toBe(false);
    expect(ms).toBeGreaterThanOrEqual(70);
  });

  it("runTool maps every failure to one error the agent can read, never the raw error", async () => {
    const deps: ToolDeps = { store: memory, runAudit: NEVER };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await runTool(deps, "get_audit", async () => ({ fine: true }))).toEqual({ ok: true, data: { fine: true } });
    expect(await runTool(deps, "recheck", async () => { throw new SafeFetchError("dns_failed"); })).toEqual({ ok: false, error: { error: "scan_failed", code: "dns_failed", message: "The site could not be fetched right now." } });
    const internal = await runTool(deps, "get_audit", async () => { throw new Error("PERMISSION_DENIED: projects/secret-project-id"); });
    expect(internal).toEqual({ ok: false, error: { error: "internal", message: "The tool failed. Try again." } });
    expect(JSON.stringify(internal)).not.toContain("secret-project-id");
    spy.mockRestore();
  });

  it("recheck gives up on a scan that never finishes and leaves the session as it was", async () => {
    memory.reset();
    const session = createSession(makeAudit(), new Date());
    await memory.save(session);
    const deps: ToolDeps = { store: memory, runAudit: NEVER, deadlines: { scan: 50 } };
    await expect(recheck(deps, session.id)).rejects.toMatchObject({ code: "scan_timeout" });
    const after = (await memory.get(session.id))!;
    expect(after.rechecks).toBe(0);
    expect(after.audit).toEqual(session.audit);
  });

  it("the route closes a stuck event stream with a JSON-RPC error carrying the request id", async () => {
    setAuditStore(stuck);
    // The tool deadline is longer than the request backstop here, so only the backstop can answer.
    setMcpDeadlines({ tool: 10_000, request: 150 });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { value: m, ms } = await timed(rpc(newSessionId(), "tools/call", { name: "list_fixes", arguments: {} }, "req-42").then(async (res) => {
      // The stream opens at once; before v2.1.0 its body then never ended.
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");
      return message(res);
    }));
    expect(m).toEqual({ jsonrpc: "2.0", error: { code: -32001, message: "Promptea did not answer in time. Try again." }, id: "req-42" });
    expect(ms).toBeLessThan(2_000);
    expect(spy).toHaveBeenCalledWith("[agent-ready] mcp_request_timeout", expect.objectContaining({ stream: true }));
    spy.mockRestore();
  });

  it("the deadlines leave room under the route's maxDuration", async () => {
    const { maxDuration } = await import("@/app/api/mcp/[session]/route");
    expect(MCP_DEADLINES.scan).toBeLessThan(MCP_DEADLINES.recheck);
    expect(MCP_DEADLINES.recheck).toBeLessThan(MCP_DEADLINES.request);
    expect(MCP_DEADLINES.tool).toBeGreaterThanOrEqual(2 * STORE_DEADLINE_MS);
    expect(MCP_DEADLINES.request).toBeLessThan(maxDuration * 1000);
  });
});

describe("guardEventStream", () => {
  const enc = new TextEncoder();
  const event = (msg: unknown) => enc.encode(`event: message\ndata: ${JSON.stringify(msg)}\n\n`);
  /** An event stream that sends `chunks` and then, unless `end`, stays open for good. */
  const sse = (chunks: Uint8Array[], end = false) =>
    new Response(
      new ReadableStream<Uint8Array>({
        start(c) {
          chunks.forEach((x) => c.enqueue(x));
          if (end) c.close();
        },
      }),
      { headers: { "content-type": "text/event-stream" } },
    );
  const events = async (res: Response) =>
    (await res.text())
      .split("\n")
      .filter((l) => l.startsWith("data: "))
      .map((l) => JSON.parse(l.slice(6)) as { id: unknown; result?: unknown; error?: { code: number } });

  it("answers every open id of a batch when the stream stalls, and only those", async () => {
    const half = event({ jsonrpc: "2.0", id: 1, result: { ok: true } });
    // The answer to 1 arrives split across two chunks, as a network can deliver it.
    const open: unknown[] = [];
    const res = guardEventStream(sse([half.slice(0, 10), half.slice(10)]), [1, "two"], 60, (ids) => open.push(...ids));
    expect(await events(res)).toEqual([
      { jsonrpc: "2.0", id: 1, result: { ok: true } },
      { jsonrpc: "2.0", id: "two", error: { code: MCP_TIMEOUT_CODE, message: expect.any(String) } },
    ]);
    expect(open).toEqual(["two"]);
  });

  it("closes without adding anything when every id was answered", async () => {
    const res = guardEventStream(sse([event({ jsonrpc: "2.0", id: 9, result: {} })]), [9], 40);
    expect(await events(res)).toEqual([{ jsonrpc: "2.0", id: 9, result: {} }]);
  });

  it("passes a stream that ends on time through untouched", async () => {
    const res = guardEventStream(sse([event({ jsonrpc: "2.0", id: 3, result: { n: 1 } })], true), [3], 10_000);
    expect(await events(res)).toEqual([{ jsonrpc: "2.0", id: 3, result: { n: 1 } }]);
  });

  it("leaves JSON answers and notifications alone", async () => {
    const json = Response.json({ jsonrpc: "2.0", id: 1, result: {} });
    expect(guardEventStream(json, [1], 10)).toBe(json);
    const stream = sse([]);
    expect(guardEventStream(stream, [], 10)).toBe(stream);
  });

  it("reads the ids of one message, a batch and a notification", async () => {
    const post = (body: unknown) => new Request("https://x.test/", { method: "POST", body: JSON.stringify(body) });
    expect(await requestIds(post({ jsonrpc: "2.0", id: 5, method: "ping" }))).toEqual([5]);
    expect(await requestIds(post([{ id: "a", method: "x" }, { method: "notifications/initialized" }, { id: 2, method: "y" }]))).toEqual(["a", 2]);
    expect(await requestIds(post({ method: "notifications/initialized" }))).toEqual([]);
    expect(await requestIds(new Request("https://x.test/", { method: "POST", body: "{not json" }))).toEqual([]);
  });
});

describe("withDeadline", () => {
  it("passes a result through and clears its timer", async () => {
    const spy = vi.spyOn(globalThis, "clearTimeout");
    await expect(withDeadline(Promise.resolve(3), 1_000, "x")).resolves.toBe(3);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("rejects with a DeadlineError that names the work", async () => {
    const err = await withDeadline(NEVER, 20, "firestore get").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(DeadlineError);
    expect(err).toMatchObject({ code: "timeout", label: "firestore get", ms: 20 });
  });

  it("keeps the work's own error, and takes no deadline for 0", async () => {
    await expect(withDeadline(Promise.reject(new Error("boom")), 1_000, "x")).rejects.toThrow("boom");
    await expect(withDeadline(() => Promise.resolve("late but fine"), 0, "x")).resolves.toBe("late but fine");
  });
});
