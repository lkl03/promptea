"use client";

// components/flow/FlowEditor.tsx
//
// v2.0.0 (Flujo v2) — "Edit steps": the flow as one run-order list.
//
// - Drag (a handle; pointer, touch or keyboard) or the Up/Down buttons to
//   reorder a step. Only positions inside the step's own row are valid
//   (lib/flow/edit.ts canPlaceAt): an illegal drop snaps back and says why
//   ("Step 4 needs step 2 first"). Nothing depends on dragging.
// - "Uses the output of": a checkbox per other step; steps that already use
//   this one are disabled (no cycles). Changing it can move the step to
//   another row, and every id and placeholder renumbers.
// - Title, goal, prompt, output and the check criteria are edited inline and
//   committed on blur; the parent re-routes the step when its text changed.
// - Add a step after any step (up to 8), remove a step (or remove it and
//   reconnect the steps that used it).

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { canPlaceAt, descendantsOf, editStepFields, missingMentions, moveStep, moveWithinRow, removeStep, setDependencies, staleMentions, type PlaceCheck } from "@/lib/flow/edit";
import { clampChecks } from "@/lib/flow/checks";
import { joinIds } from "@/lib/flow/markdown";
import { FLOW_LIMITS, type FlowPlan, type FlowStep } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import type { FlowEditAction } from "@/lib/analytics/productEvents";
import type { FlowDict } from "@/lib/uiDict";
import type { Lang } from "@/lib/domain";
import { GripIcon } from "./FlowTree";
import { fill, stepByKey, useReducedMotion } from "./hooks";

export type CommitOptions = { reroute?: string[]; stepKey?: string };
export type CommitFn = (next: FlowPlan, action: FlowEditAction, opts?: CommitOptions) => void;

type Props = {
  plan: FlowPlan;
  dict: FlowDict;
  copy: FlowUiCopy;
  lang: Lang;
  onCommit: CommitFn;
  onAddStep: (afterKey: string | null) => void;
};

function ArrowIcon({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "M12 19V5M6 11l6-6 6 6" : "M12 5v14M6 13l6 6 6-6"} />
    </svg>
  );
}

type FieldName = "title" | "goal" | "prompt" | "output" | "checks";

function Field({
  step,
  name,
  label,
  hint,
  multiline,
  rows,
  maxLength,
  onCommitField,
}: {
  step: FlowStep;
  name: FieldName;
  label: string;
  hint?: string;
  multiline?: boolean;
  rows?: number;
  maxLength: number;
  onCommitField: (key: string, name: FieldName, value: string) => void;
}) {
  const id = useId();
  const value = name === "checks" ? (step.checks ?? []).join("\n") : step[name];
  const common = {
    id,
    defaultValue: value,
    maxLength,
    className: "field mt-1 w-full px-3 py-2 text-sm",
    "aria-describedby": hint ? `${id}-hint` : undefined,
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.currentTarget.value !== value) onCommitField(step.key, name, e.currentTarget.value);
    },
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-xs font-medium text-ink-muted">
        {label}
      </label>
      {/* Keyed by the value: re-mounts when the plan changes underneath (a regenerate, a renumber). */}
      {multiline ? (
        <textarea key={`${step.key}:${value}`} {...common} rows={rows ?? 3} data-lenis-prevent />
      ) : (
        <input key={`${step.key}:${value}`} type="text" {...common} className={`${common.className} h-9 py-0`} />
      )}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-[11px] text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** What a button in the list just did, so focus can land somewhere sensible after the plan re-renders. */
type Intent = { key: string; control: "up" | "down" | "remove"; index: number };

type ItemProps = {
  step: FlowStep;
  plan: FlowPlan;
  dict: FlowDict;
  copy: FlowUiCopy;
  lang: Lang;
  rowStart: boolean;
  over: "ok" | "blocked" | null;
  onCommit: CommitFn;
  onAddStep: (afterKey: string | null) => void;
  onCommitField: (key: string, name: FieldName, value: string) => void;
  /** Called right before a button move or removal is committed: where focus goes next, and what to announce. */
  onIntent: (intent: Intent, message: string) => void;
  index: number;
};

