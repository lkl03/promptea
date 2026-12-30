"use client";

// Results orchestrator (v1.2.0). Composition only — score, findings,
// insights, optimized prompt, and feedback live in components/results/*.
// Announces completion for screen readers and staggers section entrances.
//
// v2.0.0 (Pure Glass): one glass panel, one column, in reading order — the
// score dial, the optimized prompt (the primary actor), the risks and
// recommendations, the insights, then feedback and the library. Sections come
// in through the global scroll reveals (data-reveal / data-reveal-stagger,
// components/motion/Reveal); when a result arrives below the fold the page
// glides to it and focus moves to the panel.

import { useEffect, useRef, useState } from "react";
import type { AnalyzeResponse } from "@/lib/analyzeClient";
import ScoreCard from "./results/ScoreCard";
import FindingsSection from "./results/FindingsSection";
import InsightsSection from "./results/InsightsSection";
import OptimizedPromptPanel from "./results/OptimizedPromptPanel";
import FeedbackBar from "./results/FeedbackBar";
import SaveToLibrary from "./library/SaveToLibrary";
import { ANALYZER_UI } from "./analyzer/copy";
import { scrollToId, ScrollTrigger } from "./motion/motion";

import type { UiDict } from "@/lib/uiDict";
import { type Lang } from "@/lib/domain";
import type { Clarification } from "@/lib/refine/review";
import type { ClarifyOutcome } from "./results/ClarifyForm";

type Dict = UiDict;

const RESULTS_ID = "analyzer-results";

function ResetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

function SkeletonPanel() {
  return (
    <div className="surface az-results space-y-7 p-5 sm:p-8 animate-panel-in" aria-hidden>
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="h-38 w-38 shrink-0 rounded-full skeleton" />
        <div className="w-full flex-1 space-y-3">
          <div className="h-3 w-20 skeleton" />
          <div className="h-6 w-4/5 skeleton" />
          <div className="h-4 w-3/5 skeleton" />
          <div className="flex gap-2 pt-1">
            <div className="h-6 w-28 rounded-full skeleton" />
            <div className="h-6 w-24 rounded-full skeleton" />
          </div>
        </div>
      </div>
      <div className="h-64 w-full skeleton rounded-[22px]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-28 w-full skeleton" />
        <div className="h-28 w-full skeleton" />
      </div>
    </div>
  );
}

export default function ResultsPanel({
  dict,
  lang,
  result,
  originalPrompt,
  isLoading,
  onReset,
  answered = [],
  clarifying = false,
  onClarify,
}: {
  dict: Dict;
  lang: Lang;
  result: AnalyzeResponse | null;
  originalPrompt: string;
  isLoading: boolean;
  onReset: () => void;
  /** v2.2.0: answers to the follow-up questions that the prompt already uses. */
  answered?: Clarification[];
  clarifying?: boolean;
  onClarify?: (items: Clarification[]) => Promise<ClarifyOutcome>;
}) {
  const [visibleResult, setVisibleResult] = useState<AnalyzeResponse | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const closeTokenRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);

  // Adopt a newly-arrived result and cancel any close animation. Deferred a
  // tick so state updates never run synchronously inside the effect body.
  useEffect(() => {
    if (!result) return;
    const t = window.setTimeout(() => {
      setVisibleResult(result);
      setIsClosing(false);
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [result]);

  // v2.0.0: bring a fresh result into view when it lands below the fold
  // (the console is tall; on most screens the panel would start off-screen).
  useEffect(() => {
    if (!result) return;
    const t = window.setTimeout(() => {
      // v2.2.0: a rewrite with the visitor's answers changes the prompt, not
      // the score: keep them at the prompt instead of back at the top.
      if (result.meta.refinement?.clarificationsUsed) {
        scrollToId("az-optimized-title", { offset: -104 });
        return;
      }
      const el = document.getElementById(RESULTS_ID);
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top > window.innerHeight * 0.6 || top < 0) scrollToId(RESULTS_ID, { offset: -104 });
      else el.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(t);
  }, [result]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const data = visibleResult ?? result;

  // The panel changes the page height by thousands of pixels; scroll-reveal
  // triggers further down (the "about" block) were measured before it, so
  // re-measure them once the new layout has settled.
  const shown = !!data || isLoading;
  const measuredRef = useRef(false);
  useEffect(() => {
    if (!measuredRef.current) {
      measuredRef.current = true; // first render: nothing moved yet
      return;
    }
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    return () => window.clearTimeout(t);
  }, [shown, visibleResult]);

  function handleResetClick() {
    if (!data) return;
    setIsClosing(true);
    const token = ++closeTokenRef.current;
    onReset();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        closeTimerRef.current = window.setTimeout(() => {
          if (closeTokenRef.current !== token) return;
          setVisibleResult(null);
          setIsClosing(false);
        }, 300);
      });
    });
  }

  if (isLoading && !data) return <SkeletonPanel />;
  if (!data) return null;

  const analysisId = String(data.meta.analysisId ?? "");
  const r = dict.results;

  return (
    <div
      id={RESULTS_ID}
      tabIndex={-1}
      aria-labelledby="az-results-title"
      className={[
        "surface az-results space-y-9 px-4 py-6 sm:p-8",
        isClosing ? "animate-panel-out pointer-events-none" : "animate-panel-in",
      ].join(" ")}
    >
      {/* Screen-reader announcement of completion */}
      <div className="sr-only" role="status" aria-live="polite">
        {r.analysisReady}
      </div>

      <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="az-kicker">{ANALYZER_UI.result[lang]}</div>
          <h2 id="az-results-title" className="font-title text-2xl font-light tracking-[-0.03em] text-ink sm:text-[1.75rem]">
            {r.analysisReady}
          </h2>
          <p className="text-xs leading-relaxed text-ink-faint">{r.lockedNotice}</p>
        </div>
        <button type="button" className="btn btn-ghost hidden h-10 shrink-0 px-4 sm:inline-flex" onClick={handleResetClick}>
          <ResetIcon className="h-4 w-4" />
          {r.newPrompt}
        </button>
      </header>

      <div data-reveal>
        <ScoreCard dict={r} lang={lang} result={data} />
      </div>

      {/* The improved prompt (primary actor). */}
      <OptimizedPromptPanel
        key={analysisId}
        dict={r}
        lang={lang}
        result={data}
        originalPrompt={originalPrompt}
        answered={answered}
        clarifying={clarifying}
        onClarify={onClarify}
      />

      <div className="space-y-9">
        <FindingsSection dict={r} result={data} />
        {/* v2.2.0: the follow-up questions moved up, next to the prompt, where they can be answered. */}
        <InsightsSection dict={r} result={data} hideFollowUps={Boolean(onClarify)} />
      </div>

      <div className="space-y-4">
        <FeedbackBar dict={r} analysisId={analysisId} />

        {/* v1.8.0: local-first library + shareable result card */}
        <SaveToLibrary result={data} originalPrompt={originalPrompt} lang={lang} dict={r} shareDict={dict.share} />
      </div>

      <div className="flex justify-center sm:hidden">
        <button type="button" className="btn btn-primary h-12 w-full" onClick={handleResetClick}>
          <ResetIcon className="h-4 w-4" />
          {r.newPrompt}
        </button>
      </div>
    </div>
  );
}
