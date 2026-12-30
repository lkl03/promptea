"use client";

// components/mcps/lab/FromUrlPanel.tsx
//
// v2.2.0 — "Start from a page" in the MCP Lab. The visitor pastes an address;
// POST /api/mcps/from-url looks at the page and at what the site publishes
// about itself, and this panel shows what was found, which tools a server can
// offer for it (they already work: lib/mcps/creator/binding.ts) and, when no
// server can be made, why (robots.txt, a login, a block, a page drawn with
// JavaScript). The visitor chooses the tools and adds them to the canvas,
// where they sit next to hand-made blocks.

import { useId, useState, type FormEvent } from "react";

import { pick, type Lang } from "@/lib/domain";
import type { ProposedTool, ReportSource, SiteReport } from "@/lib/mcps/fromUrl/report";
import { fill } from "../copy";
import { FU, FU_BLOCKER, FU_SOURCE, FU_STATE, failureText } from "./fromUrlCopy";
import { ControlIcon } from "./LabIcons";

export type OkReport = Extract<SiteReport, { ok: true }>;

function sourceText(s: ReportSource, lang: Lang): string {
  if (s.state === "missing") return FU_STATE.missing[lang];
  if (s.note === "robots") return FU_STATE.robots[lang];
  const n = { n: (s.count ?? 0).toLocaleString(lang) };
  if (s.id === "sitemap") return fill(FU_STATE[s.note === "index" ? "index" : "sitemap"][lang], n);
  if (s.id === "api" && s.state === "found") return fill(FU_STATE.api[lang], n);
  if (s.id === "api" && s.note === "partial") return fill(FU_STATE.api[lang], n);
  if (s.note && s.note in FU_STATE) return FU_STATE[s.note as keyof typeof FU_STATE][lang];
  if (s.id === "page") return s.count !== undefined ? fill(FU_STATE.page[lang], n) : FU_STATE.pageText[lang];
  if (s.id === "feed") return fill(FU_STATE.feed[lang], n);
  return FU_STATE[s.id][lang];
}