function EditorItem({ step, plan, dict, copy, lang, rowStart, over, onCommit, onAddStep, onCommitField, onIntent, index }: ItemProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.key });
  const [blocked, setBlocked] = useState<number[] | null>(null);
  const stepName = (n: number) => fill(dict.stepLabel, { n });
  const blockedKeys = descendantsOf(plan, step.key);
  const up = moveWithinRow(plan, step.key, -1);
  const down = moveWithinRow(plan, step.key, 1);
  const stale = staleMentions(step, lang);
  const missing = missingMentions(step, lang);
  const atCap = plan.steps.length >= FLOW_LIMITS.maxEditedSteps;
  const atMin = plan.steps.length <= FLOW_LIMITS.minSteps;
  const depsId = useId();

  function toggleDep(id: number, on: boolean) {
    const next = on ? [...step.dependsOn, id] : step.dependsOn.filter((d) => d !== id);
    const plan2 = setDependencies(plan, step.key, next);
    if (plan2) onCommit(plan2, "deps");
  }

  function remove(rewire: boolean) {
    const result = removeStep(plan, step.key, rewire);
    if (result.ok) {
      onIntent({ key: step.key, control: "remove", index }, fill(copy.announceRemoved, { title: step.title }));
      onCommit(result.plan, "remove");
    } else if (result.reason === "dependents") setBlocked(result.ids);
  }

  function move(next: FlowPlan | null, control: "up" | "down") {
    if (!next) return;
    const moved = stepByKey(next, step.key);
    const row = moved ? next.steps.filter((s) => s.level === moved.level) : [];
    const n = Math.max(1, row.findIndex((s) => s.key === step.key) + 1);
    onIntent({ key: step.key, control, index }, fill(copy.announceDropped, { title: step.title, n }));
    onCommit(next, "reorder");
  }

  return (
    <li
      ref={setNodeRef}
      data-step-key={step.key}
      className="flow-edit-item surface-soft p-3 sm:p-4"
      data-row-start={rowStart ? "true" : undefined}
      data-dragging={isDragging ? "true" : undefined}
      data-over={over ?? undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="flow-handle flow-handle-always"
          data-cursor="drag"
          data-ctl="handle"
          aria-label={fill(copy.dragHandle, { n: step.id })}
          {...attributes}
          {...listeners}
        >
          <GripIcon />
        </button>
        <span className="flow-node-num" aria-hidden="true">
          {step.id}
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">
          <span className="sr-only">{stepName(step.id)}: </span>
          {step.title}
        </p>
        <span className="badge badge-neutral hidden sm:inline-flex">{fill(copy.rowLabel, { n: step.level + 1 })}</span>
        <button type="button" className="btn btn-ghost h-8 w-8 p-0" aria-label={`${copy.moveEarlier}: ${stepName(step.id)}`} title={copy.moveEarlier} data-ctl="up" disabled={!up} onClick={() => move(up, "up")}>
          <ArrowIcon up />
        </button>
        <button type="button" className="btn btn-ghost h-8 w-8 p-0" aria-label={`${copy.moveLater}: ${stepName(step.id)}`} title={copy.moveLater} data-ctl="down" disabled={!down} onClick={() => move(down, "down")}>
          <ArrowIcon up={false} />
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field step={step} name="title" label={copy.fieldTitle} maxLength={FLOW_LIMITS.maxTitleChars} onCommitField={onCommitField} />
        <Field step={step} name="output" label={copy.fieldOutput} maxLength={FLOW_LIMITS.maxOutputChars} onCommitField={onCommitField} />
        <div className="sm:col-span-2">
          <Field step={step} name="goal" label={copy.fieldGoal} maxLength={FLOW_LIMITS.maxGoalChars} onCommitField={onCommitField} />
        </div>
        <div className="sm:col-span-2">
          <Field step={step} name="prompt" label={copy.fieldPrompt} multiline rows={6} maxLength={FLOW_LIMITS.maxPromptChars} onCommitField={onCommitField} />
          {stale.length > 0 ? (
            <p className="mt-1 text-[11px] text-warning" role="status">
              {fill(copy.staleMention, { steps: joinIds(stale, lang, dict.and, stepName) })}
            </p>
          ) : null}
          {missing.length > 0 ? (
            <p className="mt-1 text-[11px] text-warning" role="status">
              {fill(copy.missingMention, { steps: joinIds(missing, lang, dict.and, stepName) })}
            </p>
          ) : null}
        </div>
        <div className="sm:col-span-2">
          <Field
            step={step}
            name="checks"
            label={copy.fieldChecks}
            hint={copy.fieldChecksHint}
            multiline
            rows={3}
            maxLength={FLOW_LIMITS.maxChecks * (FLOW_LIMITS.maxCheckChars + 1)}
            onCommitField={onCommitField}
          />
        </div>
      </div>

      <fieldset className="mt-3" aria-describedby={step.dependsOn.length === 0 ? depsId : undefined}>
        <legend className="text-xs font-medium text-ink-muted">{copy.dependsOn}</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {plan.steps
            .filter((s) => s.key !== step.key)
            .map((s) => {
              const disabled = blockedKeys.has(s.key);
              const checked = step.dependsOn.includes(s.id);
              return (
                <label key={s.key} className="flow-dep" data-checked={checked ? "true" : undefined} data-disabled={disabled ? "true" : undefined}>
                  <input type="checkbox" className="h-3.5 w-3.5 accent-[var(--ink)]" checked={checked} disabled={disabled} onChange={(e) => toggleDep(s.id, e.target.checked)} />
                  <span>
                    {s.id}. {s.title}
                    {disabled ? <span className="text-ink-faint"> ({copy.dependsBlocked})</span> : null}
                  </span>
                </label>
              );
            })}
        </div>
        {step.dependsOn.length === 0 ? (
          <p id={depsId} className="mt-1.5 text-[11px] text-ink-faint">
            {copy.dependsNone}
          </p>
        ) : null}
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <button type="button" className="btn btn-ghost h-8 px-3 text-xs" disabled={atCap} onClick={() => onAddStep(step.key)}>
          {copy.addStep}
        </button>
        <button type="button" className="btn btn-ghost h-8 px-3 text-xs text-danger" disabled={atMin} onClick={() => remove(false)}>
          {copy.remove}
        </button>
        {atCap ? <span className="text-[11px] text-ink-faint">{copy.addAtCap}</span> : null}
        {atMin ? <span className="text-[11px] text-ink-faint">{copy.removeAtMin}</span> : null}
      </div>
      {blocked ? (
        <div className="mt-2 flex flex-wrap items-center gap-2" role="alert">
          <p className="text-xs text-ink-muted">{fill(copy.removeBlocked, { steps: joinIds(blocked, lang, dict.and, stepName) })}</p>
          <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => remove(true)}>
            {copy.removeRewire}
          </button>
          <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => setBlocked(null)}>
            {copy.cancel}
          </button>
        </div>
      ) : null}
    </li>
  );
}

