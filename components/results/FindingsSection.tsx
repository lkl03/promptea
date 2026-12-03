"use client";

// Findings + recommendations grids.

import type { AnalyzeResponse } from "@/lib/analyzeClient";

type ResultsDict = Record<string, string>;

// v2.0.0: severity keeps its semantic colour (it carries meaning: a rail on
// the card + the badge); impact is a ranking, so it stays in greys.
function severityBadge(sev: string, dict: ResultsDict) {
  if (sev === "high") return { label: dict.severityHigh, cls: "badge-danger", tone: "danger" };
  if (sev === "medium") return { label: dict.severityMedium, cls: "badge-warning", tone: "warning" };
  return { label: dict.severityLow, cls: "badge-neutral", tone: "neutral" };
}

function impactBadge(impact: string, dict: ResultsDict) {
  if (impact === "high") return { label: dict.impactHigh, cls: "badge-accent", tone: "accent" };
  if (impact === "medium") return { label: dict.impactMedium, cls: "badge-neutral", tone: "neutral" };
  return { label: dict.impactLow, cls: "badge-neutral", tone: "neutral" };
}

export default function FindingsSection({
  dict,
  result,
}: {
  dict: ResultsDict;
  result: AnalyzeResponse;
}) {
  const findings = result.findings ?? [];
  const recommendations = result.recommendations ?? [];
  if (findings.length === 0 && recommendations.length === 0) return null;

  return (
    <>
      {findings.length > 0 && (
        <section className="space-y-3" aria-labelledby="az-risks-title">
          <h3 id="az-risks-title" className="az-h3" data-reveal="fade">
            {dict.risksTitle}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2" data-reveal-stagger="0.07">
            {findings.map((f) => {
              const b = severityBadge(f.severity, dict);
              return (
                <article key={f.id} className="surface-soft az-card" data-tone={b.tone}>
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm font-medium leading-snug text-ink">{f.title}</h4>
                    <span className={["badge", b.cls].join(" ")}>{b.label}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.description}</p>
                  <p className="mt-3 border-t border-line pt-2.5 text-xs leading-relaxed text-ink-muted">
                    <span className="font-medium text-ink">{dict.fixLabel}</span> {f.fix}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {recommendations.length > 0 && (
        <section className="space-y-3" aria-labelledby="az-recs-title">
          <h3 id="az-recs-title" className="az-h3" data-reveal="fade">
            {dict.recommendationsTitle}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2" data-reveal-stagger="0.07">
            {recommendations.map((r, idx) => {
              const b = impactBadge(r.impact, dict);
              return (
                <article key={r.id ?? idx} className="surface-soft az-card" data-tone={b.tone}>
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm font-medium leading-snug text-ink">{r.title}</h4>
                    <span className={["badge", b.cls].join(" ")}>{b.label}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{r.detail}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
