// app/api/internal/mcps/recheck/route.ts
//
// v2.1.4 — the daily re-check of the community's MCP servers (Vercel Cron, see
// vercel.json).
//
//   GET /api/internal/mcps/recheck      Authorization: Bearer <CRON_SECRET | MCP_REVIEW_SECRET>
//
// Runs the submit form's checks again on the pending and listed submissions,
// the ones checked longest ago first. A pending one that passes is listed; a
// listed one that stops passing (a malware report, a package or repository that
// is gone) leaves the pages. When a service does not answer, the entry stays as
// it is. Entries a person verified or took down are never touched.

import { NextRequest, NextResponse } from "next/server";

import { hasBearer, usableSecrets } from "@/lib/ops/auth";
import { revalidateMcpDirectory } from "@/lib/mcps/cached";
import { runChecks } from "@/lib/mcps/runChecks";
import { getMcpStore } from "@/lib/mcps/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CONCURRENCY = 4;
/** No new check starts after this: the last ones still fit under maxDuration. */
const START_BUDGET_MS = 30_000;

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

export async function GET(req: NextRequest) {
  const secrets = usableSecrets(process.env.CRON_SECRET, process.env.MCP_REVIEW_SECRET);
  if (secrets.length === 0) return json({ ok: false, error: "recheck_disabled" }, 503);
  if (!hasBearer(req.headers.get("authorization"), secrets)) return json({ ok: false, error: "unauthorized" }, 401);

  const started = Date.now();
  const store = getMcpStore();
  const listed: string[] = [];
  const removed: Array<{ slug: string; codes: string[] }> = [];
  const held: Array<{ slug: string; codes: string[] }> = [];
  let checked = 0;
  let skipped = 0;
  try {
    const queue = await store.listForRecheck();
    const worker = async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        if (Date.now() - started > START_BUDGET_MS) {
          skipped++;
          continue;
        }
        try {
          const result = await runChecks(row);
          if (result.status === "unavailable") {
            skipped++;
            continue;
          }
          const codes = result.status === "fail" ? result.codes : [];
          await store.recordCheck(row, codes, new Date());
          checked++;
          if (!codes.length && row.status === "pending") listed.push(row.slug);
          if (codes.length) (row.status === "approved" ? removed : held).push({ slug: row.slug, codes });
        } catch {
          skipped++; // one entry must not stop the rest
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  } catch {
    return json({ ok: false, error: "unavailable" }, 503);
  }
  if (listed.length || removed.length) revalidateMcpDirectory();
  return json({ ok: true, checked, skipped, listed, removed, held }, 200);
}
