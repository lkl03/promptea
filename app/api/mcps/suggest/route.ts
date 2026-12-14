// app/api/mcps/suggest/route.ts
//
// v2.1.0 — POST /api/mcps/suggest: "Suggest tools with AI" in the MCP creator.
// The rest of the creator runs in the browser (the files and the zip never
// reach the server); this is its only server call, and it is optional.
// Same layers as /api/flow/step, cheapest first: JSON only, ≤ 8 KB, same-origin
// POSTs only, a per-client rate limit (4 a minute), crawlers and non-browser
// clients never reach Claude; then lib/ai/claude.ts enforces the "mcp_tools"
// daily quota (5 per visitor by default) and the global monthly/daily caps.
// Nothing is stored apart from the budget counters.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { LANGS, isLang, type Lang } from "@/lib/domain";
import { CREATOR_LIMITS } from "@/lib/mcps/creator/spec";
import { suggestTools } from "@/lib/mcps/creator/suggest";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isBotUserAgent } from "@/lib/telemetry/bots";
import { APP_VERSION } from "@/lib/version";
import { isSameOrigin } from "../../flow/route";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BODY_BYTES = 8 * 1024;
export const MCP_SUGGEST_RATE_LIMIT = { limit: 4, windowMs: 60_000 };
const limiter = createRateLimiter(MCP_SUGGEST_RATE_LIMIT);

const Body = z.object({
  idea: z.string().trim().min(CREATOR_LIMITS.minIdea).max(CREATOR_LIMITS.idea),
  lang: z.enum(LANGS).optional(),
});

function json(body: unknown, status: number, extra: Record<string, string> = {}) {
  const res = NextResponse.json(body, { status });
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-app-version", APP_VERSION);
  res.headers.set("x-robots-tag", "noindex");
  for (const [k, v] of Object.entries(extra)) res.headers.set(k, v);
  return res;
}

function inferLang(req: NextRequest, bodyLang: unknown): Lang {
  const h = req.headers.get("x-ui-lang");
  if (isLang(h)) return h;
  return isLang(bodyLang) ? bodyLang : "en";
}

export async function POST(req: NextRequest) {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "unsupported_content_type" }, 415);
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return json({ error: "payload_too_large" }, 413);
  }
  const origin = req.headers.get("origin");
  if (origin && !isSameOrigin(origin, req)) return json({ error: "forbidden" }, 403);

  const key = clientKey(req.headers);
  const gate = limiter.check(key);
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "validation_error" }, 400);

  const lang = inferLang(req, parsed.data.lang);
  const llmAllowed = Boolean(origin) && !isBotUserAgent(req.headers.get("user-agent"));
  const result = await suggestTools({ idea: parsed.data.idea, lang, userKey: key, llmAllowed, signal: req.signal });
  return json(result, 200);
}
