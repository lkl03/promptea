"use client";

// components/flow/FlowTree.tsx
//
// v1.8.9 — the prompt flow drawn as a tree: the main task on top, then one row
// per level. Steps on the same row are independent ("in parallel"); a row
// waits for the rows above it. The structure is an ordered list of rows and
// each card says which steps it uses, so screen readers get the same
// information as the lines.
//
// v2.0.0 (Flujo v2), Pure Glass:
// - cards are glass nodes; the real dependency edges are an SVG overlay
//   (FlowEdges) that draws in, with the CSS trunk and buses as the no-JS and
//   one-column fallback;
// - parallel siblings can be reordered inside their row (@dnd-kit, the
//   FindingsBoard pattern: a handle, pointer and keyboard, spoken
//   announcements). Only inside the row, so every drop is valid by
//   construction; ids renumber to follow the reading order, keys never change;
// - every step that ends a branch carries its validation gate: the criteria
//   and a ready-to-paste check prompt (not an extra step);
// - a per-step menu: regenerate, split in two, edit, remove (StepMenu);
// - the root card saves the flow to the Library (explicitly) and switches
//   to the "Edit steps" list (FlowEditor, passed in as `editor`).

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { claudeModelName, joinIds } from "@/lib/flow/markdown";
import { checksOf } from "@/lib/flow/checks";
import { moveStep } from "@/lib/flow/edit";
import type { FlowPlan, FlowStep } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import type { FlowEditAction } from "@/lib/analytics/productEvents";
import type { FlowDict } from "@/lib/uiDict";
import { PUNCT, type Lang } from "@/lib/domain";
import FlowEdges from "./FlowEdges";
import StepMenu, { type StepAction } from "./StepMenu";
import { fill, stepByKey, useReducedMotion, useWideTree } from "./hooks";

export type SaveState = { status: "idle" } | { status: "saved" } | { status: "error"; message: string };

type Props = {
  plan: FlowPlan;
  dict: FlowDict;
  copy: FlowUiCopy;
  lang: Lang;
  done: ReadonlySet<string>;
  busy: Readonly<Record<string, StepAction | undefined>>;
  /** A step is being regenerated or split: every edit that could renumber the steps waits. */
  locked?: boolean;
  stepMessages: Readonly<Record<string, string | undefined>>;
  aiUnavailable: boolean;
  editing: boolean;
  saveState: SaveState;
  /** The "Edit steps" list, shown instead of the rows while editing. */
  editor?: ReactNode;
  onToggleDone: (key: string) => void;
  onCopyStep: (step: FlowStep) => Promise<boolean>;
  onCopyCheck: (step: FlowStep) => Promise<boolean>;
  onImproveStep: (step: FlowStep) => void;
  onStepAction: (key: string, action: StepAction, note?: string) => void;
  onCommit: (next: FlowPlan, action: FlowEditAction) => void;
  onCopyAll: () => Promise<boolean>;
  onEditTask: () => void;
  onNewTask: () => void;
  onToggleEdit: () => void;
  onSave: () => void;
};

// ── Icons (stroke, currentColor, decorative) ─────────────────────────────────

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}

function BranchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="5" r="2.2" />
      <circle cx="6" cy="19" r="2.2" />
      <circle cx="18" cy="12" r="2.2" />
      <path d="M6 7.2v9.6M6 12h4.5a3 3 0 0 0 3-3V9.4M8.2 12H15.8" />
    </svg>
  );
}

function GateIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5.5c0 4.2-2.9 7.9-7 9.5-4.1-1.6-7-5.3-7-9.5V6l7-3z" />
      <path d="M9 12l2.2 2.2L15.5 10" />
    </svg>
  );
}

export function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
      <circle cx="15" cy="18" r="1.5" />
    </svg>
  );
}

// ── The validation gate attached to a branch-ending step ─────────────────────

