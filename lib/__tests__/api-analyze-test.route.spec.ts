// v2.2.0 — POST /api/analyze/test: the cheap layers in front of "test both
// prompts" (content type, size, same origin, rate limit, validation) and who
// may reach Claude. testPrompts is a spy; its behaviour is in
// refine.promptTest.test.ts.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const testPrompts = vi.fn();
vi.mock("@/lib/refine/promptTest", () => ({ testPrompts: (...a: unknown[]) => testPrompts(...a) }));

import { POST, PROMPT_TEST_RATE_LIMIT } from "@/app/api/analyze/test/route";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
let ip = 40;
const nextIp = () => `203.0.113.${++ip % 250}`;
const BODY = { original: "write a post", optimized: "Write a 120-word LinkedIn post for CTOs.", lang: "es" };

function post(body: unknown, headers: Record<string, string> = {}, ipAddr = nextIp()): NextRequest {
  return new NextRequest("http://localhost/api/analyze/test", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost", "user-agent": CHROME, "x-forwarded-for": ipAddr, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  testPrompts.mockReset();
  testPrompts.mockResolvedValue({
    model: "claude-haiku-5-5",
    original: { ok: true, answer: "A", truncated: false },
    optimized: { ok: true, answer: "B", truncated: false },
  });
});

describe("POST /api/analyze/test", () => {
  it("passes a same-origin browser request on, trimmed, with a client key", async () => {
    const res = await POST(post({ ...BODY, original: "  write a post  " }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(await res.json()).toMatchObject({ model: "claude-haiku-5-5", original: { answer: "A" }, optimized: { answer: "B" } });
    const args = testPrompts.mock.calls[0]![0] as { original: string; optimized: string; userKey: string; llmAllowed: boolean };
    expect(args).toMatchObject({ original: "write a post", optimized: BODY.optimized, llmAllowed: true });
    expect(typeof args.userKey).toBe("string");
    expect(args.userKey.length).toBeGreaterThan(10);
  });

  it("refuses other origins and requests with no Origin at all", async () => {
    expect((await POST(post(BODY, { origin: "https://evil.example" }))).status).toBe(403);
    const noOrigin = new NextRequest("http://localhost/api/analyze/test", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": CHROME, "x-forwarded-for": nextIp() },
      body: JSON.stringify(BODY),
    });
    expect((await POST(noOrigin)).status).toBe(403);
    expect(testPrompts).not.toHaveBeenCalled();
  });

  it("a crawler never reaches Claude", async () => {
    await POST(post(BODY, { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" }));
    expect((testPrompts.mock.calls[0]![0] as { llmAllowed: boolean }).llmAllowed).toBe(false);
  });

  it("rejects the wrong content type, big bodies, bad JSON, bad input and identical prompts", async () => {
    expect((await POST(post(BODY, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(post(BODY, { "content-length": String(49 * 1024) }))).status).toBe(413);
    expect((await POST(post("{nope"))).status).toBe(400);
    expect((await POST(post({ original: "a" }))).status).toBe(400);
    expect((await POST(post({ original: "x".repeat(6001), optimized: "b" }))).status).toBe(400);
    expect((await POST(post({ original: "a", optimized: "b", lang: "fr" }))).status).toBe(400);
    expect((await POST(post({ original: "   ", optimized: "b" }))).status).toBe(400);
    const same = await POST(post({ original: "same text", optimized: " same text " }));
    expect(same.status).toBe(400);
    expect(await same.json()).toEqual({ error: "same_prompt" });
    expect(testPrompts).not.toHaveBeenCalled();
  });

  it(`allows ${PROMPT_TEST_RATE_LIMIT.limit} a minute per client, then 429 with Retry-After`, async () => {
    const same = "198.18.0.9";
    for (let i = 0; i < PROMPT_TEST_RATE_LIMIT.limit; i++) expect((await POST(post(BODY, {}, same))).status).toBe(200);
    const limited = await POST(post(BODY, {}, same));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(testPrompts).toHaveBeenCalledTimes(PROMPT_TEST_RATE_LIMIT.limit);
  });
});
