// v1.9.2 — Agent-Ready: the person's view (live / render / schematic), the render
// carried by the scan, the session peek and the preview route for saved audits.

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const engine = vi.hoisted(() => ({ runAudit: vi.fn() }));
vi.mock("@/lib/agentReady", async () => {
  const real = await vi.importActual<typeof import("@/lib/agentReady")>("@/lib/agentReady");
  return { ...real, runAudit: engine.runAudit };
});
const net = vi.hoisted(() => ({ safeFetch: vi.fn() }));
vi.mock("@/lib/agentReady/net/safeFetch", async () => {
  const real = await vi.importActual<typeof import("@/lib/agentReady/net/safeFetch")>("@/lib/agentReady/net/safeFetch");
  return { ...real, safeFetch: net.safeFetch };
});

import { Timestamp } from "firebase-admin/firestore";

import { GET as previewGet } from "@/app/api/agent-ready/preview/[id]/route";
import { POST as scan } from "@/app/api/agent-ready/scan/route";
import { GET as sessionGet } from "@/app/api/agent-ready/session/[id]/route";
import { CHECK_WEIGHTS } from "@/lib/agentReady/checks";
import { PREVIEW_MAX_CHARS, RENDER_MIN_WORDS, auditViewMode, humanViewMode, renderableHtml } from "@/lib/agentReady/preview";
import { categoryScores, levelOf, totalScore } from "@/lib/agentReady/score";
import { PEEK_FIELDS, createSession, newSessionId, peekOf } from "@/lib/agentReady/session";
import { createMemoryAuditStore, peekFromStored, setAuditStore } from "@/lib/agentReady/store";
import { CHECK_IDS, type Audit, type CheckResult, type ScanEvent, type Snapshot } from "@/lib/agentReady/types";

function makeAudit(view: { frameable: boolean; words: number }, origin = "https://shop.example.com"): Audit {
  const checks: CheckResult[] = CHECK_IDS.map((id) => ({ id, category: id.split(".")[0] as CheckResult["category"], status: "pass", weight: CHECK_WEIGHTS[id], points: CHECK_WEIGHTS[id], code: "x", evidence: {} }));
  const score = totalScore(checks);
  return {
    schema: 1, requestedUrl: `${origin}/`, pageUrl: `${origin}/`, origin, scannedAt: "2026-12-02T12:00:00.000Z", stack: "next-app", score, level: levelOf(score),
    categories: categoryScores(checks), checks,
    agentView: { title: "T", description: "d", lang: "en", words: view.words, htmlBytes: 4000, textBytes: 1600, htmlTokens: 1000, textTokens: 400, markdownTokens: null, headings: [], jsonLdTypes: [], links: 3, text: "SECRET PAGE TEXT", markdown: null },
    humanView: { frameable: view.frameable, scripts: 2, images: 1, imagesWithAlt: 1, forms: 0, landmarks: ["main"], textRatio: 0.4 },
    requests: 11, durationMs: 900,
  };
}

