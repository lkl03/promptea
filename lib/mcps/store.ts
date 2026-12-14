// lib/mcps/store.ts
//
// v2.1.0 — where the MCP directory's submissions live: the interface, the
// limits every store applies, and an in-memory store (tests, local
// development). The Firestore store is in lib/mcps/server.ts.
//
// No Firebase import here, so tests and the dev fixture never need credentials.

import type { Submission } from "./schema";
import { toCard, type McpCard, type McpEntry, type McpStatus } from "./types";

/** Submissions accepted per day, across every client. Past it the form says "try tomorrow". */
export const SUBMISSION_DAILY_CAP = 40;
/** Submissions accepted per day from one client (hashed IP). */
export const SUBMISSION_CLIENT_DAILY_CAP = 3;
/** Per-instance limits in front of the store (the daily caps above are shared). */
export const MCP_SUBMIT_LIMITS = { perMinute: 2, per10Minutes: 3 } as const;
/** Approved community entries the listing reads (one cached query; a card is ~1 KB). */
export const MAX_LISTED = 500;
/** Pending submissions the review route lists at once. */
export const MAX_PENDING_LISTED = 50;

/** What the route stores: the validated form plus what the server derives. */
export type NewSubmission = Omit<Submission, "website" | "lang"> & {
  lang: Submission["lang"];
  slug: string;
  /** owner/repo[/folder], lower-cased owner and repo: one submission per server. */
  repoKey: string;
  /** sha256 of the client's IP, truncated: never the IP itself. */
  submitterHash: string;
};

export type SubmitResult =
  | { ok: true; id: string }
  | { ok: false; reason: "duplicate" | "daily_cap" | "client_cap" | "unavailable" };

export type PendingRow = Pick<McpEntry, "id" | "slug" | "name" | "description" | "author" | "repoUrl" | "license" | "transport" | "install" | "category" | "clients" | "tools"> & {
  status: McpStatus;
  lang: string;
  createdAt: string | null;
};

export type ReviewDecision = { action: "approve"; verified?: boolean; slug?: string } | { action: "reject"; note?: string };

export type ReviewResult =
  | { ok: true; id: string; status: McpStatus; slug: string }
  | { ok: false; reason: "not_found" | "slug_taken" | "bad_slug" | "unavailable" };

export interface McpStore {
  /** Approved community entries as cards (no install details). Throws when the store fails. */
  listApprovedCards(): Promise<McpCard[]>;
  /** One approved entry by slug, or null. Throws when the store fails. */
  getApproved(slug: string): Promise<McpEntry | null>;
  submit(sub: NewSubmission, now: Date): Promise<SubmitResult>;
  listPending(limit?: number): Promise<PendingRow[]>;
  review(id: string, decision: ReviewDecision, now: Date): Promise<ReviewResult>;
}

/** "2026-12-14" in UTC: the window of the daily caps. */
export const dayKey = (now: Date) => now.toISOString().slice(0, 10);

/** The entry a stored submission becomes once approved. */
export function submissionEntry(id: string, s: NewSubmission & { status: McpStatus; verified?: boolean; approvedAt?: string }): McpEntry {
  return {
    id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    author: s.author,
    repoUrl: s.repoUrl,
    license: s.license,
    transport: s.transport,
    install: s.install,
    tools: s.tools,
    category: s.category,
    clients: s.clients,
    status: s.status,
    verified: Boolean(s.verified),
    source: "submission",
    ...(s.approvedAt ? { approvedAt: s.approvedAt } : {}),
  };
}

type MemoryRow = NewSubmission & { id: string; status: McpStatus; verified: boolean; createdAt: string; approvedAt?: string };

/** In-memory store with the same caps as Firestore. `seed` rows start as they are given. */
export function createMemoryMcpStore(seed: Array<Partial<MemoryRow> & NewSubmission> = []): McpStore & { rows: Map<string, MemoryRow> } {
  const rows = new Map<string, MemoryRow>();
  const days = new Map<string, { total: number; byClient: Map<string, number> }>();
  let n = 0;
  const nextId = () => `mem-${(++n).toString(36)}`;
  for (const s of seed) {
    const id = s.id ?? nextId();
    rows.set(id, { status: "pending", verified: false, createdAt: new Date(0).toISOString(), ...s, id });
  }

  const approvedBySlug = (slug: string) => [...rows.values()].find((r) => r.status === "approved" && r.slug === slug);

  return {
    rows,
    async listApprovedCards() {
      return [...rows.values()]
        .filter((r) => r.status === "approved")
        .slice(0, MAX_LISTED)
        .map((r) => toCard(submissionEntry(r.id, r), "en"));
    },
    async getApproved(slug) {
      const r = approvedBySlug(slug);
      return r ? submissionEntry(r.id, r) : null;
    },
    async submit(sub, now) {
      if ([...rows.values()].some((r) => r.repoKey === sub.repoKey)) return { ok: false, reason: "duplicate" };
      const key = dayKey(now);
      const day = days.get(key) ?? { total: 0, byClient: new Map<string, number>() };
      if (day.total >= SUBMISSION_DAILY_CAP) return { ok: false, reason: "daily_cap" };
      if ((day.byClient.get(sub.submitterHash) ?? 0) >= SUBMISSION_CLIENT_DAILY_CAP) return { ok: false, reason: "client_cap" };
      day.total += 1;
      day.byClient.set(sub.submitterHash, (day.byClient.get(sub.submitterHash) ?? 0) + 1);
      days.set(key, day);
      const id = nextId();
      rows.set(id, { ...sub, id, status: "pending", verified: false, createdAt: now.toISOString() });
      return { ok: true, id };
    },
    async listPending(limit = MAX_PENDING_LISTED) {
      return [...rows.values()]
        .filter((r) => r.status === "pending")
        .slice(0, Math.min(limit, MAX_PENDING_LISTED))
        .map((r) => ({ ...submissionEntry(r.id, r), lang: r.lang, createdAt: r.createdAt }));
    },
    async review(id, decision, now) {
      const r = rows.get(id);
      if (!r) return { ok: false, reason: "not_found" };
      if (decision.action === "reject") {
        r.status = "rejected";
        return { ok: true, id, status: r.status, slug: r.slug };
      }
      const slug = decision.slug ?? r.slug;
      const holder = approvedBySlug(slug);
      if (holder && holder.id !== id) return { ok: false, reason: "slug_taken" };
      r.slug = slug;
      r.status = "approved";
      r.verified = Boolean(decision.verified);
      r.approvedAt = now.toISOString();
      return { ok: true, id, status: r.status, slug };
    },
  };
}
