// lib/agentReady/store.ts
//
// v1.9.0 — where audit sessions live: Firestore (the store the site already
// uses; no new infrastructure).
//
//   agent_audits/{id}                          the session (lib/agentReady/session.ts), expiresAt
//   agent_audit_quota/{YYYY-MM-DD}_{clientHash} count, expiresAt   (hashed IP, never the IP)
//   agent_audit_quota/{YYYY-MM-DD}_all          count, expiresAt   (every scan of the day)
//
// Both collections carry `expiresAt` as a Timestamp for a Firestore TTL policy.
// Expiry does not depend on the policy: get() refuses an expired session.
//
// A scan costs no money, only function time and a handful of requests to the
// audited site, so unlike the AI ledger this store fails OPEN for scanning:
// without Firestore a scan still runs (behind the per-instance rate limit) and
// simply is not saved — the page then shows the result without the "connect
// your agent" step. Reads and writes of a session need the store.
//
// AGENT_AUDIT_STORE=memory swaps in the in-memory store, for local development
// and tests only (refused when NODE_ENV is production).
//
// v2.1.0 — every Firestore call has a deadline (STORE_DEADLINE_MS). Without one,
// a Firestore that accepted the connection and never answered held the MCP
// server, the scan stream and the session routes past the function's limit. A
// call that misses it throws a DeadlineError, which every caller already treats
// as "store unavailable". A write that misses it may still land: callers say so.

import "server-only";

import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { withDeadline } from "@/lib/async/deadline";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { PEEK_FIELDS, isCheckId, isExpired, peekOf, type AuditSession, type FixProgress, type SessionPeek } from "./session";

const SESSIONS = "agent_audits";
const QUOTAS = "agent_audit_quota";

export const SCAN_QUOTA = { perClientPerDay: 25, globalPerDay: 4000 } as const;

/** v2.1.0 — the longest one Firestore call (a read, a write or a whole transaction) may take. */
export const STORE_DEADLINE_MS = 8_000;

export type QuotaVerdict = { ok: true } | { ok: false; reason: "client_quota" | "global_quota" };

export type AuditStore = {
  /** False when sessions cannot be persisted at all (no database configured). */
  available(): boolean;
  /** Counts one scan for the client and for the day; refuses past either cap. */
  reserveScan(clientKey: string, now: Date): Promise<QuotaVerdict>;
  save(session: AuditSession): Promise<void>;
  get(id: string, now?: Date): Promise<AuditSession | null>;
  /** v1.9.2 — a few fields of the session (see SessionPeek), read with a field mask. */
  peek(id: string, now?: Date): Promise<SessionPeek | null>;
  /** Read-modify-write under a transaction. Returns the stored result, or null when the session is gone. */
  update(id: string, fn: (s: AuditSession) => AuditSession, now?: Date): Promise<AuditSession | null>;
};

export const dayKey = (now: Date) => now.toISOString().slice(0, 10);

export function createMemoryAuditStore(): AuditStore & { reset(): void; size(): number } {
  const sessions = new Map<string, AuditSession>();
  const quotas = new Map<string, number>();
  return {
    available: () => true,
    async reserveScan(clientKey, now) {
      const day = dayKey(now);
      const mine = quotas.get(`${day}_${clientKey}`) ?? 0;
      const all = quotas.get(`${day}_all`) ?? 0;
      if (mine >= SCAN_QUOTA.perClientPerDay) return { ok: false, reason: "client_quota" };
      if (all >= SCAN_QUOTA.globalPerDay) return { ok: false, reason: "global_quota" };
      quotas.set(`${day}_${clientKey}`, mine + 1);
      quotas.set(`${day}_all`, all + 1);
      return { ok: true };
    },
    async save(session) {
      sessions.set(session.id, structuredClone(session));
    },
    async get(id, now = new Date()) {
      const s = sessions.get(id);
      if (!s) return null;
      if (isExpired(s, now)) {
        sessions.delete(id);
        return null;
      }
      return structuredClone(s);
    },
    async peek(id, now = new Date()) {
      const s = sessions.get(id);
      return s && !isExpired(s, now) ? peekOf(structuredClone(s)) : null;
    },
    async update(id, fn, now = new Date()) {
      const s = sessions.get(id);
      if (!s || isExpired(s, now)) return null;
      const next = fn(structuredClone(s));
      sessions.set(id, structuredClone(next));
      return next;
    },
    reset() {
      sessions.clear();
      quotas.clear();
    },
    size: () => sessions.size,
  };
}

function firestoreConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64);
}

type StoredSession = Omit<AuditSession, "expiresAt"> & { expiresAt: Timestamp; expiresAtIso: string };

const toStored = (s: AuditSession): StoredSession => ({ ...s, expiresAt: Timestamp.fromDate(new Date(s.expiresAt)), expiresAtIso: s.expiresAt });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A peek from the masked fields of a stored session; null when it is not one, or it expired. */
export function peekFromStored(data: FirebaseFirestore.DocumentData | undefined, now: Date): SessionPeek | null {
  if (!data || typeof data.id !== "string" || !isRecord(data.audit)) return null;
  const expiresAt = typeof data.expiresAtIso === "string" ? data.expiresAtIso : data.expiresAt instanceof Timestamp ? data.expiresAt.toDate().toISOString() : null;
  if (!expiresAt || isExpired({ expiresAt }, now)) return null;
  const audit = data.audit;
  const human = isRecord(audit.humanView) ? audit.humanView : {};
  const agent = isRecord(audit.agentView) ? audit.agentView : {};
  const progress: SessionPeek["progress"] = {};
  if (isRecord(data.progress)) {
    for (const [id, p] of Object.entries(data.progress)) if (isCheckId(id) && isRecord(p)) progress[id] = { done: p.done === true, at: String(p.at ?? "") } satisfies FixProgress;
  }
  return {
    id: data.id,
    updatedAt: String(data.updatedAt ?? ""),
    plan: Array.isArray(data.plan) ? data.plan.filter(isCheckId) : [],
    progress,
    audit: { scannedAt: String(audit.scannedAt ?? ""), pageUrl: String(audit.pageUrl ?? ""), frameable: human.frameable === true, words: Number(agent.words ?? 0) || 0 },
  };
}

function fromStored(data: FirebaseFirestore.DocumentData | undefined): AuditSession | null {
  if (!data || typeof data.id !== "string" || !data.audit) return null;
  const { expiresAt, expiresAtIso, ...rest } = data as StoredSession;
  return { ...(rest as Omit<AuditSession, "expiresAt">), expiresAt: typeof expiresAtIso === "string" ? expiresAtIso : expiresAt.toDate().toISOString() };
}

export type FirestoreAuditStoreOptions = {
  /** Deadline for each Firestore call, in ms (default STORE_DEADLINE_MS). Tests use a short one. */
  deadlineMs?: number;
};

