"use client";

// Step 2 — what the prompt is for. Pills derive from the canonical purpose
// list; selection state is communicated with aria-pressed.

import type { Lang, PromptPurpose } from "@/lib/domain";
import { purposeOptions } from "@/lib/purposes";
import { useId } from "react";
import Step from "./Step";

export default function PurposePicker({
  label,
  lang,
  purpose,
  disabled,
  onChange,
}: {
  label: string;
  lang: Lang;
  purpose: PromptPurpose | null;
  disabled: boolean;
  onChange: (purpose: PromptPurpose) => void;
}) {
  const labelId = useId();
  // v2.0.0: numbered step + glass pills (the selected one is the light pill).
  return (
    <div className="space-y-3.5">
      <Step n={2} id={labelId} done={!!purpose}>
        {label}
      </Step>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby={labelId}>
        {purposeOptions(lang).map((p) => (
          <button
            key={p.value}
            type="button"
            className="pill h-9 px-3.5 text-[13px]"
            onClick={() => onChange(p.value)}
            disabled={disabled}
            aria-pressed={purpose === p.value}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
