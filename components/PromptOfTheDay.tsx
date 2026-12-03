// components/PromptOfTheDay.tsx
"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { categoryLabel, getDailyPrompt, type DailyPrompt } from "@/lib/prompts/daily";
import { pick, INTL_LOCALE, type Lang } from "@/lib/domain";

type Props = {
  lang: Lang;
  /** Start folded (phones/tablets, where the card sits above the console). */
  collapsible?: boolean;
  // Optional, mostly for tests; defaults to "now".
  initialDate?: Date;
};

function formatDate(date: Date, lang: Lang) {
  return date.toLocaleDateString(INTL_LOCALE[lang], {
    month: "short",
    day: "numeric",
  });
}

export default function PromptOfTheDay({ lang, initialDate, collapsible = false }: Props) {
  // Avoid hydration mismatch: render the date label only after mount.
  // useSyncExternalStore avoids the setState-in-effect cascade lint issue.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Track analyzer locked state broadcast by PromptBox so the CTA is
  // hidden while a result is shown, analysis is pending, or files are loading.
  const [analyzerLocked, setAnalyzerLocked] = useState(false);
  useEffect(() => {
    function handleLockChange(e: Event) {
      const detail = (e as CustomEvent<{ locked: boolean }>).detail;
      if (typeof detail?.locked === "boolean") setAnalyzerLocked(detail.locked);
    }
    window.addEventListener("promptea:locked-change", handleLockChange);
    return () => window.removeEventListener("promptea:locked-change", handleLockChange);
  }, []);

  const today = useMemo(() => initialDate ?? new Date(), [initialDate]);
  const daily: DailyPrompt = useMemo(() => getDailyPrompt(today), [today]);

  const heading = pick(lang, { es: "Prompt del día", en: "Prompt of the day", pt: "Prompt do dia", zh: "每日提示词" });
  const tryLabel = pick(lang, { es: "Probar este prompt", en: "Try this prompt", pt: "Testar este prompt", zh: "试试这条提示词" });
  const dateLabel = mounted ? formatDate(today, lang) : "";

  function handleTry() {
    if (typeof window === "undefined") return;
    // Extra guard: the PromptBox handler also ignores this when locked,
    // but we also hide the button so the UX is clear.
    if (analyzerLocked) return;
    const event = new CustomEvent("promptea:set-prompt", {
      detail: {
        prompt: daily.prompt[lang],
        target: daily.target,
        purpose: daily.purpose,
      },
    });
    window.dispatchEvent(event);
  }

  // v2.0.0 (Pure Glass): one glass card. The summary (eyebrow, title,
  // category) toggles the prompt preview; on phones it starts folded so the
  // console stays near the top (`collapsible`).
  return (
    <details className="surface az-potd w-full" open={!collapsible} data-testid="prompt-of-the-day" data-bubbles-keepout>
      <summary className="block p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="az-kicker">{heading}</span>
          <span className="inline-flex items-center gap-2 text-[11px] text-ink-faint">
            <span suppressHydrationWarning>{dateLabel}</span>
            <svg viewBox="0 0 20 20" className="az-potd-chevron h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 8 4 4 4-4" />
            </svg>
          </span>
        </div>

        <div className="mt-3 font-title text-[1.05rem] font-normal leading-snug tracking-[-0.015em] text-ink">{daily.title[lang]}</div>
        <div className="mt-2.5">
          <span className="badge badge-neutral">{categoryLabel(daily.category, lang)}</span>
        </div>
      </summary>

      <div className="border-t border-line px-5 pb-5 pt-4">
        <pre
          className="az-potd-pre prompt-block whitespace-pre-wrap text-[12px] text-ink-muted"
          data-lenis-prevent
          tabIndex={0}
          aria-label={daily.title[lang]}
        >
          {daily.prompt[lang]}
        </pre>

        {!analyzerLocked && (
          <button type="button" onClick={handleTry} className="btn btn-primary mt-3 h-10 w-full text-[13px]">
            {tryLabel}
            <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </details>
  );
}
