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

  test("people and agents reach it from a floating pill on every page and from the footer", () => {
    // v2.0.0 (third pass): the pill left the home page; it floats in the bottom-left corner
    // of every page (the newsletter pill has the other corner), as a server-rendered link.
    const layout = read("app", "[lang]", "layout.tsx");
    const pill = read("components", "agents", "AgentsPill.tsx");
    expect(layout.match(/<AgentsPill /g)).toHaveLength(1);
    expect(pill).toMatch(/const href = `\/\$\{lang\}\/agents`;/);
    expect(pill).toMatch(/<Link href=\{href\} className="agents-pill-open" data-agent-entry=""/);
    expect(read("app", "[lang]", "page.tsx")).not.toMatch(/home-agents/);
    expect(read("components", "Footer.tsx")).toMatch(/\/agents`, label: dict\.agents/);
    for (const lang of LOCALES) {
      const d = JSON.parse(read("app", "[lang]", "dictionaries", `${lang}.json`));
      for (const k of ["agentsAsk", "agentsGo", "agentsHide"]) expect(d.hub[k], `${lang}.hub.${k}`).toBeTruthy();
      expect(d.footer.agents, lang).toBeTruthy();
    }
  });
});

describe("the sidebar is the navigation, not a preview", () => {
  test("no flag, no alias and no prototype folder are left", () => {
    const layout = read("app", "[lang]", "layout.tsx");
    expect(layout).not.toMatch(/NEXT_PUBLIC_NAV_PREVIEW|nav-preview/);
    expect(read("next.config.ts")).not.toMatch(/NAV_PREVIEW|resolveAlias/);
    expect(existsSync(join(root, "components", "nav-preview"))).toBe(false);
    expect(read("app", "globals.css")).toMatch(/@import "\.\/styles\/sidenav\.css";/);
  });
});

describe("the mint accent", () => {
  const css = (name: string) => read("app", "styles", name);

  test("mint is the focus ring and a token of its own", () => {
    const tokens = css("tokens.css");
    expect(tokens).toMatch(/--mint: #a6f3c0;/);
    expect(tokens).toMatch(/--ring: var\(--mint\);/);
  });

  test("accent.css is imported last, so it sits over every section", () => {
    const imports = [...read("app", "globals.css").matchAll(/^@import "([^"]+)";/gm)].map((m) => m[1]);
    expect(imports[imports.length - 1]).toBe("./styles/accent.css");
  });

  test("hovering a dot of the home hub colours its icon, and only the icon", () => {
    expect(css("accent.css")).toMatch(/\.hub-dot:hover \.hub-icon,[^{]*\{\s*color: var\(--mint\);/);
  });

  test("the mascot is always mint and turns through other tones on hover", () => {
    const brand = css("brand.css");
    expect(brand).not.toMatch(/grayscale/);
    for (const n of [1, 2, 3, 4]) expect(brand).toContain(`.mascot[data-tone="${n}"]`);
    expect(read("components", "brand", "LogoMotion.tsx")).toMatch(/const TONES = 4;/);
    // ...and each letter of the wordmark has a colour of its own under the pointer.
    expect(brand).toMatch(/\.wm-g:hover \.wm-l \{\s*fill: var\(--wm-c\);/);
    expect(read("components", "brand", "Wordmark.tsx")).toMatch(/<rect className="wm-hit"/);
  });
});
