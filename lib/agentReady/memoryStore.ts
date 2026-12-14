// lib/agentReady/memoryStore.ts
//
// v2.1.0 — the audit store's contract and its in-memory version, split out of
// store.ts so they carry no Firebase: the promptea-mcp package
// (packages/promptea-mcp) bundles this file and keeps its audits in memory.
// store.ts re-exports everything here, so existing imports keep working.

import { isExpired, peekOf, type AuditSession, type SessionPeek } from "./session";

export const SCAN_QUOTA = { perClientPerDay: 25, globalPerDay: 4000 } as const;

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

export type MemoryAuditStoreOptions = {
  /** v2.1.0 — keep at most this many sessions; saving one more drops the oldest. Unlimited by default. */
  maxSessions?: number;
};

export function createMemoryAuditStore(options: MemoryAuditStoreOptions = {}): AuditStore & { reset(): void; size(): number } {
  const sessions = new Map<string, AuditSession>();
  const max = options.maxSessions ?? Infinity;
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
      sessions.delete(session.id);
      sessions.set(session.id, structuredClone(session));
      while (sessions.size > max) sessions.delete(sessions.keys().next().value as string);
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
