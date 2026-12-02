"use client";

// components/agentReady/DualView.tsx
//
// The same page for two readers.
//
// v1.9.1 — the two readers share ONE stage, full width. Underneath, what a
// person gets: the live site in a sandboxed frame when it allows being
// embedded (it loads when the stage comes into view), or a schematic of the
// page drawn from its HTML when it does not. On top, from the right, what a
// non-rendering agent gets: the text that is in the HTML, or the page's own
// markdown. A lens between them is dragged (or moved with the arrow keys, or
// set with the three buttons) to give either reader more of the stage. The
// first time the stage is seen, the agent's view is uncovered from the right
// (a clip and a transform: the lens itself never animates its position, which
// would be a layout shift).
//
// Under the stage, the cost of reading the page three ways, as the one number
// that matters: how many tokens an agent spends. The outline and the
// structured data are one click away.
//
// The agent's text comes from the audited page. It is rendered as plain text
// (React escapes it; nothing is injected as HTML) and labelled as such.
//
// v1.9.2 — the person's view has three modes (lib/agentReady/preview.ts). A site
// that allows framing is shown live, as before. One that does not (most of them:
// Promptea, Vercel, Stripe) is no longer replaced by its schematic: its own HTML is
// drawn (srcdoc) in a frame with every sandbox restriction, from the scan's
// response or, for an audit opened later, from /api/agent-ready/preview/<session>
// once the stage is in view. Only a page that is nearly empty without JavaScript,
// or whose render cannot be had, falls back to the schematic.

import { useEffect, useId, useRef, useState } from "react";

import { auditViewMode } from "@/lib/agentReady/preview";
import type { Audit } from "@/lib/agentReady/types";
import type { AgentReadyDict } from "@/lib/uiDict";
import { fmt, hostOf } from "./shared";

const LANDMARKS = ["header", "nav", "main", "footer"] as const;
/** The width the framed site is laid out at, so it shows its desktop layout whatever the stage measures. */
const FRAME_WIDTH = 1280;

function Wireframe({ audit, dict }: { audit: Audit; dict: AgentReadyDict }) {
  const h = audit.humanView;
  const w = dict.views.wire;
  const has = (n: string) => h.landmarks.includes(n);
  return (
    <div className="ar-wire" aria-hidden="true">
      {LANDMARKS.filter((n) => n !== "main" && n !== "footer").map((n) => (
        <div key={n} className="ar-wire-block" data-missing={!has(n)}>
          &lt;{n}&gt;
        </div>
      ))}
      <div className="ar-wire-block ar-wire-main" data-missing={!has("main")}>
        <span>&lt;main&gt;</span>
        <span className="ar-wire-line" style={{ width: "72%" }} />
        <span className="ar-wire-line" style={{ width: "94%" }} />
        <span className="ar-wire-line" style={{ width: "58%" }} />
        <span className="mt-auto flex flex-wrap gap-1.5 pt-2">
          <span className="badge badge-neutral">
            {h.images} {w.images}
          </span>
          <span className="badge badge-neutral">
            {h.scripts} {w.scripts}
          </span>
          <span className="badge badge-neutral">
            {h.forms} {w.forms}
          </span>
        </span>
      </div>
      <div className="ar-wire-block" data-missing={!has("footer")}>
        &lt;footer&gt;
      </div>
    </div>
  );
}

function LensIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
    </svg>
  );
}

