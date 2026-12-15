"use client";

// components/mcps/WhatIsMcp.tsx — v2.1.1. The "What is an MCP?" button of the
// directory and its dialog: what it is, a four-step animated walkthrough (a
// request travelling You → AI → MCP server → your data and back), what it is
// used for and how to install one.
//
// A native <dialog> opened with showModal(): the browser traps focus, closes
// on Escape and gives focus back to the button. The walkthrough advances by
// itself only while the dialog is open and the reader has not asked for less
// motion; Previous / Next / Pause always work, and every step is plain text
// for a screen reader (the drawing is decorative).
//
// Nothing here calls the server. A video replaces nothing: when
// MCP_EXPLAINER_VIDEO is set, a "Video" tab appears next to the animation.

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { trackProductEvent } from "@/lib/analytics/productEvents";
import { pick, type Lang } from "@/lib/domain";
import { fill } from "./copy";
import { MCP_EXPLAINER_POSTER, MCP_EXPLAINER_VIDEO, MCX } from "./explainCopy";

const STEPS = [
  { title: MCX.s1Title, body: MCX.s1Body },
  { title: MCX.s2Title, body: MCX.s2Body },
  { title: MCX.s3Title, body: MCX.s3Body },
  { title: MCX.s4Title, body: MCX.s4Body },
] as const;
const STEP_MS = 5200;

