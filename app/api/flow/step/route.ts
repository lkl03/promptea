// app/api/flow/step/route.ts
//
// v2.0.0 (Flujo v2) — POST /api/flow/step. Three actions on ONE step of a flow:
//   - "regenerate": Claude rewrites the step (same inputs, same output);
//   - "split":      Claude splits it in two (the basic fallback is a
//                    deterministic first pass + review pair);
//   - "route":      no AI at all: the deterministic matcher picks the best AI
//                    for steps the visitor edited or added (the matcher and its
//                    model registry stay on the server, out of the bundle).
// Same layers as /api/flow, cheapest first: JSON only, ≤ 48 KB, same-origin
// POSTs only, a per-client rate limit (10 rewrites / 30 routings a minute),
// crawlers and non-browser clients never reach Claude; then lib/ai/claude.ts
// enforces the "flow_step" daily quota and the global caps.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LANGS, isLang, type Lang } from "@/lib/domain";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isBotUserAgent } from "@/lib/telemetry/bots";
import { rebuildStep } from "@/lib/flow/stepPlan";
import { routeStep } from "@/lib/flow/route";
import { FLOW_LIMITS, type FlowRoute } from "@/lib/flow/types";
import { APP_VERSION } from "@/lib/version";
import { isSameOrigin } from "../route";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY_BYTES = 48 * 1024;

export const FLOW_STEP_RATE_LIMIT = { limit: 10, windowMs: 60_000 };
export const FLOW_ROUTE_RATE_LIMIT = { limit: 30, windowMs: 60_000 };
const stepLimiter = createRateLimiter(FLOW_STEP_RATE_LIMIT);
const routeLimiter = createRateLimiter(FLOW_ROUTE_RATE_LIMIT);

const Outline = z.object({
  title: z.string().max(FLOW_LIMITS.maxTitleChars),
  goal: z.string().max(FLOW_LIMITS.maxGoalChars),
  output: z.string().max(FLOW_LIMITS.maxOutputChars),
  dependsOn: z.array(z.number().int().min(1).max(FLOW_LIMITS.maxEditedSteps)).max(FLOW_LIMITS.maxEditedSteps),
});

const RewriteBody = z.object({
  action: z.enum(["regenerate", "split"]),
  lang: z.enum(LANGS).optional(),
  task: z.string().trim().min(FLOW_LIMITS.minTaskChars).max(FLOW_LIMITS.maxTaskChars),
  stepId: z.number().int().min(1).max(FLOW_LIMITS.maxEditedSteps),
  steps: z.array(Outline).min(FLOW_LIMITS.minSteps).max(FLOW_LIMITS.maxEditedSteps),
  /** Only the target step's prompt travels, to keep the body small. */
  prompt: z.string().min(20).max(FLOW_LIMITS.maxPromptChars),
  checks: z.array(z.string().max(FLOW_LIMITS.maxCheckChars)).max(FLOW_LIMITS.maxChecks).optional(),
  note: z.string().max(300).optional(),
});

const RouteBody = z.object({
  action: z.literal("route"),
  lang: z.enum(LANGS).optional(),
  task: z.string().max(FLOW_LIMITS.maxTaskChars),
  steps: z
    .array(
      z.object({
        key: z.string().regex(/^[a-z0-9]{1,12}$/i),
        title: z.string().max(FLOW_LIMITS.maxTitleChars),
        goal: z.string().max(FLOW_LIMITS.maxGoalChars),
        prompt: z.string().max(FLOW_LIMITS.maxPromptChars),
      })
    )
    .min(1)
    .max(FLOW_LIMITS.maxEditedSteps),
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
  return isLang(bodyLang) ? bodyLang : "es";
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const key = clientKey(req.headers);

  // Routing only: deterministic, free.
  if (body && typeof body === "object" && (body as { action?: unknown }).action === "route") {
    const gate = routeLimiter.check(key);
    if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });
    const parsed = RouteBody.safeParse(body);
    if (!parsed.success) return json({ error: "validation_error" }, 400);
    const lang = inferLang(req, parsed.data.lang);
    const routes: Record<string, FlowRoute> = {};
    for (const s of parsed.data.steps) routes[s.key] = routeStep({ ...s, output: "", dependsOn: [] }, lang, parsed.data.task);
    return json({ routes }, 200);
  }

  const gate = stepLimiter.check(key);
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });
  const parsed = RewriteBody.safeParse(body);
  if (!parsed.success) return json({ error: "validation_error" }, 400);
  const data = parsed.data;
  if (data.stepId > data.steps.length) return json({ error: "validation_error" }, 400);

  const lang = inferLang(req, data.lang);
  const llmAllowed = Boolean(origin) && !isBotUserAgent(req.headers.get("user-agent"));
  // Dependencies may only point at earlier steps (the client sends a canonical plan).
  const steps = data.steps.map((s, i) => ({ ...s, dependsOn: [...new Set(s.dependsOn)].filter((d) => d < i + 1).sort((a, b) => a - b) }));

  const result = await rebuildStep({
    action: data.action,
    task: data.task,
    lang,
    stepId: data.stepId,
    steps,
    prompt: data.prompt,
    checks: data.checks,
    note: data.note,
    userKey: key,
    llmAllowed,
    signal: req.signal,
  });
  const routed = result.drafts.map((d) => ({ ...d, route: routeStep({ ...d, dependsOn: [] }, lang, data.task) }));
  return json({ action: data.action, source: result.source, ...(result.notice ? { notice: result.notice } : {}), ...(result.model ? { model: result.model } : {}), steps: routed }, 200);
}
