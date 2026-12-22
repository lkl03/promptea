// app/api/mcps/submit/route.ts
//
// v2.1.0 — the MCP directory's public form. Since v2.1.4 there is no manual
// queue: a submission that passes the automatic checks (lib/mcps/checks.ts) is
// listed at once as a community entry; one that fails is not stored, and the
// answer says which checks failed.
//
// In front of the write, in order:
//   - bots skip and a client is capped per minute (gatePublicWrite);
//   - a client is capped per 10 minutes on this instance (limiter below);
//   - JSON only, 64 KB at most, validated with zod (lib/mcps/schema.ts);
//   - a honeypot field people never see;
//   - the repository must be a public GitHub URL (parsed and rebuilt);
//   - the checks, which read the repository's README and the package registry's
//     record from four fixed hosts, never a URL typed in the form;
//   - in Firestore, one transaction: one entry per server, 3 published per
//     client and 40 in all per day, shared by every instance (lib/mcps/server.ts).
//
// Nothing from the submitted repository is installed or run.

import { NextRequest, NextResponse } from "next/server";

import { gatePublicWrite, publicWriteLimiter } from "@/lib/publicWrite";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { parseGithubRepoUrl, publicRepoUrl, repoKey } from "@/lib/mcps/github";
import { revalidateMcpDirectory } from "@/lib/mcps/cached";
import { runChecks } from "@/lib/mcps/runChecks";
import { SubmissionSchema } from "@/lib/mcps/schema";
import { getMcpStore } from "@/lib/mcps/server";
import { submissionSlug } from "@/lib/mcps/slug";
import { SEED_MCPS } from "@/lib/mcps/seed";
import { MCP_SUBMIT_LIMITS } from "@/lib/mcps/store";

export const runtime = "nodejs";
export const maxDuration = 45;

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
  if (website && website.trim()) return json({ ok: true, status: "published" }, 201);

  const ref = parseGithubRepoUrl(form.repoUrl);
  const rk = repoKey(ref);
  if (SEED_REPO_KEYS.has(rk)) return json({ ok: false, error: "already_listed" }, 409);

  const store = getMcpStore();
  try {
    if (await store.isSettled(rk)) return json({ ok: false, error: "duplicate" }, 409);
  } catch {
    return json({ ok: false, error: "unavailable" }, 503);
  }

  const repoUrl = publicRepoUrl(ref);
  const check = await runChecks({ ...form, repoUrl });
  if (check.status === "unavailable") return json({ ok: false, error: "checks_unavailable" }, 503);
  if (check.status === "fail") return json({ ok: false, error: "checks_failed", checks: check.codes }, 422);

  const result = await store.submit(
    { ...form, repoUrl, author: ref.owner, slug: submissionSlug(form.name, ref.owner, ref.repo), repoKey: rk, submitterHash: key },
    new Date(),
  );
  if (result.ok) {
    revalidateMcpDirectory();
    return json({ ok: true, status: "published", slug: result.slug }, 201);
  }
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
