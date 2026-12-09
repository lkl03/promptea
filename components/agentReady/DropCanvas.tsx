"use client";

// components/agentReady/DropCanvas.tsx
//
// v1.9.0 — where an audit starts: a canvas (v2.0: a glass drop zone, .ar-drop) that takes a site by drag and drop.
// Accepted drops: a link or text dragged from anywhere (the address bar, a
// page, one of the example chips below), and a file — a sitemap, a saved page
// or a text file — from which the first web address is read IN THE BROWSER
// (the file itself is never uploaded).
//
// Everything a drag does is also reachable from the keyboard: the address
// field submits on Enter, and each example chip is a button.

import { useId, useRef, useState } from "react";

import type { AgentReadyDict } from "@/lib/uiDict";
import { fmt, urlFromDataTransfer, urlFromFileText } from "./shared";

// v1.9.2 — the suggested sites span the scale on purpose: Promptea and Cloudflare's developer
// docs (a third party that implements nearly every check, ~95), Vercel and eterlab (high, with
// a few gaps each), and Stripe (in the middle). Seeing someone else near 100 is what makes
// Promptea's own 100 credible.
// v1.9.3 hotfix — anthropic.com and openai.com join, for testing the score against the two AI labs' own home pages.
export const EXAMPLES = ["promptea.me", "vercel.com", "eterlab.co", "developers.cloudflare.com", "stripe.com", "anthropic.com", "openai.com"] as const;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const FILE_RE = /\.(xml|html?|txt|md|url|webloc)$/i;

type Props = {
  dict: AgentReadyDict;
  disabled?: boolean;
  initialUrl?: string;
  error: string | null;
  onScan: (url: string) => void;
  onError: (message: string | null) => void;
};

export default function DropCanvas({ dict, disabled, initialUrl = "", error, onScan, onError }: Props) {
  const t = dict.canvas;
  const [value, setValue] = useState(initialUrl);
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const depth = useRef(0);
  const inputId = useId();
  const errorId = useId();

  const submit = (raw: string) => {
    const url = raw.trim();
    if (url.length < 3) {
      onError(dict.errors.invalid_url);
      return;
    }
    onError(null);
    setValue(url);
    onScan(url);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_BYTES || !(FILE_RE.test(file.name) || /^text\/|xml|html/.test(file.type))) {
        onError(dict.errors.file_type);
        return;
      }
      try {
        const found = urlFromFileText(await file.text());
        if (found) submit(found);
        else onError(dict.errors.file_no_url);
      } catch {
        onError(dict.errors.file_type);
      }
      return;
    }
    const dropped = urlFromDataTransfer(e.dataTransfer);
    if (dropped) submit(dropped);
    else onError(dict.errors.invalid_url);
  };

  return (
    <div>
      <div
        className="ar-drop px-5 py-9 sm:px-10 sm:py-11"
        data-over={over}
        data-bubbles-keepout="120"
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setOver(false);
        }}
        onDrop={onDrop}
      >
        <div className="ar-radar" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} style={{ ["--d" as string]: "min(40rem, 110%)", ["--i" as string]: i }} />
          ))}
        </div>

        <div className="ar-enter mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="ar-drop-icon" aria-hidden="true" style={{ ["--i" as string]: 0 }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v11m0 0-4-4m4 4 4-4" />
              <path d="M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3" />
            </svg>
          </span>
          <p className="ar-drop-title mt-5 font-title text-2xl sm:text-[1.75rem]" aria-live="polite" style={{ ["--i" as string]: 1 }}>
            {over ? t.dropActive : t.dropTitle}
          </p>
          <p className="mt-2 text-sm text-ink-muted" style={{ ["--i" as string]: 2 }}>{t.dropHint}</p>

          <form
            className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row"
            style={{ ["--i" as string]: 3 }}
            onSubmit={(e) => {
              e.preventDefault();
              submit(value);
            }}
          >
            <label htmlFor={inputId} className="sr-only">
              {t.inputLabel}
            </label>
            <input
              id={inputId}
              className="field ar-url h-12 w-full min-w-0 px-5 text-[15px] sm:w-auto sm:flex-1"
              type="text"
              inputMode="url"
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={2000}
              placeholder={t.placeholder}
              value={value}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) onError(null);
              }}
            />
            <button type="submit" className="btn btn-primary h-12 px-7 text-[15px]" disabled={disabled}>
              {t.scanCta}
            </button>
          </form>
          <p id={errorId} role="alert" className="mt-2 min-h-5 text-sm text-danger">
            {error}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-medium text-ink-faint">{t.examplesLabel}</p>
        <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
          {EXAMPLES.map((site) => (
            <li key={site}>
              <button
                type="button"
                className="ar-chip"
                draggable={!disabled}
                disabled={disabled}
                data-dragging={dragging === site}
                aria-label={fmt(t.chipAria, { site })}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", site);
                  e.dataTransfer.setData("text/uri-list", `https://${site}`);
                  e.dataTransfer.effectAllowed = "copy";
                  setDragging(site);
                }}
                onDragEnd={() => setDragging(null)}
                onClick={() => submit(site)}
              >
                <span className="ar-chip-dot" aria-hidden="true" />
                {site}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-faint">{t.note}</p>
      </div>
    </div>
  );
}
