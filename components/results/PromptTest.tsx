"use client";

// v2.2.0 — "Test both prompts". The score says how complete the request is;
// this shows what the two prompts actually produce. Nothing runs until the
// visitor presses the button, and the notice under it says what the test is
// (one model, no files or tools, short answers) and where the text goes.
// Answers are rendered as plain text: never as HTML.

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/domain";
import type { PromptTestNotice, PromptTestResult, PromptTestSide } from "@/lib/refine/promptTest";

type ResultsDict = Record<string, string>;

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: PromptTestResult }
  | { status: "failed"; notice: PromptTestNotice };

function noticeText(dict: ResultsDict, notice: PromptTestNotice): string {
  switch (notice) {
    case "no_ai":
      return dict.testNoAi;
    case "budget":
      return dict.testBudget;
    case "quota":
      return dict.testQuota;
    case "busy":
      return dict.testBusy;
    case "refused":
      return dict.testRefused;
    case "too_long":
      return dict.testTooLong;
    default:
      return dict.testError;
  }
}

function Side({ dict, label, side, tone }: { dict: ResultsDict; label: string; side: PromptTestSide; tone: "original" | "improved" }) {
  return (
    <div className="field az-code az-test-side" data-tone={tone}>
      <div className="az-code-bar">
        <span className="px-1 text-xs font-medium text-ink-muted">{label}</span>
      </div>
      {side.ok ? (
        <div className="prompt-block az-code-body az-test-body" data-lenis-prevent tabIndex={0} role="region" aria-label={label}>
          {side.answer}
          {side.truncated ? <span className="mt-3 block text-[11px] text-ink-faint">{dict.testTruncated}</span> : null}
        </div>
      ) : (
        <p className="p-4 text-sm leading-relaxed text-ink-muted">{noticeText(dict, side.notice)}</p>
      )}
    </div>
  );
}

export default function PromptTest({
  dict,
  lang,
  original,
  optimized,
}: {
  dict: ResultsDict;
  lang: Lang;
  original: string;
  optimized: string;
}) {
  const [state, setState] = useState<State>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function run() {
    if (state.status === "loading") return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/analyze/test", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({ original, optimized, lang }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as (PromptTestResult & { error?: string }) | null;
      if (!res.ok || !data || !data.original || !data.optimized) {
        setState({ status: "failed", notice: res.status === 429 ? "busy" : "error" });
        return;
      }
      // Both sides refused for the same reason: one message, not two.
      if (!data.original.ok && !data.optimized.ok && data.original.notice === data.optimized.notice) {
        setState({ status: "failed", notice: data.original.notice });
        return;
      }
      setState({ status: "done", result: data });
    } catch {
      if (controller.signal.aborted) return;
      setState({ status: "failed", notice: "error" });
    }
  }

  const loading = state.status === "loading";
  // No second try where it cannot work today.
  const blocked = state.status === "failed" && (state.notice === "quota" || state.notice === "budget" || state.notice === "no_ai");

  return (
    <section className="surface-soft space-y-3.5 p-4" aria-labelledby="az-test-title" data-prompt-test data-status={state.status}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h4 id="az-test-title" className="text-sm font-medium text-ink">
            {dict.testTitle}
          </h4>
          <p className="text-[13px] leading-relaxed text-ink-muted">{dict.testLead}</p>
        </div>
        {!blocked && (
          <button
            type="button"
            className="btn btn-ghost h-10 shrink-0 px-4 text-[13px]"
            onClick={run}
            disabled={loading}
            data-pending={loading || undefined}
          >
            {loading ? dict.testPending : state.status === "idle" ? dict.testButton : dict.testAgain}
          </button>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-ink-faint">{dict.testNotice}</p>

      <div aria-live="polite">
        {loading && (
          <div className="grid gap-3 md:grid-cols-2" aria-hidden>
            <div className="h-40 w-full skeleton rounded-2xl" />
            <div className="h-40 w-full skeleton rounded-2xl" />
          </div>
        )}
        {state.status === "failed" && <p className="text-sm leading-relaxed text-ink-muted">{noticeText(dict, state.notice)}</p>}
        {state.status === "done" && (
          <div className="grid gap-3 md:grid-cols-2">
            <Side dict={dict} label={dict.testOriginal} side={state.result.original} tone="original" />
            <Side dict={dict} label={dict.testImproved} side={state.result.optimized} tone="improved" />
          </div>
        )}
      </div>
    </section>
  );
}
