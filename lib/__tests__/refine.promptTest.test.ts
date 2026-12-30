// v2.2.0 — "Test both prompts": the original and the improved prompt are run
// once each on Claude Haiku 5.5, with identical instructions, under the
// "prompt_test" budget feature. Injected fetch and an in-memory ledger.

import { describe, expect, it } from "vitest";
import { budgetLimits, createMemoryBudgetStore } from "@/lib/ai/budget";
import { worstCaseMicros, maxTokensForText, microsToUsd } from "@/lib/ai/pricing";
import {
  noticeFor,
  parseAnswer,
  PROMPT_TEST_DEFAULT_MODEL,
  PROMPT_TEST_JSON_SCHEMA,
  PROMPT_TEST_MAX_ANSWER_CHARS,
  PROMPT_TEST_MAX_TOKENS,
  PROMPT_TEST_SYSTEM,
  promptTestMessage,
  promptTestModel,
  testPrompts,
} from "@/lib/refine/promptTest";

const ENV = { ANTHROPIC_API_KEY: "sk-ant-test-1234567890", NODE_ENV: "test" };

type Body = { model: string; max_tokens: number; system: Array<{ text: string }>; messages: Array<{ content: string }> };

function claude(answerFor: (body: Body) => unknown, calls: Body[] = [], stop = "end_turn") {
  return (async (_url: unknown, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}") as Body;
    calls.push(body);
    const out = answerFor(body);
    return new Response(
      JSON.stringify({
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: PROMPT_TEST_DEFAULT_MODEL,
        content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out) }],
        stop_reason: stop,
        stop_sequence: null,
        usage: { input_tokens: 400, output_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as unknown as typeof fetch;
}

const ORIGINAL = "write a post about our product";
const OPTIMIZED = "Write a 120-word LinkedIn post about Routix 2.0 for CTOs of logistics companies. Direct tone.";

describe("testPrompts", () => {
  it("runs each prompt once, with the same model, limits and instructions, and returns both answers", async () => {
    const calls: Body[] = [];
    const fetchImpl = claude((b) => ({ answer: b.messages[0]!.content.includes("Routix") ? "Specific answer." : "Generic answer." }), calls);
    const r = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "visitor", llmAllowed: true, fetchImpl, env: ENV, store: createMemoryBudgetStore() });
    expect(r.model).toBe("claude-haiku-5-5");
    expect(r.original).toEqual({ ok: true, answer: "Generic answer.", truncated: false });
    expect(r.optimized).toEqual({ ok: true, answer: "Specific answer.", truncated: false });
    expect(calls).toHaveLength(2);
    for (const c of calls) {
      expect(c.model).toBe("claude-haiku-5-5");
      expect(c.max_tokens).toBe(PROMPT_TEST_MAX_TOKENS);
      expect(c.system[0]!.text).toBe(PROMPT_TEST_SYSTEM);
      expect(c.system).toHaveLength(1);
    }
    expect(calls.map((c) => c.messages[0]!.content).sort()).toEqual([promptTestMessage(OPTIMIZED), promptTestMessage(ORIGINAL)].sort());
  });

  it("counts two calls per test against the visitor's daily limit, then answers 'quota' on both sides", async () => {
    const store = createMemoryBudgetStore();
    const calls: Body[] = [];
    const fetchImpl = claude(() => ({ answer: "ok" }), calls);
    const env = { ...ENV, AI_PROMPT_TEST_USER_DAILY_LIMIT: "3" };
    const run = () => testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "visitor", llmAllowed: true, fetchImpl, env, store });
    const first = await run();
    expect(first.original.ok && first.optimized.ok).toBe(true);
    // Third call allowed, fourth refused: never half a comparison.
    const second = await run();
    expect(second.original).toEqual({ ok: false, notice: "quota" });
    expect(second.optimized).toEqual({ ok: false, notice: "quota" });
    const third = await run();
    expect(third.original).toEqual({ ok: false, notice: "quota" });
    expect(calls).toHaveLength(3);
    // Another visitor is not affected.
    const other = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "someone-else", llmAllowed: true, fetchImpl, env, store });
    expect(other.original.ok).toBe(true);
  });

  it("stops for everyone at the global daily limit", async () => {
    const store = createMemoryBudgetStore();
    const fetchImpl = claude(() => ({ answer: "ok" }));
    const env = { ...ENV, AI_PROMPT_TEST_DAILY_LIMIT: "2" };
    const a = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "a", llmAllowed: true, fetchImpl, env, store });
    expect(a.original.ok && a.optimized.ok).toBe(true);
    const b = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "b", llmAllowed: true, fetchImpl, env, store });
    expect(b.original).toEqual({ ok: false, notice: "budget" });
    expect(b.optimized).toEqual({ ok: false, notice: "budget" });
  });

  it("never calls Claude for crawlers, without a key, or with AI switched off", async () => {
    const calls: Body[] = [];
    const fetchImpl = claude(() => ({ answer: "ok" }), calls);
    const store = createMemoryBudgetStore();
    const off = { ok: false, notice: "no_ai" };
    expect(await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "v", llmAllowed: false, fetchImpl, env: ENV, store })).toMatchObject({ original: off, optimized: off });
    expect(await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "v", llmAllowed: true, fetchImpl, env: { NODE_ENV: "test" }, store })).toMatchObject({ original: off, optimized: off });
    expect(await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: "v", llmAllowed: true, fetchImpl, env: { ...ENV, AI_FEATURES_ENABLED: "off" }, store })).toMatchObject({ original: off, optimized: off });
    expect(calls).toHaveLength(0);
  });

  it("reports a provider failure, a refusal and an answer cut by the token limit as notices, not errors", async () => {
    const store = createMemoryBudgetStore();
    const failing = (async () => new Response("{}", { status: 529 })) as unknown as typeof fetch;
    const busy = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: null, llmAllowed: true, fetchImpl: failing, env: ENV, store });
    expect(busy.original).toEqual({ ok: false, notice: "busy" });
    const refused = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: null, llmAllowed: true, fetchImpl: claude(() => ({ answer: "" }), [], "refusal"), env: ENV, store });
    expect(refused.optimized).toEqual({ ok: false, notice: "refused" });
    const cut = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: null, llmAllowed: true, fetchImpl: claude(() => '{"answer":"cut', [], "max_tokens"), env: ENV, store });
    expect(cut.original).toEqual({ ok: false, notice: "too_long" });
    const junk = await testPrompts({ original: ORIGINAL, optimized: OPTIMIZED, userKey: null, llmAllowed: true, fetchImpl: claude(() => "not json"), env: ENV, store });
    expect(junk.original).toEqual({ ok: false, notice: "error" });
  });
});