function NodeIcon({ name }: { name: "you" | "ai" | "server" | "data" }) {
  const paths = {
    you: (
      <path d="M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.500 6a5.500 5.500 0 0 1 11 0" />
    ),
    ai: <path d="M10 3v2m0 10v2M3 10h2m10 0h2M6.500 6.500h7v7h-7z" />,
    server: (
      <path d="M4 5.500h12v4H4zm0 5h12v4H4zM6.500 7.500h.01M6.500 12.500h.01" />
    ),
    data: (
      <path d="M4 6c0-1.400 2.700-2.500 6-2.500S16 4.600 16 6s-2.700 2.500-6 2.500S4 7.400 4 6Zm0 0v8c0 1.400 2.700 2.500 6 2.500s6-1.100 6-2.500V6M4 10c0 1.400 2.700 2.500 6 2.500s6-1.100 6-2.500" />
    ),
  } as const;
  return (
    <svg
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

/** The drawing: four nodes on a line and a packet that sits where the step happens. */
function Stage({ lang, step }: { lang: Lang; step: number }) {
  return (
    <div className="mcx-stage" data-step={step + 1} aria-hidden="true">
      <div className="mcx-track">
        <span className="mcx-line" />
        <span className="mcx-packet" />
        <div
          className="mcx-node"
          data-on={step === 0 || step === 3 ? "" : undefined}
        >
          <span className="mcx-node-icon">
            <NodeIcon name="you" />
          </span>
          <span className="mcx-node-label">{pick(lang, MCX.you)}</span>
        </div>
        <div
          className="mcx-node"
          data-on={step <= 3 ? "" : undefined}
          data-kind="ai"
        >
          <span className="mcx-node-icon">
            <NodeIcon name="ai" />
          </span>
          <span className="mcx-node-label">{pick(lang, MCX.ai)}</span>
        </div>
        <div
          className="mcx-node"
          data-on={step >= 1 ? "" : undefined}
          data-kind="server"
        >
          <span className="mcx-node-icon">
            <NodeIcon name="server" />
          </span>
          <span className="mcx-node-label">{pick(lang, MCX.server)}</span>
        </div>
        <div
          className="mcx-node"
          data-on={step === 3 ? "" : undefined}
          data-kind="data"
        >
          <span className="mcx-node-icon">
            <NodeIcon name="data" />
          </span>
          <span className="mcx-node-label">{pick(lang, MCX.service)}</span>
        </div>
      </div>
      <div className="mcx-scene">
        {step === 0 ? (
          <p className="mcx-bubble" data-from="you">
            {pick(lang, MCX.s1Bubble)}
          </p>
        ) : null}
        {step === 1 ? (
          <ul className="mcx-tools">
            <li data-picked="">list_tasks</li>
            <li>create_task</li>
            <li>close_task</li>
          </ul>
        ) : null}
        {step === 2 ? (
          <pre className="mcx-call">{`{ "name": "list_tasks",\n  "arguments": { "status": "open" } }`}</pre>
        ) : null}
        {step === 3 ? (
          <p className="mcx-bubble" data-from="ai">
            {pick(lang, MCX.s4Bubble)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function WhatIsMcp({ lang }: { lang: Lang }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [view, setView] = useState<"walk" | "video">("walk");
  const id = useId();
  const hasVideo = MCP_EXPLAINER_VIDEO.length > 0;

  const show = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    setStep(0);
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    d.showModal();
    setOpen(true);
    trackProductEvent({ name: "MCP Explainer Opened", lang });
  }, [lang]);

  const close = useCallback(() => dialog.current?.close(), []);

  // /mcps#que-es-un-mcp (a shared link, the Resources page) opens the dialog.
  useEffect(() => {
    if (window.location.hash === "#what-is-mcp") show();
  }, [show]);

  useEffect(() => {
    if (!open || !playing || view !== "walk") return;
    const t = window.setInterval(
      () => setStep((s) => (s + 1) % STEPS.length),
      STEP_MS,
    );
    return () => window.clearInterval(t);
  }, [open, playing, view]);

  const go = (n: number) => {
    setPlaying(false);
    setStep((n + STEPS.length) % STEPS.length);
  };

  const current = STEPS[step]!;

  return (
    <>
      <button
        type="button"
        className="btn btn-secondary h-10 px-4 mcx-open"
        onClick={show}
        aria-haspopup="dialog"
      >
        <svg
          viewBox="0 0 20 20"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.600"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M8 8a2 2 0 1 1 3 1.700c-.600.400-1 .800-1 1.500M10 14h.01" />
        </svg>
        {pick(lang, MCX.open)}
      </button>

      <dialog
        ref={dialog}
        className="mcx-dialog"
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // A click on the backdrop (the dialog element itself) closes it.
          if (e.target === dialog.current) close();
        }}
      >
        <div className="mcx-body">
          <header className="mcx-head">
            <h2 id={`${id}-title`} className="mcx-title">
              {pick(lang, MCX.title)}
            </h2>
            <button
              type="button"
              className="btn btn-ghost h-10 px-3 mcx-close"
              onClick={close}
            >
              {pick(lang, MCX.close)}
            </button>
          </header>

          <p className="mcx-lede">{pick(lang, MCX.lede)}</p>

          <section className="mcx-walk" aria-labelledby={`${id}-walk`}>
            <div className="mcx-walk-head">
              <h3 id={`${id}-walk`} className="mcx-h">
                {pick(lang, MCX.walkTitle)}
              </h3>
              {hasVideo ? (
                <div
                  className="mcx-views"
                  role="group"
                  aria-label={pick(lang, MCX.walkTitle)}
                >
                  <button
                    type="button"
                    className="mcx-view"
                    aria-pressed={view === "walk"}
                    onClick={() => setView("walk")}
                  >
                    {pick(lang, MCX.tabWalk)}
                  </button>
                  <button
                    type="button"
                    className="mcx-view"
                    aria-pressed={view === "video"}
                    onClick={() => setView("video")}
                  >
                    {pick(lang, MCX.tabVideo)}
                  </button>
                </div>
              ) : null}
            </div>

            {view === "video" && hasVideo ? (
              <video
                className="mcx-video"
                src={MCP_EXPLAINER_VIDEO}
                poster={MCP_EXPLAINER_POSTER || undefined}
                controls
                playsInline
                preload="none"
              />
            ) : (
              <>
                <Stage lang={lang} step={step} />
                <div
                  className="mcx-caption"
                  aria-live={playing ? "off" : "polite"}
                >
                  <p className="mcx-step-n">
                    {fill(pick(lang, MCX.stepOf), {
                      n: step + 1,
                      total: STEPS.length,
                    })}
                  </p>
                  <p className="mcx-step-title">{pick(lang, current.title)}</p>
                  <p className="mcx-step-body">{pick(lang, current.body)}</p>
                </div>
                <div className="mcx-controls">
                  <button
                    type="button"
                    className="btn btn-ghost h-10 px-3"
                    onClick={() => go(step - 1)}
                  >
                    {pick(lang, MCX.prev)}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost h-10 px-3"
                    onClick={() => setPlaying((p) => !p)}
                    aria-pressed={playing}
                  >
                    {pick(lang, playing ? MCX.pause : MCX.play)}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost h-10 px-3"
                    onClick={() => go(step + 1)}
                  >
                    {pick(lang, MCX.next)}
                  </button>
                  <span className="mcx-dots" aria-hidden="true">
                    {STEPS.map((_, i) => (
                      <span key={i} data-on={i === step ? "" : undefined} />
                    ))}
                  </span>
                </div>
              </>
            )}
          </section>

          <div className="mcx-cols">
            <section aria-labelledby={`${id}-uses`}>
              <h3 id={`${id}-uses`} className="mcx-h">
                {pick(lang, MCX.usesTitle)}
              </h3>
              <ul className="mcx-list">
                <li>{pick(lang, MCX.use1)}</li>
                <li>{pick(lang, MCX.use2)}</li>
                <li>{pick(lang, MCX.use3)}</li>
              </ul>
            </section>
            <section aria-labelledby={`${id}-install`}>
              <h3 id={`${id}-install`} className="mcx-h">
                {pick(lang, MCX.installTitle)}
              </h3>
              <ol className="mcx-list mcx-ol">
                <li>{pick(lang, MCX.i1)}</li>
                <li>{pick(lang, MCX.i2)}</li>
                <li>{pick(lang, MCX.i3)}</li>
              </ol>
            </section>
          </div>

          <p className="mcx-safety">{pick(lang, MCX.safety)}</p>

          <footer className="mcx-foot">
            <button
              type="button"
              className="btn btn-primary h-10 px-4"
              onClick={close}
            >
              {pick(lang, MCX.ctaBrowse)}
            </button>
            <Link
              href={`/${lang}/mcps/new`}
              className="btn btn-secondary h-10 px-4"
            >
              {pick(lang, MCX.ctaLab)}
            </Link>
          </footer>
        </div>
      </dialog>
    </>
  );
}
