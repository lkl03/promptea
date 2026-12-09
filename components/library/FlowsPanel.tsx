"use client";

// components/library/FlowsPanel.tsx
//
// v2.0.0 (Flujo v2) — the Library's Flows tab: the flows saved on purpose
// from /flow (lib/library/flowsClientStore.ts, localStorage only). Search,
// favourites, delete one or all (two-step, inline).

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Lang } from "@/lib/domain";
import type { LibraryFlowsCopy } from "@/lib/flow/copy";
import type { FlowMarkdownDict } from "@/lib/flow/markdown";
import { searchFlows } from "@/lib/library/flows";
import { flowActions, getFlowsServerSnapshot, getFlowsSnapshot, subscribeFlows } from "@/lib/library/flowsClientStore";
import FlowEntryCard, { type FlowExportLabels } from "./FlowEntryCard";

export type FlowsPanelProps = {
  lang: Lang;
  t: LibraryFlowsCopy;
  md: FlowMarkdownDict;
  labels: FlowExportLabels;
  /** Shared Library strings (loading, search label, favourites, cancel…). */
  common: { loading: string; search: string; favoritesOnly: string; emptySearch: string; saveFailed: string };
};

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9l-5.25 2.8 1-5.85L3.5 9.7l5.9-.9L12 3.5Z" />
    </svg>
  );
}

export default function FlowsPanel({ lang, t, md, labels, common }: FlowsPanelProps) {
  const lib = useSyncExternalStore(subscribeFlows, getFlowsSnapshot, getFlowsServerSnapshot);
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const shown = useMemo(() => searchFlows(lib.entries, query, { favoritesOnly }), [lib.entries, query, favoritesOnly]);
  const n = lib.entries.length;

  if (!lib.hydrated) {
    return (
      <p className="surface-soft p-6 text-sm text-ink-muted" role="status">
        {common.loading}
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm leading-relaxed text-ink-muted">{t.subtitleFlows}</p>

      {lib.saveFailed ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {common.saveFailed}
        </p>
      ) : null}

      {n > 0 ? (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs text-ink-muted">
            {common.search}
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="field h-10 px-3 text-sm" />
          </label>
          <button type="button" className="pill !h-10 gap-1.5" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((v) => !v)}>
            <StarIcon />
            {common.favoritesOnly}
          </button>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted" aria-live="polite">
          {n === 1 ? t.countOne : t.count.replace("{n}", String(n))}
        </p>
        {n > 0 ? (
          confirmClear ? (
            <span className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label={t.deleteAll}>
              <span className="text-danger">{t.deleteAllConfirm.replace("{n}", String(n))}</span>
              <button
                type="button"
                className="btn btn-primary h-8 px-3 text-xs"
                style={{ background: "var(--danger)" }}
                onClick={() => {
                  flowActions.clearAll();
                  setConfirmClear(false);
                }}
              >
                {t.deleteAllYes}
              </button>
              <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => setConfirmClear(false)}>
                {t.cancel}
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn-ghost h-8 px-3 text-xs" onClick={() => setConfirmClear(true)}>
              {t.deleteAll}
            </button>
          )
        ) : null}
      </div>

      {n === 0 ? (
        <div className="surface mt-6 p-8 text-center">
          <h2 className="font-title text-lg font-semibold">{t.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{t.empty}</p>
          <Link href={`/${lang}/flow`} className="btn btn-primary mt-5 h-10 px-5">
            {t.goFlow}
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="surface-soft mt-6 p-6 text-center text-sm text-ink-muted">{common.emptySearch}</p>
      ) : (
        <ul className="mt-4 grid list-none gap-3 p-0">
          {shown.map((e) => (
            <FlowEntryCard key={e.id} entry={e} lang={lang} t={t} md={md} labels={labels} />
          ))}
        </ul>
      )}
    </div>
  );
}
