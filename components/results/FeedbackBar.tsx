"use client";

// Post-result feedback (yes/no + optional reason).

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";

type ResultsDict = Record<string, string>;

export default function FeedbackBar({
  dict,
  analysisId,
}: {
  dict: ResultsDict;
  analysisId: string;
}) {
  const toast = useToast();
  const [value, setValue] = useState<"yes" | "no" | null>(null);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);

  if (analysisId.trim().length < 10) return null;

  async function send(helpful: "yes" | "no") {
    if (sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          analysisId,
          helpful,
          reason: helpful === "no" ? reason.trim() || null : null,
        }),
        keepalive: true,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json?.error ?? dict.feedbackError);
      setValue(helpful);
      toast.show(dict.feedbackThanks, "success");
    } catch (e) {
      toast.show(e instanceof Error ? e.message : dict.feedbackError, "error");
    } finally {
      setSending(false);
    }
  }

  // v2.0.0: one quiet glass row — the question, two pills, the optional reason.
  return (
    <div className="surface-soft flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4" data-reveal="fade">
      <div className="shrink-0 text-sm text-ink">{dict.feedbackQuestion}</div>

      {value === null ? (
        <>
          <div className="flex items-center gap-2">
            <button type="button" className="pill h-9 px-4 text-[13px]" disabled={sending} onClick={() => send("yes")}>
              {dict.feedbackYes}
            </button>
            <button type="button" className="pill h-9 px-4 text-[13px]" disabled={sending} onClick={() => send("no")}>
              {dict.feedbackNo}
            </button>
          </div>
          <div className="w-full min-w-0 md:flex-1">
            <input
              className="field h-10 w-full px-3.5 text-sm placeholder:text-ink-faint"
              aria-label={dict.feedbackPlaceholder}
              placeholder={dict.feedbackPlaceholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={sending}
            />
          </div>
        </>
      ) : (
        <div className="inline-flex items-center gap-2 text-xs text-ink-muted" aria-live="polite">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success" />
          {value === "yes" ? dict.feedbackSentHelpful : dict.feedbackSentNotHelpful}
        </div>
      )}
    </div>
  );
}
