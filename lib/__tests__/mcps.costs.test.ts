// v2.1.0 — the MCP Hub's cost rules, as tests, so a later change cannot
// quietly make a public page read Firestore per visit, open a listener, or
// lift a limit. The numbers here are the ones the PR's "Costos" section uses.

import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { budgetLimits } from "@/lib/ai/budget";
import { suggestCallConfig } from "@/lib/mcps/creator/suggest";
import { MAX_LISTED, MAX_PENDING_LISTED, MCP_SUBMIT_LIMITS, RECHECK_BATCH, SUBMISSION_CLIENT_DAILY_CAP, SUBMISSION_DAILY_CAP } from "@/lib/mcps/store";
import { MCP_SUGGEST_RATE_LIMIT } from "@/app/api/mcps/suggest/route";

const ROOT = process.cwd();
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");

function files(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  return readdirSync(abs).flatMap((name) => {
    const rel = path.join(dir, name);
    return statSync(path.join(ROOT, rel)).isDirectory() ? files(rel) : /\.(ts|tsx)$/.test(name) ? [rel] : [];
  });
}

const PUBLIC_CODE = ["components/mcps", "app/[lang]/mcps", "lib/mcps"].flatMap(files);

describe("MCP Hub costs", () => {
  it("never opens a realtime listener or loads the Firestore client SDK", () => {
    expect(PUBLIC_CODE.length).toBeGreaterThan(20);
    for (const file of PUBLIC_CODE) {
      const src = read(file);
      expect(src, file).not.toMatch(/\bonSnapshot\b/);
      expect(src, file).not.toMatch(/from\s+["']firebase\/(firestore|database)/);
    }
  });

  it("listing and detail pages are ISR (1 h) and read only through the data cache", () => {
    for (const page of ["app/[lang]/mcps/page.tsx", "app/[lang]/mcps/[slug]/page.tsx"]) {
      const src = read(page);
      expect(src, page).toMatch(/export const revalidate = 3600;/);
      expect(src, page).toMatch(/from "@\/lib\/mcps\/cached"/);
      expect(src, page).not.toMatch(/@\/lib\/mcps\/server|getAdminFirestore/);
    }
    const cached = read("lib/mcps/cached.ts");
    expect(cached).toMatch(/MCP_REVALIDATE_SECONDS = 60 \* 60;/);
    // v2.1.7: the list is shared by two bundles, the entry is not (cacheBundles.v217.test.ts).
    expect(cached.match(/\bstableCache\(/g)).toHaveLength(1);
    expect(cached.match(/\bunstable_cache\(/g)).toHaveLength(1);
    // A slug that is not listed never reaches Firestore.
    expect(cached).toMatch(/if \(!community\.some\(\(c\) => c\.slug === slug\)\) return null;/);
  });

  it("the creator and the submit page read nothing on the server", () => {
    for (const page of ["app/[lang]/mcps/new/page.tsx", "app/[lang]/mcps/submit/page.tsx"]) {
      expect(read(page), page).not.toMatch(/@\/lib\/mcps\/(cached|server)|getAdminFirestore|export const (revalidate|dynamic)/);
    }
  });

  it("the creator's only server call is the optional AI suggestion; the zip is built in the browser", () => {
    // v2.1.1: the creator is the MCP Lab, in three files.
    const src = ["McpLab.tsx", "LabPreview.tsx", "LabIcons.tsx"].map((f) => read(`components/mcps/lab/${f}`)).join("\n");
    const fetches = src.match(/\bfetch\(/g) ?? [];
    expect(fetches).toHaveLength(1);
    expect(src).toMatch(/fetch\("\/api\/mcps\/suggest"/);
    expect(src).toMatch(/createZip\(/);
    expect(src).toMatch(/URL\.createObjectURL\(/);
  });

  it("the community query is bounded and projected", () => {
    const src = read("lib/mcps/server.ts");
    expect(src).toMatch(/\.select\(\.\.\.CARD_FIELDS\)\s*\.limit\(MAX_LISTED\)/);
    expect(src).toMatch(/\.limit\(Math\.min\(limit, MAX_PENDING_LISTED\)\)/);
    expect(MAX_LISTED).toBeLessThanOrEqual(500);
    expect(MAX_PENDING_LISTED).toBeLessThanOrEqual(50);
    // v2.1.4: the daily re-check reads the same bounded queries and writes one document per entry.
    expect(RECHECK_BATCH).toBeLessThanOrEqual(60);
  });

  it("keeps the write and AI limits", () => {
    expect(read("app/api/mcps/suggest/route.ts")).toMatch(/export const maxDuration = 30;/);
    expect(MCP_SUBMIT_LIMITS).toEqual({ perMinute: 3, per10Minutes: 8 });
    expect(SUBMISSION_CLIENT_DAILY_CAP).toBe(3);
    expect(SUBMISSION_DAILY_CAP).toBe(40);
    expect(MCP_SUGGEST_RATE_LIMIT).toEqual({ limit: 4, windowMs: 60_000 });
    const limits = budgetLimits({});
    expect(limits.userDailyRequests.mcp_tools).toBe(5);
    expect(limits.featureDailyRequests.mcp_tools).toBe(300);
    // Even a misconfigured env cannot lift the output or the wait past these.
    const max = suggestCallConfig({ AI_MCP_MAX_TOKENS: "999999", AI_MCP_TIMEOUT_MS: "999999" });
    expect(max.maxTokens).toBe(4000);
    expect(max.timeoutMs).toBe(25_000); // under the route's maxDuration (30 s)
    expect(suggestCallConfig({})).toMatchObject({ model: "claude-haiku-5-5", maxTokens: 1800, timeoutMs: 20_000 });
  });
});
