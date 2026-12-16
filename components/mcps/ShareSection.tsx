"use client";

// components/mcps/ShareSection.tsx
//
// v2.1.1 — "Share this section": hands out the MCP section's short address
// (mcp.promptea.me, see lib/mcps/shareHost.ts). On a phone it opens the system
// share sheet; elsewhere, or when the sheet is unavailable, it copies the link.
// No request to Promptea: one Analytics event.

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/domain";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { pick } from "@/lib/domain";
import { MC } from "./copy";

export default function ShareSection({ lang, url }: { lang: Lang; url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const settle = (next: "copied" | "failed") => {
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2600);
  };

  const share = async () => {
    const data = { title: pick(lang, MC.shareTitle), text: pick(lang, MC.shareText), url };
    // The share sheet only where it is the platform's habit (touch devices): on a
    // desktop browser a copied link is what people expect from this button.
    const touch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        trackProductEvent({ name: "MCP Section Shared", lang, via: "sheet" });
        return;
      } catch (e) {
        // Closed by the visitor: nothing to say. Anything else: fall back to copying.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      settle("copied");
      trackProductEvent({ name: "MCP Section Shared", lang, via: "copy" });
    } catch {
      settle("failed");
    }
  };

  return (
    <span className="mcp-share">
      <button type="button" className="btn btn-ghost h-10 px-4 mcp-share-btn" onClick={share}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="15" cy="4.5" r="2.2" />
          <circle cx="5" cy="10" r="2.2" />
          <circle cx="15" cy="15.5" r="2.2" />
          <path d="M7 9l6-3.4M7 11l6 3.4" />
        </svg>
        {pick(lang, MC.share)}
      </button>
      <span className="mcp-share-status" role="status" aria-live="polite">
        {state === "copied" ? `${pick(lang, MC.shareCopied)} ${url.replace(/^https:\/\//, "")}` : state === "failed" ? `${pick(lang, MC.shareFailed)} ${url}` : ""}
      </span>
    </span>
  );
}
