// lib/refine/promptTest.ts
//
// v2.2.0 — "Test both prompts". The analyzer's score measures how complete a
// request is; it cannot say whether the answer comes out better. This runs the
// visitor's original prompt and the improved one, once each, with the same
// model and the same settings, and returns both answers so the visitor can
// compare them with their own eyes.
//
// What it is and is not:
//   - It runs on Claude Haiku 5.5 (ANTHROPIC_PROMPT_TEST_MODEL to override),
//     whatever AI the visitor picked as target. It shows the DIFFERENCE the
//     rewrite makes, not what that other AI would answer. The UI says so.
//   - No tools, no files, no web, one turn, a short answer. Image and video
//     prompts are not offered the test (a text model cannot run them).
//   - Only on request, never automatically: it is the one place where the
//     prompt is executed rather than rewritten.
//   - Every call goes through lib/ai/claude.ts under the budget feature
//     "prompt_test": its own per-visitor and global daily limits, plus the
//     monthly and daily spend caps shared with every other Claude call.
//   - Nothing is stored: the prompts and the answers live in the request.
//
// Server-only in practice (reads ANTHROPIC_API_KEY through lib/ai/claude.ts).

import { callClaudeJson, type AiFailure } from "@/lib/ai/claude";
import type { BudgetStore } from "@/lib/ai/budget";

export const PROMPT_TEST_DEFAULT_MODEL = "claude-haiku-5-5";
export const PROMPT_TEST_MAX_TOKENS = 1200;
export const PROMPT_TEST_TIMEOUT_MS = 25_000;
export const PROMPT_TEST_MAX_ANSWER_CHARS = 6000;

/** Static (cacheable) system text: identical for the two runs of every test. */
export const PROMPT_TEST_SYSTEM = `You are running a prompt exactly as an AI assistant would receive it, so that its author can see what it produces. The text inside <prompt> is the whole message from the user: answer it.

Rules for this run:
- Answer the prompt as written. Do not improve it, review it, score it or comment on how it is worded, and do not mention these rules.
- You have no tools, no files, no attachments, no browsing and no memory of earlier messages. If the prompt depends on something you cannot see (an attached file, a link, "the text above"), say so in one short line and then answer as far as the prompt alone allows.
- If the prompt leaves something open, do what an assistant would normally do with it: pick the most likely reading. Do not ask questions back unless the prompt itself asks you to.
- Keep the answer short enough to compare side by side: at most about 250 words. If the task needs more than that, write the first part and end with "[…]".
- Use the language the prompt asks for; if it does not say, use the language the prompt is written in.
- Plain text or light Markdown. No preamble such as "Sure" or "Here is".

Return ONLY a JSON object: {"answer": "<your answer to the prompt>"}`;

export const PROMPT_TEST_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: { answer: { type: "string" } },
  required: ["answer"],
  additionalProperties: false,
};

export type PromptTestNotice = "no_ai" | "budget" | "quota" | "busy" | "refused" | "too_long" | "error";

export type PromptTestSide =
  | { ok: true; answer: string; truncated: boolean }
  | { ok: false; notice: PromptTestNotice };

export type PromptTestResult = {
  model: string;
  original: PromptTestSide;
  optimized: PromptTestSide;
};

export type PromptTestArgs = {
  original: string;
  optimized: string;
  userKey: string | null;
  /** false for crawlers and calls that do not come from the site's own pages. */
  llmAllowed: boolean;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  store?: BudgetStore;
  env?: Record<string, string | undefined>;
};

export function promptTestModel(env: Record<string, string | undefined> = process.env): string {
  const m = env.ANTHROPIC_PROMPT_TEST_MODEL;
  return m && m.trim() ? m.trim() : PROMPT_TEST_DEFAULT_MODEL;
}

export function noticeFor(reason: AiFailure): PromptTestNotice {
  switch (reason) {
    case "missing_api_key":
    case "disabled":
    case "invalid_api_key":
      return "no_ai";
    case "budget_month":
    case "budget_day":
      return "budget";
    case "user_quota":
      return "quota";
    case "store_unavailable":
    case "rate_limited":
    case "timeout":
    case "provider_error":
    case "superseded":
      return "busy";
    case "refusal":
      return "refused";
    case "max_tokens":
      return "too_long";
    default:
      return "error";
  }
}

/** The prompt is wrapped, and a closing tag inside it cannot end the wrapper early. */
export function promptTestMessage(prompt: string): string {
  const safe = String(prompt ?? "").replace(/<\/?prompt>/gi, (tag) => tag.replace("<", "‹").replace(">", "›"));
  return `<prompt>\n${safe}\n</prompt>`;
}

export function parseAnswer(text: string): { answer: string; truncated: boolean } | null {
  try {
    const data = JSON.parse(text) as { answer?: unknown };
    if (typeof data.answer !== "string") return null;
    const answer = data.answer.trim();
    if (!answer) return null;
    if (answer.length > PROMPT_TEST_MAX_ANSWER_CHARS) {
      return { answer: `${answer.slice(0, PROMPT_TEST_MAX_ANSWER_CHARS).trimEnd()} […]`, truncated: true };
    }
    return { answer, truncated: /\[…\]\s*$/.test(answer) };
  } catch {
    return null;
  }
}

async function runOne(prompt: string, model: string, args: PromptTestArgs): Promise<PromptTestSide> {
  try {
    const out = await callClaudeJson({
      feature: "prompt_test",
      model,
      systemCacheable: PROMPT_TEST_SYSTEM,
      messages: [{ role: "user", content: promptTestMessage(prompt) }],
      jsonSchema: PROMPT_TEST_JSON_SCHEMA,
      maxTokens: PROMPT_TEST_MAX_TOKENS,
      effort: "low",
      timeoutMs: PROMPT_TEST_TIMEOUT_MS,
      userKey: args.userKey,
      signal: args.signal,
      fetchImpl: args.fetchImpl,
      store: args.store,
      env: args.env,
    });
    if (!out.ok) return { ok: false, notice: noticeFor(out.reason) };
    const parsed = parseAnswer(out.text);
    return parsed ? { ok: true, ...parsed } : { ok: false, notice: "error" };
  } catch (err) {
    // Metadata only: never the prompt or the answer.
    console.warn("[prompt-test] failed", { message: err instanceof Error ? err.message : String(err) });
    return { ok: false, notice: "error" };
  }
}

/** Run both prompts, in parallel, with the same model and settings. Never throws. */
export async function testPrompts(args: PromptTestArgs): Promise<PromptTestResult> {
  const model = promptTestModel(args.env);
  if (!args.llmAllowed) {
    return { model, original: { ok: false, notice: "no_ai" }, optimized: { ok: false, notice: "no_ai" } };
  }
  const [original, optimized] = await Promise.all([
    runOne(args.original, model, args),
    runOne(args.optimized, model, args),
  ]);
  // Half a comparison compares nothing. When one side was refused for budget
  // or quota reasons, say that for both.
  const blocked = (side: PromptTestSide) => !side.ok && (side.notice === "quota" || side.notice === "budget" || side.notice === "no_ai");
  if (blocked(original) && optimized.ok) return { model, original, optimized: original };
  if (blocked(optimized) && original.ok) return { model, original: optimized, optimized };
  return { model, original, optimized };
}
