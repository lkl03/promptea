"use client";

// Analyzer orchestrator (v1.2.0).
//
// Owns form state, persistence, and the analyze request lifecycle; all
// presentation lives in components/analyzer/*. Requests are supersede-safe
// (in-flight fetch aborted on re-submit or reset) and the prompt text is
// always preserved through recoverable errors.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import ResultsPanel from "./ResultsPanel";
import { MAX_CLARIFICATIONS, type Clarification } from "@/lib/refine/review";
import type { ClarifyOutcome } from "./results/ClarifyForm";
import { useToast } from "./ToastProvider";
import { getSessionId } from "@/lib/telemetry/session";
import { trackAppEvent } from "@/lib/telemetry/appEvents.client";
import { afterHumanInteraction } from "@/lib/telemetry/humanGate";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { isPurposeAttachmentEnabled, type AttachmentInput } from "@/lib/attachments";
import { defaultModelIdForTarget, getModelsForTarget } from "@/lib/models";
import { isPurpose, isTarget, type FormatChoice, type PromptPurpose, type TargetAI, type Lang } from "@/lib/domain";
import type { AnalyzeResponse } from "@/lib/analyzeClient";
import TargetPicker from "./analyzer/TargetPicker";
import PurposePicker from "./analyzer/PurposePicker";
import PromptEditor from "./analyzer/PromptEditor";
import AttachmentsPanel from "./analyzer/AttachmentsPanel";
import FormatPicker from "./analyzer/FormatPicker";
import VoiceRecorderButton from "./voice/VoiceRecorderButton";
import Step from "./analyzer/Step";
import { ANALYZER_UI } from "./analyzer/copy";
import { HANDOFF_KEY, type HandoffPayload } from "@/lib/matcher/handoff";

import type { UiDict } from "@/lib/uiDict";

type Dict = UiDict;

/** Example prompt for each locale used by the "Try an example" helper */
const EXAMPLE_PROMPT: Record<Lang, { prompt: string; purpose: PromptPurpose; target: TargetAI }> = {
  es: {
    prompt: `Sos un experto en programación. Tengo el siguiente error en Next.js 14:

Error: "Cannot read properties of undefined (reading 'map')"

Se produce en el componente ProductList cuando el prop products no viene del servidor.

Necesito:
1. Por qué ocurre exactamente
2. Cómo prevenirlo (valor por defecto, guard clause o Suspense)
3. Snippet con el fix aplicado`,
    purpose: "code",
    target: "claude",
  },
  en: {
    prompt: `You are a senior software engineer. I'm getting this error in Next.js 14:

Error: "Cannot read properties of undefined (reading 'map')"

It happens in the ProductList component when the products prop is not passed from the server.

I need:
1. Exactly why this happens
2. How to prevent it (default value, guard clause, or Suspense)
3. A snippet showing the applied fix`,
    purpose: "code",
    target: "claude",
  },
  pt: {
    prompt: `Você é um engenheiro de software sênior. Estou recebendo este erro no Next.js 14:

Error: "Cannot read properties of undefined (reading 'map')"

Ele acontece no componente ProductList quando a prop products não é passada pelo servidor.

Preciso de:
1. Por que exatamente isso acontece
2. Como evitar (valor padrão, guard clause ou Suspense)
3. Um trecho de código com a correção aplicada`,
    purpose: "code",
    target: "claude",
  },
  zh: {
    prompt: `你是一名资深软件工程师。我在Next.js 14中遇到了这个错误：

Error: "Cannot read properties of undefined (reading 'map')"

它出现在ProductList组件中，当服务器没有传入products这个prop时就会触发。

我需要：
1. 这个错误的确切原因
2. 如何预防（默认值、卫语句或Suspense）
3. 一段应用了修复的代码片段`,
    purpose: "code",
    target: "claude",
  },
};

/** sessionStorage key for persisting analyzer form state across navigation */
const SESSION_KEY = "promptea:form-state";

