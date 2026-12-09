"use client";

// components/agentReady/ReportView.tsx
//
// v1.9.1 — the executive report of an audit, laid out as a sheet that prints
// well. v2.0.0: a dense glass sheet on screen; on paper still ink on white (the
// print block of app/styles/sections/agent-ready.css; the wordmark is drawn in
// currentColor, so it prints in the sheet's ink). "Save as PDF" is the browser's own print dialog: no PDF library, the
// text stays selectable, and Chinese prints with the system's fonts.
//
// What is on the sheet: Promptea's mark, the site and the date; the score on
// the ring of 21 checks, with the level; the executive summary (headline,
// overview, what already works, priorities, next steps); the score by
// category; what the page costs an agent to read; the fix plan in order; and
// the 21 checks with their status. Every number comes from the audit. Only the
// summary's sentences may come from a model, and the sheet says whether they
// did.
//
// The audit comes from the saved session (?s=<id>); the summary from
// POST /api/agent-ready/report. An audit that was not saved is handed over in
// sessionStorage by the result page, and its summary is written here by the
// same rules the server falls back to.

import Link from "next/link";
import { useEffect, useState } from "react";

import BrandLogo from "@/components/BrandLogo";
import { isFreshReport, reportOrder, ruleSummary, type ReportCopy, type StoredReport } from "@/lib/agentReady/report";
import type { AuditSession } from "@/lib/agentReady/session";
import { CHECK_IDS, type Audit, type CheckId, type CheckStatus } from "@/lib/agentReady/types";
import { CHECK_EFFORT, CHECK_TIER, CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import type { Lang } from "@/lib/domain";
import type { AgentReadyDict } from "@/lib/uiDict";
import ScoreRing from "./ScoreRing";
import TierSplit from "./TierSplit";
import { fmt, hostOf } from "./shared";

/** Where the result page leaves an audit that has no session, for the report opened from it. */
export const REPORT_HANDOFF_KEY = "promptea:agent-ready:report";
const SESSION_RE = /^[A-Za-z0-9_-]{22}$/;

type Loaded = { audit: Audit; plan: CheckId[]; done: Set<CheckId>; sessionId: string | null };
type State = { status: "loading" } | { status: "gone" } | { status: "ready"; data: Loaded; report: StoredReport | null };

const num = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(1));

export function reportCopyOf(dict: AgentReadyDict): ReportCopy {
  return { levels: dict.score.levels, levelHints: dict.score.levelHints, categories: dict.categories, effort: dict.board.effort, rules: dict.report.rules };
}