function GateChip({ step, lang, copy, onCopyCheck }: { step: FlowStep; lang: Lang; copy: FlowUiCopy; onCopyCheck: (step: FlowStep) => Promise<boolean> }) {
  const [copied, setCopied] = useState(false);
  const checks = checksOf(step, lang);
  async function copyCheck() {
    if (!(await onCopyCheck(step))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }
  return (
    <details className="flow-gate mt-3">
      <summary className="flow-gate-summary">
        <GateIcon />
        <span>{copy.gateLabel}</span>
        <span className="flow-gate-count" aria-hidden="true">
          {checks.length}
        </span>
        <span className="sr-only">{copy.showCriteria}</span>
      </summary>
      <div className="flow-gate-body">
        <p className="text-xs leading-relaxed text-ink-muted">{copy.gateHint}</p>
        <ul className="mt-2 space-y-1.5">
          {checks.map((c) => (
            <li key={c} className="flow-gate-check text-xs leading-relaxed text-ink">
              {c}
            </li>
          ))}
        </ul>
        <button type="button" onClick={copyCheck} className="btn btn-ghost mt-3 h-8 px-3 text-xs">
          <span aria-live="polite">{copied ? copy.copied : copy.copyCheck}</span>
        </button>
      </div>
    </details>
  );
}

// ── One step ─────────────────────────────────────────────────────────────────

type CardProps = {
  step: FlowStep;
  plan: FlowPlan;
  dict: FlowDict;
  copy: FlowUiCopy;
  lang: Lang;
  parallel: boolean;
  sortable: boolean;
  done: boolean;
  busy: StepAction | undefined;
  locked: boolean;
  message: string | undefined;
  aiUnavailable: boolean;
  overlay?: boolean;
  onActivate: (key: string | null) => void;
} & Pick<Props, "onToggleDone" | "onCopyStep" | "onCopyCheck" | "onImproveStep" | "onStepAction" | "onCommit" | "onToggleEdit">;

function StepCardBody(props: CardProps & { handle?: ReactNode }) {
  const { step, plan, dict, copy, lang, parallel, done, busy, message } = props;
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const colon = PUNCT[lang].colon;
  const stepName = (n: number) => fill(dict.stepLabel, { n });
  const headingId = `flow-step-${step.key}${props.overlay ? "-overlay" : ""}`;
  const origin =
    step.origin === "edited" ? copy.originEdited : step.origin === "regenerated" ? copy.originRegenerated : step.origin === "split" ? copy.originSplit : null;

  async function copyPrompt() {
    if (!(await props.onCopyStep(step))) return;
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  }

  return (
    <article
      aria-labelledby={headingId}
      aria-busy={busy ? "true" : undefined}
      className="flow-node surface flex h-full flex-col p-4"
      data-glass-hover
      data-done={done ? "true" : undefined}
      data-busy={busy ? "true" : undefined}
      data-overlay={props.overlay ? "true" : undefined}
    >
      <header className="flex items-start gap-2.5">
        {props.handle}
        <span className="flow-node-num" aria-hidden="true">
          {done ? <CheckIcon /> : step.id}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
            {stepName(step.id)}
            {parallel ? <span className="ml-2 normal-case tracking-normal text-ink-muted">· {dict.parallelTag}</span> : null}
          </p>
          <h3 id={headingId} className="mt-0.5 break-words font-title text-base font-semibold leading-snug">
            {step.title}
          </h3>
        </div>
        {props.overlay ? null : (
          <StepMenu
            step={step}
            plan={plan}
            dict={dict}
            copy={copy}
            busy={Boolean(busy)}
            locked={props.locked}
            aiUnavailable={props.aiUnavailable}
            onAction={props.onStepAction}
            onCommit={props.onCommit}
            onEditSteps={props.onToggleEdit}
          />
        )}
      </header>

      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.goal}</p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="badge badge-accent" title={step.route.reason || undefined}>
          {dict.bestAi}
          {colon}
          {step.route.productLabel}
        </span>
        {step.dependsOn.length > 0 ? (
          <span className="badge badge-neutral">{fill(dict.usesLabel, { steps: joinIds(step.dependsOn, plan.lang, dict.and, stepName) })}</span>
        ) : null}
        {origin ? <span className="badge badge-neutral">{origin}</span> : null}
      </div>
      {step.route.reason ? <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-faint">{step.route.reason}</p> : null}

      <details className="flow-prompt mt-3">
        <summary className="cursor-pointer select-none text-xs font-medium text-ink-muted">{dict.showPrompt}</summary>
        <pre className="prompt-block mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface-raised p-3" data-lenis-prevent>
          {step.prompt}
        </pre>
      </details>

      <p className="mt-3 text-xs text-ink-muted">
        <span className="font-medium text-ink">{dict.outputLabel}</span>
        {colon}
        {step.output}
      </p>

      {step.gate ? <GateChip step={step} lang={lang} copy={copy} onCopyCheck={props.onCopyCheck} /> : null}

      {busy ? (
        <p className="flow-node-busy mt-3 text-xs text-ink-muted" role="status">
          {busy === "split" ? copy.splitting : copy.regenerating}
        </p>
      ) : message ? (
        <p className="mt-3 text-xs leading-relaxed text-ink-muted" role="status">
          {message}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
        <button type="button" onClick={copyPrompt} className="btn btn-ghost h-8 px-3 text-xs" aria-describedby={headingId}>
          <span aria-live="polite">{copiedPrompt ? dict.copied : dict.copyPrompt}</span>
        </button>
        <button type="button" onClick={() => props.onImproveStep(step)} className="btn btn-ghost h-8 px-3 text-xs" aria-describedby={headingId}>
          {dict.improveStep}
        </button>
        <label className="ml-auto inline-flex cursor-pointer select-none items-center gap-1.5 text-xs text-ink-muted">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--success)]"
            checked={done}
            onChange={() => props.onToggleDone(step.key)}
            aria-label={fill(dict.doneAria, { n: step.id })}
          />
          {dict.markDone}
        </label>
      </div>
    </article>
  );
}

function SortableStep(props: CardProps & { index: number }) {
  const { step, sortable, copy } = props;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.key, disabled: !sortable });
  const handle = props.parallel ? (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="flow-handle"
      data-cursor="drag"
      aria-label={fill(copy.dragHandle, { n: step.id })}
      disabled={!sortable}
      {...(sortable ? attributes : {})}
      {...(sortable ? listeners : {})}
    >
      <GripIcon />
    </button>
  ) : undefined;
  return (
    <li
      ref={setNodeRef}
      className="flow-node-wrap"
      data-flow-node={step.key}
      data-dragging={isDragging ? "true" : undefined}
      style={{ ["--flow-i" as string]: props.index, transform: CSS.Translate.toString(transform), transition }}
      onPointerEnter={() => props.onActivate(step.key)}
      onPointerLeave={() => props.onActivate(null)}
      onFocus={() => props.onActivate(step.key)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) props.onActivate(null);
      }}
    >
      <StepCardBody {...props} handle={handle} />
    </li>
  );
}

