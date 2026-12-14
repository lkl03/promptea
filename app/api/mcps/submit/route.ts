// app/api/mcps/submit/route.ts
//
// v2.1.0 — the MCP directory's public form. A submission is stored as
// PENDING: nothing reaches a public page until a person approves it
// (app/api/internal/mcps/review or the Firebase console).
//
// In front of the write, in order:
//   - bots skip and a client is capped per minute (gatePublicWrite);
//   - a client is capped per 10 minutes on this instance (limiter below);
//   - JSON only, 64 KB at most, validated with zod (lib/mcps/schema.ts);
//   - a honeypot field people never see;
//   - the repository must be a public GitHub URL (parsed and rebuilt, never fetched here);
//   - in Firestore, one transaction: one submission per server, 3 per client
//     and 40 in all per day, shared by every instance (lib/mcps/server.ts).
//
// Nothing from the submitted repository is fetched, installed or run by the
// server: the form reads README/package.json in the visitor's browser, and the
// reviewer checks the repository by hand.

import { NextRequest, NextResponse } from "next/server";

import { gatePublicWrite, publicWriteLimiter } from "@/lib/publicWrite";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { parseGithubRepoUrl, repoKey } from "@/lib/mcps/github";
import { SubmissionSchema } from "@/lib/mcps/schema";
import { getMcpStore } from "@/lib/mcps/server";
import { submissionSlug } from "@/lib/mcps/slug";
import { SEED_MCPS } from "@/lib/mcps/seed";
import { MCP_SUBMIT_LIMITS } from "@/lib/mcps/store";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

const minuteLimiter = publicWriteLimiter(MCP_SUBMIT_LIMITS.perMinute);
const burstLimiter = createRateLimiter({ limit: MCP_SUBMIT_LIMITS.per10Minutes, windowMs: 10 * 60_000 });

const SEED_REPO_KEYS = new Set(SEED_MCPS.map((e) => repoKey(parseGithubRepoUrl(e.repoUrl))));

function json(body: Record<string, unknown>, status: number, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

export async function POST(req: NextRequest) {
  const refused = gatePublicWrite(req, minuteLimiter);
  if (refused) return refused;

  const key = clientKey(req.headers);
  const burst = burstLimiter.check(key);
  if (!burst.allowed) return json({ ok: false, error: "rate_limited", retryAfter: burst.retryAfterSec }, 429, { "Retry-After": String(burst.retryAfterSec) });

  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return json({ ok: false, error: "unsupported_content_type" }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413);

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return json({ ok: false, error: "invalid_body" }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const parsed = SubmissionSchema.safeParse(body);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "")))].filter(Boolean).slice(0, 12);
    return json({ ok: false, error: "validation", fields }, 400);
  }
  const { website, ...form } = parsed.data;
  // Honeypot filled: answer like a success so a script learns nothing, store nothing.
  if (website && website.trim()) return json({ ok: true, status: "pending" }, 202);

  const ref = parseGithubRepoUrl(form.repoUrl);
  const rk = repoKey(ref);
  if (SEED_REPO_KEYS.has(rk)) return json({ ok: false, error: "already_listed" }, 409);

  const result = await getMcpStore().submit(
    { ...form, slug: submissionSlug(form.name, ref.owner, ref.repo), repoKey: rk, submitterHash: key },
    new Date(),
  );
  if (result.ok) return json({ ok: true, status: "pending" }, 202);
  switch (result.reason) {
    case "duplicate":
      return json({ ok: false, error: "duplicate" }, 409);
    case "client_cap":
    case "daily_cap":
      return json({ ok: false, error: result.reason }, 429, { "Retry-After": "3600" });
    default:
      return json({ ok: false, error: "unavailable" }, 503);
  }
}