function readHandoff(): Partial<HandoffPayload> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HANDOFF_KEY); // one-shot
    return JSON.parse(raw) as Partial<HandoffPayload>;
  } catch {
    return null;
  }
}

type SavedState = {
  prompt?: string;
  purpose?: PromptPurpose;
  target?: TargetAI;
  format?: FormatChoice;
};

function readSessionState(): SavedState {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SavedState) : {};
  } catch {
    return {};
  }
}

function writeSessionState(state: {
  prompt: string;
  purpose: PromptPurpose | null;
  target: TargetAI | null;
  format: FormatChoice;
}) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  } catch {
    // quota exceeded or private mode — ignore
  }
}

const GOOGLE_SEND_TO = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_SEND_TO;
const GOOGLE_VALUE = Number(process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_VALUE ?? "1.0");
const GOOGLE_CURRENCY = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_CURRENCY ?? "ARS";

function trackGoogleAnalyzeSuccess() {
  if (!GOOGLE_SEND_TO) return;
  try {
    const gtag = (window as { gtag?: (...args: unknown[]) => void }).gtag;
    if (!gtag) return;
    gtag("event", "conversion", {
      send_to: GOOGLE_SEND_TO,
      value: GOOGLE_VALUE,
      currency: GOOGLE_CURRENCY,
    });
  } catch {
    // ignore
  }
}

/** Cycles through friendly processing-state messages while analyzing. */
function AnalyzingSteps({ steps }: { steps: string[] }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => Math.min(i + 1, steps.length - 1));
    }, 900);
    return () => window.clearInterval(id);
  }, [steps.length]);
  return (
    <span aria-live="polite" className="inline-flex items-center gap-2.5">
      <span className="az-cta-bar progress-sweep" aria-hidden />
      {steps[index]}
    </span>
  );
}

