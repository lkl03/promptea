"use client";

// components/mcps/InstallTabs.tsx — v2.1.0. One tab per client with the MCP
// server's config for it (lib/mcps/install.ts) and a copy button. ARIA tabs:
// arrow keys, Home and End move between clients; the panel is focusable.
// Every snippet is in the server-rendered HTML (hidden panels), so the page
// works and reads without JavaScript.

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { pick, type Lang } from "@/lib/domain";
import type { InstallSnippet } from "@/lib/mcps/install";
import { MCP_CLIENT_NAMES, type McpCompat } from "@/lib/mcps/types";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { MC } from "./copy";
import { MCP_COMPAT_HINTS, MCP_COMPAT_LABELS, MCX } from "./explainCopy";
import { ShellText } from "./ShellText";

function CopyButton({
  lang,
  snippet,
  label,
}: {
  lang: Lang;
  snippet: InstallSnippet;
  label: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(snippet.code);
    } catch {
      // No clipboard access (permission, an embedded view): say so; the code stays selectable.
      ok = false;
    }
    if (ok)
      trackProductEvent({
        name: "MCP Config Copied",
        lang,
        client: snippet.client,
      });
    setState(ok ? "copied" : "failed");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), ok ? 2000 : 4000);
  }

  const text = pick(
    lang,
    state === "copied"
      ? MC.copied
      : state === "failed"
        ? MC.copyFailed
        : MC.copy,
  );
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="btn btn-ghost rs-copy h-9 px-3"
        data-copied={state === "copied" ? "" : undefined}
        aria-label={`${text}: ${label}`}
      >
        <svg
          className="rs-copy-icon"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <g
            className="rs-copy-sheets"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <rect x="5.5" y="5.5" width="8" height="8" rx="2" />
            <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
          </g>
          <path
            className="rs-copy-check"
            d="M3.5 8.5l3 3 6-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{text}</span>
      </button>
      <span className="sr-only" role="status">
        {state === "idle" ? "" : text}
      </span>
    </>
  );
}

function hint(lang: Lang, s: InstallSnippet): string {
  if (s.format === "steps")
    return pick(
      lang,
      s.client === "chatgpt" ? MCX.chatgptRemote : MC.desktopRemote,
    );
  if (s.format === "shell") return pick(lang, MC.runInTerminal);
  return s.file ? `${pick(lang, MC.addToFile)} ${s.file}` : "";
}

export default function InstallTabs({
  lang,
  name,
  snippets,
  compat,
}: {
  lang: Lang;
  name: string;
  snippets: InstallSnippet[];
  compat?: McpCompat;
}) {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const base = useId();

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const last = snippets.length - 1;
    const next =
      e.key === "ArrowRight"
        ? active === last
          ? 0
          : active + 1
        : e.key === "ArrowLeft"
          ? active === 0
            ? last
            : active - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  if (!snippets.length) return null;

  return (
    <div className="mcp-install">
      <div
        className="mcp-tabs"
        role="tablist"
        aria-label={pick(lang, MC.clientsTabs)}
        onKeyDown={onKey}
      >
        {snippets.map((s, i) => (
          <button
            key={s.client}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            className="mcp-tab"
            onClick={() => setActive(i)}
          >
            {MCP_CLIENT_NAMES[s.client]}
          </button>
        ))}
      </div>
      {snippets.map((s, i) => (
        <div
          key={s.client}
          role="tabpanel"
          id={`${base}-panel-${i}`}
          aria-labelledby={`${base}-tab-${i}`}
          hidden={i !== active}
          tabIndex={0}
          className="mcp-panel"
        >
          <p className="mcp-panel-compat">
            <span
              className="mcp-compat"
              data-level={compat?.[s.client] ?? "config"}
            >
              {pick(lang, MCP_COMPAT_LABELS[compat?.[s.client] ?? "config"])}
            </span>
            {pick(lang, MCP_COMPAT_HINTS[compat?.[s.client] ?? "config"])}
          </p>
          <div className="mcp-panel-head">
            <p className="mcp-panel-hint">{hint(lang, s)}</p>
            <CopyButton
              lang={lang}
              snippet={s}
              label={`${name} · ${MCP_CLIENT_NAMES[s.client]}`}
            />
          </div>
          <pre className="rs-prompt mcp-code" data-format={s.format}>
            <code>
              {s.format === "shell" ? <ShellText text={s.code} /> : s.code}
            </code>
          </pre>
        </div>
      ))}
    </div>
  );
}
