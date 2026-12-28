// app/api/internal/blog/publish/route.ts
//
// v1.4.0 — the ONLY way an article enters Promptea.
//
// Security model. The production server owns the Firebase Admin credentials;
// the editorial routine owns nothing but a publish-only shared secret. Requests
// are authenticated with an HMAC-SHA256 signature over
// `${timestamp}.${nonce}.${rawBody}`, which means the secret itself never
// travels on the wire and the body cannot be tampered with in transit.
//
// Defences, in the order they are applied:
//   415 content type          — reject non-JSON before reading the body
//   413 size                  — bounded read, no unbounded buffering
//   503 misconfigured         — a missing secret must never fall through to "open"
//   401 signature/timestamp   — constant-time compare, ±5 min replay window
//   409 replay                — nonce seen before
//   400 validation            — Zod, including the same-day freshness guard
//   409 conflict              — slug collision or already-published article
//
// The endpoint deliberately reports typed snake_case error codes and never
// echoes the payload, the secret, or any signature material into logs.

import { NextRequest, NextResponse, after } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { checkFreshness } from "@/lib/blog/dates";
import { MAX_PUBLISH_BODY_BYTES, PublishPayloadSchema } from "@/lib/blog/types";
import { publishPost, recordRun } from "@/lib/blog/server";
import { revalidateBlogListings } from "@/lib/blog/cached";
import { APP_VERSION } from "@/lib/version";
import { indexNowKey, submitIndexNow } from "@/lib/seo/indexnow";
import { sectionOfEdition } from "@/lib/domain";
import { announceConfig, announceOnX } from "@/lib/social/announce";

export const runtime = "nodejs";

/** How far a request timestamp may drift from server time. */
const REPLAY_WINDOW_SECONDS = 300;

/**
 * Best-effort per-instance nonce cache. Serverless instances do not share it,
 * so this alone is NOT the duplicate-publication guarantee — the deterministic
 * document id plus the Firestore transaction in publishPost() is. This exists
 * to reject the cheap case early.
 */
const seenNonces = new Map<string, number>();