export function createFirestoreAuditStore(options: FirestoreAuditStoreOptions = {}): AuditStore {
  const db = () => getAdminFirestore();
  const deadlineMs = options.deadlineMs ?? STORE_DEADLINE_MS;
  const timed = <T>(label: string, work: () => Promise<T>) => withDeadline(work, deadlineMs, `firestore ${label}`);
  const quotaExpiry = (now: Date) => Timestamp.fromDate(new Date(now.getTime() + 2 * 86_400_000));

  // v1.9.1 — reservations made by this instance run one after another. Every reservation
  // writes the same document (the day's total), so a burst of them from one instance fought
  // over its lock; past a point Firestore aborts the transaction ("Transaction lock timeout"),
  // and an aborted reservation is treated like an unavailable store: the scan is let through.
  // A burst could therefore cross the daily cap. In a queue they do not contend with each
  // other, and each one sees the count the previous one left. Other instances still contend
  // through Firestore, which is what its transactions are for.
  //
  // v2.1.0 — each turn has the store's deadline. Before, one transaction that never settled
  // held the queue, and every later scan on the instance waited behind it for good.
  let queue: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
    const turn = () => timed("reserveScan", fn);
    const run = queue.then(turn, turn);
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    available: firestoreConfigured,
    async reserveScan(clientKey, now) {
      // No database: the per-instance rate limiter is the only gate (see the header).
      if (!firestoreConfigured()) return { ok: true };
      const day = dayKey(now);
      try {
        const store = db();
        const mineRef = store.collection(QUOTAS).doc(`${day}_${clientKey}`);
        const allRef = store.collection(QUOTAS).doc(`${day}_all`);
        return await inTurn(() =>
          store.runTransaction(async (tx): Promise<QuotaVerdict> => {
            const [mine, all] = await tx.getAll(mineRef, allRef);
            if (Number(mine.get("count") ?? 0) >= SCAN_QUOTA.perClientPerDay) return { ok: false, reason: "client_quota" };
            if (Number(all.get("count") ?? 0) >= SCAN_QUOTA.globalPerDay) return { ok: false, reason: "global_quota" };
            const expiresAt = quotaExpiry(now);
            tx.set(mineRef, { day, count: FieldValue.increment(1), expiresAt }, { merge: true });
            tx.set(allRef, { day, count: FieldValue.increment(1), expiresAt }, { merge: true });
            return { ok: true };
          }),
        );
      } catch (err) {
        console.warn("[agent-ready] quota_unavailable", { message: err instanceof Error ? err.message : String(err) });
        return { ok: true };
      }
    },
    async save(session) {
      await timed("save", () => db().collection(SESSIONS).doc(session.id).create(toStored(session)));
    },
    async get(id, now = new Date()) {
      if (!firestoreConfigured()) return null;
      const snap = await timed("get", () => db().collection(SESSIONS).doc(id).get());
      const s = snap.exists ? fromStored(snap.data()) : null;
      return s && !isExpired(s, now) ? s : null;
    },
    async peek(id, now = new Date()) {
      if (!firestoreConfigured()) return null;
      const store = db();
      const [snap] = await timed("peek", () => store.getAll(store.collection(SESSIONS).doc(id), { fieldMask: [...PEEK_FIELDS] }));
      return snap?.exists ? peekFromStored(snap.data(), now) : null;
    },
    async update(id, fn, now = new Date()) {
      if (!firestoreConfigured()) return null;
      const store = db();
      const ref = store.collection(SESSIONS).doc(id);
      return timed("update", () => store.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const current = snap.exists ? fromStored(snap.data()) : null;
        if (!current || isExpired(current, now)) return null;
        const next = fn(current);
        // The id and the expiry are never the caller's to change.
        const safe: AuditSession = { ...next, id: current.id, createdAt: current.createdAt, expiresAt: current.expiresAt };
        tx.set(ref, toStored(safe));
        return safe;
      }));
    },
  };
}

const g = globalThis as unknown as { __PROMPTEA_AUDIT_STORE__?: AuditStore };

export function setAuditStore(store: AuditStore | undefined): void {
  g.__PROMPTEA_AUDIT_STORE__ = store;
}

export function getAuditStore(): AuditStore {
  if (g.__PROMPTEA_AUDIT_STORE__) return g.__PROMPTEA_AUDIT_STORE__;
  const wantMemory = process.env.AGENT_AUDIT_STORE === "memory" && process.env.NODE_ENV !== "production";
  // Without a database outside production (local development), keep sessions in memory so the whole flow can be used.
  const useMemory = wantMemory || (!firestoreConfigured() && process.env.NODE_ENV !== "production");
  g.__PROMPTEA_AUDIT_STORE__ = useMemory ? createMemoryAuditStore() : createFirestoreAuditStore();
  return g.__PROMPTEA_AUDIT_STORE__;
}
