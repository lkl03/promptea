// app/api/agent-ready/report/route.ts
//
// v1.9.1 — the executive summary of a saved audit, for the printable report.
//
//   POST { id, lang } → { summary, source: "ai" | "rules", notice?, model?, auditAt, createdAt }
//
// The id is the credential, as everywhere else in Agent-Ready. A summary the
// model wrote is saved in the session (one per language), so reopening the
// report does not call the model again; a re-scan drops it. A rule-written
// summary is not saved: it costs nothing to write again, and the next request
// may get the AI one.
//
// The model is called through lib/ai/claude.ts only (budget, per-visitor quota,
// fail-closed). Same-origin browsers only; a crawler or a script gets the
// rule-written summary. This route always answers with a report for an audit
// that exists.

import { z } from "zod";

import { isSameOrigin, json } from "@/lib/agentReady/http";
import { isFreshReport } from "@/lib/agentReady/report";
import { buildReport } from "@/lib/agentReady/reportAi";
import { isSessionId } from "@/lib/agentReady/session";
import { getAuditStore } from "@/lib/agentReady/store";
import { LANGS } from "@/lib/domain";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isBotUserAgent } from "@/lib/telemetry/bots";

export const runtime = "nodejs";
export const maxDuration = 60;

export const REPORT_RATE_LIMIT = { limit: 8, windowMs: 60_000 };
const limiter = createRateLimiter(REPORT_RATE_LIMIT);

const BodySchema = z.object({ id: z.string().max(40), lang: z.enum(LANGS) });

export async function POST(req: Request) {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return json({ error: "unsupported_content_type" }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > 1024) return json({ error: "payload_too_large" }, 413);
  if (!isSameOrigin(req)) return json({ error: "forbidden" }, 403);

  const key = clientKey(req.headers);
  const gate = limiter.check(key);
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success || !isSessionId(parsed.data.id)) return json({ error: "validation_error" }, 400);
  const { id, lang } = parsed.data;

  const store = getAuditStore();
  let session;
  try {
    session = await store.get(id);
  } catch (err) {
    console.error("[agent-ready] report_session_read_failed", { message: err instanceof Error ? err.message : String(err) });
    return json({ error: "unavailable" }, 503);
  }
  if (!session) return json({ error: "not_found" }, 404);

  const saved = session.reports?.[lang];
  if (isFreshReport(saved, session.audit)) return json(saved);

  const report = await buildReport({
    audit: session.audit,
    plan: session.plan,
    lang,
    userKey: key,
    llmAllowed: !isBotUserAgent(req.headers.get("user-agent")),
    signal: req.signal,
  });

  if (report.source === "ai") {
    try {
      // Only for the scan it was written for: a re-scan that landed meanwhile wins.
      await store.update(id, (s) => (s.audit.scannedAt === report.auditAt ? { ...s, reports: { ...(s.reports ?? {}), [lang]: report } } : s));
    } catch (err) {
      console.error("[agent-ready] report_save_failed", { message: err instanceof Error ? err.message : String(err) });
    }
  }
  return json(report);
}
