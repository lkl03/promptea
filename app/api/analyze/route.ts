import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { AnalyzeSchema } from "@/lib/validators";
import { analyzePrompt, scoreOptimizedPrompt } from "@/lib/analyzePrompt";
import { upsertAnalysisEvent } from "@/lib/telemetry/server";
import { normalizeAnalyzeAttachments, type AttachmentContext } from "@/lib/attachments";
import { isLang, normalizePurpose, type Lang } from "@/lib/domain";
import { refinePromptAdaptive, isAdaptiveEnabled } from "@/lib/refine/adaptive";
import { judgePrompt, type JudgeResult } from "@/lib/refine/judge";
import { modelNoteForTarget } from "@/lib/models";
import type { RefinementResult } from "@/lib/refine/schema";
import { APP_VERSION } from "@/lib/version";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isSameOrigin } from "@/lib/agentReady/http";
import { isBotUserAgent } from "@/lib/telemetry/bots";
import { appendClarifications, sanitizeClarifications } from "@/lib/refine/review";
import { detectPromptLanguage } from "@/lib/refine/language";
import { hasAnthropicKey } from "@/lib/ai/claude";
import { budgetLimits } from "@/lib/ai/budget";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 512 * 1024; // hard request-size ceiling

// v1.8.3: this endpoint had no throttle at all, and with a provider key set each
// call can trigger up to two paid LLM requests (refiner + judge) and one
// telemetry write. 30 analyses a minute per client is far above what a person
// does by hand (the UI sends one request per click) and stops a loop. Per
// instance, best effort — see lib/rateLimit.ts.
export const ANALYZE_RATE_LIMIT = { limit: 30, windowMs: 60_000 };
const rateLimiter = createRateLimiter(ANALYZE_RATE_LIMIT);

function inferLang(req: NextRequest, bodyLang: unknown): Lang {
  const h = req.headers.get("x-ui-lang");
  if (isLang(h)) return h;
  return isLang(bodyLang) ? bodyLang : "es";
}

