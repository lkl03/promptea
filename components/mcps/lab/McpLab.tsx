"use client";

// components/mcps/lab/McpLab.tsx
//
// v2.1.1 — the MCP Lab (/mcps/new): the creator as a visual workbench instead
// of a three-step form.
//
//   Guide    the Promptea mascot walks through five steps and follows the
//            canvas: it moves on when a step is done (lib/mcps/creator/lab.ts).
//   Palette  predefined blocks (read a file, call an API, search…), each a tool
//            definition. Drag one onto the canvas or press it to add it.
//   Canvas   the server on top, then its blocks in order. A block opens in
//            place to edit its name, description and parameters; blocks are
//            reordered by dragging the handle, with the keyboard (space,
//            arrows, space) or with the Move up / Move down buttons.
//   Preview  LabPreview: what an AI client will list, the generated files and
//            the prompt for Claude Code, updated on every change.
//
// Everything runs in this browser: the files are generated and zipped here and
// nothing is uploaded. The one server call is the optional "Suggest blocks
// with AI" (POST /api/mcps/suggest), the same route with the same caps as
// v2.1.0; the Lab adds no request of its own.
//
// Dragging is never the only way: every drag has a button that does the same
// (WCAG 2.5.7), and each change is announced in a live region.

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import Mascot from "@/components/brand/Mascot";
import { pick, type Lang } from "@/lib/domain";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { BLOCK_KINDS, BLOCKS, blockNote } from "@/lib/mcps/creator/blocks";
import { generateProject } from "@/lib/mcps/creator/generate";
import {
  addBlock,
  applySite,
  plainTool,
  canAddTool,
  checkDraft,
  draftSiteHost,
  EMPTY_DRAFT,
  emptyParam,
  envName,
  GUIDE_STEPS,
  guideStep,
  mergeEnv,
  mergeSuggestion,
  moveTool,
  type Draft,
  type LabIssue,
  type ParamRow,
  type ToolRow,
} from "@/lib/mcps/creator/lab";
import { CREATOR_LIMITS, EXAMPLE_SPEC, PARAM_TYPES, packageName, paramName, toolName, type BlockKind, type ParamType } from "@/lib/mcps/creator/spec";
import type { SuggestNotice, SuggestResult } from "@/lib/mcps/creator/suggest";
import { createZip } from "@/lib/mcps/creator/zip";
import { fill, MC } from "../copy";
import { MCC, PARAM_TYPE_LABELS, SUGGEST_NOTICE_TEXT } from "../creatorCopy";
import { ShellText } from "../ShellText";
import { FU } from "./fromUrlCopy";
import FromUrlPanel, { type OkReport } from "./FromUrlPanel";
import { BlockIcon, ControlIcon } from "./LabIcons";
import { LAB } from "./labCopy";
import LabPreview, { type LabResult } from "./LabPreview";

const L = CREATOR_LIMITS;
type Notice = SuggestNotice | "rate";

const toolDndId = (key: number) => `tool:${key}`;
const blockDndId = (kind: BlockKind) => `block:${kind}`;

/** The pointer decides where a block lands; the keyboard (no pointer) sorts by the nearest block. */
const collision: CollisionDetection = (args) => {
  const isTool = (id: unknown) => String(id).startsWith("tool:");
  if (!args.pointerCoordinates) return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => isTool(c.id)) });
  // The canvas contains its blocks, so the pointer is inside both: a block wins.
  const hit = pointerWithin(args);
  return [...hit.filter((h) => isTool(h.id)), ...hit.filter((h) => !isTool(h.id))];
};

