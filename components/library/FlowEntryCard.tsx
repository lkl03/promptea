"use client";

// components/library/FlowEntryCard.tsx
//
// v2.0.0 (Flujo v2) — one saved flow in the Library's Flows tab: the task,
// what kind of plan it is, its steps, checks and progress. Open (puts it
// back in the flow page's session state and goes there), export (the same
// four formats as the flow page, built in the browser), favourite, delete.
// Everything stays in this browser.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { INTL_LOCALE, type Lang } from "@/lib/domain";
import { briefTitle, coordinatorBrief } from "@/lib/flow/brief";
import { EXPORT_FORMATS, buildExport, type ExportFormat } from "@/lib/flow/export";
import { zipStore } from "@/lib/flow/export/zip";
import { flowToMarkdown, type FlowMarkdownDict } from "@/lib/flow/markdown";
import type { LibraryFlowsCopy } from "@/lib/flow/copy";
import { flowActions } from "@/lib/library/flowsClientStore";
import type { FlowEntry } from "@/lib/library/flows";
import { trackProductEvent } from "@/lib/analytics/productEvents";

/** The flow page restores from this sessionStorage key (components/flow/FlowBox.tsx). */
const FLOW_STATE_KEY = "promptea:flow-state";

const FORMAT_LABEL: Record<ExportFormat, string> = { markdown: "Markdown", "claude-code": "Claude Code", codex: "Codex", orca: "Orca" };

export type FlowExportLabels = { gateLabel: string; exportTitle: string; experimental: string };

const fill = (template: string, vars: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9l-5.25 2.8 1-5.85L3.5 9.7l5.9-.9L12 3.5Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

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

export default function FlowEntryCard({
  entry,
  lang,
  t,
  md,
  labels,
}: {
  entry: FlowEntry;
  lang: Lang;
  t: LibraryFlowsCopy;
  /** The flow dictionary of the page language (the markdown headings). */
  md: FlowMarkdownDict;
  labels: FlowExportLabels;
}) {
  const router = useRouter();
  const [exportOpen, setExportOpen] = useState(false);
  const plan = entry.plan;
  const total = plan.steps.length;
  const done = entry.done.filter((k) => plan.steps.some((s) => s.key === k)).length;
  const gates = plan.steps.filter((s) => s.gate).length;
  const date = new Intl.DateTimeFormat(INTL_LOCALE[lang], { dateStyle: "medium", timeStyle: "short" }).format(entry.updatedAt);
  const badge = plan.source === "example" ? t.exampleBadge : plan.source === "ai" ? t.aiBadge : t.basicBadge;
  const headingId = `flow-entry-${entry.id}`;

  function open() {
    try {
      sessionStorage.setItem(FLOW_STATE_KEY, JSON.stringify({ plan, done: entry.done }));
    } catch {
      // private mode: the flow page opens empty
    }
    router.push(`/${plan.lang}/flow`);
  }

  function exportAs(format: ExportFormat) {
    const markdown = flowToMarkdown(plan, md, { checksLabel: labels.gateLabel, brief: { title: briefTitle(plan.lang), text: coordinatorBrief(plan) } });
    const exp = buildExport(plan, format, markdown);
    if (format === "markdown") download(exp.files[0]!.path, markdown, "text/markdown;charset=utf-8");
    else download(exp.zipName, zipStore(exp.files) as Uint8Array<ArrayBuffer>, "application/zip");
    trackProductEvent({ name: "Flow Exported", lang, format });
  }

  return (
    <li className="surface-soft p-4" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p id={headingId} className="break-words font-medium text-ink">
            {entry.title}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="badge badge-neutral">{badge}</span>
            <span className="badge badge-neutral">{fill(t.steps, { n: total })}</span>
            {gates > 0 ? <span className="badge badge-neutral">{fill(t.checks, { n: gates })}</span> : null}
            <time dateTime={new Date(entry.updatedAt).toISOString()}>
              {t.updated} {date}
            </time>
          </p>
        </div>
        <p className="text-xs tabular-nums text-ink-muted">{fill(t.progress, { done, total })}</p>
      </div>

      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-soft" aria-hidden="true">
        <div className="h-full rounded-full bg-success" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary h-8 px-3 text-xs" onClick={open} aria-describedby={headingId}>
          {t.open}
        </button>
        <button type="button" className="btn btn-ghost h-8 px-3 text-xs" aria-expanded={exportOpen} onClick={() => setExportOpen((v) => !v)} aria-describedby={headingId}>
          {labels.exportTitle}
        </button>
        <span className="ml-auto inline-flex items-center gap-1.5">
          <button
            type="button"
            className={["btn-icon h-8 w-8", entry.favorite ? "text-warning" : ""].join(" ")}
            // An action button whose label names what it does (no aria-pressed: the label already changes with the state).
            aria-label={entry.favorite ? t.unfavorite : t.favorite}
            title={entry.favorite ? t.unfavorite : t.favorite}
            onClick={() => flowActions.toggleFavorite(entry.id)}
          >
            <StarIcon filled={entry.favorite} />
          </button>
          <button type="button" className="btn-icon h-8 w-8" aria-label={`${t.delete}: ${entry.title}`} title={t.delete} onClick={() => flowActions.remove(entry.id)}>
            <TrashIcon />
          </button>
        </span>
      </div>

      {exportOpen ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={labels.exportTitle}>
          {EXPORT_FORMATS.map((f) => (
            <button key={f} type="button" className="pill h-8" onClick={() => exportAs(f)}>
              {FORMAT_LABEL[f]}
              {f === "orca" ? <span className="ml-1.5 text-[10px] text-ink-faint">{labels.experimental}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-ink-muted hover:text-ink">{t.showSteps}</summary>
        <ol className="mt-2 space-y-1 pl-5 text-sm text-ink-muted" style={{ listStyle: "decimal" }}>
          {plan.steps.map((s) => (
            <li key={s.key}>
              <span className="text-ink">{s.title}</span>
              {entry.done.includes(s.key) ? (
                <svg viewBox="0 0 24 24" className="ml-1.5 inline h-3.5 w-3.5 text-success" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.2 4.2L19 7" />
                </svg>
              ) : null}
            </li>
          ))}
        </ol>
      </details>
    </li>
  );
}
