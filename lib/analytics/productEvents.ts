// lib/analytics/productEvents.ts
//
// v1.8.6 — Vercel Web Analytics custom events for the product's real actions.
//
// Few events, each with at most TWO properties (the Pro plan limit; Hobby does
// not record custom events at all), all from closed enums: never prompt text,
// never a free string.
//
//   Prompt Analyzed  { lang, target }  — an analysis came back
//   Prompt Copied    { lang, target }  — the optimized prompt was copied
//   Target Changed   { lang, target }  — the visitor picked a destination AI
//   Template Copied  { lang, source }  — a template (guide), saved prompt (library) or flow step (flow, v1.8.9) was copied
//   Flow Created     { lang, source }  — v1.8.9: a prompt flow came back, written by AI ("ai") or the engine ("basic")
//   Site Audited     { lang, level }   — v1.9.0: an Agent-Ready audit came back (level: invisible, readable, friendly, ready)
//   Agent Connected  { lang, client }  — v1.9.0: the "connect your agent" command or the fallback prompt was copied
//   Report Generated { lang, source }  — v1.9.1: an executive report was written, by AI ("ai") or by the rules ("rules")
//   Flow Exported    { lang, format }  — v2.0.0: a flow was downloaded or its setup prompt copied (markdown, claude-code, codex, orca)
//   Flow Edited      { lang, action }  — v2.0.0: one committed edit (reorder, deps, regenerate, split, add, remove, edit)
//   Flow Saved       { lang, source }  — v2.0.0: a flow was saved to the Library on purpose (ai, basic, example)
//   Flow Example Opened { lang, from } — v2.0.0: a prearmed example opened, from a guide link or an example chip
//   MCP Config Copied   { lang, client } — v2.1.0: an MCP server's install config was copied, for one client
//   MCP Submitted       { lang }         — v2.1.0: an MCP server was published from the form (v2.1.4: after the automatic checks)
//   MCP Tools Suggested { lang, source } — v2.1.0: the MCP creator asked for tool suggestions (ai, or none: the notice)
//   MCP Creator Downloaded { lang, tools } — v2.1.0: the MCP creator's zip was downloaded (tool count)
//   MCP Section Shared  { lang, via }    — v2.1.1: the MCP section's share button was used (sheet, copy)
//   MCP Explainer Opened { lang }        — v2.1.1: the "What is an MCP?" dialog was opened
// "Flow Created" stays ai/basic only: examples fire "Flow Example Opened", so the AI/basic ratio stays clean.
//
// Dashboard: Project → Analytics → Events panel → pick the event name to split
// it by property.

import { track } from "@vercel/analytics";
import type { Lang, TargetAI } from "@/lib/domain";
import { isAutomatedBrowser } from "@/lib/telemetry/humanGate";
import type { McpClient } from "@/lib/mcps/types";

export type TemplateSource = "guide" | "library" | "flow";

/** v2.0.0 — Flujo v2 closed enums. */
export const FLOW_EXPORT_FORMATS = ["markdown", "claude-code", "codex", "orca"] as const;
export type FlowExportFormat = (typeof FLOW_EXPORT_FORMATS)[number];
export const FLOW_EDIT_ACTIONS = ["reorder", "deps", "regenerate", "split", "add", "remove", "edit"] as const;
export type FlowEditAction = (typeof FLOW_EDIT_ACTIONS)[number];

export type ProductEvent =
  | { name: "Prompt Analyzed"; lang: Lang; target: TargetAI }
  | { name: "Prompt Copied"; lang: Lang; target: TargetAI }
  | { name: "Target Changed"; lang: Lang; target: TargetAI }
  | { name: "Template Copied"; lang: Lang; source: TemplateSource }
  | { name: "Flow Created"; lang: Lang; source: "ai" | "basic" }
  | { name: "Site Audited"; lang: Lang; level: "invisible" | "readable" | "friendly" | "ready" }
  | { name: "Agent Connected"; lang: Lang; client: "claude" | "codex" | "cursor" | "prompt" }
  | { name: "Report Generated"; lang: Lang; source: "ai" | "rules" }
  | { name: "Flow Exported"; lang: Lang; format: FlowExportFormat }
  | { name: "Flow Edited"; lang: Lang; action: FlowEditAction }
  | { name: "Flow Saved"; lang: Lang; source: "ai" | "basic" | "example" }
  | { name: "Flow Example Opened"; lang: Lang; from: "guide" | "chip" }
  | { name: "MCP Config Copied"; lang: Lang; client: McpClient }
  | { name: "MCP Submitted"; lang: Lang }
  | { name: "MCP Tools Suggested"; lang: Lang; source: "ai" | "none" }
  | { name: "MCP Creator Downloaded"; lang: Lang; tools: number }
  | { name: "MCP Section Shared"; lang: Lang; via: "sheet" | "copy" }
  | { name: "MCP Explainer Opened"; lang: Lang };

export type ProductEventName = ProductEvent["name"];

/** Fire-and-forget; silent on failure and skipped under automation. */
export function trackProductEvent(event: ProductEvent): void {
  if (isAutomatedBrowser()) return;
  const { name, ...props } = event;
  try {
    track(name, props);
  } catch {
    // analytics never breaks the page
  }
}
