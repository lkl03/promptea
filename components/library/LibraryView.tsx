"use client";

// components/library/LibraryView.tsx
//
// v1.8.0 — the prompt library page body. Everything here reads and writes the
// browser's localStorage through lib/library/clientStore.ts: no request leaves
// the page, and the privacy notice at the top says so. Features: search,
// favourites filter, copy (optimized / original), delete one or all (two-step,
// inline — no window.confirm), re-analyze, share, auto-save toggle.
//
// v2.0.0 (Flujo v2): two tabs, "Prompts | Flows" (role="tablist"; the Flows
// tab is components/library/FlowsPanel.tsx). `?tab=flows` opens the Flows
// tab (the flow page's "Saved · Open library" link); the URL follows the tab.
// Pure Glass: no emoji decoration (the favourites filter has a star icon).

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { getLibraryServerSnapshot, getLibrarySnapshot, libraryActions, subscribeLibrary } from "@/lib/library/clientStore";
import { scoreDelta, searchEntries, type LibraryEntry } from "@/lib/library/store";
import { purposeLabel } from "@/lib/purposes";
import { isPurpose, INTL_LOCALE, type Lang } from "@/lib/domain";
import ShareButton, { type ShareDict } from "@/components/share/ShareButton";
import { useToast } from "@/components/ToastProvider";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import FlowsPanel, { type FlowsPanelProps } from "./FlowsPanel";

export type LibraryDict = Record<string, string>;

const TARGET_LABEL: Record<string, string> = { gpt: "GPT", claude: "Claude", gemini: "Gemini", grok: "Grok", kimi: "Kimi", deepseek: "DeepSeek", perplexity: "Perplexity", qwen: "Qwen", glm: "GLM", minimax: "MiniMax", doubao: "Doubao" };

function scoreTone(score: number) {
  return score < 50 ? "text-danger" : score < 75 ? "text-warning" : "text-success";
}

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

function EntryCard({ entry, lang, t, shareDict }: { entry: LibraryEntry; lang: Lang; t: LibraryDict; shareDict: ShareDict }) {
  const toast = useToast();
  const delta = scoreDelta(entry);
  const date = new Intl.DateTimeFormat(INTL_LOCALE[lang], { dateStyle: "medium", timeStyle: "short" }).format(entry.createdAt);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      trackProductEvent({ name: "Template Copied", lang, source: "library" });
      toast.show(t.copied, "success");
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <li className="surface-soft p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words font-medium text-ink">{entry.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            {isPurpose(entry.purpose) ? <span className="badge badge-neutral">{purposeLabel(entry.purpose, lang)}</span> : null}
            {entry.target ? <span className="badge badge-neutral">{TARGET_LABEL[entry.target] ?? entry.target}</span> : null}
            <time dateTime={new Date(entry.createdAt).toISOString()}>{date}</time>
          </p>
        </div>

        <p className="flex items-baseline gap-2 tabular-nums" aria-label={delta ? `${t.score}: ${delta.before} → ${delta.after}` : `${t.score}: ${entry.score}`}>
          <span className={["font-title text-2xl font-semibold", scoreTone(entry.score)].join(" ")}>{entry.score}</span>
          {delta ? (
            <>
              <span aria-hidden="true" className="text-ink-faint">
                →
              </span>
              <span className={["font-title text-2xl font-semibold", scoreTone(delta.after)].join(" ")}>{delta.after}</span>
              {delta.delta !== 0 ? <span className={["badge", delta.delta > 0 ? "badge-success" : "badge-neutral"].join(" ")}>{delta.delta > 0 ? `+${delta.delta}` : delta.delta}</span> : null}
            </>
          ) : (
            <span className="text-xs font-normal text-ink-faint">{t.noAfter}</span>
          )}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary h-8 px-3 text-xs" onClick={() => copy(entry.optimized || entry.original)}>
          {t.copyOptimized}
        </button>
        <Link href={`/${lang}/analyzer?prompt=${encodeURIComponent(entry.original.slice(0, 1500))}`} className="btn btn-ghost h-8 px-3 text-xs">
          {t.reanalyze}
        </Link>
        <ShareButton
          lang={lang}
          dict={shareDict}
          label={t.share}
          compact
          input={{ score: entry.score, optimizedScore: entry.optimizedScore, breakdown: entry.breakdown, purpose: entry.purpose, target: entry.target }}
        />
        <span className="ml-auto inline-flex items-center gap-1.5">
          <button
            type="button"
            className={["btn-icon h-8 w-8", entry.favorite ? "text-warning" : ""].join(" ")}
            aria-pressed={entry.favorite}
            aria-label={entry.favorite ? t.unfavorite : t.favorite}
            title={entry.favorite ? t.unfavorite : t.favorite}
            onClick={() => libraryActions.toggleFavorite(entry.id)}
          >
            <StarIcon filled={entry.favorite} />
          </button>
          <button type="button" className="btn-icon h-8 w-8" aria-label={t.delete} title={t.delete} onClick={() => libraryActions.remove(entry.id)}>
            <TrashIcon />
          </button>
        </span>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-ink-muted hover:text-ink">{t.showTexts}</summary>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {[
            { label: t.original, text: entry.original },
            { label: t.optimized, text: entry.optimized },
          ].map((b) => (
            <div key={b.label}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink-muted">{b.label}</p>
                <button type="button" className="text-xs text-accent hover:underline" onClick={() => copy(b.text)}>
                  {t.copy}
                </button>
              </div>
              <pre className="prompt-block field mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words p-3">{b.text}</pre>
            </div>
          ))}
        </div>
      </details>
    </li>
  );
}

