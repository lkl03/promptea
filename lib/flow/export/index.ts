// lib/flow/export/index.ts
//
// v2.0.0 (Flujo v2) — one entry point for every export format. Pure: strings
// in, files out. The client turns the files into a store-only zip (zip.ts) or
// copies the "setup prompt": one message that asks the agent itself to create
// the files, for people who would rather not download anything.
//
// Every format also carries the flow itself: FLOW.md (the markdown export, for
// humans) and flow.json (the v2 plan, to re-open in Promptea later).

import type { FlowPlan } from "../types";
import { claudeCodeFiles } from "./claudeCode";
import { codexFiles } from "./codex";
import { orcaFiles } from "./orca";
import { EXPORT_COPY } from "./refs";
import { flowSlug } from "./slug";

export const EXPORT_FORMATS = ["markdown", "claude-code", "codex", "orca"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export type ExportFile = { path: string; content: string };

export type FlowExport = {
  format: ExportFormat;
  slug: string;
  files: ExportFile[];
  /** The download name of the zip. */
  zipName: string;
  /** Paste into the agent: it creates the files itself (markdown: the document). */
  setupPrompt: string;
};

/** The flow as JSON for re-import (keys, gates and routes included). */
export function flowJson(plan: FlowPlan): string {
  return `${JSON.stringify(plan, null, 2)}\n`;
}

/** Longest run of backticks in a text, so a fence around it can be one longer. */
function fenceFor(text: string): string {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  return "`".repeat(longest + 1);
}

export function setupPromptFor(plan: FlowPlan, files: readonly ExportFile[]): string {
  const c = EXPORT_COPY[plan.lang];
  const blocks = files.map((f) => {
    const fence = fenceFor(f.content);
    return `### ${f.path}\n${fence}\n${f.content.replace(/\r\n/g, "\n").trimEnd()}\n${fence}`;
  });
  // The Codex section is created next to the flow, then APPENDED to AGENTS.md:
  // the only change outside the new files, and never a replacement.
  const section = files.find((f) => f.path.endsWith("/AGENTS.section.md"));
  const append = section ? `\n\n${c.setupAppendAgents(section.path)}` : "";
  return `${c.setupIntro}\n\n${blocks.join("\n\n")}${append}\n\n${c.setupEnd}\n`;
}

export function buildExport(plan: FlowPlan, format: ExportFormat, markdown: string): FlowExport {
  const slug = flowSlug(plan);
  const dir = `.promptea/flows/${slug}`;
  if (format === "markdown") {
    return { format, slug, files: [{ path: `promptea-flow-${slug}.md`, content: markdown }], zipName: `promptea-flow-${slug}.zip`, setupPrompt: markdown };
  }
  const own = format === "claude-code" ? claudeCodeFiles(plan, slug) : format === "codex" ? codexFiles(plan, slug) : orcaFiles(plan, slug);
  const shared: ExportFile[] = [
    { path: `${dir}/FLOW.md`, content: markdown },
    { path: `${dir}/flow.json`, content: flowJson(plan) },
  ];
  const suffix = format === "claude-code" ? "" : `-${format}`;
  // The setup prompt leaves out flow.json (it is for re-importing, not for the agent).
  return {
    format,
    slug,
    files: [...own, ...shared],
    zipName: `promptea-flow-${slug}${suffix}.zip`,
    setupPrompt: setupPromptFor(plan, [...own, shared[0]!]),
  };
}
