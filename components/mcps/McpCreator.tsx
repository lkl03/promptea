"use client";

// components/mcps/McpCreator.tsx — v2.1.0. The MCP creator (/mcps/new), in
// three steps:
//   1. Describe it. Optionally "Suggest tools with AI" (POST /api/mcps/suggest,
//      the only server call: rate-limited, capped, and skippable), or start
//      by hand or from the example.
//   2. Tools: the server's name, description and environment variables, and
//      each tool with its parameters. Checked with lib/mcps/creator/spec.ts.
//   3. Download: the files are generated (lib/mcps/creator/generate.ts) and
//      zipped (zip.ts) in this browser; nothing is uploaded. A preview of each
//      file, the prompt to finish it in Claude Code and the next steps.

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { pick, type Lang } from "@/lib/domain";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { finishPrompt, generateProject, type GeneratedFile } from "@/lib/mcps/creator/generate";
import { CREATOR_LIMITS, CreatorSpecSchema, EXAMPLE_SPEC, PARAM_TYPES, packageName, paramName, toolName, type CreatorSpec, type CreatorTool, type ParamType } from "@/lib/mcps/creator/spec";
import type { SuggestNotice, SuggestResult } from "@/lib/mcps/creator/suggest";
import { createZip } from "@/lib/mcps/creator/zip";
import { fill, MC } from "./copy";
import { MCC, PARAM_TYPE_LABELS, SUGGEST_NOTICE_TEXT } from "./creatorCopy";
import { ShellText } from "./ShellText";

type ParamRow = { key: number; name: string; type: ParamType; description: string; required: boolean; values: string };
type ToolRow = { key: number; name: string; description: string; readOnly: boolean; params: ParamRow[] };
type Draft = { name: string; description: string; env: string; tools: ToolRow[] };
type Step = 1 | 2 | 3;
type Notice = SuggestNotice | "rate";

const L = CREATOR_LIMITS;
let rowKey = 0;

const emptyParam = (): ParamRow => ({ key: ++rowKey, name: "", type: "string", description: "", required: false, values: "" });
const emptyTool = (): ToolRow => ({ key: ++rowKey, name: "", description: "", readOnly: true, params: [] });

function draftFrom(spec: Pick<CreatorSpec, "name" | "description" | "tools" | "env">): Draft {
  return {
    name: spec.name,
    description: spec.description,
    env: spec.env.join(", "),
    tools: spec.tools.map((t: CreatorTool) => ({
      key: ++rowKey,
      name: t.name,
      description: t.description,
      readOnly: t.readOnly,
      params: t.params.map((p) => ({ key: ++rowKey, name: p.name, type: p.type, description: p.description, required: p.required, values: (p.values ?? []).join(", ") })),
    })),
  };
}

/** What the spec schema checks, from the form. */
function toRaw(d: Draft) {
  return {
    name: d.name.trim(),
    description: d.description,
    env: d.env
      .split(/[\s,]+/)
      .map((e) => e.trim())
      .filter(Boolean),
    tools: d.tools.map((t) => ({
      name: t.name.trim(),
      description: t.description,
      readOnly: t.readOnly,
      params: t.params.map((p) => ({
        name: p.name.trim(),
        type: p.type,
        description: p.description,
        required: p.required,
        ...(p.type === "enum"
          ? {
              values: p.values
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
            }
          : {}),
      })),
    })),
  };
}

/** The indexes of the names that appear more than once (empty ones aside). */
function repeats(names: string[]): number[] {
  return names.flatMap((n, i) => (n && names.indexOf(n) !== names.lastIndexOf(n) ? [i] : []));
}

/** A starting name from the first words of the idea ("Read my GitHub issues" → "read-my-github-mcp"). */
function nameFromIdea(idea: string): string {
  const base = packageName(idea.split(/\s+/).slice(0, 3).join(" ")).slice(0, L.name - 4);
  return base ? `${base.replace(/-+$/, "")}-mcp` : "my-mcp";
}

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

