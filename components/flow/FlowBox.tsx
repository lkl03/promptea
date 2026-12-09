"use client";

// components/flow/FlowBox.tsx
//
// v1.8.9 — Prompt flow: the main-task editor, the call to /api/flow and the
// tree. The task is shared with the other modes through the same
// sessionStorage form state (switching modes never loses text), and the last
// flow is kept in sessionStorage so "Improve in the analyzer" and back does not
// lose it. Nothing is sent before the visitor presses the button.
//
// v2.0.0 (Flujo v2):
// - the plan is v2 (stable step keys, gates, checks); "done" is a set of keys,
//   so it survives every renumbering edit. Stored v1 flows are migrated;
// - `?example=<id>` (from a guide) and the example chips open a prearmed
//   plan from /api/flow/example: no AI, no quota. The URL is cleaned with
//   history.replaceState so a refresh keeps the visitor's edits;
// - per-step Regenerate / Split go through /api/flow/step (their own
//   `flow_step` budget); edits that change a step's text re-route it with
//   the same endpoint's free "route" action (the matcher stays on the server);
// - "Edit steps" (FlowEditor), exports (FlowExport), and an explicit
//   "Save to Library" (lib/library/flowsClientStore);
// - telemetry: Flow Created (ai/basic only), Flow Example Opened, Flow
//   Edited, Flow Exported, Flow Saved.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PromptEditor from "@/components/analyzer/PromptEditor";
import FlowTree, { type SaveState } from "./FlowTree";
import FlowEditor, { type CommitOptions } from "./FlowEditor";
import FlowExport from "./FlowExport";
import type { StepAction } from "./StepMenu";
import { copyText, stepByKey } from "./hooks";
import { trackAppEvent } from "@/lib/telemetry/appEvents.client";
import { trackProductEvent, type FlowEditAction } from "@/lib/analytics/productEvents";
import { HANDOFF_KEY, type HandoffPayload } from "@/lib/matcher/handoff";
import { flowToMarkdown } from "@/lib/flow/markdown";
import { briefTitle, coordinatorBrief } from "@/lib/flow/brief";
import { buildCheckPrompt, checksOf } from "@/lib/flow/checks";
import { addStep, applyRoutes, migratePlan, newKey, replaceStep, sameNumbering, type RoutedDraft } from "@/lib/flow/edit";
import { stepPlaceholder } from "@/lib/flow/placeholder";
import { FLOW_LIMITS, type FlowNotice, type FlowPlan, type FlowRoute, type FlowStep } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import { flowActions } from "@/lib/library/flowsClientStore";
import type { FlowDict, UiDict } from "@/lib/uiDict";
import type { Lang } from "@/lib/domain";

const FORM_STATE_KEY = "promptea:form-state";
export const FLOW_STATE_KEY = "promptea:flow-state";

type Saved = { plan: unknown; done?: unknown };
export type ExampleChip = { id: string; label: string };

function readJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSharedPrompt(prompt: string) {
  try {
    const parsed = readJson<Record<string, unknown>>(FORM_STATE_KEY) ?? {};
    sessionStorage.setItem(FORM_STATE_KEY, JSON.stringify({ ...parsed, prompt }));
  } catch {
    // private mode — ignore
  }
}