export default function PromptBox({
  dict,
  lang,
  initialPrompt,
  initialPurpose,
  initialTarget,
  initialModelId,
  handoff = false,
}: {
  dict: Dict;
  lang: Lang;
  initialPrompt?: string;
  initialPurpose?: PromptPurpose;
  initialTarget?: TargetAI;
  initialModelId?: string;
  /** When true, read the matcher handoff payload from sessionStorage. */
  handoff?: boolean;
}) {
  const [prompt, setPrompt] = useState("");
  const [target, setTarget] = useState<TargetAI | null>(null);
  const [modelId, setModelId] = useState<string>("");
  const [purpose, setPurpose] = useState<PromptPurpose | null>(null);
  const [attachments, setAttachments] = useState<AttachmentInput[]>([]);
  const [format, setFormat] = useState<FormatChoice>("checklist");

  const toast = useToast();

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  // v2.2.0: answers to the follow-up questions already used by the result on screen.
  const [clarifications, setClarifications] = useState<Clarification[]>([]);
  const [isClarifying, setIsClarifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editorId = useId();
  const ctaHintId = useId();
  const lockedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const locked = !!result || isPending;

  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  // Broadcast locked-state changes so sibling components (e.g. PromptOfTheDay)
  // can disable their CTA buttons without prop-drilling.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("promptea:locked-change", { detail: { locked } }));
  }, [locked]);

  const canAnalyze = useMemo(
    () => prompt.trim().length > 0 && !!purpose && !!target,
    [prompt, purpose, target]
  );
  const attachmentsEnabled = isPurposeAttachmentEnabled(purpose);

  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;

    trackAppEvent({ event: "mode_opened", lang, mode: "improve" });

    // v1.3.0 matcher handoff takes top priority: full prompt + recommended
    // target/model/purpose, no copy-paste, no URL-length limits.
    if (handoff) {
      const payload = readHandoff();
      if (payload && typeof payload.prompt === "string" && payload.prompt.trim().length > 0) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore of the matcher handoff from sessionStorage after hydration (not readable during SSR).
        setPrompt(payload.prompt);
        const handoffTarget = isTarget(payload.target) ? payload.target : undefined;
        if (handoffTarget) {
          setTarget(handoffTarget);
          const models = getModelsForTarget(handoffTarget);
          setModelId(
            payload.modelId && models.some((m) => m.id === payload.modelId)
              ? payload.modelId
              : defaultModelIdForTarget(handoffTarget)
          );
        }
        if (isPurpose(payload.purpose)) setPurpose(payload.purpose);
        requestAnimationFrame(() => textareaRef.current?.focus());
        return;
      }
    }

    // URL params take priority over sessionStorage
    if (typeof initialPrompt === "string" && initialPrompt.trim().length > 0) {
      if (initialTarget) {
        setTarget(initialTarget);
        const models = getModelsForTarget(initialTarget);
        setModelId(
          initialModelId && models.some((m) => m.id === initialModelId)
            ? initialModelId
            : defaultModelIdForTarget(initialTarget)
        );
      }
      if (initialPurpose) setPurpose(initialPurpose);
      setPrompt(initialPrompt);
      requestAnimationFrame(() => textareaRef.current?.focus());
      return;
    }

    // Restore from sessionStorage (language switch persistence)
    const saved = readSessionState();
    if (saved.prompt && saved.prompt.trim().length > 0) {
      setPrompt(saved.prompt);
      if (saved.target) {
        setTarget(saved.target);
        setModelId(defaultModelIdForTarget(saved.target));
      }
      if (saved.purpose) setPurpose(saved.purpose);
      if (saved.format) setFormat(saved.format);
      return;
    }

    if (initialTarget) {
      setTarget(initialTarget);
      setModelId(defaultModelIdForTarget(initialTarget));
    }
    if (initialPurpose) setPurpose(initialPurpose);
  }, [handoff, initialModelId, initialPrompt, initialPurpose, initialTarget, lang]);

  // Persist form state on every change (except while locked)
  useEffect(() => {
    if (locked) return;
    writeSessionState({ prompt, purpose, target, format });
  }, [prompt, purpose, target, format, locked]);

  // Keep modelId valid for the chosen target
  useEffect(() => {
    if (!target) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets a model id that no longer belongs to the chosen target; runs once per target change.
      if (modelId !== "") setModelId("");
      return;
    }
    const models = getModelsForTarget(target);
    if (!models.some((m) => m.id === modelId)) {
      setModelId(defaultModelIdForTarget(target));
    }
  }, [target, modelId]);

  // Listen for external "load this prompt" requests (e.g. Prompt of the Day).
  useEffect(() => {
    type Detail = { prompt?: string; target?: TargetAI; purpose?: PromptPurpose };
    function handler(event: Event) {
      if (lockedRef.current) return;
      const detail = (event as CustomEvent<Detail>).detail ?? {};
      setResult(null);
      setClarifications([]);
      setError(null);

      if (typeof detail.prompt === "string") setPrompt(detail.prompt);
      if (detail.target) {
        setTarget(detail.target);
        setModelId(defaultModelIdForTarget(detail.target));
      }
      if (detail.purpose) setPurpose(detail.purpose);

      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });

      try {
        toast.show(dict.analyzer.promptLoaded, "success");
      } catch {
        // ignore
      }
    }

    window.addEventListener("promptea:set-prompt", handler);
    return () => window.removeEventListener("promptea:set-prompt", handler);
  }, [dict.analyzer.promptLoaded, toast]);

  // Telemetry session ping — v1.8.6: only once the visitor really interacts
  // (lib/telemetry/humanGate.ts), so render-and-leave bots are not sessions.
  useEffect(() => {
    afterHumanInteraction(() => {
      const sessionId = getSessionId();
      fetch("/api/telemetry/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId,
          lang,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
        }),
        keepalive: true,
      }).catch(() => {});
    });
  }, [lang]);

  // Drop attachments when the purpose no longer supports them
  useEffect(() => {
    if (purpose && !isPurposeAttachmentEnabled(purpose) && attachments.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- drops attachments the newly chosen purpose does not support; runs once per purpose change.
      setAttachments([]);
    }
  }, [purpose, attachments.length]);

  // Abort any in-flight request on unmount
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  function resetAll() {
    abortRef.current?.abort();
    setPrompt("");
    setPurpose(null);
    setTarget(null);
    setModelId("");
    setAttachments([]);
    setResult(null);
    setClarifications([]);
    setIsClarifying(false);
    setError(null);
    setFormat("checklist");
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  // v2.2.0: rewrite the improved prompt with the visitor's answers to the
  // follow-up questions. Same prompt, same settings, plus the answers; the
  // score of the original does not change.
  async function clarify(fresh: Clarification[]): Promise<ClarifyOutcome> {
    if (!result || !target || !purpose || isPending || isClarifying) return "error";
    const all = [...clarifications, ...fresh].slice(0, MAX_CLARIFICATIONS);
    setIsClarifying(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({
          prompt,
          target,
          lang,
          purpose,
          sessionId: getSessionId(),
          attachments,
          format,
          modelId: modelId || undefined,
          clarifications: all,
        }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as (AnalyzeResponse & { error?: string }) | null;
      if (!res.ok || !data) return res.status === 429 ? "rate_limited" : "error";
      setClarifications(all);
      setResult(data);
      toast.show(dict.results.clarifyDone, "success");
      return "ok";
    } catch {
      return controller.signal.aborted ? "ok" : "error";
    } finally {
      if (abortRef.current === controller) setIsClarifying(false);
    }
  }

  async function analyze() {
    if (!canAnalyze || isPending || result || !target) return;
    setError(null);
    setIsPending(true);
    setClarifications([]);

    // Supersede any previous request.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const sessionId = getSessionId();
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({
          prompt,
          target,
          lang,
          purpose,
          sessionId,
          attachments,
          format,
          modelId: modelId || undefined,
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => null)) as (AnalyzeResponse & { error?: string }) | null;
      // v1.8.3: the server's `error` strings are English identifiers ("Validation
      // error", "rate_limited"…) and were shown as-is in every language. The UI
      // now speaks its own language: a specific message for the throttle, the
      // generic one for everything else.
      if (!res.ok || !data) {
        setError(res.status === 429 ? dict.analyzer.rateLimited : dict.analyzer.genericError);
        return;
      }

      setResult(data);
      trackGoogleAnalyzeSuccess();
      trackProductEvent({ name: "Prompt Analyzed", lang, target });
    } catch {
      if (controller.signal.aborted) return; // superseded or reset — keep quiet
      // A network failure's own message ("Failed to fetch") is the browser's, in English.
      setError(dict.analyzer.genericError);
    } finally {
      if (abortRef.current === controller) setIsPending(false);
    }
  }

  function loadExample() {
    if (locked) return;
    const ex = EXAMPLE_PROMPT[lang];
    if (prompt.trim().length > 0) {
      if (!window.confirm(dict.analyzer.confirmReplaceExample)) return;
    }
    setPrompt(ex.prompt);
    setPurpose(ex.purpose);
    setTarget(ex.target);
    setModelId(defaultModelIdForTarget(ex.target));
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  const ui = ANALYZER_UI;
  const missing = [
    !target ? ui.needTarget[lang] : null,
    !purpose ? ui.needPurpose[lang] : null,
    prompt.trim().length === 0 ? ui.needPrompt[lang] : null,
  ].filter((x): x is string => !!x);

  return (
    <div className="mx-auto w-full space-y-6">
      {/* v2.0.0 (Pure Glass): the console. One frosted panel holds the five
          steps; a light sweeps its top edge while the analysis runs. */}
      <div className="surface az-console p-5 sm:p-8" aria-busy={isPending || undefined}>
        <div className="az-progress" data-active={isPending} aria-hidden />

        <div className="space-y-7">
          <TargetPicker
            dict={dict.analyzer}
            targetModelLabel={dict.app.targetModel}
            writingForLabel={dict.app.writingFor}
            lang={lang}
            target={target}
            modelId={modelId}
            disabled={locked}
            onTargetChange={(next, nextModelId) => {
              // Only the visitor's own pick (prefill / handoff / example set the target elsewhere).
              if (next && next !== target) trackProductEvent({ name: "Target Changed", lang, target: next });
              setTarget(next);
              setModelId(nextModelId);
            }}
            onModelChange={setModelId}
          />

          <PurposePicker
            label={dict.analyzer.purposeLabel}
            lang={lang}
            purpose={purpose}
            disabled={locked}
            onChange={setPurpose}
          />

          <div className="space-y-3.5">
            <Step n={3} htmlFor={editorId} done={prompt.trim().length > 0}>
              {dict.analyzer.editorLabel}
            </Step>
            <PromptEditor
              ref={textareaRef}
              id={editorId}
              dict={dict.analyzer}
              placeholder={dict.app.placeholder}
              value={prompt}
              disabled={locked}
              onChange={setPrompt}
              onSubmit={analyze}
              onTryExample={loadExample}
            />
          </div>

          <div className="space-y-3.5">
            <Step n={4} hint={ui.optional[lang]} done={attachments.length > 0}>
              {ui.contextStep[lang]}
            </Step>
            <div className="surface-soft az-tools divide-y divide-line">
              {!locked && (
                <div className="p-3.5 sm:p-4">
                  <VoiceRecorderButton
                    lang={lang}
                    dict={dict.voice}
                    disabled={locked}
                    hasExistingText={prompt.trim().length > 0}
                    onInsert={(text) => {
                      setPrompt(text);
                      requestAnimationFrame(() => textareaRef.current?.focus());
                    }}
                    onAppend={(text) => {
                      setPrompt((prev) => (prev.trim().length > 0 ? `${prev.trimEnd()}\n\n${text}` : text));
                      requestAnimationFrame(() => textareaRef.current?.focus());
                    }}
                  />
                </div>
              )}
              <div className="p-3.5 sm:p-4">
                <AttachmentsPanel
                  dict={dict.analyzer}
                  hasPurpose={!!purpose}
                  attachmentsEnabled={attachmentsEnabled}
                  attachments={attachments}
                  disabled={locked}
                  onChange={setAttachments}
                  onError={setError}
                />
              </div>
            </div>
          </div>

          <div className="az-divider" />

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <FormatPicker
              label={dict.analyzer.formatLabel}
              checklistLabel={dict.analyzer.formatChecklist}
              jsonLabel={dict.analyzer.formatJson}
              lang={lang}
              value={format}
              disabled={locked}
              onChange={setFormat}
            />

            <div className="flex flex-col items-stretch gap-2.5 md:items-end">
              <button
                type="button"
                onClick={analyze}
                disabled={!canAnalyze || locked}
                aria-describedby={ctaHintId}
                data-pending={isPending || undefined}
                className="btn btn-primary az-cta w-full md:w-auto md:min-w-56"
              >
                {isPending ? (
                  <AnalyzingSteps steps={dict.analyzer.analyzingSteps} />
                ) : (
                  <>
                    {dict.app.analyze}
                    <span className="az-cta-arrow" aria-hidden>
                      →
                    </span>
                  </>
                )}
              </button>
              <p id={ctaHintId} className="text-center text-xs text-ink-faint md:text-right">
                {locked
                  ? dict.app.lockedNotice
                  : missing.length > 0
                    ? `${ui.needLead[lang]} ${missing.join(" · ")}`
                    : ui.ready[lang]}
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="surface-soft flex items-start gap-2.5 border-danger/40 p-3.5 text-sm text-danger">
          <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
          {error}
        </div>
      )}

      <ResultsPanel
        dict={dict}
        lang={lang}
        result={result}
        originalPrompt={prompt}
        isLoading={isPending}
        onReset={resetAll}
        answered={clarifications}
        clarifying={isClarifying}
        onClarify={clarify}
      />
    </div>
  );
}
