"use client";

// components/mcps/lab/LabPreview.tsx
//
// v2.1.1 — the MCP Lab's live preview. Three tabs over the project generated
// from the canvas (lib/mcps/creator/generate.ts, in this browser):
//   Result  a simulated AI client: the server and its tools as a client lists
//           them, an example call for the chosen tool, and what the generated
//           stub answers today (it has no logic yet, and the tab says so);
//   Code    every generated file;
//   Prompt  the prompt that finishes the project in Claude Code.
// While the canvas is incomplete it keeps showing the last complete version.

import { useId, useState, type KeyboardEvent } from "react";

import { pick, type Lang } from "@/lib/domain";
import { finishPrompt, stubAnswer, toolTitle, type GeneratedFile } from "@/lib/mcps/creator/generate";
import { siteHost } from "@/lib/mcps/creator/binding";
import { exampleArgs } from "@/lib/mcps/creator/lab";
import type { CreatorSpec } from "@/lib/mcps/creator/spec";
import { fill, MC } from "../copy";
import { MCC } from "../creatorCopy";
import { FU } from "./fromUrlCopy";
import { LAB } from "./labCopy";

export type LabResult = { spec: CreatorSpec; files: GeneratedFile[] };

const TABS = ["result", "code", "prompt"] as const;
type Tab = (typeof TABS)[number];

function CopyButton({ lang, text, label }: { lang: Lang; text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setState(ok ? "copied" : "failed");
    window.setTimeout(() => setState("idle"), ok ? 2000 : 4000);
  }
  const shown = state === "copied" ? pick(lang, MCC.copied) : state === "failed" ? pick(lang, MC.copyFailed) : label;
  return (
    <>
      <button type="button" onClick={copy} className="btn btn-ghost h-9 px-3 lab-copy" data-copied={state === "copied" ? "" : undefined}>
        {shown}
      </button>
      <span className="sr-only" role="status">
        {state === "idle" ? "" : shown}
      </span>
    </>
  );
}

