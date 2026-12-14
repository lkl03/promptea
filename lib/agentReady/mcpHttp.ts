// lib/agentReady/mcpHttp.ts
//
// v2.1.0 — the request backstop of the remote MCP server (Part 1: the MCP hung).
//
// The Streamable HTTP handler answers a tools/call with a server-sent-events
// stream that opens at once (200) and carries the result later. A deadline on the
// handler's promise therefore never covered the part that hung: the stream stayed
// open with nothing in it. guardEventStream() bounds the stream itself and, if it
// runs out, writes a JSON-RPC error for every request id still unanswered, so the
// agent gets a reply it can match instead of a dead connection.

import { streamWithDeadline } from "@/lib/async/deadline";

export type JsonRpcId = string | number;

export const MCP_TIMEOUT_CODE = -32001;
export const MCP_TIMEOUT_MESSAGE = "Promptea did not answer in time. Try again.";

export const timeoutError = (id: JsonRpcId | null) => ({ jsonrpc: "2.0" as const, error: { code: MCP_TIMEOUT_CODE, message: MCP_TIMEOUT_MESSAGE }, id });

const isId = (v: unknown): v is JsonRpcId => typeof v === "string" || typeof v === "number";

/** The ids of the requests in a POST body (one message or a batch). Notifications have none. */
export async function requestIds(req: Request): Promise<JsonRpcId[]> {
  if (req.method !== "POST") return [];
  try {
    const body = (await req.clone().json()) as unknown;
    const list = Array.isArray(body) ? body : [body];
    return list.flatMap((m) => {
      const id = m && typeof m === "object" ? (m as { id?: unknown }).id : undefined;
      return isId(id) ? [id] : [];
    });
  } catch {
    return [];
  }
}

/** The answer for a request the handler never started answering: plain JSON, HTTP 504. */
export function timeoutResponse(ids: JsonRpcId[]): Response {
  const body = ids.length === 0 ? timeoutError(null) : ids.length === 1 ? timeoutError(ids[0]) : ids.map(timeoutError);
  return Response.json(body, { status: 504 });
}

/**
 * Bounds an event-stream response to `ms`. Responses that are not event streams,
 * or that answer no request, are returned as they are.
 */
export function guardEventStream(res: Response, ids: JsonRpcId[], ms: number, onTimeout?: (open: JsonRpcId[]) => void): Response {
  if (!res.body || ids.length === 0 || !(res.headers.get("content-type") ?? "").includes("text/event-stream")) return res;
  const answered = new Set<JsonRpcId>();
  const decoder = new TextDecoder();
  let partial = "";
  const note = (line: string) => {
    if (!line.startsWith("data:")) return;
    try {
      const msg = JSON.parse(line.slice(5)) as unknown;
      for (const m of Array.isArray(msg) ? msg : [msg]) {
        if (m && typeof m === "object" && ("result" in m || "error" in m) && isId((m as { id?: unknown }).id)) answered.add((m as { id: JsonRpcId }).id);
      }
    } catch {
      // not a JSON-RPC message: nothing to track
    }
  };
  const body = streamWithDeadline(res.body, ms, {
    onChunk(chunk) {
      const lines = (partial + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
      partial = lines.pop() ?? "";
      lines.forEach(note);
    },
    onDeadline() {
      const open = ids.filter((id) => !answered.has(id));
      onTimeout?.(open);
      if (open.length === 0) return undefined;
      return new TextEncoder().encode(open.map((id) => `event: message\ndata: ${JSON.stringify(timeoutError(id))}\n\n`).join(""));
    },
  });
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
