"use client";

// components/flow/FlowExport.tsx
//
// v2.0.0 (Flujo v2) — "Take it to your tools": the coordinator brief and the
// four exports (lib/flow/export). A radiogroup picks the format; for each one
// the panel lists the files it writes, then offers a .zip download (built in
// the browser, store-only) and the "setup prompt" (paste it into the agent
// and it creates the files itself). Markdown is one document: copy or .md.
// Orca is labelled experimental. Nothing leaves the browser: the plan is
// already here and the files are plain strings.
//
// The promise stays in the copy: Promptea writes the prompts and the files;
// it does not run any agent.

import { useId, useMemo, useState } from "react";
import { coordinatorBrief } from "@/lib/flow/brief";
import { EXPORT_FORMATS, buildExport, type ExportFormat } from "@/lib/flow/export";
import { zipStore } from "@/lib/flow/export/zip";
import type { FlowPlan } from "@/lib/flow/types";
import type { FlowUiCopy } from "@/lib/flow/copy";
import { copyText, fill } from "./hooks";

type Props = {
  plan: FlowPlan;
  copy: FlowUiCopy;
  /** The markdown document (FLOW.md), built by the parent with the page dictionary. */
  markdown: string;
  onExported: (format: ExportFormat) => void;
};

const TOOL: Record<ExportFormat, string> = { markdown: "Markdown", "claude-code": "Claude Code", codex: "Codex", orca: "Orca" };

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function FlowExport({ plan, copy, markdown, onExported }: Props) {
  const [format, setFormat] = useState<ExportFormat>("claude-code");
  const [copied, setCopied] = useState<"setup" | "brief" | null>(null);
  const groupId = useId();
  const exp = useMemo(() => buildExport(plan, format, markdown), [plan, format, markdown]);
  const brief = useMemo(() => coordinatorBrief(plan), [plan]);

  const label: Record<ExportFormat, string> = {
    markdown: copy.formatMarkdown,
    "claude-code": copy.formatClaudeCode,
    codex: copy.formatCodex,
    orca: copy.formatOrca,
  };
  const desc: Record<ExportFormat, string> = {
    markdown: copy.descMarkdown,
    "claude-code": copy.descClaudeCode,
    codex: copy.descCodex,
    orca: copy.descOrca,
  };

  function flash(what: "setup" | "brief") {
    setCopied(what);
    window.setTimeout(() => setCopied((c) => (c === what ? null : c)), 1800);
  }

  async function copySetup() {
    if (!(await copyText(exp.setupPrompt))) return;
    flash("setup");
    onExported(format);
  }

  function downloadZip() {
    if (format === "markdown") {
      download(exp.files[0]!.path, markdown, "text/markdown;charset=utf-8");
    } else {
      download(exp.zipName, zipStore(exp.files) as Uint8Array<ArrayBuffer>, "application/zip");
    }
    onExported(format);
  }

  async function copyBrief() {
    if (await copyText(brief)) flash("brief");
  }

  return (
    <section aria-labelledby="flow-export-title" className="flow-export surface mx-auto mt-8 max-w-3xl p-4 sm:p-5">
      <h2 id="flow-export-title" className="font-title text-lg font-semibold">
        {copy.exportTitle}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{copy.exportLead}</p>

      <details className="flow-brief mt-4">
        <summary className="flow-brief-summary">{copy.briefTitle}</summary>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">{copy.briefHint}</p>
        <pre className="prompt-block mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface-raised p-3 text-xs" data-lenis-prevent>
          {brief}
        </pre>
        <button type="button" onClick={copyBrief} className="btn btn-ghost mt-2 h-8 px-3 text-xs">
          <span aria-live="polite">{copied === "brief" ? copy.copied : copy.copyBrief}</span>
        </button>
      </details>

      <fieldset className="mt-5">
        <legend className="text-xs font-medium text-ink-muted">{copy.formatsAria}</legend>
        <div className="flow-formats mt-2">
          {EXPORT_FORMATS.map((f) => (
            <label key={f} className="flow-format" data-checked={f === format ? "true" : undefined}>
              <input type="radio" name={`${groupId}-format`} value={f} checked={f === format} onChange={() => setFormat(f)} className="sr-only" />
              <span>{label[f]}</span>
              {f === "orca" ? <span className="flow-format-tag">{copy.experimental}</span> : null}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <p className="text-sm leading-relaxed text-ink">{desc[format]}</p>
        {format !== "markdown" ? (
          <>
            <p className="mt-3 text-xs font-medium text-ink-muted">{copy.whatYouGet}</p>
            <ul className="flow-files mt-1.5" data-lenis-prevent>
              {exp.files.map((file) => (
                <li key={file.path} className="font-mono text-[12px] text-ink-muted">
                  {file.path}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {format === "codex" ? <p className="mt-3 text-xs leading-relaxed text-warning">{copy.codexWarning}</p> : null}
        {format === "orca" ? <p className="mt-3 text-xs leading-relaxed text-warning">{copy.orcaWarning}</p> : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={downloadZip} className="btn btn-primary h-9 px-4 text-sm">
          {format === "markdown" ? `${copy.download.replace(".zip", ".md")}` : copy.download}
        </button>
        <button type="button" onClick={copySetup} className="btn btn-ghost h-9 px-4 text-sm">
          <span aria-live="polite">{copied === "setup" ? copy.copied : format === "markdown" ? copy.copyMarkdown : copy.copySetup}</span>
        </button>
      </div>
      {format !== "markdown" ? <p className="mt-2 text-xs leading-relaxed text-ink-faint">{fill(copy.setupHint, { tool: TOOL[format] })}</p> : null}
    </section>
  );
}
