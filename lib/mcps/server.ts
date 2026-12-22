// lib/mcps/server.ts
//
// v2.1.0 — the MCP directory in Firestore.
//
//   mcp_servers/{sha256(repoKey)[0..24]}       one submission per server (status approved | pending: stopped passing the checks | rejected: taken down)
//   mcp_submission_days/{YYYY-MM-DD}           total, byClient.{hash}: the daily caps, shared by every instance
//
// Reads and writes, per operation:
//   - listing (cached an hour, lib/mcps/cached.ts): one query, status == approved,
//     field mask of the card fields, at most MAX_LISTED documents;
//   - detail (cached an hour per slug): one query, slug == x AND status == approved, limit 1
//     (two equality filters: served by the single-field indexes, no composite index);
//   - submit: 1 read (already listed?), the checks, then one transaction: 2 reads
//     (the day, the server's document) + 1 to 3 slug queries + 2 writes;
//   - daily re-check (app/api/internal/mcps/recheck): the pending and listed
//     submissions (at most 50 + MAX_LISTED reads), then 1 write per entry checked;
//   - review: 1 read + 1 write (approve adds a 1-document slug query).
//
// No listener anywhere: pages read through the cache and never subscribe.
//
// MCP_STORE=memory (or local development without Firebase) uses the in-memory
// store instead; MCP_DEV_FIXTURE=1 adds one approved community entry to it.

import "server-only";

import { createHash } from "node:crypto";
import { FieldValue, Timestamp, type DocumentData, type Transaction } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  createMemoryMcpStore,
  dayKey,
  RECHECK_BATCH,
  recheckOrder,
  repoFacts,
  slugCandidates,
  MAX_LISTED,
  MAX_PENDING_LISTED,
  SUBMISSION_CLIENT_DAILY_CAP,
  SUBMISSION_DAILY_CAP,
  type McpStore,
  type NewSubmission,
  type PendingRow,
  type RecheckRow,
} from "./store";
import { isCategory, isClient, isTransport, type McpCard, type McpEntry, type McpInstall, type McpStatus, type McpTool } from "./types";
import { APP_VERSION } from "@/lib/version";

export const MCP_COLLECTION = "mcp_servers";
export const MCP_DAYS_COLLECTION = "mcp_submission_days";

/** The fields a listing card needs: the field mask of the listing query. */
export const CARD_FIELDS = ["slug", "name", "description", "author", "license", "transport", "category", "clients", "verified", "toolCount", "toolNames", "approvedAt"] as const;

/** One document per server, whatever the URL's spelling: the id is a hash of the repo key. */
export function mcpDocId(repoKey: string): string {
  return createHash("sha256").update(repoKey).digest("hex").slice(0, 24);
}

const s = (v: unknown, max = 2000): string => (typeof v === "string" ? v.slice(0, max) : "");

function asStatus(v: unknown): McpStatus {
  return v === "approved" || v === "rejected" ? v : "pending";
}

function asTools(v: unknown): McpTool[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((t): t is { name: unknown; description: unknown } => !!t && typeof t === "object")
    .map((t) => ({ name: s(t.name, 64), description: s(t.description, 300) }))
    .filter((t) => t.name);
}

function asInstall(v: unknown): McpInstall | null {
  if (!v || typeof v !== "object") return null;
  const i = v as Record<string, unknown>;
  if (i.transport === "http" && typeof i.url === "string") return { transport: "http", url: i.url, ...(typeof i.header === "string" ? { header: i.header } : {}) };
  if (i.transport === "stdio" && typeof i.command === "string") {
    const args = Array.isArray(i.args) ? i.args.filter((a): a is string => typeof a === "string") : [];
    const env = Array.isArray(i.env) ? i.env.filter((a): a is string => typeof a === "string") : [];
    return { transport: "stdio", command: i.command, args, ...(env.length ? { env } : {}) };
  }
  return null;
}

const iso = (v: unknown): string | undefined => (v instanceof Timestamp ? v.toDate().toISOString() : undefined);

/** A document → card, or null when a required field is missing or malformed. */
export function cardFromDoc(d: DocumentData): McpCard | null {
  if (!d.slug || !d.name || !isTransport(d.transport) || !isCategory(d.category)) return null;
  const toolNames = Array.isArray(d.toolNames) ? d.toolNames.filter((n: unknown): n is string => typeof n === "string").slice(0, 12) : [];
  return {
    slug: s(d.slug, 48),
    name: s(d.name, 80),
    description: s(d.description, 600),
    author: s(d.author, 80),
    license: s(d.license, 40),
    transport: d.transport,
    category: d.category,
    clients: Array.isArray(d.clients) ? d.clients.filter(isClient) : [],
    verified: d.verified === true,
    source: "submission",
    toolCount: typeof d.toolCount === "number" ? d.toolCount : toolNames.length,
    toolNames,
    ...(iso(d.approvedAt) ? { approvedAt: iso(d.approvedAt) } : {}),
  };
}