function PromptsPanel({ lang, t, shareDict }: { lang: Lang; t: LibraryDict; shareDict: ShareDict }) {
  const lib = useSyncExternalStore(subscribeLibrary, getLibrarySnapshot, getLibraryServerSnapshot);
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const shown = useMemo(() => searchEntries(lib.entries, query, { favoritesOnly }), [lib.entries, query, favoritesOnly]);

  if (!lib.hydrated) {
    return (
      <p className="surface-soft p-6 text-sm text-ink-muted" role="status">
        {t.loading}
      </p>
    );
  }

  return (
    <div>
      {lib.saveFailed ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {t.saveFailed}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs text-ink-muted">
          {t.search}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="field h-10 px-3 text-sm" />
        </label>
        <button type="button" className="pill !h-10" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((v) => !v)}>
          <StarIcon filled />
          <span className="ml-1.5">{t.favoritesOnly}</span>
        </button>
        <label className="flex h-10 items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" checked={lib.autoSave} onChange={(e) => libraryActions.setAutoSave(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          {t.autoSave}
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted" aria-live="polite">
          {t.count.replace("{n}", String(lib.entries.length))}
        </p>
        {lib.entries.length > 0 ? (
          confirmClear ? (
            <span className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label={t.deleteAll}>
              <span className="text-danger">{t.deleteAllConfirm.replace("{n}", String(lib.entries.length))}</span>
              <button
                type="button"
                className="btn btn-primary h-8 px-3 text-xs"
                style={{ background: "var(--danger)" }}
                onClick={() => {
                  libraryActions.clearAll();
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

      {lib.entries.length === 0 ? (
        <div className="surface mt-6 p-8 text-center">
          <h2 className="font-title text-lg font-semibold">{t.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t.empty}</p>
          <Link href={`/${lang}/analyzer`} className="btn btn-primary mt-5 h-10 px-5">
            {t.goAnalyze} →
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="surface-soft mt-6 p-6 text-center text-sm text-ink-muted">{t.emptySearch}</p>
      ) : (
        <ul className="mt-4 grid list-none gap-3 p-0">
          {shown.map((e) => (
            <EntryCard key={e.id} entry={e} lang={lang} t={t} shareDict={shareDict} />
          ))}
        </ul>
      )}
    </div>
  );
}

type Tab = "prompts" | "flows";

export default function LibraryView({
  lang,
  t,
  shareDict,
  flows,
}: {
  lang: Lang;
  t: LibraryDict;
  shareDict: ShareDict;
  /** v2.0.0: the Flows tab. Without it the view is the prompts list alone. */
  flows?: Omit<FlowsPanelProps, "lang" | "common">;
}) {
  const [tab, setTab] = useState<Tab>("prompts");
  const baseId = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ prompts: null, flows: null });

  // `?tab=flows` (read once after hydration, so the page stays static).
  useEffect(() => {
    if (!flows) return;
    if (new URLSearchParams(window.location.search).get("tab") === "flows") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL, not available during SSR.
      setTab("flows");
    }
  }, [flows]);

  function choose(next: Tab, focus = false) {
    setTab(next);
    if (focus) tabRefs.current[next]?.focus();
    try {
      const url = new URL(window.location.href);
      if (next === "flows") url.searchParams.set("tab", "flows");
      else url.searchParams.delete("tab");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore
    }
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const next: Tab = e.key === "Home" ? "prompts" : e.key === "End" ? "flows" : tab === "prompts" ? "flows" : "prompts";
      choose(next, true);
    }
  }

  const privacy = (
    <p role="note" className="surface-soft border-l-4 p-4 text-sm leading-relaxed text-ink" style={{ borderLeftColor: "var(--line-strong)" }}>
      {t.privacy}
    </p>
  );

  if (!flows) {
    return (
      <div className="min-h-[30rem]">
        {privacy}
        <div className="mt-5">
          <PromptsPanel lang={lang} t={t} shareDict={shareDict} />
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "prompts", label: flows.t.tabPrompts },
    { id: "flows", label: flows.t.tabFlows },
  ];

  return (
    <div className="min-h-[30rem]">
      {privacy}
      <div role="tablist" aria-label={flows.t.tablistAria} className="library-tabs mt-5">
        {tabs.map((x) => (
          <button
            key={x.id}
            ref={(el) => {
              tabRefs.current[x.id] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${x.id}`}
            aria-selected={tab === x.id}
            aria-controls={`${baseId}-panel-${x.id}`}
            tabIndex={tab === x.id ? 0 : -1}
            className="library-tab"
            onClick={() => choose(x.id)}
            onKeyDown={onTabKey}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel-prompts`} aria-labelledby={`${baseId}-tab-prompts`} hidden={tab !== "prompts"} className="mt-5">
        {tab === "prompts" ? <PromptsPanel lang={lang} t={t} shareDict={shareDict} /> : null}
      </div>
      <div role="tabpanel" id={`${baseId}-panel-flows`} aria-labelledby={`${baseId}-tab-flows`} hidden={tab !== "flows"} className="mt-5">
        {tab === "flows" ? (
          <FlowsPanel
            lang={lang}
            {...flows}
            common={{ loading: t.loading, search: t.search, favoritesOnly: t.favoritesOnly, emptySearch: t.emptySearch, saveFailed: t.saveFailed }}
          />
        ) : null}
      </div>
    </div>
  );
}
