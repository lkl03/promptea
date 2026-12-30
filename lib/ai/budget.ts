// lib/ai/budget.ts
//
// v1.8.9 — the hard spending cap for Claude API calls.
//
// Every paid call goes through a reservation:
//   1. before calling, reserve the call's WORST-CASE cost (lib/ai/pricing.ts:
//      every input byte as a cache-write token + the full `max_tokens` of
//      output) against the month and the day, and count one request against
//      the caller's daily quota — all in one transaction;
//   2. if the reservation would cross a cap, the call is not made;
//   3. after the call, settle: replace the reservation with the real cost from
//      the API's `usage` (a refund of the difference). A call that never
//      reached Anthropic (4xx/5xx/429) is refunded entirely; a timeout keeps
//      the full reservation, because Anthropic may have billed it.
// A crash between 1 and 3 leaves the worst case charged: the ledger can only
// over-count, so the real bill stays under the cap.
//
// Caps (env, all optional):
//   AI_MONTHLY_BUDGET_USD    100   the money you are willing to spend a month
//   AI_BUDGET_SAFETY_RATIO   0.9   calls stop at this share of it ($90)
//   AI_DAILY_BUDGET_USD      cap/15 per UTC day ($6): no single day can burn the month
//   AI_USER_DAILY_LIMIT      12    prompt flows with AI per client (hashed IP) per UTC day
//   AI_REFINE_USER_DAILY_LIMIT 40  analyzer rewrites with Claude per client per UTC day
//   AI_REPORT_USER_DAILY_LIMIT 6   Agent-Ready executive summaries per client per UTC day
//   AI_FLOW_STEP_USER_DAILY_LIMIT 30  v2.0.0: regenerate/split one flow step, per client per UTC day
//   AI_MCP_TOOLS_USER_DAILY_LIMIT 5   v2.1.0: MCP creator tool suggestions, per client per UTC day
//   AI_MCP_TOOLS_DAILY_LIMIT  300  v2.1.0: MCP creator tool suggestions for EVERYONE per UTC day, so
//                                  many clients together cannot spend the day's budget the other
//                                  features share (worst case ≈ US$0.002 a call on Haiku)
//   AI_PROMPT_TEST_USER_DAILY_LIMIT 10  v2.2.0: Claude calls of the analyzer's "test both prompts", per
//                                  client per UTC day. A test is two calls (original + optimized): 5 tests
//   AI_PROMPT_TEST_DAILY_LIMIT 400  v2.2.0: the same calls for EVERYONE per UTC day (200 tests; the largest
//                                  test reserves ≈ US$0.0034 on Haiku, so ≤ US$0.67 a day at the cap; a
//                                  typical test costs ≈ US$0.0005)
//   AI_FEATURES_ENABLED      on    "0"/"off"/"false" turns every Claude call off
// Periods are UTC calendar months/days, like Anthropic's billing.
//
// The decision logic is pure and tested; the Firestore store lives in
// lib/ai/budgetStore.ts.

import { usdToMicros } from "./pricing";

// v1.9.1: "report" — the executive summary of an Agent-Ready audit (lib/agentReady/reportAi.ts).
// v2.0.0: "flow_step" — regenerate or split one step of a prompt flow (lib/flow/stepPlan.ts);
// its own quota, so step rewrites never eat the visitor's 12 flows a day.
// v2.1.0: "mcp_tools" — tool suggestions in the MCP creator (lib/mcps/creator/suggest.ts).
// v2.2.0: "prompt_test" — the analyzer runs the original and the optimized prompt once each, only
// when the visitor asks (lib/refine/promptTest.ts).
export const AI_FEATURES = ["flow", "refine", "report", "flow_step", "mcp_tools", "prompt_test"] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

export type BudgetLimits = {
  enabled: boolean;
  /** The configured monthly budget (before the safety ratio), µ$. */
  monthlyBudgetMicros: number;
  /** Where calls stop: budget × safety ratio, µ$. */
  monthlyCapMicros: number;
  dailyCapMicros: number;
  /** AI requests per client per UTC day, per feature. */
  userDailyRequests: Record<AiFeature, number>;
  /** AI requests from everyone per UTC day, for the features that have such a cap. */
  featureDailyRequests: Partial<Record<AiFeature, number>>;
  safetyRatio: number;
};

type Env = Record<string, string | undefined>;

