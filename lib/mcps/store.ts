// lib/mcps/store.ts
//
// v2.1.0 — where the MCP directory's submissions live: the interface, the
// limits every store applies, and an in-memory store (tests, local
// development). The Firestore store is in lib/mcps/server.ts.
//
// No Firebase import here, so tests and the dev fixture never need credentials.

import type { CheckCode } from "./checks";
import { parseGithubRepoUrl, publicRepoUrl } from "./github";
import type { Submission } from "./schema";
import { slugify } from "./slug";
import { toCard, type McpCard, type McpEntry, type McpStatus } from "./types";

/** Submissions accepted per day, across every client. Past it the form says "try tomorrow". */
export const SUBMISSION_DAILY_CAP = 40;
/** Submissions accepted per day from one client (hashed IP). */
export const SUBMISSION_CLIENT_DAILY_CAP = 3;
/** Per-instance limits in front of the store (the daily caps above are shared). */
export const MCP_SUBMIT_LIMITS = { perMinute: 3, per10Minutes: 8 } as const;
/** Approved community entries the listing reads (one cached query; a card is ~1 KB). */
export const MAX_LISTED = 500;
/** Pending submissions the review route lists at once. */
export const MAX_PENDING_LISTED = 50;

/** Community entries the daily job checks again per run (4 at a time, a few small requests each). */
export const RECHECK_BATCH = 60;

/** What the route stores: the validated form plus what the server derives. */
export type NewSubmission = Omit<Submission, "website" | "lang"> & {
  lang: Submission["lang"];
  /** The repository's owner on GitHub, never a name typed in the form. */
  author: string;
  slug: string;
  /** owner/repo[/folder], lower-cased owner and repo: one submission per server. */
  repoKey: string;
  /** sha256 of the client's IP, truncated: never the IP itself. */
  submitterHash: string;
};

export type SubmitResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; reason: "duplicate" | "daily_cap" | "client_cap" | "unavailable" };

export type PendingRow = Pick<McpEntry, "id" | "slug" | "name" | "description" | "author" | "repoUrl" | "license" | "transport" | "install" | "category" | "clients" | "tools"> & {
  status: McpStatus;
  lang: string;
  createdAt: string | null;
};

/** What the daily job needs of an entry to check it again. */
export type RecheckRow = Pick<McpEntry, "id" | "slug" | "name" | "description" | "repoUrl" | "install" | "tools"> & {
  status: "pending" | "approved";
  /** ISO instant of the last check; null when it never had one. */
  checkedAt: string | null;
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
  /** True when the server is already listed, or was taken down by a person: nothing left to check. */
  isSettled(repoKey: string): Promise<boolean>;
  /** Publishes a submission that PASSED the checks. It may replace a pending one of the same server. */
  submit(sub: NewSubmission, now: Date): Promise<SubmitResult>;
  /** Pending and listed (not hand-verified) submissions, the ones checked longest ago first. */
  listForRecheck(limit?: number): Promise<RecheckRow[]>;
  /** Result of a repeated check: no codes lists the entry, any code takes it off the pages. */
  recordCheck(row: RecheckRow, codes: readonly CheckCode[], now: Date): Promise<void>;
  listPending(limit?: number): Promise<PendingRow[]>;
  review(id: string, decision: ReviewDecision, now: Date): Promise<ReviewResult>;
}

/** "2026-12-14" in UTC: the window of the daily caps. */
export const dayKey = (now: Date) => now.toISOString().slice(0, 10);

/** The slugs to try, in order: its own, the owner's, and one with the id, which is never taken. */
export function slugCandidates(slug: string, repoUrl: string, id: string): string[] {
  const { owner } = parseGithubRepoUrl(repoUrl);
  return [slug, slugify(`${owner}-${slug}`), `${slugify(slug).slice(0, 38).replace(/-+$/, "")}-${id.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 8)}`];
}

/** Longest unchecked first; pending entries (never checked) come before all. */
export function recheckOrder(rows: RecheckRow[], limit: number): RecheckRow[] {
  return [...rows].sort((a, b) => (a.checkedAt ?? "").localeCompare(b.checkedAt ?? "")).slice(0, limit);
}

/** Author and link as GitHub has them (submissions before v2.1.4 kept what was typed). */
export function repoFacts(repoUrl: string): { author: string; repoUrl: string } {
  const ref = parseGithubRepoUrl(repoUrl);
  return { author: ref.owner, repoUrl: publicRepoUrl(ref) };
}

/** The entry a stored submission becomes once listed. */
export function submissionEntry(id: string, s: NewSubmission & { status: McpStatus; verified?: boolean; approvedAt?: string; checkedAt?: string }): McpEntry {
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
    ...(s.checkedAt ? { checkedAt: s.checkedAt.slice(0, 10) } : {}),
  };
}

type MemoryRow = NewSubmission & { id: string; status: McpStatus; verified: boolean; createdAt: string; approvedAt?: string; checkedAt?: string; checkCodes?: CheckCode[] };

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
    async isSettled(key) {
      return [...rows.values()].some((r) => r.repoKey === key && r.status !== "pending");
    },
    async submit(sub, now) {
      const existing = [...rows.values()].find((r) => r.repoKey === sub.repoKey);
      if (existing && existing.status !== "pending") return { ok: false, reason: "duplicate" };
      const key = dayKey(now);
      const day = days.get(key) ?? { total: 0, byClient: new Map<string, number>() };
      if (day.total >= SUBMISSION_DAILY_CAP) return { ok: false, reason: "daily_cap" };
      if ((day.byClient.get(sub.submitterHash) ?? 0) >= SUBMISSION_CLIENT_DAILY_CAP) return { ok: false, reason: "client_cap" };
      day.total += 1;
      day.byClient.set(sub.submitterHash, (day.byClient.get(sub.submitterHash) ?? 0) + 1);
      days.set(key, day);
      const id = existing?.id ?? nextId();
      const slug = slugCandidates(sub.slug, sub.repoUrl, id).find((c) => !approvedBySlug(c))!;
      const at = now.toISOString();
      rows.set(id, { ...sub, id, slug, status: "approved", verified: false, createdAt: at, approvedAt: at, checkedAt: at });
      return { ok: true, id, slug };
    },
    async listForRecheck(limit = RECHECK_BATCH) {
      const all = [...rows.values()].filter((r) => r.status !== "rejected" && !r.verified);
      return recheckOrder(
        all.map((r) => ({ ...submissionEntry(r.id, r), status: r.status as RecheckRow["status"], checkedAt: r.checkedAt ?? null })),
        limit,
      );
    },
    async recordCheck(row, codes, now) {
      const r = rows.get(row.id);
      if (!r || r.status === "rejected") return;
      r.checkedAt = now.toISOString();
      if (codes.length) {
        r.status = "pending";
        r.checkCodes = [...codes];
        return;
      }
      delete r.checkCodes;
      if (r.status === "approved") return;
      r.slug = slugCandidates(r.slug, r.repoUrl, r.id).find((c) => !approvedBySlug(c))!;
      Object.assign(r, repoFacts(r.repoUrl), { status: "approved", approvedAt: now.toISOString() });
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
