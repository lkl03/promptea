// v2.2.0 — tools that already work in the MCP Lab: what a binding may say
// (binding.ts, spec.ts), what the generated project contains for it
// (generate.ts and the runtime sources), how the canvas holds it (lab.ts), and
// the panel's copy in the four languages.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { FU, FU_BLOCKER, FU_FAILURE, FU_SOURCE, FU_STATE, failureText } from "@/components/mcps/lab/fromUrlCopy";
import { LANGS } from "@/lib/domain";
import { BindingSchema, allowedHosts, bindingParams, sameSite, siteHost } from "@/lib/mcps/creator/binding";
import { boundTools, finishPrompt, generateProject } from "@/lib/mcps/creator/generate";
import { EMPTY_DRAFT, applySite, checkDraft, draftSiteHost, mergeSuggestion, toRaw } from "@/lib/mcps/creator/lab";
import { RUNTIME_SOURCES } from "@/lib/mcps/creator/runtime/sources.generated";
import { CreatorSpecSchema, EXAMPLE_SPEC, type CreatorSpec, type CreatorTool } from "@/lib/mcps/creator/spec";
import { BLOCKERS, SOURCE_IDS } from "@/lib/mcps/fromUrl/report";

const READ: CreatorTool = {
  name: "read_page",
  description: "Reads a page.",
  readOnly: true,
  params: [
    { name: "path", type: "string", description: "Path", required: true },
    { name: "offset", type: "integer", description: "", required: false },
    { name: "includeLinks", type: "boolean", description: "", required: false },
  ],
  binding: { type: "read_page" },
};
const LIST: CreatorTool = {
  name: "list_pages",
  description: "Lists pages.",
  readOnly: true,
  params: [
    { name: "filter", type: "string", description: "", required: false },
    { name: "limit", type: "integer", description: "", required: false },
  ],
  binding: { type: "list_pages", sitemap: "https://www.example.com/sitemap.xml" },
};
const POSTS: CreatorTool = {
  name: "latest_posts",
  description: "Latest posts.",
  readOnly: true,
  params: [
    { name: "limit", type: "integer", description: "", required: false },
    { name: "query", type: "string", description: "", required: false },
  ],
  binding: { type: "latest_posts", feed: "https://blog.example.com/feed.xml" },
};
const API_TOOL: CreatorTool = {
  name: "get_item",
  description: 'Gets an item. Quotes " and ` stay text.',
  readOnly: true,
  params: [
    { name: "itemId", type: "string", description: "", required: true },
    { name: "lang", type: "string", description: "", required: false },
  ],
  binding: { type: "api_get", baseUrl: "https://www.example.com/api", path: "/items/{item_id}", params: [{ name: "itemId", in: "path", key: "item_id" }, { name: "lang", in: "query", key: "lang" }] },
};
const SITE = { origin: "https://www.example.com" };
const spec = (tools: CreatorTool[], over: Partial<CreatorSpec> = {}) => ({ name: "example-mcp", description: "Reads example.com.", env: [], site: SITE, tools, ...over });

