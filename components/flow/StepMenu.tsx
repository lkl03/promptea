"use client";

// components/flow/StepMenu.tsx
//
// v2.0.0 (Flujo v2) — the per-step "more actions" menu of the tree:
// Regenerate and Split in two (Claude, through /api/flow/step, with an
// optional note), Edit steps and Remove. A native <details> disclosure: it
// opens with Enter/Space, closes with Escape or a click outside, and works
// as plain HTML before hydration. Removing a step that others use asks
// first and offers "remove and reconnect" (lib/flow/edit.ts removeStep).

import { useEffect, useId, useRef, useState } from "react";
import { removeStep } from "@/lib/flow/edit";
import { joinIds } from "@/lib/flow/markdown";
import { FLOW_LIMITS, type FlowPlan, type FlowStep } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import type { FlowEditAction } from "@/lib/analytics/productEvents";
import type { FlowDict } from "@/lib/uiDict";
import { fill } from "./hooks";

export type StepAction = "regenerate" | "split";

type Props = {
  step: FlowStep;
  plan: FlowPlan;
  dict: FlowDict;
  copy: FlowUiCopy;
  busy: boolean;
  /** Another step is busy: actions that change the steps wait for it. */
  locked?: boolean;
  aiUnavailable: boolean;
  onAction: (key: string, action: StepAction, note?: string) => void;
  onCommit: (next: FlowPlan, action: FlowEditAction) => void;
  onEditSteps: () => void;
};

function DotsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  );
}

export default function StepMenu({ step, plan, dict, copy, busy: ownBusy, locked = false, aiUnavailable, onAction, onCommit, onEditSteps }: Props) {
  const busy = ownBusy || locked;
  const ref = useRef<HTMLDetailsElement | null>(null);
  const [note, setNote] = useState("");
  const [blocked, setBlocked] = useState<number[] | null>(null);
  const noteId = useId();
  const atCap = plan.steps.length >= FLOW_LIMITS.maxEditedSteps;
  const atMin = plan.steps.length <= FLOW_LIMITS.minSteps;
  const stepName = (n: number) => fill(dict.stepLabel, { n });

  // Close on a click outside and on Escape (focus goes back to the summary).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onDoc = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDoc);
    el.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      el.removeEventListener("keydown", onKey);
    };
  }, []);

  function close() {
    if (ref.current) ref.current.open = false;
    setBlocked(null);
  }

  function run(action: StepAction) {
    onAction(step.key, action, note.trim() || undefined);
    setNote("");
    close();
  }

  function remove(rewire: boolean) {
    const result = removeStep(plan, step.key, rewire);
    if (result.ok) {
      close();
      onCommit(result.plan, "remove");
      return;
    }
    if (result.reason === "dependents") setBlocked(result.ids);
  }

  return (
    <details ref={ref} className="flow-menu" onToggle={(e) => !(e.currentTarget as HTMLDetailsElement).open && setBlocked(null)}>
      <summary className="flow-menu-trigger btn btn-ghost h-8 w-8 p-0" aria-label={fill(copy.moreActions, { n: step.id })} title={fill(copy.moreActions, { n: step.id })}>
        <DotsIcon />
      </summary>
      <div className="flow-menu-panel surface-dense" role="group" aria-label={fill(copy.moreActions, { n: step.id })}>
        <label htmlFor={noteId} className="block text-xs font-medium text-ink-muted">
          {copy.noteLabel}
        </label>
        <input
          id={noteId}
          type="text"
          className="field mt-1 h-9 w-full px-2.5 text-sm"
          maxLength={300}
          placeholder={copy.notePlaceholder}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="mt-2 grid gap-1">
          <button type="button" className="flow-menu-item" disabled={busy || aiUnavailable} onClick={() => run("regenerate")}>
            {copy.regenerate}
          </button>
          {aiUnavailable ? <p className="px-2 text-xs text-ink-faint">{copy.regenerateUnavailable}</p> : null}
          <button type="button" className="flow-menu-item" disabled={busy || atCap} onClick={() => run("split")}>
            {copy.split}
          </button>
          {atCap ? <p className="px-2 text-xs text-ink-faint">{copy.splitAtCap}</p> : null}
          <button
            type="button"
            className="flow-menu-item"
            disabled={busy}
            onClick={() => {
              close();
              onEditSteps();
            }}
          >
            {copy.editSteps}
          </button>
          <button type="button" className="flow-menu-item" data-tone="danger" disabled={busy || atMin} onClick={() => remove(false)}>
            {copy.remove}
          </button>
          {atMin ? <p className="px-2 text-xs text-ink-faint">{copy.removeAtMin}</p> : null}
        </div>
        {blocked ? (
          <div className="mt-2 border-t border-line pt-2" role="alert">
            <p className="px-2 text-xs leading-relaxed text-ink-muted">{fill(copy.removeBlocked, { steps: joinIds(blocked, plan.lang, dict.and, stepName) })}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 px-2">
              <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => remove(true)}>
                {copy.removeRewire}
              </button>
              <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => setBlocked(null)}>
                {copy.cancel}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </details>
  );
}
