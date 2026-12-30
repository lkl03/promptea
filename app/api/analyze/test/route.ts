// app/api/analyze/test/route.ts
//
// v2.2.0 — POST /api/analyze/test { original, optimized } → both answers.
// "Test both prompts" in the analyzer: the only endpoint that EXECUTES a
// visitor's prompt (everything else rewrites or scores it). It runs only when
// the visitor presses the button, on Claude Haiku 5.5, and stores nothing.
//
// Layers, cheapest first (same order as /api/mcps/suggest): JSON only, ≤ 48 KB,
// same-origin POSTs only, a per-client rate limit (6 a minute), crawlers and
// non-browser clients never reach Claude; then lib/ai/claude.ts enforces the
// "prompt_test" limits (10 calls = 5 tests per visitor a day, 400 calls a day
// for everyone, by default) and the monthly/daily spend caps.

import { NextRequest, NextResponse } from "next/server";

import { isSameOrigin } from "@/lib/agentReady/http";
import { testPrompts } from "@/lib/refine/promptTest";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isBotUserAgent } from "@/lib/telemetry/bots";
import { PromptTestSchema } from "@/lib/validators";
import { APP_VERSION } from "@/lib/version";

export const runtime = "nodejs";
export const maxDuration = 45;

const MAX_BODY_BYTES = 48 * 1024;
export const PROMPT_TEST_RATE_LIMIT = { limit: 6, windowMs: 60_000 };
const limiter = createRateLimiter(PROMPT_TEST_RATE_LIMIT);

function json(body: unknown, status: number, extra: Record<string, string> = {}) {
  const res = NextResponse.json(body, { status });
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-app-version", APP_VERSION);
  res.headers.set("x-robots-tag", "noindex");
  for (const [k, v] of Object.entries(extra)) res.headers.set(k, v);
  return res;
}

export async function POST(req: NextRequest) {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "unsupported_content_type" }, 415);
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return json({ error: "payload_too_large" }, 413);
  }
  // A script or another site gets nothing here: there is no deterministic
  // version of "run this prompt".
  if (!isSameOrigin(req)) return json({ error: "forbidden" }, 403);

  const key = clientKey(req.headers);
  const gate = limiter.check(key);
  if (!gate.allowed) {
    return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const parsed = PromptTestSchema.safeParse(body);
  if (!parsed.success) return json({ error: "validation_error" }, 400);

  const original = parsed.data.original.trim();
  const optimized = parsed.data.optimized.trim();
  if (!original || !optimized) return json({ error: "validation_error" }, 400);
  // Nothing to compare: do not spend two calls on the same text.
  if (original === optimized) return json({ error: "same_prompt" }, 400);

  const llmAllowed = !isBotUserAgent(req.headers.get("user-agent"));
  const result = await testPrompts({ original, optimized, userKey: key, llmAllowed, signal: req.signal });
  return json(result, 200);
}
