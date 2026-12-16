// v2.1.1 — mcp.promptea.me (the short address for sharing the MCP section) and the slogan.

import { describe, expect, test } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { SITE_DESCRIPTION, SLOGAN } from "@/lib/brand/slogan";
import { LANGS } from "@/lib/domain";
import { isMcpShareHost, mcpSharePath, mcpShareTarget, mcpShareUrl } from "@/lib/mcps/shareHost";
import en from "@/app/[lang]/dictionaries/en.json";
import es from "@/app/[lang]/dictionaries/es.json";
import pt from "@/app/[lang]/dictionaries/pt.json";
import zh from "@/app/[lang]/dictionaries/zh.json";

describe("share host", () => {
  test("recognises the host, whatever its case or port", () => {
    expect(isMcpShareHost("mcp.promptea.me")).toBe(true);
    expect(isMcpShareHost("MCP.Promptea.me:443")).toBe(true);
    expect(isMcpShareHost("mcps.promptea.me")).toBe(true);
    expect(isMcpShareHost("www.promptea.me")).toBe(false);
    expect(isMcpShareHost("mcp.promptea.me.evil.example")).toBe(false);
    expect(isMcpShareHost(null)).toBe(false);
  });

  test("every path lands inside /{lang}/mcps", () => {
    expect(mcpSharePath("/")).toEqual({ locale: null, rest: "/mcps" });
    expect(mcpSharePath("/playwright")).toEqual({ locale: null, rest: "/mcps/playwright" });
    expect(mcpSharePath("/es")).toEqual({ locale: "es", rest: "/mcps" });
    expect(mcpSharePath("/es/new")).toEqual({ locale: "es", rest: "/mcps/new" });
    expect(mcpSharePath("/zh/mcps/submit/")).toEqual({ locale: "zh", rest: "/mcps/submit" });
    expect(mcpSharePath("/mcps")).toEqual({ locale: null, rest: "/mcps" });
  });

  test("the target is on the configured site, never on a share host", () => {
    const base = { pathname: "/new", search: "?x=1", negotiated: "pt" as const };
    expect(mcpShareTarget({ ...base, siteUrl: "https://www.promptea.me" })).toBe("https://www.promptea.me/pt/mcps/new?x=1");
    expect(mcpShareTarget({ ...base, siteUrl: "https://mcp.promptea.me" })).toBe("https://www.promptea.me/pt/mcps/new?x=1");
    expect(mcpShareTarget({ ...base, siteUrl: "http://localhost:3000" })).toBe("https://www.promptea.me/pt/mcps/new?x=1");
    expect(mcpShareTarget({ ...base, siteUrl: "" })).toBe("https://www.promptea.me/pt/mcps/new?x=1");
  });

  test("the button shares the short address only when it is configured", () => {
    expect(mcpShareUrl("es", { shareUrl: "https://mcp.promptea.me/", siteUrl: "https://www.promptea.me" })).toBe("https://mcp.promptea.me");
    expect(mcpShareUrl("es", { siteUrl: "https://www.promptea.me" })).toBe("https://www.promptea.me/es/mcps");
    expect(mcpShareUrl("en", { shareUrl: "javascript:alert(1)", siteUrl: "https://www.promptea.me/" })).toBe("https://www.promptea.me/en/mcps");
    expect(mcpShareUrl("en", { shareUrl: "http://mcp.promptea.me" })).toBe("https://www.promptea.me/en/mcps");
  });
});

describe("proxy: mcp.promptea.me", () => {
  const run = (path: string, lang = "es") =>
    proxy(new NextRequest(`https://mcp.promptea.me${path}`, { headers: { "accept-language": lang, host: "mcp.promptea.me" } }));

  test("the root goes to the directory in the visitor's language, in one hop", () => {
    const res = run("/", "pt-BR");
    expect(res.status).toBe(307);
    const loc = new URL(res.headers.get("location")!);
    expect(loc.host).not.toBe("mcp.promptea.me");
    expect(loc.pathname).toBe("/pt/mcps");
  });

  test("a slug, the lab and an explicit language keep their meaning", () => {
    expect(new URL(run("/playwright", "en").headers.get("location")!).pathname).toBe("/en/mcps/playwright");
    expect(new URL(run("/new", "en").headers.get("location")!).pathname).toBe("/en/mcps/new");
    expect(new URL(run("/zh/new", "en").headers.get("location")!).pathname).toBe("/zh/mcps/new");
  });

  test("the main host is untouched", () => {
    const res = proxy(new NextRequest("https://www.promptea.me/es/mcps", { headers: { "accept-language": "es", host: "www.promptea.me" } }));
    expect(res.headers.get("location")).toBeNull();
  });
});

describe("slogan", () => {
  const footers = { en, es, pt, zh } as Record<string, { footer: { tagline: string } }>;

  test("the footer says the slogan, in every language", () => {
    for (const lang of LANGS) expect(footers[lang].footer.tagline.replace(/[.。]$/, "")).toBe(SLOGAN[lang]);
  });

  test("the site description starts with the slogan and fits a search result", () => {
    for (const lang of LANGS) {
      expect(SITE_DESCRIPTION[lang].startsWith(SLOGAN[lang])).toBe(true);
      expect(SITE_DESCRIPTION[lang].length).toBeLessThanOrEqual(160);
    }
  });
});