function PlanningSkeleton({ dict, task, status }: { dict: FlowDict; task: string; status: string }) {
  return (
    <div className="flow-tree" aria-busy="true">
      <div className="flow-root-card surface mx-auto max-w-3xl p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{dict.rootLabel}</p>
        {task ? <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words font-title text-lg font-semibold leading-snug">{task}</p> : null}
        <p className="mt-2 text-sm text-ink-muted" role="status">
          {status}
        </p>
      </div>
      <ol className="flow-levels" aria-hidden="true">
        <li className="flow-level">
          <ul className="flow-row" style={{ ["--flow-cols" as string]: 1 }}>
            <li className="flow-node-wrap">
              <div className="flow-skeleton surface-soft h-28" />
            </li>
          </ul>
        </li>
        <li className="flow-level">
          <ul className="flow-row" data-parallel="true" style={{ ["--flow-cols" as string]: 2 }}>
            <li className="flow-node-wrap">
              <div className="flow-skeleton surface-soft h-28" />
            </li>
            <li className="flow-node-wrap">
              <div className="flow-skeleton surface-soft h-28" />
            </li>
          </ul>
        </li>
      </ol>
    </div>
  );
}

type StepResponse = { action: StepAction; source: "ai" | "basic"; notice?: FlowNotice; steps: RoutedDraft[] };

export default function FlowBox({
  dict,
  lang,
  copy,
  chips,
}: {
  dict: UiDict & { flow: FlowDict };
  lang: Lang;
  copy: FlowUiCopy;
  chips: ExampleChip[];
}) {
  const t = dict.flow;
  const [task, setTask] = useState("");
  const [plan, setPlan] = useState<FlowPlan | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [isPending, setIsPending] = useState(false);
  const [loadingExample, setLoadingExample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<Record<string, StepAction | undefined>>({});
  const [stepMessages, setStepMessages] = useState<Record<string, string | undefined>>({});
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const planRef = useRef<FlowPlan | null>(null);
  const editTracked = useRef<Set<string>>(new Set());
  const mounted = useRef(true);
  const router = useRouter();

  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  const showPlan = useCallback((next: FlowPlan, nextDone: Iterable<string> = []) => {
    setPlan(next);
    planRef.current = next;
    setTask(next.task);
    setDone(new Set(nextDone));
    setEditing(false);
    setBusy({});
    setStepMessages({});
    setSaveState({ status: "idle" });
    // Step keys restart at s1..sN in every plan: a new plan's edits count again.
    editTracked.current.clear();
  }, []);

  const loadExample = useCallback(
    async (id: string, from: "guide" | "chip") => {
      setError(null);
      setLoadingExample(true);
      try {
        const res = await fetch(`/api/flow/example?id=${encodeURIComponent(id)}&lang=${lang}`);
        const data = res.ok ? await res.json().catch(() => null) : null;
        const migrated = data ? migratePlan(data) : null;
        if (!mounted.current) return;
        if (!migrated) {
          setError(copy.exampleError);
          return;
        }
        showPlan(migrated.plan);
        trackProductEvent({ name: "Flow Example Opened", lang, from });
        requestAnimationFrame(() => document.getElementById("flow-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      } catch {
        if (mounted.current) setError(copy.exampleError);
      } finally {
        if (mounted.current) setLoadingExample(false);
      }
    },
    [copy.exampleError, lang, showPlan]
  );

  // Once, after hydration: an example from the URL, else the last flow (same
  // tab), else the shared prompt. Read from location so the page stays static.
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    trackAppEvent({ event: "mode_opened", lang, mode: "flow" });
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore (URL example or sessionStorage), not readable during SSR. */
    const params = new URLSearchParams(window.location.search);
    const example = params.get("example");
    if (example && /^[a-z0-9-]{1,40}$/.test(example)) {
      params.delete("example");
      const qs = params.toString();
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
      void loadExample(example, "guide");
      return;
    }
    const saved = readJson<Saved>(FLOW_STATE_KEY);
    const migrated = saved ? migratePlan(saved.plan, saved.done) : null;
    const shared = readJson<{ prompt?: string }>(FORM_STATE_KEY)?.prompt;
    if (migrated && migrated.plan.lang === lang) {
      showPlan(migrated.plan, migrated.done);
    } else if (typeof shared === "string" && shared.trim().length > 0) {
      setTask(shared);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [lang, loadExample, showPlan]);

  useEffect(() => {
    if (!didInitRef.current) return;
    writeSharedPrompt(task);
  }, [task]);

  useEffect(() => {
    if (!didInitRef.current) return;
    try {
      if (plan) sessionStorage.setItem(FLOW_STATE_KEY, JSON.stringify({ plan, done: [...done] }));
      else sessionStorage.removeItem(FLOW_STATE_KEY);
    } catch {
      // private mode — ignore
    }
  }, [plan, done]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const canSubmit = useMemo(() => task.trim().length > 0, [task]);
  /** One lock for the whole plan: while a step is being regenerated or split, nothing may renumber the steps. */
  const anyBusy = Object.values(busy).some(Boolean);

  const markdown = useMemo(
    () => (plan ? flowToMarkdown(plan, t, { checksLabel: copy.gateLabel, brief: { title: briefTitle(plan.lang), text: coordinatorBrief(plan) } }) : ""),
    [plan, t, copy.gateLabel]
  );

  async function submit() {
    if (isPending) return;
    if (task.trim().length < FLOW_LIMITS.minTaskChars) {
      setError(t.tooShort);
      return;
    }
    setError(null);
    setIsPending(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/flow", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({ task: task.slice(0, FLOW_LIMITS.maxTaskChars), lang }),
        signal: controller.signal,
      });
      if (res.status === 429) {
        setError(t.rateLimited);
        return;
      }
      const data = (await res.json().catch(() => null)) as { source?: unknown } | null;
      const migrated = res.ok && data ? migratePlan(data) : null;
      if (!migrated) {
        setError(t.genericError);
        return;
      }
      showPlan(migrated.plan);
      if (data?.source === "ai" || data?.source === "basic") trackProductEvent({ name: "Flow Created", lang, source: data.source });
      requestAnimationFrame(() => {
        document.getElementById("flow-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      if (controller.signal.aborted) return;
      setError(t.genericError);
    } finally {
      if (abortRef.current === controller) setIsPending(false);
    }
  }

  // ── Edits ──────────────────────────────────────────────────────────────────

  /** Ask the server matcher for fresh routes of these steps (free, no AI). */
  async function reroute(keys: readonly string[]) {
    const current = planRef.current;
    if (!current || keys.length === 0) return;
    const steps = keys
      .map((k) => stepByKey(current, k))
      .filter((s): s is FlowStep => Boolean(s))
      .map((s) => ({ key: s.key, title: s.title, goal: s.goal, prompt: s.prompt }));
    if (steps.length === 0) return;
    try {
      const res = await fetch("/api/flow/step", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({ action: "route", lang, task: current.task, steps }),
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as { routes?: Record<string, FlowRoute> } | null;
      if (!data?.routes || !mounted.current) return;
      setPlan((p) => (p ? applyRoutes(p, data.routes!) : p));
    } catch {
      // The step keeps its previous route.
    }
  }

  function commit(next: FlowPlan, action: FlowEditAction, opts: CommitOptions = {}) {
    setPlan(next);
    planRef.current = next;
    setSaveState({ status: "idle" });
    const trackKey = `${action}:${opts.stepKey ?? ""}`;
    if (action !== "edit" || !editTracked.current.has(trackKey)) {
      if (action === "edit") editTracked.current.add(trackKey);
      trackProductEvent({ name: "Flow Edited", lang, action });
    }
    if (opts.reroute?.length) void reroute(opts.reroute);
  }

  function addNewStep(afterKey: string | null) {
    const current = planRef.current;
    if (!current || anyBusy) return;
    const after = afterKey ? stepByKey(current, afterKey) : undefined;
    const base = after ?? current.steps[0]!;
    const colon = lang === "zh" ? "：" : ":";
    const key = newKey(current);
    const next = addStep(
      current,
      afterKey,
      {
        title: copy.newStepTitle,
        goal: copy.newStepGoal,
        prompt: after ? `${copy.newStepPrompt}\n\n${after.title}${colon}\n${stepPlaceholder(lang, after.id)}` : copy.newStepPrompt,
        output: copy.newStepOutput,
        checks: [],
        route: base.route,
      },
      key
    );
    if (next) commit(next, "add", { reroute: [key] });
  }

  async function runStepAction(key: string, action: StepAction, note?: string) {
    const current = planRef.current;
    const step = current ? stepByKey(current, key) : undefined;
    if (!current || !step || anyBusy) return;
    // The server writes its drafts in the numbering of THIS plan (stepId and
    // the placeholders). Keep it, so a late answer is never mapped through ids
    // that changed while the request was in flight.
    const requestPlan = current;
    setBusy((b) => ({ ...b, [key]: action }));
    setStepMessages((m) => ({ ...m, [key]: undefined }));
    let message: string | undefined;
    try {
      const res = await fetch("/api/flow/step", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({
          action,
          lang,
          task: current.task,
          stepId: step.id,
          steps: current.steps.map((s) => ({ title: s.title, goal: s.goal, output: s.output, dependsOn: s.dependsOn })),
          prompt: step.prompt,
          checks: step.checks ?? [],
          ...(note ? { note: note.slice(0, 300) } : {}),
        }),
      });
      const data = res.ok ? ((await res.json().catch(() => null)) as StepResponse | null) : null;
      if (!mounted.current) return;
      if (!data) {
        message = copy.stepError;
      } else if (data.steps.length === 0) {
        if (data.notice === "no_ai") setAiUnavailable(true);
        message = data.notice === "no_ai" ? copy.regenerateUnavailable : data.notice === "quota" ? copy.stepQuota : copy.stepError;
      } else {
        const latest = planRef.current;
        const next = latest && sameNumbering(requestPlan, latest) ? replaceStep(latest, key, data.steps) : null;
        if (!next) {
          message = copy.stepError;
        } else {
          commit(next, action);
          if (data.source === "basic") {
            if (data.notice === "no_ai") setAiUnavailable(true);
            message = copy.stepBasicSplit;
          }
        }
      }
    } catch {
      message = copy.stepError;
    } finally {
      if (mounted.current) {
        setBusy((b) => ({ ...b, [key]: undefined }));
        setStepMessages((m) => ({ ...m, [key]: message }));
      }
    }
  }

  // ── Step and plan actions ──────────────────────────────────────────────────

  function toggleDone(key: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function copyStep(step: FlowStep) {
    const ok = await copyText(step.prompt);
    if (ok) trackProductEvent({ name: "Template Copied", lang, source: "flow" });
    return ok;
  }

  async function copyCheck(step: FlowStep) {
    const ok = await copyText(buildCheckPrompt({ id: step.id, output: step.output, checks: checksOf(step, lang) }, lang));
    if (ok) trackProductEvent({ name: "Template Copied", lang, source: "flow" });
    return ok;
  }

  async function copyAll() {
    if (!plan) return false;
    const ok = await copyText(markdown);
    if (ok) trackProductEvent({ name: "Flow Exported", lang, format: "markdown" });
    return ok;
  }

  function save() {
    if (!plan) return;
    const outcome = flowActions.save(plan, [...done].filter((k) => plan.steps.some((s) => s.key === k)));
    if (outcome.ok) {
      setSaveState({ status: "saved" });
      trackProductEvent({ name: "Flow Saved", lang, source: plan.source });
    } else {
      setSaveState({ status: "error", message: outcome.reason === "too_large" ? copy.saveTooLarge : copy.saveFailed });
    }
  }

  function improveStep(step: FlowStep) {
    const payload: HandoffPayload = {
      prompt: step.prompt,
      target: step.route.target,
      modelId: step.route.modelId,
      purpose: step.route.purpose,
    };
    try {
      sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(payload));
      router.push(`/${lang}/analyzer?handoff=1`);
    } catch {
      const params = new URLSearchParams({ prompt: payload.prompt.slice(0, 4000), target: payload.target, purpose: payload.purpose, model: payload.modelId });
      router.push(`/${lang}/analyzer?${params.toString()}`);
    }
  }

  function editTask() {
    setPlan(null);
    setEditing(false);
    setError(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function newTask() {
    setPlan(null);
    setEditing(false);
    setTask("");
    setError(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  const loading = isPending || loadingExample;

  return (
    <div className="flow-box mx-auto w-full space-y-5">
      {!plan && !loading ? (
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <PromptEditor
            ref={textareaRef}
            dict={{ ...dict.analyzer, editorLabel: t.editorLabel }}
            placeholder={t.placeholder}
            value={task}
            disabled={isPending}
            onChange={setTask}
            onSubmit={submit}
          />

          {chips.length > 0 ? (
            <div className="flow-chips flex flex-wrap items-center gap-2">
              <span className="text-xs text-ink-faint">{t.examplesLabel}</span>
              {chips.map((chip) => (
                <button key={chip.id} type="button" className="pill h-auto min-h-8 py-1 text-left" onClick={() => void loadExample(chip.id, "chip")}>
                  {chip.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex justify-center">
            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit}
              aria-disabled={!canSubmit}
              className={["btn btn-primary h-11 w-full text-[15px] sm:w-64", canSubmit ? "" : "flow-cta-idle cursor-not-allowed"].join(" ")}
            >
              {t.submitCta}
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="surface-soft mx-auto max-w-3xl border-danger/40 p-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div id="flow-results" className="scroll-mt-24">
        {loading ? <PlanningSkeleton dict={t} task={isPending ? task : ""} status={isPending ? t.planning : copy.exampleLoading} /> : null}

        {plan && !loading ? (
          <div className="space-y-4">
            {plan.source === "basic" && plan.notice ? (
              <div role="status" className="surface-soft mx-auto max-w-3xl border-warning/40 p-3 text-sm leading-relaxed text-ink-muted">
                {t.notices[plan.notice]}
              </div>
            ) : null}
            {plan.source === "example" ? (
              <div role="status" className="surface-soft mx-auto max-w-3xl p-3 text-sm leading-relaxed text-ink-muted">
                {copy.exampleNotice}
              </div>
            ) : null}
            <FlowTree
              plan={plan}
              dict={t}
              copy={copy}
              lang={lang}
              done={done}
              busy={busy}
              locked={anyBusy}
              stepMessages={stepMessages}
              aiUnavailable={aiUnavailable}
              editing={editing}
              saveState={saveState}
              editor={<FlowEditor plan={plan} dict={t} copy={copy} lang={lang} onCommit={commit} onAddStep={addNewStep} />}
              onToggleDone={toggleDone}
              onCopyStep={copyStep}
              onCopyCheck={copyCheck}
              onImproveStep={improveStep}
              onStepAction={(key, action, note) => void runStepAction(key, action, note)}
              onCommit={commit}
              onCopyAll={copyAll}
              onEditTask={editTask}
              onNewTask={newTask}
              onToggleEdit={() => setEditing((e) => (anyBusy ? e : !e))}
              onSave={save}
            />
            <FlowExport plan={plan} copy={copy} markdown={markdown} onExported={(format) => trackProductEvent({ name: "Flow Exported", lang, format })} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
