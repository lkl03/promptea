// v2.0.0 — /{lang}/agents, the entry page for AI agents, and the nav preview flag.
// The page only helps if a program can find it: these pin every place that
// announces it (registry, markdown twin, negotiation, llms.txt, JSON-LD, the
// Link header, the home and the footer) and that what it links really exists.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { MCP_TOOLS } from "@/lib/agentReady/discovery";
import { agentsDoc } from "@/lib/seo/content/agentsPage";
import { softwareApplicationNode } from "@/lib/seo/jsonld";
import { buildLlmsTxt } from "@/lib/seo/llms";
import { NEGOTIATED_SINGLES } from "@/lib/seo/negotiate";
import { staticSeoUrls } from "@/lib/seo/registry";
import { absUrl, LOCALES } from "@/lib/seo/site";

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");

describe("the page for AI agents", () => {
  test("is in the registry, with a markdown twin, in the four languages", () => {
    for (const lang of LOCALES) {
      const u = staticSeoUrls(lang).find((x) => x.path === `/${lang}/agents`);
      expect(u, lang).toBeTruthy();
      expect(u!.markdown).toBe(true);
    }
    // mdResolve is server-only: read it instead of importing it.
    const md = read("lib", "seo", "mdResolve.ts");
    expect(md).toContain(`["agents"],`);
    expect(md).toContain(`if (kind === "agents") return { htmlPath, body: docMarkdown(agentsDoc(lang), lang, url) };`);
    expect(NEGOTIATED_SINGLES).toContain("agents");
  });

  test("every local file or route it links exists, and it names the real MCP tools", () => {
    const hrefs = agentsDoc("en").sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "links" ? b.items.map((i) => i.href) : [])));
    const routes: Record<string, string[]> = {
      "/llms.txt": ["app", "llms.txt"],
      "/en/llms.txt": ["app", "[lang]", "llms.txt"],
      "/en/llms-full.txt": ["app", "[lang]", "llms-full.txt"],
      "/api/openapi.json": ["app", "api", "openapi.json"],
      "/api/benchmarks": ["app", "api", "benchmarks"],
      "/.well-known/api-catalog": ["app", ".well-known", "api-catalog"],
      "/api/mcp/server-card": ["app", "api", "mcp", "server-card"],
      "/.well-known/mcp/server-card.json": ["app", ".well-known", "mcp", "server-card.json"],
      "/.well-known/agent-skills/index.json": ["app", ".well-known", "agent-skills", "index.json"],
      "/.well-known/ai-catalog.json": ["app", ".well-known", "ai-catalog.json"],
      "/.well-known/ard.json": ["app", ".well-known", "ard.json"],
    };
    for (const [href, dir] of Object.entries(routes)) {
      expect(hrefs, href).toContain(href);
      expect(existsSync(join(root, ...dir)), dir.join("/")).toBe(true);
    }
    const text = JSON.stringify(agentsDoc("es"));
    for (const tool of MCP_TOOLS) expect(text).toContain(tool.name);
    expect(text).toContain("analyze_prompt");
    // The WebMCP tool it describes is the one the home form declares.
    expect(read("components", "home", "HomePromptBox.tsx")).toMatch(/name: "analyze_prompt"/);
  });

  test("is announced where agents look: llms.txt, JSON-LD and the Link header", () => {
    for (const lang of LOCALES) {
      const txt = buildLlmsTxt({ lang, articles: [], editions: [], benchmarks: null } as unknown as Parameters<typeof buildLlmsTxt>[0]);
      expect(txt, lang).toContain(`(${absUrl(`/${lang}/agents`)})`);
      expect(txt, lang).toContain(`(${absUrl(`/${lang}/agents.md`)})`);
      const sw = softwareApplicationNode(lang, "x") as { softwareHelp?: { url?: string } };
      expect(sw.softwareHelp?.url).toBe(absUrl(`/${lang}/agents`));
    }
    expect(read("proxy.ts")).toMatch(/\/agents>; rel="service-doc"/);
  });

  test("people and agents reach it from the home and from the footer", () => {
    const home = read("app", "[lang]", "page.tsx");
    expect(home).toMatch(/href=\{`\/\$\{l\}\/agents`\} className="home-agents-pill"/);
    expect(read("components", "Footer.tsx")).toMatch(/\/agents`, label: dict\.agents/);
    for (const lang of LOCALES) {
      const d = JSON.parse(read("app", "[lang]", "dictionaries", `${lang}.json`));
      expect(d.hub.agentsAsk, lang).toBeTruthy();
      expect(d.hub.agentsGo, lang).toBeTruthy();
      expect(d.footer.agents, lang).toBeTruthy();
    }
  });
});

describe("the sidebar prototype stays out of production", () => {
  test("the layout only loads it in development or behind NEXT_PUBLIC_NAV_PREVIEW", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    expect(layout).toMatch(/process\.env\.NODE_ENV === "development" \|\| process\.env\.NEXT_PUBLIC_NAV_PREVIEW === "1"/);
    expect(layout).toMatch(/await import\("@\/components\/nav-preview\/SideNav"\)/);
    expect(layout).not.toMatch(/^import .*nav-preview/m);
    // …and the bundler swaps the module for an empty component in any other build.
    const config = read("next.config.ts");
    expect(config).toContain('const NAV_PREVIEW = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_NAV_PREVIEW === "1";');
    expect(config).toContain('NAV_PREVIEW ? {} : { resolveAlias: { "@/components/nav-preview/SideNav": "./components/nav-preview/SideNavOff.tsx" } }');
    expect(read("components", "nav-preview", "SideNavOff.tsx")).toMatch(/return null/);
  });
});