export default function LabPreview({ lang, result, stale, onInteract }: { lang: Lang; result: LabResult | null; stale: boolean; onInteract: () => void }) {
  const [tab, setTab] = useState<Tab>("result");
  const [file, setFile] = useState("src/tools.ts");
  const [toolName, setToolName] = useState<string | null>(null);
  const id = useId();
  const tabId = (t: Tab) => `${id}-tab-${t}`;
  const panelId = (t: Tab) => `${id}-panel-${t}`;
  const labels: Record<Tab, string> = { result: pick(lang, LAB.tabResult), code: pick(lang, LAB.tabCode), prompt: pick(lang, LAB.tabPrompt) };

  function choose(t: Tab) {
    setTab(t);
    onInteract();
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.indexOf(tab);
    const next = e.key === "ArrowRight" ? TABS[(i + 1) % TABS.length] : e.key === "ArrowLeft" ? TABS[(i + TABS.length - 1) % TABS.length] : e.key === "Home" ? TABS[0] : e.key === "End" ? TABS[TABS.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    choose(next);
    document.getElementById(tabId(next))?.focus();
  }

  const spec = result?.spec ?? null;
  const tool = spec ? (spec.tools.find((t) => t.name === toolName) ?? spec.tools[0]) : null;
  const shownFile = result ? (result.files.find((f) => f.path === file) ?? result.files[0]) : null;
  const prompt = spec ? finishPrompt(spec, lang) : "";
  const call = tool ? JSON.stringify({ name: tool.name, arguments: exampleArgs(tool) }, null, 2) : "";

  return (
    <section className="surface lab-preview" aria-labelledby={`${id}-h`} id="lab-preview">
      <div className="lab-preview-head">
        <h2 id={`${id}-h`} className="lab-h">
          <span className="lab-live" aria-hidden="true" />
          {pick(lang, LAB.preview)}
        </h2>
        <div className="lab-tabs" role="tablist" aria-labelledby={`${id}-h`}>
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" id={tabId(t)} className="lab-tab" aria-selected={tab === t} aria-controls={panelId(t)} tabIndex={tab === t ? 0 : -1} onClick={() => choose(t)} onKeyDown={onKey}>
              {labels[t]}
            </button>
          ))}
        </div>
      </div>

      {stale && result ? (
        <p className="lab-stale" role="status">
          {pick(lang, LAB.stale)}
        </p>
      ) : null}

      <div role="tabpanel" id={panelId(tab)} aria-labelledby={tabId(tab)} className="lab-panel" tabIndex={-1}>
        {!result || !spec ? (
          <p className="lab-empty-note">{pick(lang, tab === "result" ? LAB.simEmpty : LAB.nothingYet)}</p>
        ) : tab === "result" ? (
          <div className="lab-sim">
            <p className="lab-sim-note">{pick(lang, LAB.simNote)}</p>
            <div className="lab-sim-client">
              <div className="lab-sim-server">
                <span className="lab-sim-dot" aria-hidden="true" />
                <span className="lab-sim-name">{spec.name}</span>
                <span className="lab-sim-count">{spec.tools.length === 1 ? pick(lang, LAB.simTool1) : fill(pick(lang, LAB.simTools), { n: spec.tools.length })}</span>
              </div>
              <p className="lab-sim-desc">{spec.description}</p>
              <ul className="lab-sim-tools" aria-label={pick(lang, LAB.simPick)}>
                {spec.tools.map((t) => (
                  <li key={t.name}>
                    <button
                      type="button"
                      className="lab-sim-tool"
                      aria-pressed={tool?.name === t.name}
                      onClick={() => {
                        setToolName(t.name);
                        onInteract();
                      }}
                    >
                      <span className="lab-sim-tool-top">
                        <span className="lab-sim-tool-title">{toolTitle(t.name)}</span>
                        <span className="lab-chip" data-tone={t.readOnly ? "ok" : "warn"}>
                          {pick(lang, t.readOnly ? LAB.readOnlyChip : LAB.changesChip)}
                        </span>
                      </span>
                      <span className="lab-sim-tool-id">{t.name}</span>
                      <span className="lab-sim-tool-desc">{t.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {tool ? (
              <div className="lab-sim-call">
                <h3 className="lab-sub">{pick(lang, LAB.simCall)}</h3>
                <pre className="rs-prompt mcp-code lab-code" tabIndex={0} aria-label={pick(lang, LAB.simCall)}>
                  <code>{call}</code>
                </pre>
                {tool.binding && result.spec.site ? (
                  <>
                    <h3 className="lab-sub">{pick(lang, FU.simAnswer)}</h3>
                    <p className="lab-sim-live">{fill(pick(lang, FU.simAnswerText), { host: siteHost(result.spec.site.origin) ?? "" })}</p>
                    <p className="lab-hint">{pick(lang, FU.simAnswerNote)}</p>
                  </>
                ) : (
                  <>
                    <h3 className="lab-sub">{pick(lang, LAB.simAnswer)}</h3>
                    <pre className="rs-prompt mcp-code lab-code" data-tone="warn" tabIndex={0} aria-label={pick(lang, LAB.simAnswer)}>
                      <code>{stubAnswer(tool.name)}</code>
                    </pre>
                    <p className="lab-hint">{pick(lang, LAB.simAnswerNote)}</p>
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : tab === "code" ? (
          <div className="lab-files">
            <ul className="lab-file-list" aria-label={pick(lang, MCC.filesTitle)}>
              {result.files.map((f) => (
                <li key={f.path}>
                  <button type="button" className="mcc-file" aria-current={f.path === shownFile?.path ? "true" : undefined} onClick={() => setFile(f.path)}>
                    {f.path}
                  </button>
                </li>
              ))}
            </ul>
            {shownFile ? (
              <pre className="rs-prompt mcp-code lab-code lab-code-tall" tabIndex={0} aria-label={shownFile.path}>
                <code>{shownFile.content}</code>
              </pre>
            ) : null}
          </div>
        ) : (
          <div className="lab-prompt">
            <div className="lab-prompt-head">
              <p className="lab-hint">{pick(lang, MCC.promptHint)}</p>
              <CopyButton lang={lang} text={prompt} label={pick(lang, MCC.copyPrompt)} />
            </div>
            <pre className="rs-prompt mcp-code lab-code lab-code-tall mcc-prompt" tabIndex={0} aria-label={pick(lang, MCC.promptTitle)}>
              <code>{prompt}</code>
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
