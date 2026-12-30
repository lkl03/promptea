// v2.2.0 — POST /api/mcps/from-url: the layers in front of the analysis. This
// route makes the server open an address anyone writes, so only this site's
// own pages may call it, crawlers and scripts may not, and it is rate limited
// per client and for everyone together. inspectSite is a spy; what it fetches
// and how is in mcps.fromUrl.test.ts.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const inspectSite = vi.fn();
vi.mock("@/lib/mcps/fromUrl/inspect", () => ({ inspectSite: (...a: unknown[]) => inspectSite(...a) }));

import { MCP_FROM_URL_RATE_LIMIT, POST } from "@/app/api/mcps/from-url/route";
import { EMPTY_ROBOTS } from "@/lib/mcps/creator/runtime/parse";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
let ip = 10;
const nextIp = () => `198.51.100.${++ip % 250}`;

function post(body: unknown, headers: Record<string, string> = {}, ipAddr = nextIp()): NextRequest {
  return new NextRequest("http://localhost/api/mcps/from-url", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost", "user-agent": CHROME, "x-forwarded-for": ipAddr, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const HTML = `<html><head><title>Shop</title></head><body><main><h1>Mate</h1><p>${"Mate is prepared with yerba and hot water. ".repeat(12)}</p></main></body></html>`;
const MATERIAL = {
  requestedUrl: "https://shop.example.org/",
  pageUrl: "https://shop.example.org/",
  origin: "https://shop.example.org",
  robots: EMPTY_ROBOTS,
  page: { url: "https://shop.example.org/", finalUrl: "https://shop.example.org/", status: 200, contentType: "text/html", body: HTML, truncated: false },
  sitemap: null,
  feed: null,
  guide: null,
  openapi: null,
  mcpCard: null,
  requests: 6,
};

beforeEach(() => {
  inspectSite.mockReset();
  inspectSite.mockResolvedValue({ ok: true, material: MATERIAL });
});

describe("POST /api/mcps/from-url", () => {
  it("answers a same-origin browser request with the report, in the page's language", async () => {
    const res = await POST(post({ url: "  https://shop.example.org/  ", lang: "es" }, { "x-ui-lang": "es" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    const body = (await res.json()) as { report: { ok: boolean; name: string; description: string; tools: Array<{ name: string }> } };
    expect(body.report).toMatchObject({ ok: true, name: "shop-example-mcp" });
    expect(body.report.tools.map((t) => t.name)).toEqual(["read_page"]);
    expect(body.report.description).toContain("Solo lectura");
    expect(inspectSite).toHaveBeenCalledWith("https://shop.example.org/");
    // The site's own HTML is not sent back to the browser.
    expect(JSON.stringify(body)).not.toContain("<main>");
  });

  it("reports a refused address as a result, not as a server error", async () => {
    inspectSite.mockResolvedValue({ ok: false, code: "blocked_address" });
    const res = await POST(post({ url: "http://169.254.169.254/latest/meta-data/" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ failure: "blocked_address" });
  });

  it("refuses other origins, requests with no Origin, crawlers and scripts", async () => {
    expect((await POST(post({ url: "https://shop.example.org" }, { origin: "https://evil.example" }))).status).toBe(403);
    const noOrigin = new NextRequest("http://localhost/api/mcps/from-url", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": CHROME, "x-forwarded-for": nextIp() },
      body: JSON.stringify({ url: "https://shop.example.org" }),
    });
    expect((await POST(noOrigin)).status).toBe(403);
    for (const ua of ["curl/8.5.0", "python-requests/2.32", "GPTBot/1.2", "ClaudeBot/1.0", ""]) {
      expect((await POST(post({ url: "https://shop.example.org" }, { "user-agent": ua }))).status, ua).toBe(403);
    }
    expect(inspectSite).not.toHaveBeenCalled();
  });

  it("accepts JSON only, small bodies only, and a url that looks like one", async () => {
    expect((await POST(post({ url: "https://shop.example.org" }, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(post({ url: "https://shop.example.org" }, { "content-length": "999999" }))).status).toBe(413);
    expect((await POST(post("{not json"))).status).toBe(400);
    expect((await POST(post({ url: "x" }))).status).toBe(400);
    expect((await POST(post({ url: "https://shop.example.org/" + "a".repeat(2100) }))).status).toBe(400);
    expect((await POST(post({}))).status).toBe(400);
    expect(inspectSite).not.toHaveBeenCalled();
  });

  it("limits each client", async () => {
    const who = nextIp();
    for (let i = 0; i < MCP_FROM_URL_RATE_LIMIT.limit; i++) expect((await POST(post({ url: "https://shop.example.org" }, {}, who))).status).toBe(200);
    const res = await POST(post({ url: "https://shop.example.org" }, {}, who));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(inspectSite).toHaveBeenCalledTimes(MCP_FROM_URL_RATE_LIMIT.limit);
  });
});