function Field({ id, label, required, hint, error, children }: { id: string; label: string; required?: boolean; hint?: string; error?: boolean; children: ReactNode }) {
  return (
    <div className="mcp-field" data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="mcp-label">
        {label}
        {required ? <span className="mcp-req" aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mcp-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function PaletteTile({ lang, kind, disabled, onAdd }: { lang: Lang; kind: BlockKind; disabled: boolean; onAdd: (kind: BlockKind) => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: blockDndId(kind), data: { type: "block", kind }, disabled });
  const b = BLOCKS[kind];
  // Pointer listeners only: on the keyboard this is a plain button (Enter or
  // space adds the block), not a drag source.
  const { onKeyDown: _dragKeys, ...pointer } = listeners ?? {};
  void _dragKeys;
  return (
    <li>
      <button
        ref={setNodeRef}
        type="button"
        className="lab-tile"
        data-kind={kind}
        data-dragging={isDragging ? "" : undefined}
        disabled={disabled}
        aria-label={fill(pick(lang, LAB.addBlock), { name: pick(lang, b.label) })}
        title={pick(lang, b.blurb)}
        onClick={() => onAdd(kind)}
        {...pointer}
      >
        <span className="lab-tile-icon">
          <BlockIcon kind={kind} />
        </span>
        <span className="lab-tile-text">
          <span className="lab-tile-label">{pick(lang, b.label)}</span>
          <span className="lab-tile-blurb">{pick(lang, b.blurb)}</span>
        </span>
        <span className="lab-tile-plus" aria-hidden="true">
          <ControlIcon name="plus" size={14} />
        </span>
      </button>
    </li>
  );
}

type CardProps = {
  lang: Lang;
  row: ToolRow;
  index: number;
  total: number;
  open: boolean;
  bad: (path: string) => boolean;
  dropBefore: boolean;
  /** v2.2.0: the host a site-bound tool reads; its parameters are fixed. */
  siteHost: string;
  onToggle: () => void;
  onPatch: (patch: Partial<ToolRow>) => void;
  onParam: (key: number, patch: Partial<ParamRow>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
};

function ToolCard({ lang, row, index, total, open, bad, dropBefore, siteHost, onToggle, onPatch, onParam, onMove, onRemove }: CardProps) {
  const bound = Boolean(row.binding);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: toolDndId(row.key), data: { type: "tool", key: row.key } });
  const tp = `tools.${index}`;
  const label = row.name || pick(lang, LAB.untitled);
  const fid = (k: string) => `lab-t${row.key}-${k}`;
  const invalid = bad(`${tp}.name`) || bad(`${tp}.description`) || row.params.some((_, pi) => bad(`${tp}.params.${pi}`));
  const note = row.fromBlock ? blockNote(row.kind, lang) : "";

  return (
    <li
      ref={setNodeRef}
      className="lab-card"
      data-kind={row.kind}
      data-open={open ? "" : undefined}
      data-dragging={isDragging ? "" : undefined}
      data-drop-before={dropBefore ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={label}
    >
      <div className="lab-card-head">
        <button ref={setActivatorNodeRef} type="button" className="lab-grip" aria-label={`${pick(lang, LAB.dragHandle)}: ${label}`} {...attributes} {...listeners}>
          <ControlIcon name="grip" />
        </button>
        <span className="lab-card-icon">
          <BlockIcon kind={row.kind} />
        </span>
        <span className="lab-card-main">
          <span className="lab-card-name">{label}</span>
          <span className="lab-card-desc">{row.description.trim() || pick(lang, LAB.noDescription)}</span>
          <span className="lab-card-chips">
            <span className="lab-chip" data-tone={row.readOnly ? "ok" : "warn"}>
              {pick(lang, row.readOnly ? LAB.readOnlyChip : LAB.changesChip)}
            </span>
            <span className="lab-chip">{row.params.length === 1 ? pick(lang, LAB.params1) : fill(pick(lang, LAB.paramsN), { n: row.params.length })}</span>
            {bound ? (
              <span className="lab-chip" data-tone="ok">
                {pick(lang, FU.worksChip)}
              </span>
            ) : null}
          </span>
        </span>
        <span className="lab-card-actions">
          <button type="button" className="lab-icon-btn" aria-label={`${pick(lang, LAB.moveUp)}: ${label}`} disabled={index === 0} onClick={() => onMove(-1)}>
            <ControlIcon name="up" />
          </button>
          <button type="button" className="lab-icon-btn" aria-label={`${pick(lang, LAB.moveDown)}: ${label}`} disabled={index === total - 1} onClick={() => onMove(1)}>
            <ControlIcon name="down" />
          </button>
          <button type="button" className="lab-icon-btn" data-tone="danger" aria-label={`${pick(lang, LAB.remove)}: ${label}`} onClick={onRemove}>
            <ControlIcon name="remove" />
          </button>
          <button type="button" id={fid("toggle")} className="btn btn-secondary h-9 px-3 lab-edit" aria-expanded={open} aria-controls={fid("editor")} onClick={onToggle}>
            {pick(lang, open ? LAB.close : LAB.edit)}
          </button>
        </span>
      </div>

      {open ? (
        <div id={fid("editor")} className="lab-editor">
          <div className="mcp-form-grid">
            <Field id={fid("name")} label={pick(lang, MCC.toolName)} required error={bad(`${tp}.name`)}>
              <input
                id={fid("name")}
                className="field mcp-input mcp-mono"
                value={row.name}
                maxLength={48}
                placeholder="get_forecast"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={bad(`${tp}.name`) || undefined}
                onChange={(e) => onPatch({ name: e.target.value })}
                onBlur={(e) => onPatch({ name: toolName(e.target.value) || e.target.value })}
              />
            </Field>
            <label className="mcp-check mcc-readonly">
              <input type="checkbox" checked={row.readOnly} disabled={bound} onChange={(e) => onPatch({ readOnly: e.target.checked })} />
              <span>{pick(lang, MCC.readOnly)}</span>
            </label>
            <div className="mcp-span">
              <Field id={fid("desc")} label={pick(lang, MCC.toolDescription)} required error={bad(`${tp}.description`)}>
                <textarea
                  id={fid("desc")}
                  className="field mcp-input mcp-textarea"
                  rows={2}
                  value={row.description}
                  maxLength={L.toolDescription}
                  aria-invalid={bad(`${tp}.description`) || undefined}
                  onChange={(e) => onPatch({ description: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <fieldset className="mcc-params">
            <legend className="mcp-legend">{pick(lang, MCC.params)}</legend>
            {row.params.length ? (
              <ol className="mcc-param-list">
                {row.params.map((p, pi) => {
                  const pp = `${tp}.params.${pi}`;
                  const plabel = `${fill(pick(lang, MCC.paramN), { n: pi + 1 })} · ${label}`;
                  const pid = (k: string) => `lab-p${p.key}-${k}`;
                  return (
                    <li key={p.key} className="mcc-param" data-invalid={bad(pp) || undefined} aria-label={plabel}>
                      <div className="mcc-param-row">
                        <div className="mcp-field mcc-p-name">
                          <label htmlFor={pid("name")} className="mcp-label">
                            {pick(lang, MCC.paramName)}
                          </label>
                          <input
                            id={pid("name")}
                            className="field mcp-input mcp-mono"
                            value={p.name}
                            maxLength={40}
                            placeholder="city"
                            spellCheck={false}
                            autoComplete="off"
                            aria-invalid={bad(pp) || undefined}
                            readOnly={bound}
                            onChange={(e) => onParam(p.key, { name: e.target.value })}
                            onBlur={(e) => onParam(p.key, { name: paramName(e.target.value) || e.target.value })}
                          />
                        </div>
                        <div className="mcp-field mcc-p-type">
                          <label htmlFor={pid("type")} className="mcp-label">
                            {pick(lang, MCC.paramType)}
                          </label>
                          <select id={pid("type")} className="field mcp-input mcp-select" value={p.type} disabled={bound} onChange={(e) => onParam(p.key, { type: e.target.value as ParamType })}>
                            {PARAM_TYPES.map((pt) => (
                              <option key={pt} value={pt}>
                                {pick(lang, PARAM_TYPE_LABELS[pt])}
                              </option>
                            ))}
                          </select>
                        </div>
                        <label className="mcp-check mcc-required">
                          <input type="checkbox" checked={p.required} disabled={bound} onChange={(e) => onParam(p.key, { required: e.target.checked })} />
                          <span>{pick(lang, MCC.paramRequired)}</span>
                        </label>
                        <button
                          type="button"
                          className="btn btn-ghost h-11 px-3 mcc-param-remove"
                          hidden={bound}
                          aria-label={`${pick(lang, MCC.removeParam)}: ${p.name || plabel}`}
                          onClick={() => onPatch({ params: row.params.filter((x) => x.key !== p.key) })}
                        >
                          {pick(lang, MCC.removeParam)}
                        </button>
                      </div>
                      <div className="mcc-param-row2">
                        <div className="mcp-field">
                          <label htmlFor={pid("desc")} className="mcp-label">
                            {pick(lang, MCC.paramDescription)}
                          </label>
                          <input id={pid("desc")} className="field mcp-input" value={p.description} maxLength={L.paramDescription} onChange={(e) => onParam(p.key, { description: e.target.value })} />
                        </div>
                        {p.type === "enum" ? (
                          <div className="mcp-field">
                            <label htmlFor={pid("values")} className="mcp-label">
                              {pick(lang, MCC.enumValues)}
                            </label>
                            <input
                              id={pid("values")}
                              className="field mcp-input mcp-mono"
                              value={p.values}
                              placeholder="metric, imperial"
                              spellCheck={false}
                              aria-invalid={bad(pp) || undefined}
                              readOnly={bound}
                              onChange={(e) => onParam(p.key, { values: e.target.value })}
                            />
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mcp-hint">{pick(lang, MCC.noParams)}</p>
            )}
            {bound ? null : (
              <button type="button" className="btn btn-ghost h-10 px-4 mcc-add" disabled={row.params.length >= L.params} onClick={() => onPatch({ params: [...row.params, emptyParam()] })}>
                + {pick(lang, MCC.addParam)}
              </button>
            )}
          </fieldset>

          {bound ? <p className="lab-how">{fill(pick(lang, FU.worksNote), { host: siteHost })}</p> : null}

          {note ? (
            <p className="lab-how">
              <strong>{pick(lang, LAB.howTitle)}.</strong> {note}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

const GUIDE = [
  { title: LAB.g1, body: LAB.g1Body, target: "lab-name" },
  { title: LAB.g2, body: LAB.g2Body, target: "lab-palette" },
  { title: LAB.g3, body: LAB.g3Body, target: "lab-canvas" },
  { title: LAB.g4, body: LAB.g4Body, target: "lab-preview" },
  { title: LAB.g5, body: LAB.g5Body, target: "lab-download" },
] as const;

export default function McpLab({ lang }: { lang: Lang }) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [idea, setIdea] = useState("");
  const [ideaError, setIdeaError] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const [envInput, setEnvInput] = useState("");
  const [sawPreview, setSawPreview] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [peek, setPeek] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [drag, setDrag] = useState<{ type: "block"; kind: BlockKind } | { type: "tool"; key: number } | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [lastValid, setLastValid] = useState<LabResult | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const [, bump] = useState(0);
  /** Move the focus to an element after the next render (it may not be mounted yet). */
  const focusOn = (id: string) => {
    pendingFocus.current = id;
    bump((n) => n + 1);
  };
  const uid = useId();

  const { spec, issues } = useMemo(() => checkDraft(draft), [draft]);
  const result = useMemo<LabResult | null>(() => (spec ? { spec, files: generateProject(spec) } : null), [spec]);
  // The preview keeps the last complete project while a field is being edited.
  if (result && result !== lastValid) setLastValid(result);
  const shown = result ?? (draft.tools.length ? lastValid : null);

  const invalid = useMemo(() => new Set(issues.map((i) => i.id as string)), [issues]);
  const bad = (path: string) => showErrors && invalid.has(path);
  const step = guideStep({ draft, valid: spec !== null, sawPreview, downloaded });
  const full = !canAddTool(draft);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  });

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const patchTool = (key: number, patch: Partial<ToolRow>) => setDraft((d) => ({ ...d, tools: d.tools.map((t) => (t.key === key ? { ...t, ...patch } : t)) }));
  const patchParam = (toolKey: number, key: number, patch: Partial<ParamRow>) =>
    setDraft((d) => ({ ...d, tools: d.tools.map((t) => (t.key === toolKey ? { ...t, params: t.params.map((p) => (p.key === key ? { ...p, ...patch } : p)) } : t)) }));

  function add(kind: BlockKind, index?: number) {
    const out = addBlock(draft, kind, lang, index);
    if (!out) {
      setAnnouncement(fill(pick(lang, LAB.full), { n: L.tools }));
      return;
    }
    setDraft(out.draft);
    setDownloaded(false);
    // A blank block opens at once: it has nothing useful until it is written.
    if (kind === "custom") {
      setOpenKey(out.row.key);
      pendingFocus.current = `lab-t${out.row.key}-name`;
    }
    setAnnouncement(fill(pick(lang, LAB.annAdded), { name: pick(lang, BLOCKS[kind].label), n: out.index + 1, total: out.draft.tools.length }));
  }

  function move(index: number, to: number) {
    const row = draft.tools[index];
    if (!row || to < 0 || to >= draft.tools.length) return;
    setDraft(moveTool(draft, index, to));
    setAnnouncement(fill(pick(lang, LAB.annMoved), { name: row.name || pick(lang, LAB.untitled), n: to + 1, total: draft.tools.length }));
  }

  function remove(row: ToolRow) {
    setDraft((d) => ({ ...d, tools: d.tools.filter((t) => t.key !== row.key) }));
    if (openKey === row.key) setOpenKey(null);
    setAnnouncement(fill(pick(lang, LAB.annRemoved), { name: row.name || pick(lang, LAB.untitled) }));
    pendingFocus.current = "lab-canvas";
  }

  function onDragStart(e: DragStartEvent) {
    const data = e.active.data.current as { type: "block"; kind: BlockKind } | { type: "tool"; key: number } | undefined;
    setDrag(data ?? null);
  }
  function onDragOver(e: DragOverEvent) {
    setOverId(e.over ? String(e.over.id) : null);
  }
  function onDragEnd(e: DragEndEvent) {
    const active = drag;
    setDrag(null);
    setOverId(null);
    const over = e.over ? String(e.over.id) : null;
    if (!active || !over) return;
    const overIndex = draft.tools.findIndex((t) => toolDndId(t.key) === over);
    if (active.type === "block") {
      add(active.kind, overIndex >= 0 ? overIndex : undefined);
      return;
    }
    const from = draft.tools.findIndex((t) => t.key === active.key);
    if (from >= 0 && overIndex >= 0 && from !== overIndex) move(from, overIndex);
  }

  function ideaOk(): boolean {
    const ok = idea.trim().length >= L.minIdea;
    setIdeaError(!ok);
    return ok;
  }

  async function suggest() {
    if (suggesting || !ideaOk()) return;
    setSuggesting(true);
    setNotice(null);
    let out: SuggestResult | null = null;
    let rate = false;
    try {
      const res = await fetch("/api/mcps/suggest", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({ idea: idea.trim(), lang }),
      });
      if (res.status === 429) rate = true;
      else if (res.ok) out = (await res.json()) as SuggestResult;
    } catch {
      out = null;
    }
    setSuggesting(false);
    if (rate) {
      setNotice({ tone: "warn", text: SUGGEST_NOTICE_TEXT.rate[lang] });
      return;
    }
    trackProductEvent({ name: "MCP Tools Suggested", lang, source: out?.source === "ai" ? "ai" : "none" });
    if (out?.source === "ai") {
      const merged = mergeSuggestion(draft, { name: out.name || packageName(idea.split(/\s+/).slice(0, 3).join(" ")), description: out.description || idea.trim().slice(0, L.description), tools: out.tools, env: out.env });
      setDraft(merged.draft);
      setDownloaded(false);
      setNotice({ tone: "ok", text: fill(pick(lang, LAB.suggestedN), { n: merged.added }) });
    } else {
      const why: Notice = out?.source === "none" ? out.notice : "error";
      setNotice({ tone: "warn", text: SUGGEST_NOTICE_TEXT[why][lang] });
      // No AI answer: keep the idea as the description, so it is not typed twice.
      setDraft((d) => (d.description ? d : { ...d, description: idea.trim().slice(0, L.description) }));
    }
  }

  /** v2.2.0: the tools chosen in "Start from a page" go onto the canvas; they already work. */
  function addFromSite(report: OkReport, chosen: OkReport["tools"]) {
    const applied = applySite(draft, {
      origin: report.site.origin,
      name: report.name,
      description: report.description,
      tools: chosen.map(plainTool),
    });
    setDraft(applied.draft);
    setDownloaded(false);
    const text = fill(pick(lang, FU.added), { n: applied.added, host: report.site.host }) + (applied.replaced ? ` ${pick(lang, FU.replaced)}` : "");
    setNotice({ tone: "ok", text });
    setAnnouncement(text);
    pendingFocus.current = "lab-name";
  }

  function loadExample() {
    const merged = mergeSuggestion(draft, EXAMPLE_SPEC);
    setDraft(merged.draft);
    setDownloaded(false);
    setNotice(null);
    setAnnouncement(fill(pick(lang, LAB.annAdded), { name: EXAMPLE_SPEC.name, n: merged.draft.tools.length, total: merged.draft.tools.length }));
  }

  function addEnv() {
    const name = envName(envInput);
    if (!name) return;
    setDraft((d) => ({ ...d, env: mergeEnv(d.env, [name]) }));
    setEnvInput("");
  }

  function goToIssue(issue: LabIssue) {
    setShowErrors(true);
    if ("tool" in issue) {
      const row = draft.tools[issue.tool];
      if (!row) return;
      setOpenKey(row.key);
      const param = "param" in issue ? row.params[issue.param] : undefined;
      focusOn(param ? `lab-p${param.key}-name` : `lab-t${row.key}-${issue.id.endsWith(".description") ? "desc" : "name"}`);
    } else {
      focusOn(issue.id === "tools" ? "lab-palette" : issue.id === "env" ? "lab-env-input" : `lab-${issue.id}`);
    }
  }

  function issueText(issue: LabIssue): string {
    if ("param" in issue) return fill(pick(lang, LAB.issParam), { n: issue.tool + 1, m: issue.param + 1 });
    if ("tool" in issue) return fill(pick(lang, issue.id.endsWith(".description") ? LAB.issToolDescription : LAB.issToolName), { n: issue.tool + 1 });
    return pick(lang, issue.id === "name" ? LAB.issName : issue.id === "description" ? LAB.issDescription : issue.id === "env" ? LAB.issEnv : LAB.issTools);
  }

  function download() {
    if (!result) {
      setShowErrors(true);
      if (issues[0]) goToIssue(issues[0]);
      return;
    }
    const { spec: s, files } = result;
    const zip = createZip(files.map((f) => ({ path: `${s.name}/${f.path}`, content: f.content })));
    const url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${s.name}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    trackProductEvent({ name: "MCP Creator Downloaded", lang, tools: s.tools.length });
    setSawPreview(true);
    setDownloaded(true);
  }

  function startOver() {
    if (draft.tools.length && !window.confirm(pick(lang, LAB.startOverConfirm))) return;
    setDraft(EMPTY_DRAFT);
    setOpenKey(null);
    setShowErrors(false);
    setIdea("");
    setNotice(null);
    setDownloaded(false);
    setSawPreview(false);
    setLastValid(null);
    setPeek(null);
    pendingFocus.current = "lab-name";
  }

  const siteHost = draftSiteHost(draft);
  const shownStep = peek ?? Math.min(step, GUIDE_STEPS);
  const guide = GUIDE[shownStep - 1]!;
  const allDone = step > GUIDE_STEPS && peek === null;
  const dragRow = drag?.type === "tool" ? draft.tools.find((t) => t.key === drag.key) : undefined;
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="lab">
      {/* ── Guide ─────────────────────────────────────────────────────────── */}
      <section className="surface lab-guide" aria-labelledby={`${uid}-guide`}>
        <h2 id={`${uid}-guide`} className="sr-only">
          {pick(lang, LAB.guide)}
        </h2>
        <div className="lab-guide-mascot" data-mood={allDone ? "done" : undefined} aria-hidden="true">
          <Mascot interactive={false} className="lab-mascot" />
        </div>
        <div className="lab-bubble">
          <p className="lab-kicker">{allDone ? `${pick(lang, LAB.g5)} ✓` : fill(pick(lang, LAB.stepOf), { n: shownStep })}</p>
          <p className="lab-bubble-title">{allDone ? pick(lang, MCC.readyTitle) : pick(lang, guide.title)}</p>
          <p className="lab-bubble-body" aria-live="polite">
            {allDone ? pick(lang, LAB.gDone) : pick(lang, guide.body)}
          </p>
          {!allDone ? (
            <button
              type="button"
              className="btn btn-ghost h-9 px-3 lab-showme"
              onClick={() => {
                focusOn(guide.target);
              }}
            >
              {pick(lang, LAB.showMe)} →
            </button>
          ) : null}
        </div>
        <ol className="lab-steps" aria-label={pick(lang, LAB.guide)}>
          {GUIDE.map((g, i) => {
            const n = i + 1;
            const done = n < step;
            return (
              <li key={n}>
                <button type="button" className="lab-step" data-state={done ? "done" : n === step ? "current" : "todo"} aria-current={n === shownStep ? "step" : undefined} onClick={() => setPeek(n === step ? null : n)}>
                  <span className="lab-step-n" aria-hidden="true">
                    {done ? <ControlIcon name="check" size={13} /> : n}
                  </span>
                  <span className="lab-step-label">
                    {pick(lang, g.title)}
                    {done ? <span className="sr-only"> ({pick(lang, LAB.stepDone)})</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <FromUrlPanel lang={lang} room={L.tools - draft.tools.filter((t) => !t.binding).length} onAdd={addFromSite} />

      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setDrag(null);
          setOverId(null);
        }}
        accessibility={{
          screenReaderInstructions: { draggable: pick(lang, LAB.dndInstructions) },
          announcements: {
            onDragStart: ({ active }) => {
              const row = draft.tools.find((t) => toolDndId(t.key) === String(active.id));
              return row ? fill(pick(lang, LAB.annPicked), { name: row.name || pick(lang, LAB.untitled) }) : undefined;
            },
            onDragOver: () => undefined,
            onDragEnd: () => undefined,
            onDragCancel: () => pick(lang, LAB.annCancelled),
          },
        }}
      >
        <div className="lab-grid">
          {/* ── Palette ─────────────────────────────────────────────────── */}
          <section className="surface lab-palette" aria-labelledby={`${uid}-pal`}>
            <h2 id={`${uid}-pal`} className="lab-h">
              {pick(lang, LAB.palette)}
            </h2>
            <p className="lab-hint">{pick(lang, full ? LAB.full : LAB.paletteHint).replace("{n}", String(L.tools))}</p>
            <ul className="lab-tiles" id="lab-palette" tabIndex={-1} aria-labelledby={`${uid}-pal`}>
              {BLOCK_KINDS.map((kind) => (
                <PaletteTile key={kind} lang={lang} kind={kind} disabled={full} onAdd={(k) => add(k)} />
              ))}
            </ul>

            <details className="lab-idea">
              <summary>{pick(lang, LAB.ideaTitle)}</summary>
              <div className="mcp-field" data-invalid={ideaError ? "" : undefined}>
                <label htmlFor="lab-idea" className="mcp-label">
                  {pick(lang, LAB.ideaLabel)}
                </label>
                <textarea
                  id="lab-idea"
                  className="field mcp-input mcp-textarea mcc-idea"
                  value={idea}
                  rows={3}
                  maxLength={L.idea}
                  placeholder={pick(lang, MCC.ideaPlaceholder)}
                  aria-describedby="lab-idea-hint"
                  aria-invalid={ideaError || undefined}
                  onChange={(e) => {
                    setIdea(e.target.value);
                    if (ideaError && e.target.value.trim().length >= L.minIdea) setIdeaError(false);
                  }}
                />
                <p id="lab-idea-hint" className="mcp-hint">
                  {ideaError ? fill(pick(lang, MCC.ideaShort), { n: L.minIdea }) : pick(lang, MCC.aiPrivacy)}
                </p>
              </div>
              <div className="lab-idea-actions">
                <button type="button" className="btn btn-secondary h-10 px-4" onClick={() => void suggest()} disabled={suggesting || full} aria-busy={suggesting || undefined}>
                  {suggesting ? <span className="mcc-spinner" aria-hidden="true" /> : null}
                  {pick(lang, suggesting ? MCC.suggesting : LAB.suggest)}
                </button>
                <button type="button" className="btn btn-ghost h-10 px-3" onClick={loadExample} disabled={suggesting || full}>
                  {pick(lang, MCC.example)}
                </button>
              </div>
            </details>
            <p className="lab-notice" role="status" data-tone={notice?.tone}>
              {notice?.text ?? ""}
            </p>
          </section>

          {/* ── Canvas ──────────────────────────────────────────────────── */}
          <section className="lab-canvas-col" aria-labelledby={`${uid}-canvas`}>
            <h2 id={`${uid}-canvas`} className="sr-only">
              {pick(lang, LAB.canvas)}
            </h2>
            <div className="surface lab-server" data-invalid={bad("name") || bad("description") || bad("env") ? "" : undefined}>
              <div className="lab-server-head">
                <span className="lab-server-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3.5" width="14" height="5" rx="1.6" />
                    <rect x="3" y="11.5" width="14" height="5" rx="1.6" />
                    <path d="M6 6h.01M6 14h.01" strokeWidth="2" />
                  </svg>
                </span>
                <span className="lab-kicker">{pick(lang, LAB.serverNode)}</span>
                <span className="lab-server-name">{draft.name.trim() || pick(lang, LAB.serverUnnamed)}</span>
              </div>
              <div className="mcp-form-grid">
                <Field id="lab-name" label={pick(lang, MCC.name)} required hint={pick(lang, MCC.nameHint)} error={bad("name")}>
                  <input
                    id="lab-name"
                    className="field mcp-input mcp-mono"
                    value={draft.name}
                    maxLength={L.name}
                    placeholder="weather-mcp"
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={bad("name") || undefined}
                    aria-describedby="lab-name-hint"
                    onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                    onBlur={(e) => setDraft((d) => ({ ...d, name: packageName(e.target.value) || e.target.value }))}
                  />
                </Field>
                <Field id="lab-description" label={pick(lang, MCC.description)} required hint={pick(lang, MCC.descriptionHint)} error={bad("description")}>
                  <textarea
                    id="lab-description"
                    className="field mcp-input mcp-textarea"
                    value={draft.description}
                    maxLength={L.description}
                    rows={2}
                    aria-invalid={bad("description") || undefined}
                    aria-describedby="lab-description-hint"
                    onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                  />
                </Field>
              </div>
              <div className="lab-env" data-invalid={bad("env") ? "" : undefined}>
                <span className="mcp-label" id={`${uid}-env`}>
                  {pick(lang, LAB.envChips)}
                </span>
                {draft.env.length ? (
                  <ul className="lab-env-list" aria-labelledby={`${uid}-env`}>
                    {draft.env.map((e) => (
                      <li key={e} className="lab-env-chip">
                        <code>{e}</code>
                        <button type="button" className="lab-env-x" aria-label={fill(pick(lang, LAB.envRemove), { name: e })} onClick={() => setDraft((d) => ({ ...d, env: d.env.filter((x) => x !== e) }))}>
                          <ControlIcon name="remove" size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mcp-hint">{pick(lang, LAB.envNone)}</p>
                )}
                {draft.env.length < L.env ? (
                  <div className="lab-env-add">
                    <label htmlFor="lab-env-input" className="sr-only">
                      {pick(lang, LAB.envAddLabel)}
                    </label>
                    <input
                      id="lab-env-input"
                      className="field mcp-input mcp-mono"
                      value={envInput}
                      placeholder="API_KEY"
                      spellCheck={false}
                      autoComplete="off"
                      maxLength={64}
                      onChange={(e) => setEnvInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addEnv();
                        }
                      }}
                    />
                    <button type="button" className="btn btn-ghost h-10 px-3" onClick={addEnv} disabled={!envName(envInput)}>
                      {pick(lang, LAB.envAdd)}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lab-wire" aria-hidden="true" />

            <CanvasDrop lang={lang} active={drag?.type === "block"} empty={draft.tools.length === 0} label={pick(lang, LAB.blocksOnCanvas)}>
              <SortableContext items={draft.tools.map((t) => toolDndId(t.key))} strategy={verticalListSortingStrategy}>
                {draft.tools.map((row, index) => (
                  <ToolCard
                    key={row.key}
                    lang={lang}
                    row={row}
                    index={index}
                    total={draft.tools.length}
                    open={openKey === row.key}
                    bad={bad}
                    dropBefore={drag?.type === "block" && overId === toolDndId(row.key)}
                    siteHost={siteHost}
                    onToggle={() => setOpenKey((k) => (k === row.key ? null : row.key))}
                    onPatch={(patch) => patchTool(row.key, patch)}
                    onParam={(key, patch) => patchParam(row.key, key, patch)}
                    onMove={(dir) => move(index, index + dir)}
                    onRemove={() => remove(row)}
                  />
                ))}
              </SortableContext>
            </CanvasDrop>

            <div className="surface lab-dock" id="lab-download" tabIndex={-1}>
              {issues.length ? (
                <div className="lab-issues">
                  <p className="lab-issues-title" id={`${uid}-issues`}>
                    {pick(lang, LAB.issuesTitle)}
                  </p>
                  <ul aria-labelledby={`${uid}-issues`}>
                    {issues.slice(0, 5).map((issue) => (
                      <li key={issue.id}>
                        <button type="button" className="lab-issue" onClick={() => goToIssue(issue)}>
                          <span>{issueText(issue)}</span>
                          <span className="lab-issue-go" aria-hidden="true">
                            {pick(lang, LAB.fix)} →
                          </span>
                        </button>
                      </li>
                    ))}
                    {issues.length > 5 ? <li className="mcp-hint">+{issues.length - 5}</li> : null}
                  </ul>
                </div>
              ) : (
                <p className="lab-ready" role="status">
                  <ControlIcon name="check" /> {fill(pick(lang, LAB.ready), { files: result?.files.length ?? 0 })}
                </p>
              )}
              <div className="lab-dock-actions">
                <button type="button" className="btn btn-primary h-11 px-5 lab-download" onClick={download} aria-disabled={!result || undefined} data-blocked={!result ? "" : undefined}>
                  <ControlIcon name="download" />
                  {result ? `${pick(lang, MCC.download)} · ${result.spec.name}` : pick(lang, MCC.download)}
                </button>
                <button type="button" className="btn btn-ghost h-11 px-3" onClick={startOver}>
                  {pick(lang, MCC.startOver)}
                </button>
              </div>
              <p className="mcp-hint" role="status">
                {downloaded ? `${pick(lang, MCC.downloaded)} ✓` : pick(lang, MCC.localNote)}
              </p>
            </div>

            {downloaded && result ? (
              <div className="surface mcp-form-block lab-next">
                <h3 className="mcc-sub">{pick(lang, MCC.nextTitle)}</h3>
                <ol className="mcc-next">
                  <li>{pick(lang, MCC.next1)}</li>
                  <li>
                    {pick(lang, MCC.next2)}
                    <pre className="rs-prompt mcp-code mcc-cmd" data-format="shell">
                      <code>
                        <ShellText text={`cd ${result.spec.name}\nnpm install\nnpm run build`} />
                      </code>
                    </pre>
                  </li>
                  <li>{pick(lang, MCC.next3)}</li>
                  <li>{pick(lang, MCC.next4)}</li>
                </ol>
                <Link href={`/${lang}/mcps`} className="btn btn-ghost h-10 px-3">
                  {pick(lang, MC.allMcps)}
                </Link>
              </div>
            ) : null}
          </section>

          {/* ── Preview ─────────────────────────────────────────────────── */}
          <div className="lab-preview-col">
            <LabPreview lang={lang} result={shown} stale={!result && shown !== null} onInteract={() => setSawPreview(true)} />
          </div>
        </div>

        <DragOverlay dropAnimation={reduceMotion ? null : undefined}>
          {drag?.type === "block" ? (
            <div className="lab-ghost" data-kind={drag.kind}>
              <BlockIcon kind={drag.kind} />
              {pick(lang, BLOCKS[drag.kind].label)}
            </div>
          ) : dragRow ? (
            <div className="lab-ghost" data-kind={dragRow.kind}>
              <BlockIcon kind={dragRow.kind} />
              {dragRow.name || pick(lang, LAB.untitled)}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function CanvasDrop({ lang, active, empty, label, children }: { lang: Lang; active: boolean; empty: boolean; label: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas" });
  return (
    <div ref={setNodeRef} className="lab-canvas" id="lab-canvas" tabIndex={-1} data-active={active ? "" : undefined} data-over={isOver ? "" : undefined} data-empty={empty ? "" : undefined}>
      <ol className="lab-cards" aria-label={label}>
        {children}
      </ol>
      {empty || active ? <p className="lab-drop">{pick(lang, active ? LAB.dropHere : LAB.empty)}</p> : null}
    </div>
  );
}
