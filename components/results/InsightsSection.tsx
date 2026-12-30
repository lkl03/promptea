"use client";

// Secondary insights: strengths, quick wins, follow-up questions, model notes.

import type { AnalyzeResponse } from "@/lib/analyzeClient";

type ResultsDict = Record<string, string>;

function stringList(v: unknown, max: number): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, max)
    : [];
}

export default function InsightsSection({
  dict,
  result,
  hideFollowUps = false,
}: {
  dict: ResultsDict;
  result: AnalyzeResponse;
  /** v2.2.0: the questions are shown, answerable, next to the optimized prompt. */
  hideFollowUps?: boolean;
}) {
  const strengths = stringList(result.meta.strengths, 3);
  const quickWins = stringList(result.meta.quickWins, 4);
  const followUps = hideFollowUps ? [] : stringList(result.meta.followUpQuestions, 5);
  const modelNotes = typeof result.meta.modelNotes === "string" ? result.meta.modelNotes : "";

  if (strengths.length === 0 && quickWins.length === 0 && followUps.length === 0 && !modelNotes) return null;

  // v2.0.0: quiet glass cards; only the strengths' check keeps the success
  // colour (it means "this already works").
  return (
    <div className="grid gap-3 sm:grid-cols-2" data-reveal-stagger="0.07">
      {strengths.length > 0 && (
        <section className="surface-soft az-card space-y-2.5" aria-label={dict.strengthsTitle}>
          <h4 className="text-sm font-medium text-ink">{dict.strengthsTitle}</h4>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            {strengths.map((s) => (
              <li key={s} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-px text-success">✓</span>
                <span className="leading-relaxed">{s}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {quickWins.length > 0 && (
        <section className="surface-soft az-card space-y-2.5" aria-label={dict.quickWinsTitle}>
          <h4 className="text-sm font-medium text-ink">{dict.quickWinsTitle}</h4>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            {quickWins.map((q) => (
              <li key={q} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-px text-ink-faint">→</span>
                <span className="leading-relaxed">{q}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {followUps.length > 0 && (
        <section className="surface-soft az-card space-y-2.5" aria-label={dict.followUpsTitle}>
          <h4 className="text-sm font-medium text-ink">{dict.followUpsTitle}</h4>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            {followUps.map((q) => (
              <li key={q} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-px text-ink-faint">?</span>
                <span className="leading-relaxed">{q}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {modelNotes && (
        <section className="surface-soft az-card space-y-2" aria-label={dict.modelNotesTitle}>
          <h4 className="text-sm font-medium text-ink">{dict.modelNotesTitle}</h4>
          <p className="text-sm leading-relaxed text-ink-muted">{modelNotes}</p>
        </section>
      )}
    </div>
  );
}