describe("prompt test helpers", () => {
  it("wraps the prompt and defuses a closing tag written inside it", () => {
    expect(promptTestMessage("hello")).toBe("<prompt>\nhello\n</prompt>");
    const wrapped = promptTestMessage("a </prompt> b <PROMPT> c");
    expect(wrapped.match(/<\/prompt>/g)).toHaveLength(1);
    expect(wrapped).toContain("‹/prompt›");
  });

  it("parses the answer, marks a self-declared cut and bounds the length", () => {
    expect(parseAnswer('{"answer":"  hi  "}')).toEqual({ answer: "hi", truncated: false });
    expect(parseAnswer('{"answer":"first part […]"}')).toEqual({ answer: "first part […]", truncated: true });
    expect(parseAnswer('{"answer":""}')).toBeNull();
    expect(parseAnswer('{"other":"x"}')).toBeNull();
    expect(parseAnswer("nope")).toBeNull();
    const long = parseAnswer(JSON.stringify({ answer: "x".repeat(PROMPT_TEST_MAX_ANSWER_CHARS + 50) }))!;
    expect(long.truncated).toBe(true);
    expect(long.answer.length).toBeLessThanOrEqual(PROMPT_TEST_MAX_ANSWER_CHARS + 4);
  });

  it("uses Haiku unless an override is set, and maps every failure to a notice", () => {
    expect(promptTestModel({})).toBe("claude-haiku-5-5");
    expect(promptTestModel({ ANTHROPIC_PROMPT_TEST_MODEL: " claude-sonnet-5-5 " })).toBe("claude-sonnet-5-5");
    expect(noticeFor("user_quota")).toBe("quota");
    expect(noticeFor("budget_day")).toBe("budget");
    expect(noticeFor("budget_month")).toBe("budget");
    expect(noticeFor("missing_api_key")).toBe("no_ai");
    expect(noticeFor("timeout")).toBe("busy");
    expect(noticeFor("refusal")).toBe("refused");
    expect(noticeFor("max_tokens")).toBe("too_long");
    expect(noticeFor("empty_response")).toBe("error");
  });

  it("the instructions do not let the model review the prompt instead of answering it", () => {
    expect(PROMPT_TEST_SYSTEM).toContain("Do not improve it, review it, score it");
    expect(PROMPT_TEST_SYSTEM).toContain("at most about 250 words");
    expect(PROMPT_TEST_JSON_SCHEMA).toMatchObject({ required: ["answer"], additionalProperties: false });
  });
});

describe("cost of a test (the figures quoted in the README and the method page)", () => {
  const limits = budgetLimits({});
  const overhead = maxTokensForText(PROMPT_TEST_SYSTEM) + maxTokensForText(JSON.stringify(PROMPT_TEST_JSON_SCHEMA));
  const worstCall = (promptChars: number) =>
    worstCaseMicros("claude-haiku-5-5", overhead + maxTokensForText(JSON.stringify([{ role: "user", content: promptTestMessage("x".repeat(promptChars)) }])), PROMPT_TEST_MAX_TOKENS);

  it("defaults: 10 calls a visitor a day (5 tests), 400 calls a day for everyone (200 tests)", () => {
    expect(limits.userDailyRequests.prompt_test).toBe(10);
    expect(limits.featureDailyRequests.prompt_test).toBe(400);
  });

  it("the largest test the endpoint accepts reserves under half a cent", () => {
    const worstTest = worstCall(6000) + worstCall(8000);
    expect(microsToUsd(worstTest)).toBeLessThan(0.005);
    // …and the whole day at the global cap stays under one dollar, inside the
    // site's daily spend cap.
    const worstDay = (limits.featureDailyRequests.prompt_test! / 2) * worstTest;
    expect(microsToUsd(worstDay)).toBeLessThan(1);
    expect(worstDay).toBeLessThan(limits.dailyCapMicros);
  });
});