const PAGE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Shop</title><script>window.track()</script><link rel="stylesheet" href="/app.css"></head><body><main><h1>Hello</h1></main><script src="/app.js"></script></body></html>`;

const store = createMemoryAuditStore();
let ip = 0;
const nextIp = () => `198.51.100.${++ip % 250}`;

beforeEach(() => {
  store.reset();
  setAuditStore(store);
  engine.runAudit.mockReset();
  net.safeFetch.mockReset();
});

describe("which view the person gets", () => {
  it("live when the site allows framing, its HTML when it does not, the outline when that HTML is nearly empty", () => {
    expect(humanViewMode({ frameable: true, words: 0 })).toBe("live");
    expect(humanViewMode({ frameable: false, words: RENDER_MIN_WORDS })).toBe("render");
    expect(humanViewMode({ frameable: false, words: RENDER_MIN_WORDS - 1 })).toBe("schematic");
    expect(auditViewMode(makeAudit({ frameable: false, words: 900 }))).toBe("render");
  });
});

describe("renderableHtml", () => {
  const url = "https://shop.example.com/en";

  it("drops every script, inline or not, and one left open by the byte limit", () => {
    const out = renderableHtml(`${PAGE_HTML}<script>cut mid`, url);
    expect(out).not.toMatch(/<script/i);
    expect(out).not.toContain("window.track");
    expect(out).not.toContain("cut mid");
    expect(out).toContain("<h1>Hello</h1>");
    expect(out).toContain('<link rel="stylesheet" href="/app.css">');
  });

  it("puts a <base> to the page and a no-referrer policy first in <head>, after the doctype", () => {
    const out = renderableHtml(PAGE_HTML, url);
    expect(out.startsWith("<!doctype html>")).toBe(true);
    expect(out).toContain('<head><base href="https://shop.example.com/en" target="_blank"><meta name="referrer" content="no-referrer"><meta charset="utf-8">');
    const bare = renderableHtml("<!DOCTYPE html><p>x</p>", url);
    expect(bare.startsWith("<!DOCTYPE html><head><base")).toBe(true);
    expect(renderableHtml("<html><body>x</body></html>", url)).toContain("<html><head><base");
    expect(renderableHtml("<p>x</p>", url).startsWith("<head><base")).toBe(true);
  });

  it("escapes the address into the attribute", () => {
    expect(renderableHtml("<head></head>", 'https://x.example/a?b="c"&d=<e>')).toContain('href="https://x.example/a?b=&quot;c&quot;&amp;d=&lt;e&gt;"');
  });

  it("removes the page's own <base>, refresh, CSP and referrer metas, and hints for scripts", () => {
    const html = `<head><base href="https://evil.example/"><meta http-equiv="refresh" content="0;url=https://evil.example"><meta http-equiv="Content-Security-Policy" content="style-src 'self'"><meta name="referrer" content="unsafe-url"><link rel="modulepreload" href="/a.js"><link rel=preload as=script href=/b.js><link rel="preconnect" href="https://cdn.example"><link rel="icon" href="/favicon.ico"><link rel=stylesheet href=/preload.css></head>`;
    const out = renderableHtml(html, url);
    expect(out).not.toContain("evil.example");
    expect(out).not.toMatch(/http-equiv/i);
    expect(out).not.toContain("unsafe-url");
    expect(out).not.toMatch(/modulepreload|as=script|preconnect/);
    expect(out).toContain('<link rel="icon" href="/favicon.ico">');
    // An unquoted rel is read as the rel, not as text that happens to say "preload" later on.
    expect(out).toContain("<link rel=stylesheet href=/preload.css>");
  });

  it("switches on stylesheets loaded the 'media=print, then onload' way", () => {
    const out = renderableHtml(`<head><link rel="stylesheet" href="/x.css" media="print" onload="this.media='all'"><link rel="stylesheet" href="/p.css" media="print"></head>`, url);
    expect(out).toContain('href="/x.css" media="all"');
    expect(out).toContain('href="/p.css" media="print"');
  });

  it("is capped", () => {
    expect(renderableHtml(`<head></head>${"x".repeat(PREVIEW_MAX_CHARS * 2)}`, url)).toHaveLength(PREVIEW_MAX_CHARS);
  });
});

function scanRequest(url: string) {
  return new Request("https://www.promptea.me/api/agent-ready/scan", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://www.promptea.me", host: "www.promptea.me", "user-agent": "Mozilla/5.0 Chrome/140", "x-forwarded-for": nextIp() },
    body: JSON.stringify({ url }),
  });
}

function mockScan(audit: Audit) {
  engine.runAudit.mockImplementation(async (_url: string, opts: { onSnapshot?: (s: Snapshot) => void }) => {
    opts.onSnapshot?.({ requestedUrl: audit.requestedUrl, pageUrl: audit.pageUrl, origin: audit.origin, probes: { page: { body: PAGE_HTML } } } as unknown as Snapshot);
    return audit;
  });
}

async function doneEvent(res: Response) {
  const events = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l)) as Array<ScanEvent & { sessionId?: string | null; preview?: string | null }>;
  return events.at(-1)!;
}

describe("the scan carries the render", () => {
  it("for a site that cannot be framed: the page's HTML, ready to draw, and never stored", async () => {
    mockScan(makeAudit({ frameable: false, words: 400 }));
    const done = await doneEvent(await scan(scanRequest("shop.example.com")));
    expect(done.type).toBe("done");
    expect(done.preview).toContain('<base href="https://shop.example.com/"');
    expect(done.preview).toContain("<h1>Hello</h1>");
    expect(done.preview).not.toMatch(/<script/i);
    const saved = await store.get(done.sessionId!);
    expect(JSON.stringify(saved)).not.toContain("<h1>Hello</h1>");
  });

  it("not for a site that is framed live, nor for an app shell", async () => {
    mockScan(makeAudit({ frameable: true, words: 400 }));
    expect((await doneEvent(await scan(scanRequest("live.example.com")))).preview).toBeNull();
    mockScan(makeAudit({ frameable: false, words: 3 }));
    expect((await doneEvent(await scan(scanRequest("shell.example.com")))).preview).toBeNull();
  });
});

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

describe("session peek", () => {
  it("GET ?view=peek answers the few fields that change, and none of the page's text", async () => {
    const s = createSession(makeAudit({ frameable: false, words: 400 }));
    s.plan = ["bots.signals"];
    s.progress = { "bots.signals": { done: true, at: "2026-12-02T12:05:00.000Z" } };
    await store.save(s);
    const req = (q: string) => new Request(`https://www.promptea.me/api/agent-ready/session/${s.id}${q}`, { headers: { "x-forwarded-for": nextIp() } });
    const res = await sessionGet(req("?view=peek"), ctx(s.id));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual(peekOf(s));
    expect(JSON.stringify(body)).not.toContain("SECRET PAGE TEXT");
    expect(Object.keys(body.audit).sort()).toEqual(["frameable", "pageUrl", "scannedAt", "words"]);
    expect((await sessionGet(req("?view=peek"), ctx(newSessionId()))).status).toBe(404);
    // Without the parameter it is still the whole session.
    expect((await (await sessionGet(req(""), ctx(s.id))).json()).audit.agentView.text).toBe("SECRET PAGE TEXT");
  });

  it("reads back from the masked Firestore fields, drops what is not a check id, and refuses an expired session", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    const data = {
      id: "abc",
      updatedAt: "2026-12-02T11:00:00.000Z",
      expiresAt: Timestamp.fromDate(new Date("2026-12-16T12:00:00Z")),
      plan: ["bots.signals", "nope", 5],
      progress: { "bots.signals": { done: true, at: "x" }, "__proto__x": { done: true } },
      audit: { scannedAt: "s", pageUrl: "https://a.example/", humanView: { frameable: false }, agentView: { words: 120 } },
    };
    expect(peekFromStored(data, now)).toEqual({
      id: "abc",
      updatedAt: "2026-12-02T11:00:00.000Z",
      plan: ["bots.signals"],
      progress: { "bots.signals": { done: true, at: "x" } },
      audit: { scannedAt: "s", pageUrl: "https://a.example/", frameable: false, words: 120 },
    });
    expect(peekFromStored({ ...data, expiresAt: undefined, expiresAtIso: "2026-12-01T00:00:00.000Z" }, now)).toBeNull();
    expect(peekFromStored({ updatedAt: "x" }, now)).toBeNull();
  });

  it("masks only what the peek needs (no checks, no page text)", () => {
    expect(PEEK_FIELDS.some((f) => /checks|agentView\.text|markdown|reports/.test(f))).toBe(false);
  });
});

