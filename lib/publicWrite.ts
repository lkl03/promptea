// lib/publicWrite.ts
//
// v1.9.2 — one gate for the public endpoints that write to Firestore on every
// call: telemetry (/api/telemetry, /session, /app), the result feedback
// (/api/feedback) and the matcher's event (/api/match).
//
// Why: the November 2026 Google Cloud charge came from a route that touched
// Firestore on every request with nothing in front of it. These write instead of
// read, and each is tiny, but until now any script could call them in a loop:
// unbounded writes (and, for the session ping, a transaction with two reads per
// call). Every one of them is fed by a person using the page, so a person never
// comes near these limits.
//
//   - known bots, tools and requests without a user agent are answered 200
//     "skipped" and write nothing (what /api/telemetry/session and /app already did);
//   - per client (hashed IP) and per instance, a fixed window: the same limiter as
//     the paid endpoints (lib/rateLimit.ts). It stops a loop or a casual script,
//     not a distributed attack; Firestore's own free tier and the budget alert are
//     the backstop for that.

import { NextResponse } from "next/server";

import { clientKey, createRateLimiter, type RateLimiter } from "@/lib/rateLimit";
import { BOT_SKIPPED, isBotUserAgent } from "@/lib/telemetry/bots";

/** Writes per client per minute, per endpoint. A person produces a handful. */
export const PUBLIC_WRITE_LIMITS = {
  telemetry: 30,
  telemetrySession: 10,
  telemetryApp: 60,
  feedback: 20,
  match: 30,
} as const;

export function publicWriteLimiter(perMinute: number): RateLimiter {
  return createRateLimiter({ limit: perMinute, windowMs: 60_000 });
}

/** True for a request that must not write: a bot, a tool or no user agent at all. */
export function isBotRequest(req: Request): boolean {
  return isBotUserAgent(req.headers.get("user-agent"));
}

/**
 * Null when the request may write. Otherwise the response to send instead: 200
 * "skipped" for a bot (nothing for it to retry), 429 past the client's limit.
 */
export function gatePublicWrite(req: Request, limiter: RateLimiter): NextResponse | null {
  if (isBotRequest(req)) return NextResponse.json(BOT_SKIPPED, { status: 200 });
  const gate = limiter.check(clientKey(req.headers));
  if (!gate.allowed) {
    return NextResponse.json({ ok: false, error: "rate_limited", retryAfter: gate.retryAfterSec }, { status: 429, headers: { "Retry-After": String(gate.retryAfterSec) } });
  }
  return null;
}
