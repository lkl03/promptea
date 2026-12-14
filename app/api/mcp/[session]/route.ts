// app/api/mcp/[session]/route.ts
//
// v1.9.0 — Promptea's remote MCP server (Streamable HTTP, stateless), one per
// Agent-Ready audit session: https://www.promptea.me/api/mcp/<session id>.
//
// The session id in the URL is the credential (128 random bits, 14-day life).
// The logic and its safety rules are in lib/agentReady/mcp.ts; this file maps
// them to MCP tools with mcp-handler 2.x (MCP SDK v2).
//
// Per instance: 90 requests a minute per client, 6 rechecks a minute per client.
//
// v2.1.0 — nothing here can hang: every tool runs through runTool() (a deadline
// and one typed error), and the whole request, event stream included, has a
// backstop (MCP_DEADLINES.request) under maxDuration that answers every open
// request id with a JSON-RPC error (lib/agentReady/mcpHttp.ts) instead of letting
// Vercel cut the connection with nothing in it.

import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

import { isDeadlineError, withDeadline } from "@/lib/async/deadline";
import { runAudit } from "@/lib/agentReady";
import { json } from "@/lib/agentReady/http";
import { MCP_INSTRUCTIONS, MCP_SERVER_NAME, ToolError, getAudit, getFixTool, listFixes, markFixDone, mcpDeadlines, recheck, runTool, type McpToolName, type ToolDeps } from "@/lib/agentReady/mcp";
import { guardEventStream, requestIds, timeoutResponse } from "@/lib/agentReady/mcpHttp";
import { isSessionId } from "@/lib/agentReady/session";
import { getAuditStore } from "@/lib/agentReady/store";
import { CHECK_IDS } from "@/lib/agentReady/types";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { APP_VERSION } from "@/lib/version";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestLimiter = createRateLimiter({ limit: 90, windowMs: 60_000 });
const recheckLimiter = createRateLimiter({ limit: 6, windowMs: 60_000 });

type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

/** Runs one tool through runTool (deadline + typed error) and shapes the MCP result. */
async function call(deps: ToolDeps, tool: McpToolName, fn: () => Promise<unknown>): Promise<ToolResult> {
  const out = await runTool(deps, tool, fn);
  return out.ok
    ? { content: [{ type: "text", text: JSON.stringify(out.data, null, 2) }] }
    : { isError: true, content: [{ type: "text", text: JSON.stringify(out.error) }] };
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const FIX_ID = z.enum(CHECK_IDS).describe("A fix id from list_fixes, for example markdown.negotiation");

function handlerFor(sessionId: string, client: string) {
  const deps: ToolDeps = { store: getAuditStore(), runAudit: (url) => runAudit(url), deadlines: mcpDeadlines() };
  return createMcpHandler(
    (server) => {
      server.registerTool(
        "get_audit",
        { title: "Get the audit", description: "The Agent-Ready audit of the user's site: score (0-100), level, score per category, the status of each of the 21 checks, the detected stack and how many fixes are open. Start here.", inputSchema: z.object({}), annotations: READ_ONLY },
        () => call(deps, "get_audit", () => getAudit(deps, sessionId)),
      );
      server.registerTool(
        "list_fixes",
        { title: "List the fixes", description: "The open fixes in the order to work on them: the user's own plan first, then by points to gain. Each has its id, title, effort (S/M/L), points and whether it is marked done.", inputSchema: z.object({}), annotations: READ_ONLY },
        () => call(deps, "list_fixes", () => listFixes(deps, sessionId)),
      );
      server.registerTool(
        "get_fix",
        {
          title: "Get one fix",
          description: "Everything needed to implement one fix: why it matters, step-by-step instructions, the files to create or edit with code, and an acceptance command that proves it works. Recipes exist for Next.js App Router (`next-app`) and stack-agnostic (`generic`); the audit's detected stack is used unless `stack` is given.",
          inputSchema: z.object({ id: FIX_ID, stack: z.enum(["next-app", "generic"]).optional().describe("Override the recipe's stack") }),
          annotations: READ_ONLY,
        },
        (input) => call(deps, "get_fix", () => getFixTool(deps, sessionId, input)),
      );
      server.registerTool(
        "mark_fix_done",
        {
          title: "Mark a fix done",
          description: "Record that a fix has been implemented (or, with done=false, reopen it), so the user sees the progress on Promptea. Call it after the fix's acceptance command passes. Only changes this audit session.",
          inputSchema: z.object({ id: FIX_ID, done: z.boolean().optional().describe("Defaults to true") }),
          annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
        },
        (input) => call(deps, "mark_fix_done", () => markFixDone(deps, sessionId, input)),
      );
      server.registerTool(
        "recheck",
        {
          title: "Re-scan the site",
          description: "Scan the audited page again and update this session: the new score and which checks changed. It scans the LIVE site, so call it after the changes are deployed. Takes no arguments: the URL is the one this audit was made for. Limited to once every 20 seconds and 30 times per session.",
          inputSchema: z.object({}),
          annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        },
        () =>
          call(deps, "recheck", async () => {
            const gate = recheckLimiter.check(client);
            if (!gate.allowed) throw new ToolError("rate_limited", `Too many rechecks. Try again in ${gate.retryAfterSec} seconds.`);
            return recheck(deps, sessionId);
          }),
      );
    },
    { serverInfo: { name: MCP_SERVER_NAME, version: APP_VERSION }, instructions: MCP_INSTRUCTIONS },
  );
}

type Ctx = { params: Promise<{ session: string }> };

async function handle(req: Request, ctx: Ctx): Promise<Response> {
  const { session } = await ctx.params;
  // Unknown ids are answered by the tools (session_not_found), so a client can still connect and read why.
  if (!isSessionId(session)) return json({ error: "not_found" }, 404);
  const client = clientKey(req.headers);
  const gate = requestLimiter.check(client);
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });
  const started = Date.now();
  const budget = mcpDeadlines().request;
  const ids = await requestIds(req);
  let res: Response;
  try {
    res = await withDeadline(() => handlerFor(session, client)(req), budget, "mcp request");
    // A tools/call is answered as an event stream that opens now and carries the result later: bound it too.
    res = guardEventStream(res, ids, Math.max(1, budget - (Date.now() - started)), (open) => {
      if (open.length) console.error("[agent-ready] mcp_request_timeout", { ms: budget, stream: true });
    });
  } catch (err) {
    if (!isDeadlineError(err)) throw err;
    console.error("[agent-ready] mcp_request_timeout", { ms: err.ms });
    res = timeoutResponse(ids);
  }
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-robots-tag", "noindex, nofollow");
  return res;
}

export { handle as GET, handle as POST, handle as DELETE };
