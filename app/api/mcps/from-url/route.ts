// app/api/mcps/from-url/route.ts
//
// v2.2.0 — POST /api/mcps/from-url: "Start from a page" in the MCP Lab. Takes
// an address, looks at the page and at what the site publishes about itself
// (lib/mcps/fromUrl/inspect.ts), and answers with what a read-only MCP server
// could offer for it (report.ts). The project itself is still generated in the
// browser.
//
// This route makes Promptea's server open an address anyone writes, so, cheapest
// first: JSON only, ≤ 4 KB, POSTs from this site's own pages only (an Origin
// header is required), no crawlers or scripts, a per-client limit (4 a minute)
// and a limit for everyone together, so the route cannot be used to send traffic
// at a third party. The fetching rules (public addresses only, robots.txt, a
// request and time budget) are in inspect.ts.
//
// No AI. Nothing is stored: not the address, not what the site answered.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { LANGS, isLang, type Lang } from "@/lib/domain";
import { inspectSite } from "@/lib/mcps/fromUrl/inspect";
import { buildReport } from "@/lib/mcps/fromUrl/report";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";
import { isBotUserAgent } from "@/lib/telemetry/bots";
import { APP_VERSION } from "@/lib/version";
import { isSameOrigin } from "../../flow/route";

export const runtime = "nodejs";
export const maxDuration = 45;

const MAX_BODY_BYTES = 4 * 1024;
export const MCP_FROM_URL_RATE_LIMIT = { limit: 4, windowMs: 60_000 };
export const MCP_FROM_URL_GLOBAL_LIMIT = { limit: 40, windowMs: 60_000 };
const limiter = createRateLimiter(MCP_FROM_URL_RATE_LIMIT);
const everyone = createRateLimiter(MCP_FROM_URL_GLOBAL_LIMIT);

const Body = z.object({
  url: z.string().trim().min(4).max(2000),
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
  if (!origin || !isSameOrigin(origin, req) || isBotUserAgent(req.headers.get("user-agent"))) return json({ error: "forbidden" }, 403);

  const key = clientKey(req.headers);
  const gate = limiter.check(key);
  if (!gate.allowed) return json({ error: "rate_limited", retryAfter: gate.retryAfterSec }, 429, { "Retry-After": String(gate.retryAfterSec) });
  const all = everyone.check("all");
  if (!all.allowed) return json({ error: "rate_limited", retryAfter: all.retryAfterSec }, 429, { "Retry-After": String(all.retryAfterSec) });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "validation_error" }, 400);

  const result = await inspectSite(parsed.data.url);
  // An address that was refused or a site that did not answer: a result, not a server error.
  if (!result.ok) return json({ failure: result.code }, 200);
  return json({ report: buildReport(result.material, inferLang(req, parsed.data.lang)) }, 200);
}
