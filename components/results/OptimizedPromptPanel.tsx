"use client";

// The improved prompt: Improved/Original comparison toggle, refinement
// explanation (summary + key improvements + assumptions + questions), engine
// badge (adaptive vs deterministic — only surfaced when useful), and an
// immediate, clearly confirmed copy action.

import { useRef, useState } from "react";
import type { AnalyzeResponse } from "@/lib/analyzeClient";
import { useToast } from "@/components/ToastProvider";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { pick, PUNCT, type Lang } from "@/lib/domain";
import { ANALYZER_UI } from "@/components/analyzer/copy";
import type { Clarification } from "@/lib/refine/review";
import PromptReview from "./PromptReview";
import ClarifyForm, { type ClarifyOutcome } from "./ClarifyForm";
import PromptTest from "./PromptTest";

type ResultsDict = Record<string, string>;

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 7a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3V7Zm3-1a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-7ZM4 8a1 1 0 0 1 2 0v10a1 1 0 0 0 1 1h9a1 1 0 1 1 0 2H7a3 3 0 0 1-3-3V8Z"
      />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d="M20.7 5.3a1 1 0 0 1 0 1.4l-11 11a1 1 0 0 1-1.4 0l-5-5a1 1 0 1 1 1.4-1.4L9 15.59l10.3-10.3a1 1 0 0 1 1.4 0Z" />
    </svg>
  );
}

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v3M12 18v3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M3 12h3M18 12h3M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </svg>
  );
}