export default function DualView({ dict, audit, preview = null, sessionId = null }: { dict: AgentReadyDict; audit: Audit; preview?: string | null; sessionId?: string | null }) {
  const t = dict.views;
  const a = audit.agentView;
  const h = audit.humanView;
  const informative = Math.max(0, h.images - (h.decorativeImages ?? 0));
  // How much of the stage the person's view gets, in percent.
  const [lens, setLens] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [seen, setSeen] = useState(false);
  const [scale, setScale] = useState(0.5);
  const [tab, setTab] = useState<"html" | "markdown">(a.markdown ? "markdown" : "html");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const site = hostOf(audit.pageUrl);
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  // What the person's side can draw: the live site, the page's own HTML, or its outline.
  const wanted = auditViewMode(audit);
  // A saved audit opened later has no render in hand: it is asked for once the stage is seen.
  const [fetched, setFetched] = useState<{ key: string; html: string | null } | null>(null);
  const renderKey = `${sessionId ?? ""}|${audit.scannedAt}`;
  const remote = fetched?.key === renderKey ? fetched.html : undefined;
  const srcDoc = preview ?? remote ?? null;
  const mode = wanted === "render" && !srcDoc && (remote === null || !sessionId) ? "schematic" : wanted;

  // First sight: load the frame and bring the agent's view in.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const reveal = () => setSeen(true);
    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          reveal();
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || wanted !== "render" || preview || !sessionId || fetched?.key === renderKey) return;
    const ac = new AbortController();
    (async () => {
      let html: string | null = null;
      try {
        const res = await fetch(`/api/agent-ready/preview/${sessionId}`, { signal: ac.signal });
        const body = res.ok ? ((await res.json()) as { html?: unknown }) : null;
        html = typeof body?.html === "string" ? body.html : null;
      } catch {
        if (ac.signal.aborted) return;
      }
      setFetched({ key: renderKey, html });
    })();
    return () => ac.abort();
  }, [seen, wanted, preview, sessionId, renderKey, fetched?.key]);

  // Keep the framed site at its desktop layout, scaled to the stage.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / FRAME_WIDTH)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fromPointer = (e: React.PointerEvent) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (box && box.width > 0) setLens(clamp(((e.clientX - box.left) / box.width) * 100));
  };

  const nf = new Intl.NumberFormat();
  const costs: Array<{
    key: "html" | "text" | "markdown";
    tokens: number | null;
  }> = [
    { key: "html", tokens: a.htmlTokens },
    { key: "text", tokens: a.textTokens },
    { key: "markdown", tokens: a.markdownTokens },
  ];
  const maxTokens = Math.max(a.htmlTokens, 1);
  const known = costs.filter((c): c is { key: "html" | "text" | "markdown"; tokens: number } => c.tokens !== null);
  const cheapest = known.reduce((m, c) => (c.tokens < m.tokens ? c : m), known[0]);
  const best = a.markdownTokens ?? a.textTokens;
  const saved = a.htmlTokens > 0 ? Math.round((1 - best / a.htmlTokens) * 100) : 0;
  const shownText = tab === "markdown" && a.markdown ? a.markdown : a.text;
  const presets: Array<{ value: number; label: string }> = [
    { value: 100, label: t.presetHuman },
    { value: 50, label: t.presetBoth },
    { value: 0, label: t.presetAgent },
  ];

  return (
    <section id="ar-readers" className="surface ar-reveal scroll-mt-20 p-4 sm:p-6" style={{ ["--i" as string]: 1 }} aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={`${id}-title`} className="font-title text-xl font-semibold sm:text-2xl">
          {t.title}
        </h2>
        <div role="group" aria-label={t.presetsAria} className="ar-seg">
          {presets.map((p) => (
            <button key={p.value} type="button" className="ar-tab" aria-pressed={Math.round(lens) === p.value} onClick={() => setLens(p.value)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={stageRef}
        className="ar-lens mt-4"
        data-dragging={dragging}
        data-seen={seen ? "true" : undefined}
        style={{
          ["--lens" as string]: `${lens}%`,
          ["--frame-scale" as string]: scale,
        }}
      >
        {/* Underneath: what a person sees. */}
        <div className="ar-lens-human" data-mode={mode}>
          {/* The outline stays underneath: it is what shows while a frame loads. */}
          <Wireframe audit={audit} dict={dict} />
          {seen && mode === "live" ? (
            // No allow-same-origin: the framed site runs in an opaque origin and cannot navigate this page.
            // Not loading="lazy": the frame is only mounted once the stage is in view, and a lazy
            // frame under a clip and a transform may never be judged visible.
            <iframe key={audit.pageUrl} className="ar-frame" src={audit.pageUrl} title={fmt(t.livePreview, { site })} sandbox="allow-scripts" referrerPolicy="no-referrer" tabIndex={-1} />
          ) : null}
          {seen && mode === "render" && srcDoc ? (
            // sandbox="" = every restriction: no scripts, forms, popups or navigation, an opaque origin.
            <iframe key={renderKey} className="ar-frame" srcDoc={srcDoc} title={fmt(t.renderTitle, { site })} sandbox="" referrerPolicy="no-referrer" tabIndex={-1} />
          ) : null}
          <span className="ar-lens-tag ar-lens-tag-human">{t.human}</span>
        </div>

        {/* On top, from the lens to the right edge: what an agent reads. */}
        <div className="ar-lens-agent" aria-hidden={lens >= 100 ? true : undefined}>
          <div className="ar-lens-agent-head">
            <h3 className="min-w-0 truncate text-sm font-semibold">{t.agent}</h3>
            <div role="tablist" aria-label={t.tabsAria} className="ar-seg shrink-0">
              <button type="button" role="tab" id={`${id}-html`} aria-selected={tab === "html"} aria-controls={`${id}-panel`} className="ar-tab" onClick={() => setTab("html")}>
                {t.tabHtml}
              </button>
              <button
                type="button"
                role="tab"
                id={`${id}-markdown`}
                aria-selected={tab === "markdown"}
                aria-controls={`${id}-panel`}
                className="ar-tab"
                disabled={!a.markdown}
                onClick={() => setTab("markdown")}
              >
                {t.tabMarkdown}
              </button>
            </div>
          </div>
          <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="ar-lens-agent-body" tabIndex={lens >= 100 ? -1 : 0}>
            {shownText.trim() ? <pre className="ar-agent-text">{shownText}</pre> : <p className="p-4 text-sm text-ink-muted">{t.noText}</p>}
          </div>
        </div>

        <div
          className="ar-lens-handle"
          role="slider"
          aria-orientation="horizontal"
          aria-label={t.resize}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(lens)}
          aria-valuetext={`${Math.round(lens)}% ${t.human} · ${100 - Math.round(lens)}% ${t.agent}`}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            fromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging) fromPointer(e);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") setLens((v) => clamp(v - 5));
            else if (e.key === "ArrowRight" || e.key === "ArrowUp") setLens((v) => clamp(v + 5));
            else if (e.key === "Home") setLens(0);
            else if (e.key === "End") setLens(100);
            else return;
            e.preventDefault();
          }}
        >
          <span className="ar-lens-knob">
            <LensIcon />
          </span>
        </div>
      </div>

      <p className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-ink-faint">
        <span>
          {mode === "render" ? `${t.renderedPreview} ` : mode === "schematic" ? `${t.blockedPreview} ` : ""}
          {Math.round(h.textRatio * 100)}% {t.wire.textShare}
          {/* v1.9.2: like the score, count only the images that should carry a description. */}
          {informative > 0 ? ` · ${h.imagesWithAlt}/${informative} ${t.wire.images} ${t.wire.withAlt}` : ""}
        </span>
        <span>
          {fmt(t.words, { n: nf.format(a.words) })} · {t.untrusted}
        </span>
      </p>

      {/* What it costs to read: the same three numbers, as the headline. */}
      <div className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="text-sm font-semibold">{t.tokensTitle}</h3>
          {saved > 0 ? (
            <p className="ar-savings">
              {fmt(a.markdownTokens !== null ? t.savings : t.savingsText, {
                pct: saved,
              })}
            </p>
          ) : null}
        </div>
        <ul className="ar-costs m-0 mt-3 list-none p-0">
          {costs.map((c) => (
            <li
              key={c.key}
              className="ar-cost"
              data-kind={c.key}
              data-best={c.tokens !== null && c.key === cheapest.key && known.length > 1 ? "true" : undefined}
              data-missing={c.tokens === null ? "true" : undefined}
            >
              <span className="ar-cost-label">
                {t.tokens[c.key]}
                {c.tokens !== null && c.key === cheapest.key && known.length > 1 ? <span className="badge badge-success">{t.cheapest}</span> : null}
              </span>
              <span className="ar-cost-value font-title tabular-nums">{c.tokens === null ? t.noMarkdown : fmt(t.tokensUnit, { n: nf.format(c.tokens) })}</span>
              <span className="ar-bar" aria-hidden="true">
                <span
                  style={{
                    ["--v" as string]: `${c.tokens === null ? 0 : Math.max(1.5, (c.tokens / maxTokens) * 100)}%`,
                    ["--bar" as string]: c.key === "html" ? "var(--danger)" : "var(--success)",
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <details className="ar-more">
          <summary>
            {t.outline} <span className="font-normal text-ink-faint tabular-nums">({a.headings.length})</span>
          </summary>
          {a.headings.length > 0 ? (
            <ul className="m-0 mt-2 max-h-48 list-none space-y-1 overflow-auto p-0 text-xs" tabIndex={0} aria-label={t.outline}>
              {a.headings.slice(0, 14).map((hd, i) => (
                <li key={i} className="flex gap-2" style={{ paddingInlineStart: `${(hd.level - 1) * 10}px` }}>
                  <span className="shrink-0 font-mono text-ink-faint">h{hd.level}</span>
                  <span className="min-w-0 truncate text-ink-muted">{hd.text}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-ink-muted">{t.noOutline}</p>
          )}
        </details>
        <details className="ar-more">
          <summary>
            {t.types} <span className="font-normal text-ink-faint tabular-nums">({a.jsonLdTypes.length})</span>
          </summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {a.jsonLdTypes.length > 0 ? (
              a.jsonLdTypes.map((ty) => (
                <span key={ty} className="badge badge-accent">
                  {ty}
                </span>
              ))
            ) : (
              <span className="badge badge-neutral">{t.noTypes}</span>
            )}
          </div>
        </details>
      </div>
    </section>
  );
}