describe("bindings", () => {
  it("siteHost accepts public-looking http(s) addresses only", () => {
    expect(siteHost("https://www.example.com/a?b=1")).toBe("www.example.com");
    for (const bad of ["http://127.0.0.1/", "http://localhost/", "https://example.com:8443/", "https://u:p@example.com/", "ftp://example.com/", "https://[::1]/", "javascript:alert(1)", "https://exa mple.com/", 'https://example.com/"><script>', "not a url"]) {
      expect(siteHost(bad), bad).toBeNull();
    }
  });

  it("the same site is the host, its www twin or a subdomain; a look-alike is not", () => {
    expect(sameSite("example.com", "www.example.com")).toBe(true);
    expect(sameSite("blog.example.com", "www.example.com")).toBe(true);
    expect(sameSite("www.example.com", "example.com")).toBe(true);
    expect(sameSite("example.com.evil.net", "example.com")).toBe(false);
    expect(sameSite("notexample.com", "example.com")).toBe(false);
    expect(sameSite("evil.net", "example.com")).toBe(false);
  });

  it("an API binding's path and parameters must agree", () => {
    expect(BindingSchema.safeParse(API_TOOL.binding).success).toBe(true);
    expect(BindingSchema.safeParse({ ...API_TOOL.binding, path: "/items/{other}" }).success).toBe(false);
    expect(BindingSchema.safeParse({ ...API_TOOL.binding, path: "/items/../admin/{item_id}" }).success).toBe(true); // dots are plain characters here; the runtime resolves and vets the final address
    expect(BindingSchema.safeParse({ ...API_TOOL.binding, path: "items" }).success).toBe(false);
    expect(BindingSchema.safeParse({ ...API_TOOL.binding, path: "/items/{item_id}?x=1" }).success).toBe(false);
    expect(BindingSchema.safeParse({ ...API_TOOL.binding, baseUrl: "http://10.0.0.1/api" }).success).toBe(false);
    expect(BindingSchema.safeParse({ type: "run_command", command: "rm -rf /" }).success).toBe(false);
  });

  it("each binding fixes its tool's parameters", () => {
    expect(bindingParams({ type: "read_page" })).toEqual([
      { name: "path", type: "string", required: true },
      { name: "offset", type: "integer", required: false },
      { name: "includeLinks", type: "boolean", required: false },
    ]);
    expect(bindingParams(API_TOOL.binding!)).toEqual({ names: ["itemId", "lang"], required: ["itemId"] });
  });
});

describe("the spec", () => {
  it("accepts tools that read the spec's own site", () => {
    expect(CreatorSpecSchema.safeParse(spec([READ, LIST, POSTS, API_TOOL])).success).toBe(true);
  });

  it("a bound tool needs the site, and its addresses must belong to it", () => {
    expect(CreatorSpecSchema.safeParse({ ...spec([READ]), site: undefined }).success).toBe(false);
    const other = { ...LIST, binding: { type: "list_pages" as const, sitemap: "https://evil.example.net/sitemap.xml" } };
    expect(CreatorSpecSchema.safeParse(spec([other])).success).toBe(false);
    const lookalike = { ...LIST, binding: { type: "list_pages" as const, sitemap: "https://www.example.com.evil.net/sitemap.xml" } };
    expect(CreatorSpecSchema.safeParse(spec([lookalike])).success).toBe(false);
    for (const origin of ["https://www.example.com/path", "http://127.0.0.1", "https://www.example.com:8080", "www.example.com"]) {
      expect(CreatorSpecSchema.safeParse(spec([READ], { site: { origin } })).success, origin).toBe(false);
    }
  });

  it("a bound tool keeps its parameters and stays read-only", () => {
    expect(CreatorSpecSchema.safeParse(spec([{ ...READ, readOnly: false }])).success).toBe(false);
    expect(CreatorSpecSchema.safeParse(spec([{ ...READ, params: READ.params.slice(0, 2) }])).success).toBe(false);
    expect(CreatorSpecSchema.safeParse(spec([{ ...READ, params: [{ ...READ.params[0]!, name: "url" }, ...READ.params.slice(1)] }])).success).toBe(false);
    expect(CreatorSpecSchema.safeParse(spec([{ ...API_TOOL, params: [{ ...API_TOOL.params[0]!, required: false }, API_TOOL.params[1]!] }])).success).toBe(false);
    // Names and descriptions are free.
    expect(CreatorSpecSchema.safeParse(spec([{ ...READ, name: "leer_pagina", description: "Lee una página." }])).success).toBe(true);
  });

  it("specs without a site are what they were", () => {
    expect(CreatorSpecSchema.safeParse(EXAMPLE_SPEC).success).toBe(true);
    expect(boundTools(EXAMPLE_SPEC)).toEqual([]);
  });
});

