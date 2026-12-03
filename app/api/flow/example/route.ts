// app/api/flow/example/route.ts
//
// v2.0.0 (Flujo v2) — GET /api/flow/example?id=<example>&lang=<lang> → the
// prearmed example as a routed v2 FlowPlan (lib/flow/examples.ts). No AI, no
// quota, no state: a pure function of (id, lang), so it is cached publicly.
// Routing runs here because the matcher and its model registry stay on the
// server; the flow page fetches this when `?example=` or a chip asks for one.

import { NextRequest, NextResponse } from "next/server";
import { isLang } from "@/lib/domain";
import { examplePlan, isFlowExampleId } from "@/lib/flow/examples";
import { APP_VERSION } from "@/lib/version";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const lang = req.nextUrl.searchParams.get("lang");
  if (!isFlowExampleId(id) || !isLang(lang)) {
    const res = NextResponse.json({ error: "not_found" }, { status: 404 });
    res.headers.set("cache-control", "no-store");
    return res;
  }
  const res = NextResponse.json(examplePlan(id, lang), { status: 200 });
  res.headers.set("cache-control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  res.headers.set("x-app-version", APP_VERSION);
  res.headers.set("x-robots-tag", "noindex");
  return res;
}
