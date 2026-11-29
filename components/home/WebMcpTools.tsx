"use client";

// components/home/WebMcpTools.tsx
//
// v1.9.1 — WebMCP, script API: registers the homepage's one tool with the
// browser's model context when the page loads, so an in-browser agent can call
// it without driving the form by hand. It is the same tool the form declares
// (HomePromptBox: toolname="analyze_prompt"), and it does what a person's
// submit does: it hands the prompt to the analyzer and opens it. Nothing is
// sent to a server here.
//
// WebMCP is an early proposal (webmachinelearning.github.io/webmcp). Browsers
// without it skip this silently; the API moved from navigator.modelContext to
// document.modelContext, so both are looked up. Renders nothing.

import { useEffect } from "react";

import { HANDOFF_PROMPT_MAX, HOME_PROMPT_MAX, WEBMCP_TOOL, stashPromptForAnalyzer } from "./HomePromptBox";
import type { Lang } from "@/lib/domain";

type ToolResult = { content: Array<{ type: "text"; text: string }> };
type ModelContext = {
  registerTool?: (
    tool: { name: string; description: string; inputSchema: object; execute: (input: { prompt?: unknown }) => Promise<ToolResult> },
    options?: { signal?: AbortSignal },
  ) => unknown;
};

export default function WebMcpTools({ lang }: { lang: Lang }) {
  useEffect(() => {
    const mc = (document as unknown as { modelContext?: ModelContext }).modelContext ?? (navigator as unknown as { modelContext?: ModelContext }).modelContext;
    if (!mc || typeof mc.registerTool !== "function") return;
    const ac = new AbortController();
    try {
      const registered = mc.registerTool(
        {
          name: WEBMCP_TOOL.name,
          description: WEBMCP_TOOL.description,
          inputSchema: {
            type: "object",
            properties: { prompt: { type: "string", description: WEBMCP_TOOL.param, maxLength: HANDOFF_PROMPT_MAX } },
            required: ["prompt"],
          },
          execute: async (input) => {
            const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
            if (!prompt) return { content: [{ type: "text", text: "No prompt was given. Pass the prompt to analyze as `prompt`." }] };
            let storage: Storage | null = null;
            try {
              storage = window.sessionStorage;
            } catch {
              storage = null;
            }
            const url = stashPromptForAnalyzer(prompt, storage) ? `/${lang}/analyzer?handoff=1` : `/${lang}/analyzer?prompt=${encodeURIComponent(prompt.slice(0, HOME_PROMPT_MAX))}`;
            window.location.assign(url);
            return { content: [{ type: "text", text: `Opening the analyzer at /${lang}/analyzer with the prompt loaded. Press "Analyze" there to get the score.` }] };
          },
        },
        { signal: ac.signal },
      );
      // registerTool returns a promise in current builds: a rejection (duplicate name, API change) is not an error of the page.
      if (registered && typeof (registered as Promise<unknown>).catch === "function") (registered as Promise<unknown>).catch(() => {});
    } catch {
      /* an older or different shape of the API: the declarative form still describes the tool */
    }
    return () => ac.abort();
  }, [lang]);
  return null;
}