describe("the generated project", () => {
  const parsed = CreatorSpecSchema.parse(spec([READ, LIST, POSTS, API_TOOL, { name: "send_note", description: "Sends a note.", readOnly: false, params: [] }])) as CreatorSpec;
  const files = generateProject(parsed);
  const file = (p: string) => files.find((f) => f.path === p)?.content ?? "";

  it("carries the code that reads the site, with its imports pointing inside the project", () => {
    expect(files.map((f) => f.path)).toEqual(expect.arrayContaining(["src/site.ts", "src/parse.ts", "src/ip.ts", "src/site-config.ts"]));
    expect(file("src/site.ts")).toBe(RUNTIME_SOURCES.site);
    expect(file("src/site.ts")).toContain('from "./ip.js"');
    expect(file("src/site.ts")).toContain('from "./parse.js"');
    for (const p of ["src/site.ts", "src/parse.ts", "src/ip.ts"]) expect(file(p), p).not.toMatch(/from "@\/|server-only/);
  });

  it("locks the server to the site's own hosts", () => {
    const config = file("src/site-config.ts");
    expect(config).toContain('origin: "https://www.example.com"');
    expect(config).toContain('hosts: ["www.example.com", "example.com", "blog.example.com"]');
    expect(config).toContain("example-mcp/0.1.0 (MCP server made with Promptea");
    expect(allowedHosts(SITE, [{ type: "list_pages", sitemap: "https://evil.example.net/s.xml" }])).toEqual(["www.example.com", "example.com"]);
  });

  it("implements the bound tools and leaves the others as stubs", () => {
    const tools = file("src/tools.ts");
    expect(tools).toContain("const site = createSite(SITE);");
    expect(tools).toContain("return fromSite(() => site.readPage(input.path, { offset: input.offset, links: input.includeLinks }));");
    expect(tools).toContain('site.listPages("https://www.example.com/sitemap.xml", { filter: input.filter, limit: input.limit })');
    expect(tools).toContain('site.latestPosts("https://blog.example.com/feed.xml", { limit: input.limit, query: input.query })');
    expect(tools).toContain('site.apiGet("https://www.example.com/api", "/items/{item_id}", { "item_id": input.itemId }, { "lang": input.lang })');
    expect(tools).toContain('return notImplemented("send_note");');
    expect(tools.match(/notImplemented\(/g)).toHaveLength(1);
  });

  it("says in the README and in CLAUDE.md how the site is read", () => {
    const readme = file("README.md");
    expect(readme).toContain("## How it reads the site");
    expect(readme).toContain("obeys it");
    expect(readme).toContain("It does not sign in");
    expect(readme).toContain("`read_page`, `list_pages`, `latest_posts`, `get_item` already work");
    expect(file("CLAUDE.md")).toContain("src/site.ts");
    for (const lang of LANGS) {
      const prompt = finishPrompt(parsed, lang);
      expect(prompt, lang).toContain("send_note");
      expect(prompt, lang).toContain("src/site.ts");
    }
  });

  it("a project with no site-bound tool has none of this", () => {
    const plain = generateProject(EXAMPLE_SPEC);
    expect(plain.some((f) => /site|parse|ip\.ts/.test(f.path))).toBe(false);
    expect(plain.find((f) => f.path === "src/tools.ts")!.content).not.toContain("createSite");
    expect(plain.find((f) => f.path === "README.md")!.content).toContain('Every tool answers "not implemented yet"');
  });
});

describe("the runtime sources", () => {
  it("are the current copy of the files they come from", async () => {
    const mod = (await import(/* @vite-ignore */ "../../scripts/gen-mcp-runtime.mjs")) as { generatedModule(): string };
    const onDisk = readFileSync(path.join(process.cwd(), "lib/mcps/creator/runtime/sources.generated.ts"), "utf8").replace(/\r\n/g, "\n");
    expect(onDisk, "run `npm run gen:mcp-runtime`").toBe(mod.generatedModule());
  });

  it("keep the rules in the code that ships", () => {
    expect(RUNTIME_SOURCES.site).toContain("isPublicAddress");
    expect(RUNTIME_SOURCES.site).toContain("robotsAllows");
    // No request header carries a cookie or a credential.
    expect(RUNTIME_SOURCES.site).not.toMatch(/"?cookie"?\s*:|"?authorization"?\s*:/i);
    expect(RUNTIME_SOURCES.ip).toContain("export function isPublicAddress");
  });
});

describe("the canvas", () => {
  const report = { origin: SITE.origin, name: "example-mcp", description: "Reads example.com.", tools: [READ, LIST] };

  it("adds a site's tools next to hand-made blocks and yields a complete spec", () => {
    const withBlock = mergeSuggestion(EMPTY_DRAFT, { name: "", description: "", env: [], tools: [{ name: "send_note", description: "Sends a note.", readOnly: false, params: [] }] }).draft;
    const applied = applySite(withBlock, report);
    expect(applied).toMatchObject({ added: 2, replaced: 0 });
    expect(applied.draft.tools.map((t) => t.name)).toEqual(["send_note", "read_page", "list_pages"]);
    expect(applied.draft.name).toBe("example-mcp");
    expect(draftSiteHost(applied.draft)).toBe("www.example.com");
    const checked = checkDraft(applied.draft);
    expect(checked.issues).toEqual([]);
    expect(checked.spec?.site).toEqual(SITE);
    expect(checked.spec?.tools[1]?.binding).toEqual({ type: "read_page" });
  });

  it("analysing the same site again adds nothing twice; another site replaces the first one's tools", () => {
    const first = applySite(EMPTY_DRAFT, report).draft;
    const again = applySite(first, { ...report, tools: [READ, LIST, POSTS] });
    expect(again).toMatchObject({ added: 1, replaced: 0 });
    expect(again.draft.tools.map((t) => t.name)).toEqual(["read_page", "list_pages", "latest_posts"]);
    const other = applySite(again.draft, { origin: "https://other.example.org", name: "other-mcp", description: "Other.", tools: [READ] });
    expect(other).toMatchObject({ added: 1, replaced: 3 });
    expect(other.draft.site).toEqual({ origin: "https://other.example.org" });
    // The name the visitor already has is kept.
    expect(other.draft.name).toBe("example-mcp");
  });

  it("without bound tools the draft has no site in its spec", () => {
    const d = applySite(EMPTY_DRAFT, report).draft;
    const stripped = { ...d, tools: d.tools.filter((t) => !t.binding) };
    expect(toRaw(stripped)).not.toHaveProperty("site");
    expect(draftSiteHost(stripped)).toBe("");
  });
});

describe("the panel's copy", () => {
  const groups: Record<string, Record<string, Record<string, string>>> = { FU, FU_SOURCE, FU_STATE, FU_BLOCKER, FU_FAILURE };

  it("has every text in the four languages, with the same placeholders", () => {
    for (const [group, entries] of Object.entries(groups)) {
      for (const [key, text] of Object.entries(entries)) {
        const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
        for (const lang of LANGS) {
          expect(text[lang], `${group}.${key}.${lang}`).toBeTruthy();
          expect(marks(text[lang]!), `${group}.${key}.${lang}`).toBe(marks(text.en!));
        }
        expect(text.zh, `${group}.${key}.zh`).toMatch(/[\u4e00-\u9fff]|^https?:|^Sitemap$/);
      }
    }
  });

  it("covers every blocker, source and failure code", () => {
    for (const b of BLOCKERS) expect(FU_BLOCKER[b]).toBeTruthy();
    for (const s of SOURCE_IDS) expect(FU_SOURCE[s]).toBeTruthy();
    for (const code of ["invalid_url", "blocked_scheme", "blocked_port", "blocked_credentials", "blocked_host", "blocked_address", "dns_failed", "too_many_redirects", "bad_redirect", "timeout", "network", "budget", "rate", "anything-else"]) {
      for (const lang of LANGS) expect(failureText(code, lang).length, code).toBeGreaterThan(5);
    }
    expect(failureText("blocked_address", "en")).toContain("internal or local network");
  });

  it("uses voseo in Spanish and no em dashes anywhere", () => {
    const all = Object.values(groups).flatMap((g) => Object.values(g));
    expect(all.some((t) => /Pegá|Elegí|Probá/.test(t.es!))).toBe(true);
    for (const t of all) for (const lang of LANGS) expect(t[lang]).not.toMatch(/\u2014/);
  });
});
