"use client";

// components/guides/CopyTemplateButton.tsx
//
// v1.8.6 — copies a guide template to the clipboard and records the
// "Template Copied" custom event ({ lang, source: "guide" }; never the text).
// Before this the only action on a template was "Open in Promptea".
// v2.0.0 — used by every Resources template (guides, prompt packs, glossary);
// a copy icon that turns into a check while the label says "Copied".

import { useEffect, useRef, useState } from "react";
import { pick, type Lang } from "@/lib/domain";
import { trackProductEvent } from "@/lib/analytics/productEvents";

export default function CopyTemplateButton({ lang, text, title }: { lang: Lang; text: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const label = pick(lang, { es: "Copiar", en: "Copy", pt: "Copiar", zh: "复制" });
  const doneLabel = pick(lang, { es: "Copiado", en: "Copied", pt: "Copiado", zh: "已复制" });

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return; // clipboard blocked: nothing to confirm
    }
    trackProductEvent({ name: "Template Copied", lang, source: "guide" });
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      {/* Visible label first in the accessible name, plus the template title (WCAG 2.5.3 / 2.4.4). */}
      <button
        type="button"
        onClick={copy}
        className="btn btn-ghost rs-copy h-9 px-3"
        data-copied={copied ? "" : undefined}
        aria-label={`${copied ? doneLabel : label}: ${title}`}
      >
        <svg className="rs-copy-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <g className="rs-copy-sheets" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="5.5" y="5.5" width="8" height="8" rx="2" />
            <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
          </g>
          <path className="rs-copy-check" d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{copied ? doneLabel : label}</span>
      </button>
      <span className="sr-only" role="status">
        {copied ? doneLabel : ""}
      </span>
    </>
  );
}
