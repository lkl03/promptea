// app/api/internal/mcps/review/route.ts
//
// v2.1.0 — a person's decision on a community entry. Since v2.1.4 nothing waits
// here: the automatic checks publish (lib/mcps/checks.ts). This route is for
// taking an entry down ("reject", also when it is listed; the daily job never
// brings it back) and for marking one as verified by hand ("approve").
//
//   GET  /api/internal/mcps/review                 the pending submissions (up to 50)
//   POST /api/internal/mcps/review                 {"id": "...", "action": "approve", "verified": true, "slug": "optional-new-slug"}
//                                                  {"id": "...", "action": "reject", "note": "optional"}
//   Authorization: Bearer <MCP_REVIEW_SECRET>
//
// Fails closed: without MCP_REVIEW_SECRET (16+ characters) every call is 503.
// A decision refreshes the cached listing right away. Before verifying, open
// the repository and check that it is what the entry says, that the install
// command matches its README, and that nothing in the text is misleading.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hasBearer, usableSecrets } from "@/lib/ops/auth";
import { revalidateMcpDirectory } from "@/lib/mcps/cached";
import { getMcpStore } from "@/lib/mcps/server";
import { isReservedSlug } from "@/lib/mcps/slug";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ReviewSchema = z.discriminatedUnion("action", [
  z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), action: z.literal("approve"), verified: z.boolean().optional(), slug: z.string().max(48).optional() }),
  z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), action: z.literal("reject"), note: z.string().max(500).optional() }),
]);

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

function authorize(req: NextRequest): NextResponse | null {
  const secrets = usableSecrets(process.env.MCP_REVIEW_SECRET);
  if (secrets.length === 0) return json({ ok: false, error: "review_disabled" }, 503);
  if (!hasBearer(req.headers.get("authorization"), secrets)) return json({ ok: false, error: "unauthorized" }, 401);
  return null;
}

export async function GET(req: NextRequest) {
  const denied = authorize(req);
  if (denied) return denied;
  try {
    const pending = await getMcpStore().listPending();
    return json({ ok: true, pending }, 200);
  } catch {
    return json({ ok: false, error: "unavailable" }, 503);
  }
}

export async function POST(req: NextRequest) {
  const denied = authorize(req);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, error: "validation" }, 400);
  const { id, ...decision } = parsed.data;
  if (decision.action === "approve" && decision.slug !== undefined && isReservedSlug(decision.slug)) return json({ ok: false, error: "bad_slug" }, 400);

  const result = await getMcpStore().review(id, decision, new Date());
  if (!result.ok) {
    const status = result.reason === "not_found" ? 404 : result.reason === "unavailable" ? 503 : 409;
    return json({ ok: false, error: result.reason }, status);
  }
  revalidateMcpDirectory();
  return json({ ok: true, id: result.id, status: result.status, slug: result.slug }, 200);
}