function num(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function budgetLimits(env: Env = process.env): BudgetLimits {
  const flag = (env.AI_FEATURES_ENABLED ?? "").trim().toLowerCase();
  const enabled = !["0", "off", "false", "no"].includes(flag);
  const budgetUsd = num(env, "AI_MONTHLY_BUDGET_USD", 100, 0, 100_000);
  const safetyRatio = num(env, "AI_BUDGET_SAFETY_RATIO", 0.9, 0.1, 1);
  const monthlyCapMicros = usdToMicros(budgetUsd * safetyRatio);
  const dailyDefaultUsd = (budgetUsd * safetyRatio) / 15;
  const dailyUsd = num(env, "AI_DAILY_BUDGET_USD", dailyDefaultUsd, 0, 100_000);
  return {
    enabled,
    monthlyBudgetMicros: usdToMicros(budgetUsd),
    monthlyCapMicros,
    // A daily cap above the monthly one means nothing.
    dailyCapMicros: Math.min(usdToMicros(dailyUsd), monthlyCapMicros),
    userDailyRequests: {
      flow: Math.floor(num(env, "AI_USER_DAILY_LIMIT", 12, 0, 10_000)),
      refine: Math.floor(num(env, "AI_REFINE_USER_DAILY_LIMIT", 40, 0, 10_000)),
      report: Math.floor(num(env, "AI_REPORT_USER_DAILY_LIMIT", 6, 0, 10_000)),
      flow_step: Math.floor(num(env, "AI_FLOW_STEP_USER_DAILY_LIMIT", 30, 0, 10_000)),
      mcp_tools: Math.floor(num(env, "AI_MCP_TOOLS_USER_DAILY_LIMIT", 5, 0, 10_000)),
      prompt_test: Math.floor(num(env, "AI_PROMPT_TEST_USER_DAILY_LIMIT", 10, 0, 10_000)),
    },
    featureDailyRequests: {
      mcp_tools: Math.floor(num(env, "AI_MCP_TOOLS_DAILY_LIMIT", 300, 0, 100_000)),
      prompt_test: Math.floor(num(env, "AI_PROMPT_TEST_DAILY_LIMIT", 400, 0, 100_000)),
    },
    safetyRatio,
  };
}

/** Quota document id: one counter per UTC day, feature and hashed client. */
export function quotaDocId(day: string, feature: AiFeature, userKey: string): string {
  return `${day}_${feature}_${userKey}`;
}

/** UTC period keys: "2026-11" and "2026-11-22". */
export function periodKeys(now: Date): { month: string; day: string } {
  const day = now.toISOString().slice(0, 10);
  return { month: day.slice(0, 7), day };
}

export type DenyReason = "budget_month" | "budget_day" | "user_quota" | "store_unavailable" | "disabled";

export type LedgerState = {
  monthSpentMicros: number;
  daySpentMicros: number;
  /** AI requests this client already made today (0 when there is no client key). */
  userRequestsToday: number;
  /** AI requests everyone made today for this feature (read only where the feature has a cap). */
  featureRequestsToday?: number;
};

export type ReserveRequest = {
  feature: AiFeature;
  model: string;
  worstMicros: number;
  /** Hashed client key (lib/rateLimit clientKey); null for server-side work without a visitor. */
  userKey: string | null;
  now: Date;
};

/** Pure: may this reservation go through, given the ledger as it stands? */
export function decide(state: LedgerState, req: Pick<ReserveRequest, "feature" | "worstMicros" | "userKey">, limits: BudgetLimits): { ok: true } | { ok: false; reason: DenyReason } {
  if (!limits.enabled) return { ok: false, reason: "disabled" };
  if (state.monthSpentMicros + req.worstMicros > limits.monthlyCapMicros) return { ok: false, reason: "budget_month" };
  if (state.daySpentMicros + req.worstMicros > limits.dailyCapMicros) return { ok: false, reason: "budget_day" };
  // A feature's own daily cap reads as the day's budget running out: for the
  // visitor it is the same ("try again tomorrow").
  const featureCap = limits.featureDailyRequests[req.feature];
  if (featureCap !== undefined && (state.featureRequestsToday ?? 0) >= featureCap) return { ok: false, reason: "budget_day" };
  if (req.userKey && state.userRequestsToday >= limits.userDailyRequests[req.feature]) return { ok: false, reason: "user_quota" };
  return { ok: true };
}

export type Ticket = {
  feature: AiFeature;
  model: string;
  month: string;
  day: string;
  reservedMicros: number;
};

export type ReserveDecision = { ok: true; ticket: Ticket } | { ok: false; reason: DenyReason };

export type SettleUsage = {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
};

export type UsageSnapshot = {
  month: string;
  day: string;
  monthSpentMicros: number;
  daySpentMicros: number;
  monthRequests: number;
  byFeature: Partial<Record<AiFeature, { spentMicros: number; requests: number }>>;
  tokens: SettleUsage;
};

export interface BudgetStore {
  reserve(req: ReserveRequest, limits: BudgetLimits): Promise<ReserveDecision>;
  /**
   * Replace the reservation with the real cost. `actualMicros` null = unknown
   * (timeout): the reservation stays as the charge.
   */
  settle(ticket: Ticket, actualMicros: number | null, usage?: SettleUsage): Promise<void>;
  snapshot(now: Date): Promise<UsageSnapshot>;
}

// ---------------------------------------------------------------------------
// In-memory store: tests, and local development with AI_BUDGET_STORE=memory.
// Never used in production (it would reset on every cold start).
// ---------------------------------------------------------------------------

export function createMemoryBudgetStore(): BudgetStore & { reset(): void } {
  let months = new Map<string, UsageSnapshot>();
  let days = new Map<string, number>();
  let quotas = new Map<string, number>();
  let featureDays = new Map<string, number>();

  const emptyTokens = (): SettleUsage => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 });
  function monthOf(month: string, day: string): UsageSnapshot {
    let m = months.get(month);
    if (!m) {
      m = { month, day, monthSpentMicros: 0, daySpentMicros: 0, monthRequests: 0, byFeature: {}, tokens: emptyTokens() };
      months.set(month, m);
    }
    return m;
  }

  return {
    async reserve(req, limits) {
      const { month, day } = periodKeys(req.now);
      const m = monthOf(month, day);
      const quotaKey = req.userKey ? quotaDocId(day, req.feature, req.userKey) : null;
      const state: LedgerState = {
        monthSpentMicros: m.monthSpentMicros,
        daySpentMicros: days.get(day) ?? 0,
        userRequestsToday: quotaKey ? quotas.get(quotaKey) ?? 0 : 0,
        featureRequestsToday: featureDays.get(`${day}_${req.feature}`) ?? 0,
      };
      const verdict = decide(state, req, limits);
      if (!verdict.ok) return verdict;
      m.monthSpentMicros += req.worstMicros;
      m.monthRequests += 1;
      days.set(day, state.daySpentMicros + req.worstMicros);
      if (quotaKey) quotas.set(quotaKey, state.userRequestsToday + 1);
      featureDays.set(`${day}_${req.feature}`, (state.featureRequestsToday ?? 0) + 1);
      const f = (m.byFeature[req.feature] ??= { spentMicros: 0, requests: 0 });
      f.requests += 1;
      return { ok: true, ticket: { feature: req.feature, model: req.model, month, day, reservedMicros: req.worstMicros } };
    },
    async settle(ticket, actualMicros, usage) {
      const m = monthOf(ticket.month, ticket.day);
      const charged = actualMicros === null ? ticket.reservedMicros : actualMicros;
      const delta = charged - ticket.reservedMicros;
      m.monthSpentMicros += delta;
      days.set(ticket.day, (days.get(ticket.day) ?? 0) + delta);
      const f = (m.byFeature[ticket.feature] ??= { spentMicros: 0, requests: 0 });
      f.spentMicros += charged;
      if (usage) {
        m.tokens.inputTokens += usage.inputTokens;
        m.tokens.outputTokens += usage.outputTokens;
        m.tokens.cacheReadTokens += usage.cacheReadTokens;
        m.tokens.cacheWriteTokens += usage.cacheWriteTokens;
      }
    },
    async snapshot(now) {
      const { month, day } = periodKeys(now);
      const m = monthOf(month, day);
      return { ...m, day, daySpentMicros: days.get(day) ?? 0, byFeature: { ...m.byFeature }, tokens: { ...m.tokens } };
    },
    reset() {
      months = new Map();
      days = new Map();
      quotas = new Map();
      featureDays = new Map();
    },
  };
}

// ---------------------------------------------------------------------------
// The process-wide store. lib/ai/budgetStore.ts installs the Firestore one on
// first use; tests install a memory store here without touching Firestore.
// ---------------------------------------------------------------------------

const holder = globalThis as unknown as { __PROMPTEA_AI_BUDGET_STORE__?: BudgetStore };

export function setBudgetStore(store: BudgetStore | undefined): void {
  holder.__PROMPTEA_AI_BUDGET_STORE__ = store;
}

export function currentBudgetStore(): BudgetStore | undefined {
  return holder.__PROMPTEA_AI_BUDGET_STORE__;
}