// ── The tree ─────────────────────────────────────────────────────────────────

export default function FlowTree(props: Props) {
  const { plan, dict, copy, lang, done, editing } = props;
  const treeRef = useRef<HTMLElement | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const wide = useWideTree();
  const reduced = useReducedMotion();
  const dndId = useId();

  const parallelIds = new Set(plan.levels.filter((row) => row.length > 1).flat());
  const doneCount = plan.steps.filter((s) => done.has(s.key)).length;
  const gates = plan.steps.filter((s) => s.gate).length;
  const total = plan.steps.length;
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  const levelOf = useMemo(() => new Map(plan.steps.map((s) => [s.key, s.level])), [plan]);
  const locked = Boolean(props.locked);
  const sortable = wide && !editing && !locked;
  let order = 0;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Drops only land on siblings of the same row: every drop is valid.
  const sameRow: CollisionDetection = (args) => {
    const level = levelOf.get(String(args.active.id));
    return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => levelOf.get(String(c.id)) === level) });
  };

  const titleOf = (id: UniqueIdentifier) => stepByKey(plan, String(id))?.title ?? "";
  const rowPos = (activeId: UniqueIdentifier, overId: UniqueIdentifier | undefined) => {
    const step = stepByKey(plan, String(activeId));
    const row = step ? plan.steps.filter((s) => s.level === step.level) : [];
    const at = overId ? row.findIndex((s) => s.key === String(overId)) : -1;
    return { n: (at >= 0 ? at : row.findIndex((s) => s.key === String(activeId))) + 1, total: row.length };
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => fill(copy.announcePicked, { n: stepByKey(plan, String(active.id))?.id ?? "", title: titleOf(active.id) }),
    onDragOver: ({ active, over }) => (over ? fill(copy.announceMoved, { title: titleOf(active.id), ...rowPos(active.id, over.id) }) : undefined),
    onDragEnd: ({ active, over }) => fill(copy.announceDropped, { title: titleOf(active.id), n: rowPos(active.id, over?.id).n }),
    onDragCancel: () => copy.announceCancelled,
  };

  function onDragStart(e: DragStartEvent) {
    setDragKey(String(e.active.id));
    setActiveKey(null);
  }

  function onDragEnd(e: DragEndEvent) {
    setDragKey(null);
    const overKey = e.over ? String(e.over.id) : null;
    const key = String(e.active.id);
    if (!overKey || overKey === key) return;
    const to = plan.steps.findIndex((s) => s.key === overKey);
    const next = moveStep(plan, key, to);
    if (next && next !== plan) props.onCommit(next, "reorder");
  }

  async function copyAll() {
    if (!(await props.onCopyAll())) return;
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1800);
  }

  const sourceBadge =
    plan.source === "ai" ? fill(dict.sourceAi, { model: claudeModelName(plan.model) }) : plan.source === "example" ? copy.sourceExample : dict.sourceBasic;
  const dragStep = dragKey ? stepByKey(plan, dragKey) : undefined;

  const cardProps = (step: FlowStep): CardProps => ({
    step,
    plan,
    dict,
    copy,
    lang,
    parallel: parallelIds.has(step.id),
    sortable,
    done: done.has(step.key),
    busy: props.busy[step.key],
    locked,
    message: props.stepMessages[step.key],
    aiUnavailable: props.aiUnavailable,
    onActivate: setActiveKey,
    onToggleDone: props.onToggleDone,
    onCopyStep: props.onCopyStep,
    onCopyCheck: props.onCopyCheck,
    onImproveStep: props.onImproveStep,
    onStepAction: props.onStepAction,
    onCommit: props.onCommit,
    onToggleEdit: props.onToggleEdit,
  });

  return (
    <section ref={treeRef} aria-label={dict.treeAria} className="flow-tree" data-dragging={dragKey ? "true" : undefined}>
      {/* Root: the main task */}
      <div className="flow-root-card surface mx-auto max-w-3xl p-4 sm:p-5" data-flow-node="root">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
            <BranchIcon />
            {dict.rootLabel}
          </span>
          <span className={["badge", plan.source === "ai" ? "badge-accent" : "badge-neutral"].join(" ")}>{sourceBadge}</span>
          <span className="badge badge-neutral">{fill(dict.stepsCount, { n: total })}</span>
          {parallelIds.size > 0 ? <span className="badge badge-neutral">{fill(dict.parallelCount, { n: parallelIds.size })}</span> : null}
          {gates > 0 ? <span className="badge badge-neutral">{fill(copy.gatesCount, { n: gates })}</span> : null}
        </div>

        <p className="mt-3 line-clamp-6 whitespace-pre-wrap break-words font-title text-lg font-semibold leading-snug">{plan.task}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{plan.summary}</p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span aria-live="polite">{fill(dict.progress, { done: doneCount, total })}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-soft" aria-hidden="true">
            <div className="flow-progress h-full rounded-full" style={{ width: `${total ? Math.round((doneCount / total) * 100) : 0}%` }} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={copyAll} className="btn btn-primary h-9 px-4 text-sm">
            <span aria-live="polite">{copiedAll ? dict.copied : dict.copyAll}</span>
          </button>
          {props.saveState.status === "saved" ? (
            <Link href={`/${lang}/library?tab=flows`} className="btn btn-ghost h-9 px-4 text-sm">
              <CheckIcon />
              <span className="ml-1.5">
                {copy.saved} · {copy.openLibrary}
              </span>
            </Link>
          ) : (
            <button type="button" onClick={props.onSave} className="btn btn-ghost h-9 px-4 text-sm">
              {copy.saveToLibrary}
            </button>
          )}
          <button type="button" onClick={props.onToggleEdit} className="btn btn-ghost h-9 px-4 text-sm" disabled={locked && !editing}>
            {editing ? copy.doneEditing : copy.editSteps}
          </button>
          <button type="button" onClick={props.onEditTask} className="btn btn-ghost h-9 px-4 text-sm">
            {dict.editTask}
          </button>
          <button type="button" onClick={props.onNewTask} className="btn btn-ghost h-9 px-4 text-sm">
            {dict.newTask}
          </button>
        </div>
        {props.saveState.status === "error" ? (
          <p role="alert" className="mt-2 text-xs text-danger">
            {props.saveState.message}
          </p>
        ) : null}
      </div>

      {editing && props.editor ? (
        <div className="flow-editor-wrap">{props.editor}</div>
      ) : (
        <>
          <FlowEdges treeRef={treeRef} plan={plan} activeKey={activeKey} enabled={wide} />
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={sameRow}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragCancel={() => setDragKey(null)}
            accessibility={{ announcements, screenReaderInstructions: { draggable: copy.keyboardHint } }}
          >
            <ol className="flow-levels">
              {plan.levels.map((row, levelIndex) => {
                const cols = Math.min(row.length, 3);
                const joins = row.length > 1 && levelIndex < plan.levels.length - 1;
                const keys = row.map((id) => byId.get(id)?.key).filter((k): k is string => Boolean(k));
                return (
                  <li key={levelIndex} className="flow-level">
                    <SortableContext items={keys} strategy={horizontalListSortingStrategy}>
                      <ul
                        className="flow-row"
                        data-parallel={row.length > 1 ? "true" : undefined}
                        data-joins={joins ? "true" : undefined}
                        style={{ ["--flow-cols" as string]: cols }}
                      >
                        {row.map((id) => {
                          const step = byId.get(id);
                          if (!step) return null;
                          return <SortableStep key={step.key} index={order++} {...cardProps(step)} />;
                        })}
                      </ul>
                    </SortableContext>
                  </li>
                );
              })}
            </ol>
            <DragOverlay dropAnimation={reduced ? null : { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}>
              {dragStep ? (
                <div className="flow-node-wrap" data-overlay="true">
                  <StepCardBody {...cardProps(dragStep)} overlay handle={<span className="flow-handle" aria-hidden="true"><GripIcon /></span>} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </>
      )}
    </section>
  );
}