export default function ReportView({ dict, lang }: { dict: AgentReadyDict; lang: Lang }) {
  const t = dict.report;
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const ac = new AbortController();
    const byRules = (audit: Audit, plan: CheckId[]): StoredReport => ({
      summary: ruleSummary(audit, plan, reportCopyOf(dict)),
      source: "rules",
      auditAt: audit.scannedAt,
      createdAt: new Date().toISOString(),
    });

    (async () => {
      const id = new URL(window.location.href).searchParams.get("s");
      if (id && SESSION_RE.test(id)) {
        let session: AuditSession;
        try {
          const res = await fetch(`/api/agent-ready/session/${id}`, { cache: "no-store", signal: ac.signal });
          if (!res.ok) throw new Error("gone");
          session = (await res.json()) as AuditSession;
        } catch {
          if (!cancelled) setState({ status: "gone" });
          return;
        }
        if (cancelled) return;
        const done = new Set((Object.keys(session.progress) as CheckId[]).filter((k) => session.progress[k]?.done));
        const data: Loaded = { audit: session.audit, plan: session.plan, done, sessionId: session.id };
        const saved = session.reports?.[lang];
        if (isFreshReport(saved, session.audit)) {
          setState({ status: "ready", data, report: saved });
          return;
        }
        // The sheet is on screen while the summary is written.
        setState({ status: "ready", data, report: null });
        let report: StoredReport;
        try {
          const res = await fetch("/api/agent-ready/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, lang }), signal: ac.signal });
          if (!res.ok) throw new Error("report");
          report = (await res.json()) as StoredReport;
        } catch {
          // Offline, rate limited, or the route failed: the rules write it here.
          report = { ...byRules(session.audit, session.plan), notice: "error" };
        }
        if (!cancelled) {
          setState({ status: "ready", data, report });
          trackProductEvent({ name: "Report Generated", lang, source: report.source });
        }
        return;
      }

      // No session: the audit the result page left for this tab.
      try {
        const raw = window.sessionStorage.getItem(REPORT_HANDOFF_KEY);
        const handed = raw ? (JSON.parse(raw) as { audit: Audit; plan: CheckId[] }) : null;
        if (handed?.audit?.checks?.length === CHECK_IDS.length) {
          const plan = Array.isArray(handed.plan) ? handed.plan : [];
          setState({ status: "ready", data: { audit: handed.audit, plan, done: new Set(), sessionId: null }, report: byRules(handed.audit, plan) });
          return;
        }
      } catch {
        /* storage blocked or not JSON */
      }
      setState({ status: "gone" });
    })();

    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [dict, lang]);

  // The sheet's <h1> is the site's name; until it is known (and when the audit is gone)
  // the page still gets one heading, for screen readers.
  if (state.status === "loading") {
    return (
      <>
        <h1 className="sr-only">{t.metaTitle}</h1>
        <p className="py-16 text-center text-sm text-ink-muted" role="status">
          {t.loading}
        </p>
      </>
    );
  }
  if (state.status === "gone") {
    return (
      <div className="surface mx-auto max-w-xl p-8 text-center" data-bubbles-keepout>
        <h1 className="sr-only">{t.metaTitle}</h1>
        <p role="alert" className="text-sm">
          {dict.errors.session_gone}
        </p>
        <Link href={`/${lang}/agent-ready`} className="btn btn-primary mt-4 h-10 px-5">
          {t.back}
        </Link>
      </div>
    );
  }

  const { audit, plan, done, sessionId } = state.data;
  const report = state.report;
  const site = hostOf(audit.pageUrl);
  const statuses = Object.fromEntries(audit.checks.map((c) => [c.id, c.status])) as Record<CheckId, CheckStatus>;
  const order = reportOrder(audit, plan);
  const count = (s: CheckStatus) => audit.checks.filter((c) => c.status === s).length;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeStyle: "short" }).format(new Date(audit.scannedAt));
  const nf = new Intl.NumberFormat(lang);
  const a = audit.agentView;
  const backHref = sessionId ? `/${lang}/agent-ready?s=${sessionId}` : `/${lang}/agent-ready`;
  const auditUrl = typeof window !== "undefined" && sessionId ? `${window.location.origin}/${lang}/agent-ready?s=${sessionId}` : "promptea.me";
  const statusBadge = (s: CheckStatus) => (s === "pass" ? "badge-success" : s === "warn" ? "badge-warning" : "badge-danger");

  return (
    <div className="ar-report-wrap">
      <div className="ar-report-bar" data-noprint>
        <Link href={backHref} className="btn btn-ghost h-10">
          <span aria-hidden="true">←</span> {t.back}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-ink-faint">{report ? t.printHint : t.writing}</p>
          <button type="button" className="btn btn-primary h-10 px-5" disabled={!report} onClick={() => window.print()}>
            {t.save}
          </button>
        </div>
      </div>

      <article className="ar-report" aria-busy={!report} data-bubbles-keepout>
        <header className="ar-report-head">
          <BrandLogo height={34} />
          <div className="min-w-0 text-right">
            <p className="ar-kicker">{t.title}</p>
            <p className="mt-1 text-xs text-ink-muted">{date}</p>
          </div>
        </header>

        <section className="ar-report-score">
          <div className="ar-report-ring">
            <ScoreRing statuses={statuses} label={fmt(dict.score.aria, { score: audit.score, level: dict.score.levels[audit.level] })} describe={(id) => `${dict.checks[id].title}: ${dict.status[statuses[id]]}`} scanning={false}>
              <div className="ar-ring-score" aria-hidden="true">
                <span className="ar-ring-number font-title">{audit.score}</span>
                <span className="ar-ring-unit">{dict.score.outOf}</span>
              </div>
            </ScoreRing>
          </div>
          <div className="min-w-0">
            <h1 className="ar-site font-title text-3xl break-words sm:text-4xl">{site}</h1>
            <p className="ar-level mt-1.5 font-title text-xl" data-level={audit.level}>
              {dict.score.levels[audit.level]}
            </p>
            {/* v1.9.3 — the score in two parts: core signals and emerging ones. */}
            <TierSplit dict={dict} checks={audit.checks} className="mt-3" />
            <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0">
              {(["pass", "warn", "fail"] as const).map((s) =>
                count(s) > 0 ? (
                  <li key={s} className={`badge ${statusBadge(s)}`}>
                    {fmt(dict.score.count[s], { n: count(s) })}
                  </li>
                ) : null,
              )}
            </ul>
            <p className="mt-3 text-xs text-ink-faint">
              {dict.score.stack}: {dict.score.stacks[audit.stack]}
            </p>
          </div>
        </section>

        <section className="ar-report-block">
          <h2>{t.summary}</h2>
          {report ? (
            <>
              <p className="ar-report-headline font-title">{report.summary.headline}</p>
              <p className="mt-2 text-sm leading-relaxed">{report.summary.overview}</p>
            </>
          ) : (
            <p className="text-sm text-ink-muted" role="status">
              {t.writing}
            </p>
          )}
        </section>

        {report ? (
          <>
            <div className="ar-report-cols">
              <section className="ar-report-block">
                <h2>{t.strengths}</h2>
                <ul className="ar-report-list">
                  {report.summary.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </section>
              <section className="ar-report-block">
                <h2>{t.nextSteps}</h2>
                <ol className="ar-report-list">
                  {report.summary.nextSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
            </div>

            {report.summary.priorities.length > 0 ? (
              <section className="ar-report-block">
                <h2>{t.priorities}</h2>
                <ol className="ar-report-prio">
                  {report.summary.priorities.map((p, i) => {
                    const c = audit.checks.find((x) => x.id === p.id);
                    return (
                      <li key={p.id}>
                        <span className="ar-plan-num" aria-hidden="true">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">
                            {dict.checks[p.id].title}
                            {c ? <span className="badge badge-accent ms-2">{fmt(t.gain, { n: num(c.weight - c.points) })}</span> : null}
                          </p>
                          <p className="mt-0.5 text-sm text-ink-muted">{p.why}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null}
          </>
        ) : null}

        <div className="ar-report-cols">
          <section className="ar-report-block">
            <h2>{t.categories}</h2>
            <ul className="m-0 list-none space-y-2 p-0">
              {audit.categories.map((c) => (
                <li key={c.category} className="ar-cat">
                  <span className="ar-cat-name">{dict.categories[c.category]}</span>
                  <span className="ar-cat-points tabular-nums">{fmt(t.pointsOf, { points: num(c.points), max: c.max })}</span>
                  <span className="ar-bar" aria-hidden="true">
                    <span style={{ ["--v" as string]: `${c.score}%`, ["--bar" as string]: c.score >= 80 ? "var(--success)" : c.score >= 40 ? "var(--warning)" : "var(--danger)" }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className="ar-report-block">
            <h2>{t.cost}</h2>
            <table className="ar-report-table">
              <tbody>
                <tr>
                  <th scope="row">{dict.views.tokens.html}</th>
                  <td>{fmt(dict.views.tokensUnit, { n: nf.format(a.htmlTokens) })}</td>
                </tr>
                <tr>
                  <th scope="row">{dict.views.tokens.text}</th>
                  <td>{fmt(dict.views.tokensUnit, { n: nf.format(a.textTokens) })}</td>
                </tr>
                <tr>
                  <th scope="row">{dict.views.tokens.markdown}</th>
                  <td>{a.markdownTokens === null ? dict.views.noMarkdown : fmt(dict.views.tokensUnit, { n: nf.format(a.markdownTokens) })}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>

        <section className="ar-report-block">
          <h2>{t.plan}</h2>
          {order.length === 0 ? (
            <p className="text-sm text-ink-muted">{t.planEmpty}</p>
          ) : (
            <>
              <p className="text-xs text-ink-faint">{t.planNote}</p>
              <table className="ar-report-table mt-2">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">{t.colCheck}</th>
                    <th scope="col">{t.colStatus}</th>
                    <th scope="col">{dict.board.effortLabel}</th>
                    <th scope="col">{t.colPoints}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.map((c, i) => (
                    <tr key={c.id}>
                      <td className="tabular-nums">{i + 1}</td>
                      <td>
                        {dict.checks[c.id].title}
                        {done.has(c.id) ? <span className="badge badge-success ms-2">{t.done}</span> : null}
                      </td>
                      <td>{dict.status[c.status]}</td>
                      <td>{dict.board.effort[CHECK_EFFORT[c.id]]}</td>
                      <td className="tabular-nums">{fmt(t.gain, { n: num(c.weight - c.points) })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>

        <section className="ar-report-block ar-report-break">
          <h2>{t.checks}</h2>
          <table className="ar-report-table">
            <thead>
              <tr>
                <th scope="col">{t.colCheck}</th>
                <th scope="col">{t.colStatus}</th>
                <th scope="col">{t.colPoints}</th>
              </tr>
            </thead>
            <tbody>
              {audit.checks.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="text-ink-faint">{dict.categories[c.category]} · </span>
                    {dict.checks[c.id].title}
                    {CHECK_TIER[c.id] === "emerging" ? <span className="badge badge-neutral ms-2">{dict.score.tiers.short.emerging}</span> : null}
                  </td>
                  <td>
                    <span className={`badge ${statusBadge(c.status)}`}>{dict.status[c.status]}</span>
                  </td>
                  <td className="tabular-nums">{fmt(t.pointsOf, { points: num(c.points), max: CHECK_WEIGHTS[c.id] })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="ar-report-foot">
          {report ? (
            <p>
              {report.source === "ai" ? fmt(t.sourceAi, { model: report.model ?? "Claude" }) : `${t.sourceRules}${report.notice ? ` ${t.notice[report.notice]}` : ""}`}
              {!sessionId ? ` ${t.unsaved}` : ""}
            </p>
          ) : null}
          <p>{fmt(t.footer, { date: new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date()), url: auditUrl })}</p>
        </footer>
      </article>
    </div>
  );
}