describe("GET /api/agent-ready/preview/[id]", () => {
  const req = (headers: Record<string, string> = {}, clientIp = nextIp()) =>
    new Request("https://www.promptea.me/api/agent-ready/preview/x", { headers: { "sec-fetch-site": "same-origin", "x-forwarded-for": clientIp, ...headers } });
  const page = (body = PAGE_HTML, status = 200, contentType = "text/html; charset=utf-8") => ({
    requestedUrl: "https://shop.example.com/", url: "https://shop.example.com/", status, headers: { "content-type": contentType }, body, bytes: body.length, truncated: false, redirects: [],
  });

  it("refuses other sites, crawlers and scripts without Sec-Fetch-Site, and ids that are not sessions", async () => {
    const s = createSession(makeAudit({ frameable: false, words: 400 }));
    await store.save(s);
    expect((await previewGet(req({ "sec-fetch-site": "cross-site" }), ctx(s.id))).status).toBe(403);
    const none = req();
    none.headers.delete("sec-fetch-site");
    expect((await previewGet(none, ctx(s.id))).status).toBe(403);
    expect((await previewGet(req(), ctx("../etc"))).status).toBe(404);
    expect((await previewGet(req(), ctx(newSessionId()))).status).toBe(404);
    expect(net.safeFetch).not.toHaveBeenCalled();
  });

  it("has nothing to draw for a site framed live or an app shell", async () => {
    for (const view of [{ frameable: true, words: 400 }, { frameable: false, words: 2 }]) {
      const s = createSession(makeAudit(view));
      await store.save(s);
      expect((await previewGet(req(), ctx(s.id))).status).toBe(404);
    }
    expect(net.safeFetch).not.toHaveBeenCalled();
  });

  it("fetches the session's own page once, answers it as JSON (never as a page of this origin), and keeps it", async () => {
    const s = createSession(makeAudit({ frameable: false, words: 400 }, "https://kept.example.com"));
    await store.save(s);
    net.safeFetch.mockResolvedValue(page());
    const res = await previewGet(req(), ctx(s.id));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("private, max-age=900");
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
    const { html } = (await res.json()) as { html: string };
    expect(html).toContain('<base href="https://shop.example.com/"');
    expect(html).not.toMatch(/<script/i);
    expect(net.safeFetch).toHaveBeenCalledTimes(1);
    expect(net.safeFetch.mock.calls[0][0]).toBe("https://kept.example.com/");
    expect((await previewGet(req(), ctx(s.id))).status).toBe(200);
    expect(net.safeFetch).toHaveBeenCalledTimes(1);
  });

  it("answers 502 when the site errs or does not send HTML, and keeps nothing", async () => {
    const s = createSession(makeAudit({ frameable: false, words: 400 }, "https://flaky.example.com"));
    await store.save(s);
    net.safeFetch.mockResolvedValueOnce(page("down", 503));
    expect((await previewGet(req(), ctx(s.id))).status).toBe(502);
    net.safeFetch.mockResolvedValueOnce(page('{"a":1}', 200, "application/json"));
    expect((await previewGet(req(), ctx(s.id))).status).toBe(502);
    net.safeFetch.mockRejectedValueOnce(new Error("timeout"));
    expect((await previewGet(req(), ctx(s.id))).status).toBe(502);
    expect(net.safeFetch).toHaveBeenCalledTimes(3);
  });

  it("caps one client, and one audited host across clients", async () => {
    net.safeFetch.mockImplementation(async () => {
      throw new Error("down");
    });
    const one: number[] = [];
    for (let i = 0; i < 13; i++) {
      // A different site each time, so only the client's own limit is in play.
      const s = createSession(makeAudit({ frameable: false, words: 400 }, `https://capped${i}.example.com`));
      await store.save(s);
      one.push((await previewGet(req({}, "203.0.113.77"), ctx(s.id))).status);
    }
    expect(one.slice(0, 12).every((c) => c !== 429)).toBe(true);
    expect(one[12]).toBe(429);
    const host: number[] = [];
    const h = createSession(makeAudit({ frameable: false, words: 400 }, "https://victim.example.com"));
    await store.save(h);
    for (let i = 0; i < 11; i++) host.push((await previewGet(req(), ctx(h.id))).status);
    expect(host.slice(0, 10).every((c) => c === 502)).toBe(true);
    expect(host[10]).toBe(429);
  });
});
