"use client";

// v2.2.0 — what the AI pass found in THIS prompt. Each note quotes a fragment
// of the visitor's own text (the server already checked that the fragment is
// really in the prompt: lib/refine/review.ts), says what it costs in the
// answer, and names the change made. A note without a quote is about something
// the prompt does not say at all.

import type { ReviewItem } from "@/lib/refine/review";

type ResultsDict = Record<string, string>;

export default function PromptReview({ dict, items }: { dict: ResultsDict; items: ReviewItem[] }) {
  if (items.length === 0) return null;

  return (
    <section className="surface-soft space-y-3 p-4" aria-labelledby="az-review-title" data-prompt-review>
      <div className="space-y-1">
        <h4 id="az-review-title" className="text-sm font-medium text-ink">
          {dict.reviewTitle}
        </h4>
        <p className="text-xs leading-relaxed text-ink-faint">{dict.reviewLead}</p>
      </div>

      <ol className="space-y-3">
        {items.map((item, i) => (
          <li key={`${i}-${item.issue}`} className="az-review-item">
            {item.quote ? (
              <q className="az-review-quote" cite="#prompt-tabpanel">
                {item.quote}
              </q>
            ) : (
              <span className="badge badge-neutral">{dict.reviewMissing}</span>
            )}
            <p className="mt-1.5 text-sm leading-relaxed text-ink">{item.issue}</p>
            {item.fix ? (
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                <span className="font-medium text-ink">{dict.reviewChange}</span> {item.fix}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