function Sources({ lang, sources }: { lang: Lang; sources: ReportSource[] }) {
  return (
    <ul className="fu-sources">
      {sources.map((s) => (
        <li key={s.id} className="fu-source" data-state={s.state}>
          <span className="fu-source-mark" aria-hidden="true">
            {s.state === "found" ? <ControlIcon name="check" size={12} /> : s.state === "missing" ? "–" : "!"}
          </span>
          <span className="fu-source-name">{FU_SOURCE[s.id][lang]}</span>
          <span className="fu-source-state">{sourceText(s, lang)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function FromUrlPanel({ lang, room, onAdd }: { lang: Lang; room: number; onAdd: (report: OkReport, tools: ProposedTool[]) => void }) {
  const uid = useId();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [report, setReport] = useState<SiteReport | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  async function analyze(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = url.trim();
    if (value.length < 4) {
      setProblem(pick(lang, FU.short));
      return;
    }
    setBusy(true);
    setProblem("");
    setReport(null);
    let next: SiteReport | null = null;
    let failure = "";
    try {
      const res = await fetch("/api/mcps/from-url", {
        method: "POST",
        headers: { "content-type": "application/json", "x-ui-lang": lang },
        body: JSON.stringify({ url: value, lang }),
      });
      if (res.status === 429) failure = "rate";
      else if (res.status === 400) failure = "invalid_url";
      else if (!res.ok) failure = "error";
      else {
        const body = (await res.json()) as { report?: SiteReport; failure?: string };
        if (body.report) next = body.report;
        else failure = body.failure ?? "error";
      }
    } catch {
      failure = "error";
    }
    setBusy(false);
    if (!next) {
      setProblem(failureText(failure, lang));
      return;
    }
    setReport(next);
    setPicked(new Set(next.ok ? next.tools.filter((t) => t.recommended).map((t) => t.name) : []));
  }

  const ok = report?.ok ? report : null;
  const chosen = ok ? ok.tools.filter((t) => picked.has(t.name)) : [];
  const blockerText = report && !report.ok ? fill(FU_BLOCKER[report.blocker][lang], { host: report.host || url.trim(), status: report.status ?? "" }) : "";
  const hasMcp = ok?.sources.some((s) => s.id === "mcp" && s.state === "found") ?? false;
  const skips = ok?.apiSkips;

  return (
    <section className="surface fu" aria-labelledby={`${uid}-t`}>
      <div className="fu-head">
        <h2 id={`${uid}-t`} className="lab-h">
          {pick(lang, FU.title)}
          <span className="lab-chip" data-tone="ok">
            {pick(lang, FU.badge)}
          </span>
        </h2>
        <p className="lab-hint">{pick(lang, FU.lede)}</p>
      </div>

      <form className="fu-form" onSubmit={(e) => void analyze(e)} noValidate>
        <div className="mcp-field fu-field" data-invalid={problem ? "" : undefined}>
          <label htmlFor="lab-url" className="mcp-label">
            {pick(lang, FU.label)}
          </label>
          <input
            id="lab-url"
            className="field mcp-input"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={2000}
            value={url}
            placeholder={pick(lang, FU.placeholder)}
            aria-describedby={`${uid}-hint`}
            aria-invalid={problem ? true : undefined}
            onChange={(e) => {
              setUrl(e.target.value);
              if (problem) setProblem("");
            }}
          />
        </div>
        <button type="submit" className="btn btn-primary h-11 px-5 fu-go" disabled={busy} aria-busy={busy || undefined}>
          {busy ? <span className="mcc-spinner" aria-hidden="true" /> : null}
          {pick(lang, busy ? FU.analyzing : FU.analyze)}
        </button>
      </form>
      <p id={`${uid}-hint`} className="mcp-hint fu-privacy">
        {pick(lang, FU.privacy)}
      </p>

      <div role="status" aria-live="polite" className="fu-status">
        {problem ? (
          <p className="fu-problem" data-tone="warn">
            {problem}
          </p>
        ) : null}
        {blockerText ? (
          <p className="fu-problem" data-tone="warn">
            {blockerText}
          </p>
        ) : null}
      </div>

      {report && !report.ok && report.sources?.length ? (
        <div className="fu-found">
          <h3 className="lab-sub">{fill(pick(lang, FU.foundTitle), { host: report.host })}</h3>
          <Sources lang={lang} sources={report.sources} />
        </div>
      ) : null}

      {ok ? (
        <div className="fu-result">
          <div className="fu-found">
            <h3 className="lab-sub">{fill(pick(lang, FU.foundTitle), { host: ok.site.host })}</h3>
            <Sources lang={lang} sources={ok.sources} />
            {hasMcp ? <p className="fu-note">{pick(lang, FU.hasMcp)}</p> : null}
            {skips && skips.notGet + skips.needsAuth + skips.unsupported + skips.overLimit > 0 ? (
              <p className="fu-note">{fill(pick(lang, FU.apiSkips), { a: skips.notGet, b: skips.needsAuth, c: skips.unsupported + skips.overLimit })}</p>
            ) : null}
          </div>
          <fieldset className="fu-tools">
            <legend className="lab-sub">{pick(lang, FU.toolsTitle)}</legend>
            <p className="lab-hint">{pick(lang, FU.toolsHint)}</p>
            <ul className="fu-tool-list">
              {ok.tools.map((t) => (
                <li key={t.name}>
                  <label className="fu-tool" data-kind={t.kind}>
                    <input
                      type="checkbox"
                      checked={picked.has(t.name)}
                      onChange={(e) => {
                        const next = new Set(picked);
                        if (e.target.checked) next.add(t.name);
                        else next.delete(t.name);
                        setPicked(next);
                      }}
                    />
                    <span className="fu-tool-text">
                      <span className="fu-tool-name">{t.name}</span>
                      <span className="fu-tool-desc">{t.description}</span>
                      {!t.recommended ? <span className="fu-tool-warn">{pick(lang, FU.notRecommended)}</span> : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="fu-actions">
              <button type="button" className="btn btn-primary h-11 px-5" disabled={chosen.length === 0 || room <= 0} onClick={() => onAdd(ok, chosen)}>
                {chosen.length === 0 ? pick(lang, FU.addNone) : fill(pick(lang, FU.add), { n: chosen.length })}
              </button>
              {room <= 0 ? <p className="mcp-hint">{pick(lang, FU.noRoom)}</p> : null}
            </div>
            <p className="fu-note">{pick(lang, FU.terms)}</p>
          </fieldset>
        </div>
      ) : null}
    </section>
  );
}
