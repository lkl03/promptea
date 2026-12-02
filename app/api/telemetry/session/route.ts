// app/api/telemetry/session/route.ts
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { isLang } from "@/lib/domain";
import { PUBLIC_WRITE_LIMITS, gatePublicWrite, publicWriteLimiter } from "@/lib/publicWrite";

export const runtime = "nodejs";

// v1.9.2: one ping per page view; a loop is capped per client (lib/publicWrite.ts).
const limiter = publicWriteLimiter(PUBLIC_WRITE_LIMITS.telemetrySession);

function todayKey(d = new Date()) {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export async function POST(req: NextRequest) {
  // v1.8.6: known bots / tools / missing UA are acknowledged and not counted
  // (they were inflating dau / newSessions). v1.9.2: plus a per-client cap.
  const refused = gatePublicWrite(req, limiter);
  if (refused) return refused;

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json({ error: "Unsupported content-type" }, { status: 415 });
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const sessionId = String(body?.sessionId ?? "").trim();
  // Unknown / missing language keeps the pre-1.8.2 default ("es").
  const lang = isLang(body?.lang) ? body.lang : "es";

  // ✅ No confíes en projectId del cliente
  const projectId = process.env.FIREBASE_PROJECT_ID ?? null;

  if (sessionId.length < 10) {
    return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
  }

  // Telemetry must degrade gracefully: without Firestore credentials (local
  // dev, misconfigured env) we acknowledge and skip instead of surfacing 500s.
  let db: ReturnType<typeof getAdminFirestore>;
  try {
    db = getAdminFirestore();
  } catch {
    return NextResponse.json({ ok: true, skipped: "telemetry_unavailable" }, { status: 200 });
  }

  const sessionsRef = db.collection("telemetry_sessions").doc(sessionId);

  const day = todayKey();
  const metricsRef = db.collection("telemetry_metrics_daily").doc(day);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(sessionsRef);

    if (!snap.exists) {
      tx.set(
        sessionsRef,
        {
          sessionId,
          projectId,
          lang,
          firstSeenAt: FieldValue.serverTimestamp(),
          lastSeenAt: FieldValue.serverTimestamp(),
          lastSeenDate: day,
        },
        { merge: true }
      );

      tx.set(
        metricsRef,
        {
          day,
          dau: FieldValue.increment(1),
          newSessions: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      return;
    }

    const lastSeenDate = String(snap.data()?.lastSeenDate ?? "");
    const isNewDay = lastSeenDate !== day;

    tx.set(
      sessionsRef,
      {
        projectId,
        lang,
        lastSeenAt: FieldValue.serverTimestamp(),
        lastSeenDate: day,
      },
      { merge: true }
    );

    if (isNewDay) {
      tx.set(
        metricsRef,
        {
          day,
          dau: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }
  });

  return NextResponse.json({ ok: true }, { status: 200 });
}
