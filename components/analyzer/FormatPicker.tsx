"use client";

// Step 5 — output format of the optimized prompt (checklist vs strict JSON).

import type { FormatChoice, Lang } from "@/lib/domain";
import FormatExplainModal from "@/components/FormatExplainModal";
import { useId } from "react";
import Step from "./Step";

export default function FormatPicker({
  label,
  checklistLabel,
  jsonLabel,
  lang,
  value,
  disabled,
  onChange,
}: {
  label: string;
  checklistLabel: string;
  jsonLabel: string;
  lang: Lang;
  value: FormatChoice;
  disabled: boolean;
  onChange: (value: FormatChoice) => void;
}) {
  const options: Array<{ value: FormatChoice; label: string }> = [
    { value: "checklist", label: checklistLabel },
    { value: "json", label: jsonLabel },
  ];

  const labelId = useId();
  // v2.0.0: numbered step + a compact glass segmented control (.az-seg).
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Step n={5} id={labelId}>
          {label}
        </Step>
        <FormatExplainModal lang={lang} />
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="az-seg">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={value === opt.value}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className="az-seg-item"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
