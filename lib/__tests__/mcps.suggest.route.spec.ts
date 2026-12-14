// v2.1.0 — POST /api/mcps/suggest, the MCP creator's only server call: the
// cheap layers in front of Claude (content type, size, same origin, rate
// limit, validation) and who may reach Claude at all. suggestTools is
// replaced by a spy; its own behaviour is in mcps.creator.test.ts.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const suggestTools = vi.fn();
vi.mock("@/lib/mcps/creator/suggest", () => ({ suggestTools: (...a: unknown[]) => suggestTools(...a) }));

import { MCP_SUGGEST_RATE_LIMIT, POST } from "@/app/api/mcps/suggest/route";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
let ip = 20;
const nextIp = () => `203.0.113.${++ip % 250}`;
const IDEA = { idea: "Read and create issues in my GitHub repositories", lang: "es" };

function post(body: unknown, headers: Record<string, string> = {}, ipAddr = nextIp()): NextRequest {
  return new NextRequest("http://localhost/api/mcps/suggest", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost", "user-agent": CHROME, "x-forwarded-for": ipAddr, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  suggestTools.mockReset();
  suggestTools.mockResolvedValue({ source: "ai", model: "claude-haiku-5-5", name: "github-mcp", description: "d", tools: [], env: [] });
});

describe("POST /api/mcps/suggest", () => {
  it("passes a same-origin browser request to suggestTools, with the language and a client key", async () => {
    const res = await POST(post(IDEA));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(await res.json()).toMatchObject({ source: "ai", name: "github-mcp" });
    const args = suggestTools.mock.calls[0]![0] as { idea: string; lang: string; userKey: string; llmAllowed: boolean };
    expect(args).toMatchObject({ idea: IDEA.idea, lang: "es", llmAllowed: true });
    expect(typeof args.userKey).toBe("string");
  });

  it("crawlers and requests without an Origin never reach Claude", async () => {
    await POST(post(IDEA, { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" }));
    expect((suggestTools.mock.calls[0]![0] as { llmAllowed: boolean }).llmAllowed).toBe(false);
    const noOrigin = new NextRequest("http://localhost/api/mcps/suggest", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": CHROME, "x-forwarded-for": nextIp() },
      body: JSON.stringify(IDEA),
    });
    await POST(noOrigin);
    expect((suggestTools.mock.calls[1]![0] as { llmAllowed: boolean }).llmAllowed).toBe(false);
  });

  it("rejects the wrong content type, big bodies, other origins, bad JSON and bad input", async () => {
    expect((await POST(post(IDEA, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(post(IDEA, { "content-length": String(9 * 1024) }))).status).toBe(413);
    expect((await POST(post(IDEA, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(post("{nope"))).status).toBe(400);
    expect((await POST(post({ idea: "short" }))).status).toBe(400);
    expect((await POST(post({ idea: "x".repeat(1201) }))).status).toBe(400);
    expect((await POST(post({ idea: IDEA.idea, lang: "fr" }))).status).toBe(400);
    expect(suggestTools).not.toHaveBeenCalled();
  });

  it(`allows ${MCP_SUGGEST_RATE_LIMIT.limit} a minute per client, then 429 with Retry-After`, async () => {
    const same = "198.18.0.7";
    for (let i = 0; i < MCP_SUGGEST_RATE_LIMIT.limit; i++) expect((await POST(post(IDEA, {}, same))).status).toBe(200);
    const limited = await POST(post(IDEA, {}, same));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(suggestTools).toHaveBeenCalledTimes(MCP_SUGGEST_RATE_LIMIT.limit);
    expect((await POST(post(IDEA))).status).toBe(200);
  });
});