export default function OptimizedPromptPanel({
  dict,
  lang,
  result,
  originalPrompt,
  answered = [],
  clarifying = false,
  onClarify,
}: {
  dict: ResultsDict;
  lang: Lang;
  result: AnalyzeResponse;
  originalPrompt: string;
  /** v2.2.0: answers already worked into the prompt shown here. */
  answered?: Clarification[];
  clarifying?: boolean;
  /** v2.2.0: rewrite the prompt with the visitor's answers. */
  onClarify?: (items: Clarification[]) => Promise<ClarifyOutcome>;
}) {
  const toast = useToast();
  const [view, setView] = useState<"improved" | "original">("improved");
  const [copied, setCopied] = useState(false);
  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const copyOriginalTimerRef = useRef<number | null>(null);

  const refinement = result.meta.refinement;
  const isAdaptive = refinement?.execution.engine === "adaptive";
  const formatChoice = (result.meta.formatChoice ?? "checklist") as "checklist" | "json";
  const hasOriginal = originalPrompt.trim().length > 0;

  async function handleCopy() {
    if (!result.optimizedPrompt) return;
    await navigator.clipboard.writeText(result.optimizedPrompt);
    trackProductEvent({ name: "Prompt Copied", lang, target: result.meta.target });
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    toast.show(dict.copied, "success");
  }

  async function handleCopyOriginal() {
    if (!originalPrompt.trim()) return;
    await navigator.clipboard.writeText(originalPrompt);
    setCopiedOriginal(true);
    if (copyOriginalTimerRef.current) window.clearTimeout(copyOriginalTimerRef.current);
    copyOriginalTimerRef.current = window.setTimeout(() => setCopiedOriginal(false), 2200);
    toast.show(dict.copied, "success");
  }

  const keyImprovements = refinement?.keyImprovements ?? [];
  const assumptions = refinement?.assumptions ?? [];
  const review = refinement?.review ?? [];

  // v2.2.0: the questions the visitor can answer. The AI pass's own come
  // first (they are about this prompt), then the engine's; the ones already
  // answered are gone.
  const answeredKeys = new Set(answered.map((a) => a.question.trim().toLowerCase()));
  const questions: string[] = [];
  for (const q of [...(refinement?.followUpQuestions ?? []), ...(result.meta.followUpQuestions ?? [])]) {
    const text = String(q ?? "").trim();
    const key = text.toLowerCase();
    if (!text || answeredKeys.has(key) || questions.some((x) => x.toLowerCase() === key)) continue;
    questions.push(text);
  }

  // v2.2.0: offered only where running the prompt as text means something.
  const canTest =
    result.meta.promptTest === true &&
    hasOriginal &&
    Boolean(result.optimizedPrompt) &&
    originalPrompt.trim() !== String(result.optimizedPrompt ?? "").trim();

  const copyShort = ANALYZER_UI.copyShort[lang];
  const isImproved = view === "improved";
  const isCopied = isImproved ? copied : copiedOriginal;

  // v2.0.0 (Pure Glass): the primary actor of the results — a glass panel with
  // the refinement note, then a dense code pane whose toolbar holds the
  // Improved/Original switch and a labelled copy pill.
  return (
    <section className="surface az-optimized space-y-4 p-3.5 sm:p-6" aria-labelledby="az-optimized-title" data-reveal>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="az-optimized-title" className="az-h3 text-[1.15rem]">
          {dict.optimizedTitle}
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          {isAdaptive ? (
            <span className="badge badge-accent inline-flex items-center gap-1" title={refinement?.execution.model ?? ""}>
              <SparkIcon className="h-3 w-3" />
              {dict.refinedByAI}
            </span>
          ) : (
            refinement?.execution.fallbackReason &&
            refinement.execution.fallbackReason !== "disabled" && (
              <span className="badge badge-neutral" title={dict.refinedDeterministicHint}>
                {dict.refinedDeterministic}
              </span>
            )
          )}
          <span className="badge badge-neutral">
            {formatChoice === "json" ? "JSON" : pick(lang, { es: "Checklist", en: "Checklist", pt: "Checklist", zh: "清单" })}
          </span>
        </div>
      </div>

      {/* Refinement explanation — concise, only what the user gains from. */}
      {isAdaptive && refinement?.summary && (
        <div className="surface-soft space-y-2.5 p-4">
          <p className="text-sm leading-relaxed text-ink">
            <span className="font-medium">
              {dict.refinementSummaryTitle}
              {PUNCT[lang].colon}
            </span>
            {refinement.summary}
          </p>
          {keyImprovements.length > 0 && (
            <ul className="space-y-1.5 text-sm text-ink-muted">
              {keyImprovements.slice(0, 4).map((k) => (
                <li key={k} className="flex items-start gap-2.5">
                  <span aria-hidden className="mt-px text-ink">+</span>
                  <span className="leading-relaxed">{k}</span>
                </li>
              ))}
            </ul>
          )}
          {assumptions.length > 0 && (
            <div className="pt-1">
              <div className="text-xs font-medium text-ink-muted">{dict.assumptionsTitle}</div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-ink-faint">
                {assumptions.slice(0, 3).map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* v2.2.0: notes tied to fragments of the visitor's own prompt. */}
      {isAdaptive && <PromptReview dict={dict} items={review} />}

      {/* v2.2.0: the questions can be answered; the prompt is rewritten with the answers. */}
      {onClarify && (
        <ClarifyForm dict={dict} questions={questions} answered={answered} pending={clarifying} onSubmit={onClarify} />
      )}

      <p className="text-[13px] leading-relaxed text-ink-muted">{dict.optimizedNote}</p>

      {/* v1.8.2: the engine composed this prompt in another language than the
          interface (a Portuguese image request → English art direction) and says
          so. Not shown when the adaptive refiner rewrote it. */}
      {result.meta.optimizedPromptLang && !isAdaptive ? (
        <p role="note" data-optimized-lang-note className="text-xs leading-relaxed text-ink-muted">
          {dict.optimizedInEnglish}
        </p>
      ) : null}

      <div className="field az-code">
        <div className="az-code-bar">
          {/* Improved / Original comparison */}
          {hasOriginal ? (
            <div role="tablist" aria-label={dict.compareLabel} className="az-seg">
              {(["improved", "original"] as const).map((v) => (
                <button
                  key={v}
                  id={`tab-${v}`}
                  role="tab"
                  aria-selected={view === v}
                  aria-controls="prompt-tabpanel"
                  tabIndex={view === v ? 0 : -1}
                  type="button"
                  onClick={() => setView(v)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    const next = v === "improved" ? "original" : "improved";
                    setView(next);
                    requestAnimationFrame(() => document.getElementById(`tab-${next}`)?.focus());
                  }}
                  className="az-seg-item h-7 px-3 text-xs"
                >
                  {v === "improved" ? dict.compareImproved : dict.compareOriginal}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            className={["btn h-9 gap-1.5 px-4 text-[13px]", isImproved ? "btn-primary" : "btn-ghost"].join(" ")}
            aria-label={isCopied ? dict.copied : dict.copy}
            title={isCopied ? dict.copied : dict.copy}
            onClick={isImproved ? handleCopy : handleCopyOriginal}
          >
            {isCopied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
            <span aria-hidden>{isCopied ? dict.copied : copyShort}</span>
          </button>
        </div>

        <div
          id="prompt-tabpanel"
          className="prompt-block az-code-body"
          data-view={view}
          data-lenis-prevent
          tabIndex={0}
          role={hasOriginal ? "tabpanel" : "region"}
          aria-labelledby={hasOriginal ? `tab-${view}` : "az-optimized-title"}
        >
          {isImproved ? result.optimizedPrompt : originalPrompt}
        </div>
      </div>

      {/* v2.2.0: run both prompts and compare the answers (only on request). */}
      {canTest && <PromptTest dict={dict} lang={lang} original={originalPrompt} optimized={String(result.optimizedPrompt)} />}
    </section>
  );
}