/** A document → entry, or null when a required field is missing or malformed. */
export function entryFromDoc(id: string, d: DocumentData): McpEntry | null {
  const install = asInstall(d.install);
  if (!d.slug || !d.name || !install || !isTransport(d.transport) || !isCategory(d.category)) return null;
  const approvedAt = iso(d.approvedAt);
  const checkedAt = iso(d.checkedAt);
  return {
    id,
    slug: s(d.slug, 48),
    name: s(d.name, 80),
    description: s(d.description, 600),
    author: s(d.author, 80),
    repoUrl: s(d.repoUrl, 300),
    license: s(d.license, 40),
    transport: d.transport,
    install,
    tools: asTools(d.tools),
    category: d.category,
    clients: Array.isArray(d.clients) ? d.clients.filter(isClient) : [],
    status: asStatus(d.status),
    verified: d.verified === true,
    source: "submission",
    ...(approvedAt ? { approvedAt } : {}),
    ...(checkedAt ? { checkedAt: checkedAt.slice(0, 10) } : {}),
  };
}

export function createFirestoreMcpStore(): McpStore {
  const db = () => getAdminFirestore();
  const col = () => db().collection(MCP_COLLECTION);
  /** First free slug, read inside the transaction so two entries cannot take the same one. */
  async function freeSlug(tx: Transaction, slug: string, repoUrl: string, id: string): Promise<string> {
    const candidates = slugCandidates(slug, repoUrl, id);
    for (const c of candidates) {
      const taken = await tx.get(col().where("slug", "==", c).where("status", "==", "approved").limit(1));
      if (taken.docs.every((d) => d.id === id)) return c;
    }
    return candidates[candidates.length - 1];
  }

  return {
    async listApprovedCards() {
      const snap = await col()
        .where("status", "==", "approved")
        .select(...CARD_FIELDS)
        .limit(MAX_LISTED)
        .get();
      return snap.docs.map((doc) => cardFromDoc(doc.data())).filter((c): c is McpCard => c !== null);
    },

    async getApproved(slug) {
      const snap = await col().where("slug", "==", slug).where("status", "==", "approved").limit(1).get();
      const doc = snap.docs[0];
      return doc ? entryFromDoc(doc.id, doc.data()) : null;
    },

    async isSettled(key) {
      const snap = await col().doc(mcpDocId(key)).get();
      return snap.exists && asStatus(snap.get("status")) !== "pending";
    },

    async submit(sub: NewSubmission, now) {
      const ref = col().doc(mcpDocId(sub.repoKey));
      const dayRef = db().collection(MCP_DAYS_COLLECTION).doc(dayKey(now));
      try {
        return await db().runTransaction(async (tx) => {
          const [existing, day] = await Promise.all([tx.get(ref), tx.get(dayRef)]);
          if (existing.exists && asStatus(existing.get("status")) !== "pending") return { ok: false as const, reason: "duplicate" as const };
          const total = typeof day.get("total") === "number" ? (day.get("total") as number) : 0;
          const mine = typeof day.get(`byClient.${sub.submitterHash}`) === "number" ? (day.get(`byClient.${sub.submitterHash}`) as number) : 0;
          if (total >= SUBMISSION_DAILY_CAP) return { ok: false as const, reason: "daily_cap" as const };
          if (mine >= SUBMISSION_CLIENT_DAILY_CAP) return { ok: false as const, reason: "client_cap" as const };
          const slug = await freeSlug(tx, sub.slug, sub.repoUrl, ref.id);
          tx.set(ref, {
            ...sub,
            slug,
            toolCount: sub.tools.length,
            toolNames: sub.tools.slice(0, 12).map((t) => t.name),
            status: "approved",
            verified: false,
            createdAt: FieldValue.serverTimestamp(),
            approvedAt: Timestamp.fromDate(now),
            checkedAt: Timestamp.fromDate(now),
            appVersion: APP_VERSION,
          });
          tx.set(
            dayRef,
            {
              total: FieldValue.increment(1),
              byClient: { [sub.submitterHash]: FieldValue.increment(1) },
              // For a Firestore TTL policy on this field; harmless without one.
              expiresAt: Timestamp.fromMillis(now.getTime() + 3 * 86_400_000),
            },
            { merge: true },
          );
          return { ok: true as const, id: ref.id, slug };
        });
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    },

    async listForRecheck(limit = RECHECK_BATCH) {
      const [pending, listed] = await Promise.all([
        col().where("status", "==", "pending").limit(MAX_PENDING_LISTED).get(),
        col().where("status", "==", "approved").limit(MAX_LISTED).get(),
      ]);
      const rows: RecheckRow[] = [];
      for (const doc of [...pending.docs, ...listed.docs]) {
        const d = doc.data();
        const e = entryFromDoc(doc.id, d);
        if (e && !e.verified && e.status !== "rejected") rows.push({ ...e, status: e.status, checkedAt: iso(d.checkedAt) ?? null });
      }
      return recheckOrder(rows, limit);
    },

    async recordCheck(row, codes, now) {
      const ref = col().doc(row.id);
      const at = Timestamp.fromDate(now);
      await db().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        // Taken down (or verified) by a person meanwhile: theirs is the last word.
        if (!snap.exists || asStatus(snap.get("status")) === "rejected" || snap.get("verified") === true) return;
        if (codes.length) {
          tx.update(ref, { status: "pending", checkedAt: at, checkCodes: [...codes] });
        } else if (asStatus(snap.get("status")) === "approved") {
          tx.update(ref, { checkedAt: at, checkCodes: FieldValue.delete() });
        } else {
          const slug = await freeSlug(tx, row.slug, row.repoUrl, row.id);
          tx.update(ref, { ...repoFacts(row.repoUrl), slug, status: "approved", verified: false, approvedAt: at, checkedAt: at, checkCodes: FieldValue.delete() });
        }
      });
    },

    async listPending(limit = MAX_PENDING_LISTED) {
      const snap = await col()
        .where("status", "==", "pending")
        .limit(Math.min(limit, MAX_PENDING_LISTED))
        .get();
      const rows: PendingRow[] = [];
      for (const doc of snap.docs) {
        const d = doc.data();
        const e = entryFromDoc(doc.id, d);
        if (e) rows.push({ ...e, lang: s(d.lang, 4), createdAt: iso(d.createdAt) ?? null });
      }
      return rows;
    },

    async review(id, decision, now) {
      const ref = col().doc(id);
      try {
        const snap = await ref.get();
        if (!snap.exists) return { ok: false, reason: "not_found" };
        if (decision.action === "reject") {
          await ref.update({ status: "rejected", reviewedAt: Timestamp.fromDate(now), ...(decision.note ? { reviewNote: decision.note.slice(0, 500) } : {}) });
          return { ok: true, id, status: "rejected", slug: s(snap.get("slug"), 48) };
        }
        const slug = decision.slug ?? s(snap.get("slug"), 48);
        const taken = await col().where("slug", "==", slug).where("status", "==", "approved").limit(1).get();
        if (taken.docs.some((d) => d.id !== id)) return { ok: false, reason: "slug_taken" };
        await ref.update({ slug, status: "approved", verified: decision.verified === true, approvedAt: Timestamp.fromDate(now), reviewedAt: Timestamp.fromDate(now) });
        return { ok: true, id, status: "approved", slug };
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    },
  };
}

