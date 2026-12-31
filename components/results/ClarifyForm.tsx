"use client";

// v2.2.0 — the follow-up questions, answerable. They used to be a list the
// visitor could only read; a chat can ask and wait for the answer, and so can
// this. Each answer becomes a fact in the rewrite (or, without an LLM, a line
// of context added to the prompt). Up to three answers per prompt, the same
// bound the API enforces.

import { useId, useState } from "react";
import type { Clarification } from "@/lib/refine/review";
import { MAX_CLARIFICATIONS, MAX_CLARIFICATION_ANSWER_CHARS } from "@/lib/refine/review";

type ResultsDict = Record<string, string>;

export type ClarifyOutcome = "ok" | "rate_limited" | "error";

export default function ClarifyForm({
  dict,
  questions,
  answered,
  pending,
  onSubmit,
}: {
  dict: ResultsDict;
  /** Open questions (already without the answered ones). */
  questions: string[];
  /** Answers that are already part of the prompt shown above. */
  answered: Clarification[];
  pending: boolean;
  onSubmit: (items: Clarification[]) => Promise<ClarifyOutcome>;
}) {
  const formId = useId();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const room = Math.max(0, MAX_CLARIFICATIONS - answered.length);
  const open = questions.slice(0, room);
  if (open.length === 0 && answered.length === 0) return null;

  const filled = open
    .map((question) => ({ question, answer: (answers[question] ?? "").trim() }))
    .filter((item) => item.answer.length > 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending || filled.length === 0) return;
    setError(null);
    const outcome = await onSubmit(filled);
    if (outcome === "rate_limited") setError(dict.clarifyRateLimited);
    else if (outcome === "error") setError(dict.clarifyError);
  }

  return (
    <section className="surface-soft space-y-3.5 p-4" aria-labelledby={`${formId}-title`} data-clarify>
      {answered.length > 0 && (
        <div className="space-y-1.5" data-clarify-answered>
          <div className="text-xs font-medium text-ink-muted">{dict.clarifyUsedTitle}</div>
          <ul className="space-y-1 text-xs leading-relaxed text-ink-faint">
            {answered.map((item) => (
              <li key={item.question} className="flex items-start gap-2">
                <span aria-hidden className="mt-px text-success">✓</span>
                <span>
                  {item.question} <span className="text-ink-muted">{item.answer}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open.length > 0 && (
        <form className="space-y-3" onSubmit={submit} aria-busy={pending || undefined}>
          <div className="space-y-1">
            <h4 id={`${formId}-title`} className="text-sm font-medium text-ink">
              {dict.clarifyTitle}
            </h4>
            <p className="text-xs leading-relaxed text-ink-faint">{dict.clarifyLead}</p>
          </div>

          <div className="space-y-2.5">
            {open.map((question, i) => {
              const inputId = `${formId}-q${i}`;
              return (
                <div key={question} className="space-y-1.5">
                  <label htmlFor={inputId} className="block text-[13px] leading-relaxed text-ink">
                    {question}
                  </label>
                  <input
                    id={inputId}
                    type="text"
                    className="field h-10 w-full px-3.5 text-sm placeholder:text-ink-faint"
                    placeholder={dict.clarifyAnswerLabel}
                    autoComplete="off"
                    maxLength={MAX_CLARIFICATION_ANSWER_CHARS}
                    value={answers[question] ?? ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [question]: e.target.value }))}
                    disabled={pending}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-relaxed text-ink-faint sm:max-w-[60%]">{dict.clarifyPrivacy}</p>
            <button
              type="submit"
              className="btn btn-primary h-10 shrink-0 px-4 text-[13px]"
              disabled={pending || filled.length === 0}
              data-pending={pending || undefined}
            >
              {pending ? dict.clarifyPending : dict.clarifyButton}
            </button>
          </div>

          <p className="text-xs leading-relaxed text-danger" role="alert" hidden={!error}>
            {error}
          </p>
        </form>
      )}
    </section>
  );
}