function pruneNonces(nowMs: number) {
  if (seenNonces.size <= 500) return;
  for (const [nonce, ts] of seenNonces) {
    if (nowMs - ts > REPLAY_WINDOW_SECONDS * 1000) seenNonces.delete(nonce);
  }
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  // timingSafeEqual throws on length mismatch — compare lengths first, which
  // leaks only the length of a value the caller already controls.
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function fail(error: string, status: number, extra?: Record<string, unknown>) {
  const res = NextResponse.json({ ok: false, error, ...extra }, { status });
  res.headers.set("x-app-version", APP_VERSION);
  return res;
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return fail("unsupported_content_type", 415);
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_PUBLISH_BODY_BYTES) {
    return fail("payload_too_large", 413);
  }

  const secret = process.env.BLOG_PUBLISH_SECRET;
  if (!secret || secret.length < 32) {
    // Misconfiguration must fail closed and must not look like an auth failure.
    if (process.env.NODE_ENV !== "production") {
      console.log("[blog/publish] BLOG_PUBLISH_SECRET missing or too short");
    }
    return fail("publishing_disabled", 503);
  }

  const timestamp = req.headers.get("x-promptea-timestamp") ?? "";
  const nonce = req.headers.get("x-promptea-nonce") ?? "";
  const signature = req.headers.get("x-promptea-signature") ?? "";

  if (!timestamp || !nonce || !signature) return fail("unauthorized", 401);
  if (nonce.length < 8 || nonce.length > 128) return fail("unauthorized", 401);

  const tsSeconds = Number(timestamp);
  if (!Number.isFinite(tsSeconds)) return fail("unauthorized", 401);

  const nowMs = Date.now();
  if (Math.abs(nowMs / 1000 - tsSeconds) > REPLAY_WINDOW_SECONDS) {
    return fail("stale_timestamp", 401);
  }

  const rawBody = await req.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_PUBLISH_BODY_BYTES) {
    return fail("payload_too_large", 413);
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.${rawBody}`)
    .digest("hex");

  if (!safeEqualHex(signature, expected)) return fail("invalid_signature", 401);

  if (seenNonces.has(nonce)) return fail("replay_detected", 409);

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return fail("invalid_json", 400);
  }

  const parsed = PublishPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return fail("validation", 400, { details: parsed.error.flatten() });
  }
  const payload = parsed.data;

  // --- the same-day editorial guard -----------------------------------------
  // Enforced server-side so a routine bug, a clock skew or a hand-crafted
  // request cannot publish yesterday's news as today's.
  //
  // `allowBackdate` is a deliberate, human-operated escape hatch: it requires a
  // stated reason, is capped at MAX_BACKDATE_DAYS, applies only to the daily
  // edition, and the reason is rendered on the article so the reader always
  // sees that the event predates publication. It is never silent.
  //
  // v2.1.5: the morning edition may also carry an event of the evening before,
  // from 20:00, when `eventAt` gives its time. v2.1.8: on Mondays, anything from
  // Sunday. No override is involved.
  const freshness = checkFreshness(payload.eventDate, {
    edition: payload.edition,
    allowBackdate: payload.allowBackdate,
    eventAt: payload.eventAt,
  });

  if (payload.status === "published" && !freshness.ok) {
    return fail(freshness.reason, 422, {
      today: freshness.today,
      eventDate: payload.eventDate,
      edition: payload.edition,
    });
  }
  // A draft may be backdated, but never post-dated.
  if (!freshness.ok && freshness.reason === "future_event") {
    return fail("future_event", 422, { today: freshness.today, eventDate: payload.eventDate });
  }

  if (payload.dryRun) {
    seenNonces.set(nonce, nowMs);
    pruneNonces(nowMs);
    const res = NextResponse.json(
      {
        ok: true,
        dryRun: true,
        outcome: "validated",
        canonicalSlug: payload.canonicalSlug,
        edition: payload.edition,
        eventDate: payload.eventDate,
        today: freshness.today,
        backdated: freshness.ok ? freshness.backdated : false,
        overnight: freshness.ok && !freshness.backdated && freshness.daysStale > 0,
        sourceCount: payload.sources.length,
        primarySourceCount: payload.sources.filter((s) => s.primary).length,
      },
      { status: 200 }
    );
    res.headers.set("x-app-version", APP_VERSION);
    return res;
  }

  let result: Awaited<ReturnType<typeof publishPost>>;
  try {
    result = await publishPost(payload, {});
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[blog/publish] firestore unavailable", {
        err: error instanceof Error ? error.message : String(error),
      });
    }
    return fail("unavailable", 503);
  }

  seenNonces.set(nonce, nowMs);
  pruneNonces(nowMs);

  if (result.outcome === "slug_conflict") {
    return fail("slug_conflict", 409, { slug: result.slug });
  }

  // Record the run outcome; never let logging failure affect the response.
  void recordRun({
    runId: payload.routineRunId,
    status: result.outcome === "already_published" ? "ALREADY_PUBLISHED" : "PUBLISHED",
    // v1.8.3: which edition ran (the AI and Tech routines write to the same run log).
    edition: payload.edition,
    selectedCategory: payload.category,
    selectedImportance: payload.importance,
    sourceCount: payload.sources.length,
    articleId: result.id,
  }).catch(() => {});

  // v1.9.1 hotfix: the indexes and the home read cached rows (lib/blog/cached.ts);
  // drop them so the new story is listed on the next request.
  if (result.outcome === "published") revalidateBlogListings();

  // v1.8.6: tell IndexNow (Bing & co.) about the new story once the response is
  // sent. Only for a new publish, only when INDEXNOW_KEY is set; a failed ping is
  // ignored (lib/seo/indexnow.ts).
  // v1.8.9: a story with Chinese text has its own /zh page (since v1.8.8); it is
  // pinged and returned too.
  const zhSlug = payload.locales.zh?.slug;
  if (result.outcome === "published" && indexNowKey()) {
    const tech = sectionOfEdition(payload.edition) === "tech";
    const slugs: Array<[string, string]> = [
      ["en", payload.locales.en.slug],
      ["es", payload.locales.es.slug],
      ...(zhSlug ? ([["zh", zhSlug]] as Array<[string, string]>) : []),
    ];
    const paths = slugs.flatMap(([l, slug]) => [`/${l}/blog/${slug}`, tech ? `/${l}/blog/tech` : `/${l}/blog`]);
    const ping = () => submitIndexNow(paths).then(() => undefined);
    try {
      after(ping);
    } catch {
      void ping();
    }
  }

  // v2.1.1: Blog → X through Buffer, after the response. OFF unless
  // BLOG_X_AUTOPOST=on (lib/social/announce.ts). Only a new, published story:
  // a retry of the same story returns "already_published" and posts nothing.
  // A failed post never affects the publication; only a short code is logged.
  const xConfig = announceConfig(process.env);
  if (result.outcome === "published" && payload.status === "published" && xConfig.enabled) {
    const announce = () =>
      announceOnX(xConfig, {
        title: payload.locales.en.title,
        slug: payload.locales.en.slug,
        section: sectionOfEdition(payload.edition),
        tags: payload.tags,
        companies: payload.companies,
        day: freshness.today,
      }).then((r) => console.log("[blog/x] announce", r.ok ? { ok: true } : { ok: false, reason: r.reason }));
    try {
      after(announce);
    } catch {
      void announce();
    }
  }

  const res = NextResponse.json(
    {
      ok: true,
      outcome: result.outcome,
      id: result.id,
      canonicalSlug: result.canonicalSlug,
      urls: {
        en: `/en/blog/${payload.locales.en.slug}`,
        es: `/es/blog/${payload.locales.es.slug}`,
        ...(zhSlug ? { zh: `/zh/blog/${zhSlug}` } : {}),
      },
    },
    { status: result.outcome === "already_published" ? 200 : 201 }
  );
  res.headers.set("x-app-version", APP_VERSION);
  return res;
}