function CopyText({ lang, text, label }: { lang: Lang; text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // No clipboard access: say so; the text stays selectable.
      ok = false;
    }
    setState(ok ? "copied" : "failed");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), ok ? 2000 : 4000);
  }
  const shown = pick(lang, state === "copied" ? MCC.copied : state === "failed" ? MC.copyFailed : label === "prompt" ? MCC.copyPrompt : MC.copy);
  return (
    <>
      <button type="button" onClick={copy} className="btn btn-ghost rs-copy h-9 px-3" data-copied={state === "copied" ? "" : undefined}>
        <svg className="rs-copy-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <g className="rs-copy-sheets" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="5.5" y="5.5" width="8" height="8" rx="2" />
            <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
          </g>
          <path className="rs-copy-check" d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{shown}</span>
      </button>
      <span className="sr-only" role="status">
        {state === "idle" ? "" : shown}
      </span>
    </>
  );
}

export default function McpCreator({ lang }: { lang: Lang }) {
  const [step, setStep] = useState<Step>(1);
  const [idea, setIdea] = useState("");
  const [ideaError, setIdeaError] = useState(false);
  const [draft, setDraft] = useState<Draft>({ name: "", description: "", env: "", tools: [] });
  const [suggesting, setSuggesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [suggestedCount, setSuggestedCount] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [errorText, setErrorText] = useState("");
  const [result, setResult] = useState<{ spec: CreatorSpec; files: GeneratedFile[] } | null>(null);
  const [preview, setPreview] = useState("src/tools.ts");
  const [downloaded, setDownloaded] = useState(false);
  const headings = useRef<Partial<Record<Step, HTMLHeadingElement | null>>>({});
  const summary = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const id = useId();
  const fid = (k: string) => `${id}-${k}`;

  useEffect(() => {
    if (!moved.current) return;
    headings.current[step]?.focus();
  }, [step]);

  function go(next: Step) {
    moved.current = true;
    setStep(next);
  }

  const bad = (path: string) => invalid.has(path);
  const setTool = (key: number, patch: Partial<ToolRow>) => setDraft((d) => ({ ...d, tools: d.tools.map((t) => (t.key === key ? { ...t, ...patch } : t)) }));
  const setParam = (toolKey: number, key: number, patch: Partial<ParamRow>) =>
    setDraft((d) => ({ ...d, tools: d.tools.map((t) => (t.key === toolKey ? { ...t, params: t.params.map((p) => (p.key === key ? { ...p, ...patch } : p)) } : t)) }));

  function startManual(withIdea = true) {
    setDraft((d) => ({
      name: d.name || (withIdea && idea.trim() ? nameFromIdea(idea) : "my-mcp"),
      description: d.description || (withIdea ? idea.trim().slice(0, L.description) : ""),
      env: d.env,
      tools: d.tools.length ? d.tools : [emptyTool()],
    }));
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
    setSuggestedCount(null);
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
      setNotice("rate");
      return;
    }
    trackProductEvent({ name: "MCP Tools Suggested", lang, source: out?.source === "ai" ? "ai" : "none" });
    if (out?.source === "ai") {
      setDraft(draftFrom({ ...out, name: out.name || nameFromIdea(idea), description: out.description || idea.trim().slice(0, L.description) }));
      setSuggestedCount(out.tools.length);
    } else {
      setNotice(out?.source === "none" ? out.notice : "error");
      startManual();
    }
    setInvalid(new Set());
    setErrorText("");
    go(2);
  }

  function generate() {
    const raw = toRaw(draft);
    const parsed = CreatorSpecSchema.safeParse(raw);
    if (!parsed.success) {
      const paths = new Set<string>();
      let duplicate = false;
      for (const issue of parsed.error.issues) {
        if (["duplicate_tools", "duplicate_params", "duplicate_env"].includes(issue.message)) duplicate = true;
        const p = issue.path.map(String);
        // A parameter is marked as a whole (its name or its values); a tool by
        // field (tools.0.name); the server fields by name.
        paths.add(p.slice(0, p[0] === "tools" && p[2] === "params" ? 4 : p[0] === "tools" ? 3 : 1).join("."));
      }
      // Repeated names: mark each copy, not just the list.
      repeats(raw.tools.map((t) => t.name)).forEach((i) => paths.add(`tools.${i}.name`));
      raw.tools.forEach((t, ti) => repeats(t.params.map((p) => p.name)).forEach((pi) => paths.add(`tools.${ti}.params.${pi}`)));
      setInvalid(paths);
      setErrorText(duplicate ? pick(lang, MCC.errDuplicate) : fill(pick(lang, MCC.errSpec), { n: paths.size }));
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    const spec = parsed.data as CreatorSpec;
    setInvalid(new Set());
    setErrorText("");
    setResult({ spec, files: generateProject(spec) });
    setPreview("src/tools.ts");
    setDownloaded(false);
    go(3);
  }

  function download() {
    if (!result) return;
    const { spec, files } = result;
    const zip = createZip(files.map((f) => ({ path: `${spec.name}/${f.path}`, content: f.content })));
    const url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.name}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    trackProductEvent({ name: "MCP Creator Downloaded", lang, tools: spec.tools.length });
    setDownloaded(true);
  }

  function startOver() {
    setIdea("");
    setDraft({ name: "", description: "", env: "", tools: [] });
    setResult(null);
    setNotice(null);
    setSuggestedCount(null);
    setInvalid(new Set());
    setErrorText("");
    go(1);
  }

  const stepNames = [MCC.step1, MCC.step2, MCC.step3] as const;
  const canVisit = (s: Step) => s < step || (s === 3 && result !== null) || (s === 2 && draft.tools.length > 0);
  const prompt = result ? finishPrompt(result.spec, lang) : "";
  const shownFile = result?.files.find((f) => f.path === preview) ?? result?.files[0];

  return (
    <div className="mcc">
      <ol className="mcc-steps" aria-label={pick(lang, MCC.steps)}>
        {stepNames.map((label, i) => {
          const s = (i + 1) as Step;
          const current = s === step;
          return (
            <li key={s} className="mcc-step" data-state={current ? "current" : s < step ? "done" : "todo"} aria-current={current ? "step" : undefined}>
              {current || !canVisit(s) ? (
                <span className="mcc-step-inner">
                  <span className="mcc-step-n" aria-hidden="true">
                    {s}
                  </span>
                  <span className="mcc-step-label">{pick(lang, label)}</span>
                </span>
              ) : (
                <button type="button" className="mcc-step-inner" onClick={() => go(s)}>
                  <span className="mcc-step-n" aria-hidden="true">
                    {s}
                  </span>
                  <span className="mcc-step-label">{pick(lang, label)}</span>
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <section className="surface mcp-form-block mcc-panel" aria-labelledby={fid("h1")}>
          <p className="mcc-kicker">{fill(pick(lang, MCC.stepOf), { n: 1 })}</p>
          <h2
            id={fid("h1")}
            className="rs-h2 mcc-h"
            tabIndex={-1}
            ref={(el) => {
              headings.current[1] = el;
            }}
          >
            {pick(lang, MCC.ideaLabel)}
          </h2>
          <div className="mcp-field" data-invalid={ideaError ? "" : undefined}>
            <label htmlFor={fid("idea")} className="sr-only">
              {pick(lang, MCC.ideaLabel)}
            </label>
            <textarea
              id={fid("idea")}
              className="field mcp-input mcp-textarea mcc-idea"
              value={idea}
              rows={4}
              maxLength={L.idea}
              placeholder={pick(lang, MCC.ideaPlaceholder)}
              aria-describedby={`${fid("idea")}-hint`}
              aria-invalid={ideaError || undefined}
              onChange={(e) => {
                setIdea(e.target.value);
                if (ideaError && e.target.value.trim().length >= L.minIdea) setIdeaError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void suggest();
                }
              }}
            />
            <p id={`${fid("idea")}-hint`} className="mcp-hint">
              {ideaError ? fill(pick(lang, MCC.ideaShort), { n: L.minIdea }) : pick(lang, MCC.ideaHint)}
            </p>
          </div>
          <div className="mcc-actions">
            <button type="button" className="btn btn-primary h-11 px-5" onClick={() => void suggest()} disabled={suggesting} aria-busy={suggesting || undefined}>
              {suggesting ? <span className="mcc-spinner" aria-hidden="true" /> : null}
              {pick(lang, suggesting ? MCC.suggesting : MCC.suggest)}
            </button>
            <button
              type="button"
              className="btn btn-secondary h-11 px-4"
              disabled={suggesting}
              onClick={() => {
                setNotice(null);
                setSuggestedCount(null);
                startManual();
                go(2);
              }}
            >
              {pick(lang, MCC.manual)}
            </button>
            <button
              type="button"
              className="btn btn-ghost h-11 px-4"
              disabled={suggesting}
              onClick={() => {
                setNotice(null);
                setSuggestedCount(null);
                setInvalid(new Set());
                setErrorText("");
                setDraft(draftFrom(EXAMPLE_SPEC));
                go(2);
              }}
            >
              {pick(lang, MCC.example)}
            </button>
          </div>
          <p className="mcp-note" role="status" aria-live="polite">
            {notice === "rate" ? SUGGEST_NOTICE_TEXT.rate[lang] : pick(lang, MCC.aiPrivacy)}
          </p>
        </section>
      ) : null}

      {step === 2 ? (
        <form
          className="mcp-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
        >
          <div className="mcc-headrow">
            <div>
              <p className="mcc-kicker">{fill(pick(lang, MCC.stepOf), { n: 2 })}</p>
              <h2
                className="rs-h2 mcc-h"
                tabIndex={-1}
                ref={(el) => {
                  headings.current[2] = el;
                }}
              >
                {pick(lang, MCC.step2)}
              </h2>
            </div>
          </div>
          {notice || suggestedCount !== null ? (
            <p className="surface mcc-notice" role="status" data-tone={notice ? "warn" : "ok"}>
              {notice ? SUGGEST_NOTICE_TEXT[notice][lang] : fill(pick(lang, MCC.suggested), { n: suggestedCount ?? 0 })}
            </p>
          ) : null}

          <fieldset className="surface mcp-form-block">
            <legend className="mcp-legend">{pick(lang, MCC.serverTitle)}</legend>
            <div className="mcp-form-grid">
              <Field id={fid("name")} label={pick(lang, MCC.name)} required hint={pick(lang, MCC.nameHint)} error={bad("name")}>
                <input
                  id={fid("name")}
                  className="field mcp-input mcp-mono"
                  value={draft.name}
                  maxLength={L.name}
                  placeholder="weather-mcp"
                  spellCheck={false}
                  autoComplete="off"
                  required
                  aria-invalid={bad("name") || undefined}
                  aria-describedby={`${fid("name")}-hint`}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  onBlur={(e) => setDraft((d) => ({ ...d, name: packageName(e.target.value) || e.target.value }))}
                />
              </Field>
              <Field id={fid("env")} label={pick(lang, MCC.env)} hint={pick(lang, MCC.envHint)} error={bad("env")}>
                <input
                  id={fid("env")}
                  className="field mcp-input mcp-mono"
                  value={draft.env}
                  placeholder="WEATHER_API_KEY"
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={bad("env") || undefined}
                  aria-describedby={`${fid("env")}-hint`}
                  onChange={(e) => setDraft((d) => ({ ...d, env: e.target.value }))}
                  onBlur={(e) => setDraft((d) => ({ ...d, env: e.target.value.toUpperCase().replace(/[^A-Z0-9_,\s]/g, "_") }))}
                />
              </Field>
              <div className="mcp-span">
                <Field id={fid("description")} label={pick(lang, MCC.description)} required hint={pick(lang, MCC.descriptionHint)} error={bad("description")}>
                  <textarea
                    id={fid("description")}
                    className="field mcp-input mcp-textarea"
                    value={draft.description}
                    maxLength={L.description}
                    rows={2}
                    required
                    aria-invalid={bad("description") || undefined}
                    aria-describedby={`${fid("description")}-hint`}
                    onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                  />
                </Field>
              </div>
            </div>
          </fieldset>

          <section className="mcc-tools" aria-labelledby={fid("tools-h")}>
            <div className="mcc-tools-head">
              <h3 id={fid("tools-h")} className="mcc-tools-title">
                {pick(lang, MCC.toolsTitle)} <span className="mcc-count">{draft.tools.length}</span>
              </h3>
              <p className="mcp-hint">{pick(lang, MCC.toolsHint)}</p>
            </div>
            <ol className="mcc-tool-list" data-invalid={bad("tools") || undefined}>
              {draft.tools.map((t, ti) => {
                const tp = `tools.${ti}`;
                const label = fill(pick(lang, MCC.toolN), { n: ti + 1 });
                return (
                  <li key={t.key} className="surface mcc-tool" aria-label={t.name || label}>
                    <div className="mcc-tool-head">
                      <span className="mcc-tool-n">{label}</span>
                      {draft.tools.length > 1 ? (
                        <button
                          type="button"
                          className="btn btn-ghost h-9 px-3"
                          aria-label={`${pick(lang, MCC.removeTool)}: ${t.name || label}`}
                          onClick={() => setDraft((d) => ({ ...d, tools: d.tools.filter((x) => x.key !== t.key) }))}
                        >
                          {pick(lang, MCC.removeTool)}
                        </button>
                      ) : null}
                    </div>
                    <div className="mcp-form-grid">
                      <Field id={fid(`t${t.key}-name`)} label={pick(lang, MCC.toolName)} required error={bad(`${tp}.name`)}>
                        <input
                          id={fid(`t${t.key}-name`)}
                          className="field mcp-input mcp-mono"
                          value={t.name}
                          maxLength={48}
                          placeholder="get_forecast"
                          spellCheck={false}
                          autoComplete="off"
                          required
                          aria-invalid={bad(`${tp}.name`) || undefined}
                          onChange={(e) => setTool(t.key, { name: e.target.value })}
                          onBlur={(e) => setTool(t.key, { name: toolName(e.target.value) || e.target.value })}
                        />
                      </Field>
                      <label className="mcp-check mcc-readonly">
                        <input type="checkbox" checked={t.readOnly} onChange={(e) => setTool(t.key, { readOnly: e.target.checked })} />
                        <span>{pick(lang, MCC.readOnly)}</span>
                      </label>
                      <div className="mcp-span">
                        <Field id={fid(`t${t.key}-desc`)} label={pick(lang, MCC.toolDescription)} required error={bad(`${tp}.description`)}>
                          <input
                            id={fid(`t${t.key}-desc`)}
                            className="field mcp-input"
                            value={t.description}
                            maxLength={L.toolDescription}
                            required
                            aria-invalid={bad(`${tp}.description`) || undefined}
                            onChange={(e) => setTool(t.key, { description: e.target.value })}
                          />
                        </Field>
                      </div>
                    </div>

                    <fieldset className="mcc-params" data-invalid={bad(`${tp}.params`) || undefined}>
                      <legend className="mcp-legend">{pick(lang, MCC.params)}</legend>
                      {t.params.length ? (
                        <ol className="mcc-param-list">
                          {t.params.map((p, pi) => {
                            const pp = `${tp}.params.${pi}`;
                            const plabel = `${fill(pick(lang, MCC.paramN), { n: pi + 1 })} · ${t.name || label}`;
                            const pid = (k: string) => fid(`p${p.key}-${k}`);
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
                                      onChange={(e) => setParam(t.key, p.key, { name: e.target.value })}
                                      onBlur={(e) => setParam(t.key, p.key, { name: paramName(e.target.value) || e.target.value })}
                                    />
                                  </div>
                                  <div className="mcp-field mcc-p-type">
                                    <label htmlFor={pid("type")} className="mcp-label">
                                      {pick(lang, MCC.paramType)}
                                    </label>
                                    <select id={pid("type")} className="field mcp-input mcp-select" value={p.type} onChange={(e) => setParam(t.key, p.key, { type: e.target.value as ParamType })}>
                                      {PARAM_TYPES.map((pt) => (
                                        <option key={pt} value={pt}>
                                          {pick(lang, PARAM_TYPE_LABELS[pt])}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <label className="mcp-check mcc-required">
                                    <input type="checkbox" checked={p.required} onChange={(e) => setParam(t.key, p.key, { required: e.target.checked })} />
                                    <span>{pick(lang, MCC.paramRequired)}</span>
                                  </label>
                                  <button
                                    type="button"
                                    className="btn btn-ghost h-11 px-3 mcc-param-remove"
                                    aria-label={`${pick(lang, MCC.removeParam)}: ${p.name || plabel}`}
                                    onClick={() => setTool(t.key, { params: t.params.filter((x) => x.key !== p.key) })}
                                  >
                                    {pick(lang, MCC.removeParam)}
                                  </button>
                                </div>
                                <div className="mcc-param-row2">
                                  <div className="mcp-field">
                                    <label htmlFor={pid("desc")} className="mcp-label">
                                      {pick(lang, MCC.paramDescription)}
                                    </label>
                                    <input id={pid("desc")} className="field mcp-input" value={p.description} maxLength={L.paramDescription} onChange={(e) => setParam(t.key, p.key, { description: e.target.value })} />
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
                                        onChange={(e) => setParam(t.key, p.key, { values: e.target.value })}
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
                      <button type="button" className="btn btn-ghost h-10 px-4 mcc-add" disabled={t.params.length >= L.params} onClick={() => setTool(t.key, { params: [...t.params, emptyParam()] })}>
                        + {pick(lang, MCC.addParam)}
                      </button>
                    </fieldset>
                  </li>
                );
              })}
            </ol>
            <button type="button" className="btn btn-secondary h-11 px-4 mcc-add" disabled={draft.tools.length >= L.tools} onClick={() => setDraft((d) => ({ ...d, tools: [...d.tools, emptyTool()] }))}>
              + {pick(lang, MCC.addTool)}
            </button>
          </section>

          <div className="mcp-submit-row">
            <div ref={summary} tabIndex={-1} className="mcp-error" role={errorText ? "alert" : undefined}>
              {errorText}
            </div>
            <button type="button" className="btn btn-ghost h-11 px-4" onClick={() => go(1)}>
              {pick(lang, MCC.back)}
            </button>
            <button type="submit" className="btn btn-primary h-11 px-5">
              {pick(lang, MCC.generate)}
            </button>
          </div>
        </form>
      ) : null}

      {step === 3 && result ? (
        <section className="mcc-result" aria-labelledby={fid("h3")}>
          <div className="surface mcp-form-block mcc-ready">
            <p className="mcc-kicker">{fill(pick(lang, MCC.stepOf), { n: 3 })}</p>
            <h2
              id={fid("h3")}
              className="rs-h2 mcc-h"
              tabIndex={-1}
              ref={(el) => {
                headings.current[3] = el;
              }}
            >
              {pick(lang, MCC.readyTitle)}
            </h2>
            <p className="mcp-note">{fill(pick(lang, MCC.readyLede), { files: result.files.length, tools: result.spec.tools.length })}</p>
            <div className="mcc-actions">
              <button type="button" className="btn btn-primary h-11 px-5" onClick={download}>
                <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" className="mcc-dl-icon">
                  <path d="M8 2.5v7.5M4.75 7 8 10.25 11.25 7M3 12.75h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {`${pick(lang, MCC.download)} · ${result.spec.name}`}
              </button>
              <span className="mcp-hint" role="status">
                {downloaded ? `${pick(lang, MCC.downloaded)} ✓` : pick(lang, MCC.localNote)}
              </span>
            </div>
          </div>

          <div className="mcc-result-grid">
            <div className="surface mcc-files">
              <h3 className="mcc-sub">{pick(lang, MCC.filesTitle)}</h3>
              <ul className="mcc-file-list">
                {result.files.map((f) => (
                  <li key={f.path}>
                    <button type="button" className="mcc-file" aria-current={f.path === shownFile?.path ? "true" : undefined} onClick={() => setPreview(f.path)}>
                      {f.path}
                    </button>
                  </li>
                ))}
              </ul>
              {shownFile ? (
                <pre className="rs-prompt mcp-code mcc-preview" tabIndex={0} aria-label={shownFile.path}>
                  <code>{shownFile.content}</code>
                </pre>
              ) : null}
            </div>

            <div className="mcc-side">
              <div className="surface mcp-form-block">
                <div className="mcc-headrow">
                  <h3 className="mcc-sub">{pick(lang, MCC.promptTitle)}</h3>
                  <CopyText lang={lang} text={prompt} label="prompt" />
                </div>
                <p className="mcp-hint">{pick(lang, MCC.promptHint)}</p>
                <pre className="rs-prompt mcp-code mcc-prompt" tabIndex={0} aria-label={pick(lang, MCC.promptTitle)}>
                  <code>{prompt}</code>
                </pre>
              </div>
              <div className="surface mcp-form-block">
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
              </div>
            </div>
          </div>

          <div className="mcc-actions mcc-end">
            <button type="button" className="btn btn-secondary h-11 px-4" onClick={() => go(2)}>
              {pick(lang, MCC.edit)}
            </button>
            <button type="button" className="btn btn-ghost h-11 px-4" onClick={startOver}>
              {pick(lang, MCC.startOver)}
            </button>
            <Link href={`/${lang}/mcps`} className="btn btn-ghost h-11 px-4">
              {pick(lang, MC.allMcps)}
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