const CSS_ESCAPE = (v: string) => (typeof window !== "undefined" && window.CSS?.escape ? window.CSS.escape(v) : v.replace(/["\\]/g, "\\$&"));

export default function FlowEditor({ plan, dict, copy, lang, onCommit, onAddStep }: Props) {
  const dndId = useId();
  const reduced = useReducedMotion();
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [over, setOver] = useState<{ key: string; check: PlaceCheck } | null>(null);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const intent = useRef<Intent | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const addFirstRef = useRef<HTMLButtonElement | null>(null);

  // Opened from a step's menu, the button that opened it is gone: start here.
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body) titleRef.current?.focus();
  }, []);

  // After a button move or removal, keep the keyboard on the same step (or
  // its neighbour), never on <body>.
  useLayoutEffect(() => {
    const it = intent.current;
    intent.current = null;
    const list = listRef.current;
    if (!it || !list) return;
    const ctl = (key: string, name: string) => list.querySelector<HTMLButtonElement>(`[data-step-key="${CSS_ESCAPE(key)}"] [data-ctl="${name}"]`);
    if (it.control === "remove") {
      const next = plan.steps[it.index] ?? plan.steps[it.index - 1];
      (next ? ctl(next.key, "handle") : addFirstRef.current)?.focus();
      return;
    }
    const pressed = ctl(it.key, it.control);
    const other = ctl(it.key, it.control === "up" ? "down" : "up");
    (pressed && !pressed.disabled ? pressed : other && !other.disabled ? other : ctl(it.key, "handle"))?.focus();
  }, [plan]);

  const onIntent = (next: Intent, message: string) => {
    intent.current = next;
    setBlockedMsg(null);
    setAnnounce(message);
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const keys = plan.steps.map((s) => s.key);

  const indexOf = (id: UniqueIdentifier | undefined) => (id === undefined ? -1 : keys.indexOf(String(id)));
  const titleOf = (id: UniqueIdentifier) => stepByKey(plan, String(id))?.title ?? "";
  const why = (key: string, check: PlaceCheck): string => {
    const n = stepByKey(plan, key)?.id ?? 0;
    if (check.ok) return "";
    if (check.reason === "needs") return fill(copy.announceNeeds, { n, m: check.id });
    if (check.reason === "neededBy") return fill(copy.announceNeededBy, { n, m: check.id });
    return copy.announceRow;
  };
  const rowPos = (key: string, overIndex: number) => {
    const step = stepByKey(plan, key);
    const row = step ? plan.steps.filter((s) => s.level === step.level) : [];
    const first = plan.steps.findIndex((s) => s.level === step?.level);
    return { n: Math.max(1, overIndex - first + 1), total: row.length };
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => fill(copy.announcePicked, { n: stepByKey(plan, String(active.id))?.id ?? "", title: titleOf(active.id) }),
    onDragOver: ({ active, over: o }) => {
      const idx = indexOf(o?.id);
      if (idx < 0) return undefined;
      const check = canPlaceAt(plan, String(active.id), idx);
      return check.ok ? fill(copy.announceMoved, { title: titleOf(active.id), ...rowPos(String(active.id), idx) }) : why(String(active.id), check);
    },
    onDragEnd: ({ active, over: o }) => {
      const idx = indexOf(o?.id);
      const check = idx < 0 ? null : canPlaceAt(plan, String(active.id), idx);
      if (check && !check.ok) return why(String(active.id), check);
      return fill(copy.announceDropped, { title: titleOf(active.id), n: idx < 0 ? 1 : rowPos(String(active.id), idx).n });
    },
    onDragCancel: () => copy.announceCancelled,
  };

  function onDragOver(e: DragOverEvent) {
    const idx = indexOf(e.over?.id);
    if (idx < 0 || !e.over) return setOver(null);
    setOver({ key: String(e.over.id), check: canPlaceAt(plan, String(e.active.id), idx) });
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveKey(null);
    setOver(null);
    const key = String(e.active.id);
    const idx = indexOf(e.over?.id);
    if (idx < 0 || e.over?.id === key) return;
    const check = canPlaceAt(plan, key, idx);
    if (!check.ok) {
      setBlockedMsg(why(key, check));
      return;
    }
    setBlockedMsg(null);
    const next = moveStep(plan, key, idx);
    if (next && next !== plan) onCommit(next, "reorder");
  }

  function onCommitField(key: string, name: FieldName, value: string) {
    const patch = name === "checks" ? { checks: clampChecks(value.split(/\r?\n/)) } : { [name]: value };
    const next = editStepFields(plan, key, patch);
    if (next) onCommit(next, "edit", { stepKey: key, reroute: name === "title" || name === "goal" || name === "prompt" ? [key] : undefined });
  }

  const activeStep = activeKey ? stepByKey(plan, activeKey) : undefined;

  return (
    <section aria-labelledby="flow-editor-title" className="flow-editor mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="flow-editor-title" ref={titleRef} tabIndex={-1} className="font-title text-lg font-semibold focus:outline-none">
            {copy.editorTitle}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted">{copy.editorHint}</p>
        </div>
        <button ref={addFirstRef} type="button" className="btn btn-ghost h-9 px-3 text-sm" disabled={plan.steps.length >= FLOW_LIMITS.maxEditedSteps} onClick={() => onAddStep(null)}>
          {copy.addFirst}
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {blockedMsg ?? announce}
      </p>
      {blockedMsg ? (
        <p className="mt-3 text-sm text-warning" aria-hidden="true">
          {blockedMsg}
        </p>
      ) : null}
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={(e) => {
          setActiveKey(String(e.active.id));
          setBlockedMsg(null);
          setAnnounce("");
        }}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveKey(null);
          setOver(null);
        }}
        accessibility={{ announcements, screenReaderInstructions: { draggable: copy.keyboardHint } }}
      >
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          <ol ref={listRef} className="mt-4 space-y-3">
            {plan.steps.map((step, i) => (
              <EditorItem
                key={step.key}
                step={step}
                plan={plan}
                dict={dict}
                copy={copy}
                lang={lang}
                rowStart={i > 0 && plan.steps[i - 1]!.level !== step.level}
                over={over && over.key === step.key && activeKey !== step.key ? (over.check.ok ? "ok" : "blocked") : null}
                onCommit={onCommit}
                onAddStep={onAddStep}
                onCommitField={onCommitField}
                onIntent={onIntent}
                index={i}
              />
            ))}
          </ol>
        </SortableContext>
        <DragOverlay dropAnimation={reduced ? null : { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}>
          {activeStep ? (
            <div className="flow-edit-item flow-edit-overlay surface surface-dense flex items-center gap-2 p-3">
              <span className="flow-handle flow-handle-always" aria-hidden="true">
                <GripIcon />
              </span>
              <span className="flow-node-num" aria-hidden="true">
                {activeStep.id}
              </span>
              <span className="truncate text-sm font-semibold">{activeStep.title}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