export async function POST(req: NextRequest) {
  const callerKey = clientKey(req.headers);
  // v1.8.9: crawlers and automation still get the full deterministic analysis,
  // but never a paid LLM call (refiner or judge).
  // v2.0.0 (cost review): nor does a call that does not come from the site's own
  // pages (no Origin, or another origin): scripts get the deterministic analysis.
  const llmAllowed = isSameOrigin(req) && !isBotUserAgent(req.headers.get("user-agent"));
  const gate = rateLimiter.check(callerKey);
  if (!gate.allowed) {
    return NextResponse.json(
      { error: "rate_limited", retryAfter: gate.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(gate.retryAfterSec), "Cache-Control": "no-store" } }
    );
  }

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json({ error: "Unsupported content-type" }, { status: 415 });
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body && typeof body === "object" && "purpose" in body) {
    (body as Record<string, unknown>).purpose = normalizePurpose(
      (body as Record<string, unknown>).purpose
    );
  }

  const parsed = AnalyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation error", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { prompt, target, lang: bodyLang, sessionId, purpose, attachments: rawAttachments, format: rawFormat, modelId: rawModelId } =
    parsed.data;
  // v2.2.0: answers to the follow-up questions of a previous analysis of this
  // same prompt. They only change the rewrite, never the score of the original.
  const clarifications = sanitizeClarifications(parsed.data.clarifications);

  const lang = inferLang(req, bodyLang);
  const format = rawFormat === "json" ? "json" : "checklist";
  const modelId = typeof rawModelId === "string" && rawModelId.trim().length > 0 ? rawModelId.trim() : null;

  let attachments: AttachmentContext[] = [];
  try {
    attachments = normalizeAnalyzeAttachments(rawAttachments, purpose);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid attachments." },
      { status: 400 }
    );
  }

  const result = analyzePrompt(prompt, target, lang, purpose, {
    attachments,
    format,
    modelId,
  });
  const analysisId = randomUUID();

  // Adaptive refinement layer: strategy-routed, schema-validated, quality-gated.
  // Always resolves — falls back to the deterministic result with a typed reason.
  // v1.8.0: optional LLM second opinion (PROMPT_JUDGE_ENABLED=1, low
  // confidence only). Runs in parallel with the refiner; never touches score.
  const judgePromise: Promise<JudgeResult | null> = judgePrompt({
    prompt,
    taskType: result.meta.taskType ?? "text",
    lang,
    heuristicScore: result.score,
    confidence: Number(result.meta.confidence ?? 100),
    signal: req.signal,
    userKey: callerKey,
    llmAllowed,
  }).catch(() => null);

  // v2.2.0: the answers go into the deterministic prompt first, so they survive
  // every fallback (no key, quota, timeout, quality gate).
  const deterministicPrompt =
    clarifications.length > 0 && result.optimizedPrompt
      ? appendClarifications(result.optimizedPrompt, clarifications, detectPromptLanguage(prompt, lang).lang)
      : result.optimizedPrompt;

  let refinement: RefinementResult | null = null;
  if (deterministicPrompt && result.meta.routing) {
    refinement = await refinePromptAdaptive({
      originalPrompt: prompt,
      deterministicPrompt,
      target,
      modelId,
      modelNote: modelNoteForTarget(target, lang, modelId),
      purpose: result.meta.purpose ?? purpose,
      taskType: result.meta.taskType ?? "text",
      uiLang: lang,
      routing: {
        strategy: result.meta.routing.strategy as RefinementResult["detected"]["strategy"],
        complexity: result.meta.routing.complexity as RefinementResult["detected"]["complexity"],
        signals: result.meta.routing.signals,
      },
      signal: req.signal,
      alreadyOptimized: result.meta.alreadyOptimized === true,
      userKey: callerKey,
      llmAllowed,
      clarifications,
    }).catch(() => null);
  }
  const judge = await judgePromise;

  const attachmentKinds = [...new Set(attachments.map((file) => String(file.kind)).filter(Boolean))];
  const attachmentExts = [...new Set(attachments.map((file) => String(file.ext)).filter(Boolean))];
  const attachmentMimes = [...new Set(attachments.map((file) => String(file.mime)).filter(Boolean))];

  const shouldDebug = process.env.DEBUG_ANALYZE === "1" || process.env.NODE_ENV !== "production";
  if (shouldDebug) {
    // Operational metadata only — never raw prompt content.
    console.log("[analyze] request", {
      analysisId,
      inferredLang: lang,
      target,
      purpose,
      attachmentsCount: attachments.length,
      taskType: result.meta.taskType ?? null,
      strategy: result.meta.routing?.strategy ?? null,
      complexity: result.meta.routing?.complexity ?? null,
      refinementEngine: refinement?.execution.engine ?? null,
      fallbackReason: refinement?.execution.fallbackReason ?? null,
      score: result.score ?? null,
      engineVersion: result.meta.engineVersion ?? "unknown",
    });
  }

  // v2.2.0: a rewrite with answers is the same prompt analyzed again, so it is
  // not counted twice in the anonymous statistics.
  if (clarifications.length === 0) upsertAnalysisEvent({
    analysisId,
    sessionId: String(sessionId ?? "anon"),
    projectId: process.env.FIREBASE_PROJECT_ID ?? null,
    lang,
    target,
    taskType: result.meta.taskType ?? null,
    engineVersion: result.meta.engineVersion ?? "unknown",
    score: Number(result.score ?? 0),
    confidence: Number(result.meta.confidence ?? 0),
    words: Number(result.stats.words ?? 0),
    approxTokens: Number(result.stats.approxTokens ?? 0),
    findingIds: (result.findings ?? []).map((f) => String(f.id)),
    recoIds: (result.recommendations ?? []).map((r) => String(r.id)).filter(Boolean),
    outputFormat: result.meta.outputFormat ?? null,
    purpose: result.meta.purpose ?? purpose ?? null,
    attachmentsCount: attachments.length,
    attachmentKinds,
    attachmentExts,
    attachmentMimes,
  }).catch((e: unknown) => {
    if (shouldDebug) {
      console.log("[analyze] telemetry failed", {
        analysisId,
        err: e instanceof Error ? e.message : String(e),
      });
    }
  });

  const adaptiveUsed = Boolean(refinement && refinement.execution.engine === "adaptive");
  const finalOptimizedPrompt = adaptiveUsed && refinement ? refinement.optimizedPrompt : deterministicPrompt;

  // v1.8.0: before → after. The engine already scored its deterministic
  // prompt; re-score only when the adaptive rewrite replaced it.
  let optimizedScore = result.meta.optimizedScore ?? result.score;
  let optimizedBreakdown = result.meta.optimizedBreakdown ?? result.meta.scoreBreakdown;
  if ((adaptiveUsed && refinement) || clarifications.length > 0) {
    const after = scoreOptimizedPrompt({
      optimizedPrompt: finalOptimizedPrompt,
      originalPrompt: prompt,
      taskType: result.meta.taskType,
      target,
      lang,
      attachments,
      baseline: { score: result.score, breakdown: result.meta.scoreBreakdown },
    });
    // Diagnostics only: the heuristic rubric can under-rate natural prose,
    // so a lower score never rejects the rewrite — it is surfaced instead.
    if (adaptiveUsed && refinement && after.score + 15 < optimizedScore && !refinement.quality.warnings.includes("score_regression")) {
      refinement.quality.warnings.push("score_regression");
    }
    optimizedScore = after.score;
    optimizedBreakdown = after.breakdown;
  }

  const payload = {
    ...result,
    optimizedPrompt: finalOptimizedPrompt,
    meta: {
      ...result.meta,
      optimizedScore,
      optimizedBreakdown,
      analysisId,
      attachmentFormats: attachments.map((file) => ({
        kind: file.kind ?? null,
        ext: file.ext ?? null,
        mime: file.mime ?? null,
      })),
      refinement: refinement ?? undefined,
      judge: judge ?? undefined,
      // v2.2.0: whether the page may offer "test both prompts". A text model
      // cannot run an image prompt, and it cannot see the attached files.
      promptTest:
        llmAllowed &&
        hasAnthropicKey() &&
        budgetLimits().enabled &&
        (result.meta.purpose ?? purpose) !== "image" &&
        result.meta.routing?.strategy !== "image_generation" &&
        attachments.length === 0,
      // Back-compat flags consumed by the existing client:
      adaptiveEngine: refinement?.execution.engine === "adaptive" ? (refinement.execution.provider ?? "groq") : null,
      adaptiveFallback: refinement ? refinement.execution.engine !== "adaptive" : true,
      adaptiveReason:
        refinement?.execution.fallbackReason ?? (isAdaptiveEnabled() ? undefined : "disabled"),
    },
  };

  const res = NextResponse.json(payload, { status: 200 });
  res.headers.set("x-engine-version", result.meta.engineVersion ?? "unknown");
  res.headers.set("x-app-version", APP_VERSION);
  return res;
}