/** The dev fixture's community entry: shows how a submission looks once approved. */
const DEV_FIXTURE_ROW: NewSubmission & { status: McpStatus; verified: boolean } = {
  repoUrl: "https://github.com/example-org/weather-mcp",
  repoKey: "example-org/weather-mcp",
  slug: "weather-example",
  name: "Weather (example)",
  description: "DEV FIXTURE — a community entry as it looks once approved. Forecasts and alerts for a city, from a public weather API.",
  author: "example-org",
  license: "MIT",
  category: "web",
  clients: ["claude-code", "claude-desktop", "cursor", "vscode"],
  transport: "stdio",
  install: { transport: "stdio", command: "npx", args: ["-y", "weather-mcp-example"], env: ["WEATHER_API_KEY"] },
  tools: [
    { name: "get_forecast", description: "The forecast for a city, for the next days." },
    { name: "get_alerts", description: "Active weather alerts for a region." },
  ],
  lang: "en",
  submitterHash: "dev-fixture",
  status: "approved",
  verified: false,
};

// On globalThis, not in a module variable: Next bundles route handlers and pages
// separately, so a module variable would give the review API and the pages two
// different memory stores (Firestore does not care; the local memory store does).
const holder = globalThis as unknown as { __PROMPTEA_MCP_STORE__?: McpStore | null };

function shouldUseMemoryStore(): boolean {
  if (process.env.MCP_STORE === "memory") {
    if (process.env.NODE_ENV === "production" && process.env.VERCEL) throw new Error("MCP_STORE=memory is for local development only");
    return true;
  }
  return !process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 && process.env.NODE_ENV !== "production";
}

/** The store this process uses (Firestore in production). */
export function getMcpStore(): McpStore {
  const current = holder.__PROMPTEA_MCP_STORE__;
  if (current) return current;
  let next: McpStore;
  if (shouldUseMemoryStore()) {
    const fixture = process.env.NODE_ENV === "development" && process.env.MCP_DEV_FIXTURE === "1";
    next = createMemoryMcpStore(fixture ? [{ ...DEV_FIXTURE_ROW, id: "dev-fixture" }] : []);
  } else {
    next = createFirestoreMcpStore();
  }
  holder.__PROMPTEA_MCP_STORE__ = next;
  return next;
}

/** Tests only. */
export function setMcpStoreForTests(next: McpStore | null): void {
  holder.__PROMPTEA_MCP_STORE__ = next;
}

