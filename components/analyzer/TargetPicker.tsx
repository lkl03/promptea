"use client";

// Step 1 — pick the target AI family and (optionally) the concrete model.
// Options derive from the verified model registry; only selectable models
// are offered.

import { useId, useMemo } from "react";
import Step from "./Step";
import type { Lang, TargetAI } from "@/lib/domain";
import { defaultModelIdForTarget, getModelsForTarget, TARGET_GROUPS } from "@/lib/models";

type AnalyzerDict = {
  providerPlaceholder: string;
  modelHelper: string;
  modelLabel: string;
  modelPlaceholderDisabled: string;
  modelPlaceholderEnabled: string;
};

export default function TargetPicker({
  dict,
  targetModelLabel,
  writingForLabel,
  target,
  modelId,
  disabled,
  onTargetChange,
  onModelChange,
}: {
  dict: AnalyzerDict;
  targetModelLabel: string;
  writingForLabel: string;
  lang: Lang;
  target: TargetAI | null;
  modelId: string;
  disabled: boolean;
  onTargetChange: (target: TargetAI | null, defaultModelId: string) => void;
  onModelChange: (modelId: string) => void;
}) {
  const models = useMemo(() => (target ? getModelsForTarget(target) : []), [target]);

  const targetId = useId();
  const modelId_ = useId();

  // v2.0.0: a numbered step with two glass selects side by side (stacked on
  // phones). Each select has a visible caption that labels it.
  return (
    <div className="space-y-3.5">
      <Step n={1} done={!!target && !!modelId}>
        {writingForLabel}
      </Step>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={targetId} className="az-caption">
            {targetModelLabel}
          </label>
          <select
            id={targetId}
            className="field az-select"
            data-empty={!target}
            value={target ?? ""}
            onChange={(e) => {
              const v = e.target.value as TargetAI | "";
              if (!v) {
                onTargetChange(null, "");
                return;
              }
              onTargetChange(v, defaultModelIdForTarget(v));
            }}
            disabled={disabled}
          >
            <option value="" disabled>
              {dict.providerPlaceholder}
            </option>
            {TARGET_GROUPS.map((t) => (
              <option key={t.target} value={t.target}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor={modelId_} className="az-caption">
            {dict.modelLabel}
          </label>
          <select
            id={modelId_}
            className="field az-select"
            data-empty={!modelId}
            value={modelId}
            onChange={(e) => onModelChange(e.target.value)}
            disabled={disabled || !target}
          >
            <option value="" disabled>
              {target ? dict.modelPlaceholderEnabled : dict.modelPlaceholderDisabled}
            </option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
                {m.status === "preview" ? " (preview)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
