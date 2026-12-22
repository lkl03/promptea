"use client";

// components/mcps/McpDirectory.tsx — v2.1.0. The MCP listing: search, filters
// (category, transport, client) and pages, all in the browser over the cards
// the server rendered (one cached read for every visitor; typing costs no
// request). The query lives in the URL (?q=&category=&transport=&client=&page=)
// through history.replaceState, so a filtered view can be shared and the page
// itself stays static.

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { pick, PUNCT, type Lang } from "@/lib/domain";
import {
  EMPTY_QUERY,
  filterCards,
  isFiltered,
  paginate,
  queryFromParams,
  queryToSearch,
  type McpQuery,
} from "@/lib/mcps/filter";
import {
  compatLevel,
  MCP_CATEGORIES,
  MCP_CLIENTS,
  MCP_CLIENT_NAMES,
  MCP_COMPAT_LEVELS,
  MCP_TRANSPORTS,
  type McpCard,
  type McpClient,
} from "@/lib/mcps/types";
import { Arrow } from "@/components/prompts/ResourceLinks";
import { fill, MC, MCP_CATEGORY_LABELS, MCP_TRANSPORT_LABELS } from "./copy";
import { MCP_COMPAT_HINTS, MCP_COMPAT_LABELS, MCX } from "./explainCopy";

function CardItem({
  lang,
  card,
  client,
}: {
  lang: Lang;
  card: McpCard;
  client: McpClient | null;
}) {
  const gap = PUNCT[lang].gap;
  const level = client ? compatLevel(card, client) : null;
  return (
    <li>
      <Link
        href={`/${lang}/mcps/${card.slug}`}
        className="surface rs-card mcp-card"
      >
        <span className="mcp-card-top">
          <span className="mcp-chip">
            {pick(lang, MCP_CATEGORY_LABELS[card.category])}
          </span>
          <span className="mcp-chip" data-kind="transport">
            {card.transport === "http" ? "HTTP" : "stdio"}
          </span>
          {card.verified ? (
            <span className="mcp-verified" title={pick(lang, MC.verifiedHint)}>
              <svg
                viewBox="0 0 16 16"
                width="12"
                height="12"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8.5l3 3 6-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {pick(lang, MC.verified)}
            </span>
          ) : (
            <span className="mcp-chip" data-kind="community">
              {pick(lang, MC.community)}
            </span>
          )}
        </span>
        <span className="rs-card-title">{card.name}</span>
        <span className="mcp-card-author">
          {pick(lang, MC.by)}
          {gap}
          {card.author}
        </span>
        <span className="rs-card-desc mcp-card-desc">{card.description}</span>
        {client && level ? (
          <span className="mcp-compat-row">
            <span
              className="mcp-compat"
              data-level={level}
              title={pick(lang, MCP_COMPAT_HINTS[level])}
            >
              {MCP_CLIENT_NAMES[client]}
              {PUNCT[lang].colon}
              {pick(lang, MCP_COMPAT_LABELS[level])}
            </span>
          </span>
        ) : null}
        <span className="rs-card-go">
          {card.toolCount}
          {gap}
          {pick(lang, card.toolCount === 1 ? MC.tool : MC.tools)}
          <span aria-hidden="true">·</span>
          {pick(lang, MC.viewServer)}
          <Arrow />
        </span>
      </Link>
    </li>
  );
}

export default function McpDirectory({
  lang,
  cards,
}: {
  lang: Lang;
  cards: McpCard[];
}) {
  const [query, setQuery] = useState<McpQuery>(EMPTY_QUERY);
  const restored = useRef(false);
  const listTop = useRef<HTMLDivElement>(null);
  const ids = {
    search: useId(),
    category: useId(),
    transport: useId(),
    client: useId(),
    count: useId(),
  };

  // The URL's query, once, after hydration (the server renders the full first page).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from the URL, not readable during SSR
    setQuery(queryFromParams(new URLSearchParams(window.location.search)));
  }, []);

  useEffect(() => {
    // The first run sees the default query, before the URL is restored: leave the URL alone.
    if (!restored.current) {
      restored.current = true;
      return;
    }
    const next = `${window.location.pathname}${queryToSearch(query)}${window.location.hash}`;
    if (
      next !==
      `${window.location.pathname}${window.location.search}${window.location.hash}`
    ) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [query]);

  const filtered = useMemo(() => filterCards(cards, query), [cards, query]);
  const page = paginate(filtered, query.page);
  // Only categories with at least one server (a filter that always answers
  // "no results" helps nobody), plus the one a shared URL already asks for.
  const categories = useMemo(() => {
    const used = new Set(cards.map((c) => c.category));
    return MCP_CATEGORIES.filter((c) => used.has(c) || c === query.category);
  }, [cards, query.category]);

  const update = useCallback(
    (patch: Partial<McpQuery>) =>
      setQuery((q) => ({ ...q, ...patch, page: patch.page ?? 1 })),
    [],
  );
  const goTo = (p: number) => {
    update({ page: p });
    listTop.current?.scrollIntoView({ block: "start" });
  };

  const gap = PUNCT[lang].gap;
  const countLabel = `${filtered.length}${gap}${pick(lang, filtered.length === 1 ? MC.result : MC.results)}`;

  return (
    <section className="mcp-directory" aria-label={pick(lang, MC.title)}>
      <form
        className="surface mcp-filters"
        role="search"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="mcp-field mcp-field-search">
          <label htmlFor={ids.search} className="mcp-label">
            {pick(lang, MC.search)}
          </label>
          <input
            id={ids.search}
            type="search"
            className="field mcp-input"
            value={query.q}
            placeholder={pick(lang, MC.searchPlaceholder)}
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={ids.count}
            onChange={(e) => update({ q: e.target.value })}
          />
        </div>
        <div className="mcp-field">
          <label htmlFor={ids.category} className="mcp-label">
            {pick(lang, MC.category)}
          </label>
          <select
            id={ids.category}
            className="field mcp-input mcp-select"
            value={query.category ?? ""}
            onChange={(e) =>
              update({
                category: (e.target.value || null) as McpQuery["category"],
              })
            }
          >
            <option value="">{pick(lang, MC.any)}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {pick(lang, MCP_CATEGORY_LABELS[c])}
              </option>
            ))}
          </select>
        </div>
        <div className="mcp-field">
          <label htmlFor={ids.transport} className="mcp-label">
            {pick(lang, MC.transport)}
          </label>
          <select
            id={ids.transport}
            className="field mcp-input mcp-select"
            value={query.transport ?? ""}
            onChange={(e) =>
              update({
                transport: (e.target.value || null) as McpQuery["transport"],
              })
            }
          >
            <option value="">{pick(lang, MC.anyTransport)}</option>
            {MCP_TRANSPORTS.map((t) => (
              <option key={t} value={t}>
                {pick(lang, MCP_TRANSPORT_LABELS[t])}
              </option>
            ))}
          </select>
        </div>
        <div className="mcp-field">
          <label htmlFor={ids.client} className="mcp-label">
            {pick(lang, MC.client)}
          </label>
          <select
            id={ids.client}
            className="field mcp-input mcp-select"
            value={query.client ?? ""}
            onChange={(e) =>
              update({ client: (e.target.value || null) as McpQuery["client"] })
            }
          >
            <option value="">{pick(lang, MC.anyClient)}</option>
            {MCP_CLIENTS.map((c) => (
              <option key={c} value={c}>
                {MCP_CLIENT_NAMES[c]}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div className="mcp-results-head" ref={listTop}>
        <p
          id={ids.count}
          className="mcp-count"
          role="status"
          aria-live="polite"
        >
          {countLabel}
        </p>
        {isFiltered(query) ? (
          <button
            type="button"
            className="btn btn-ghost h-9 px-3"
            onClick={() => setQuery(EMPTY_QUERY)}
          >
            {pick(lang, MC.clear)}
          </button>
        ) : null}
      </div>

      {query.client ? (
        <div className="surface mcp-compat-legend">
          <p className="mcp-compat-legend-title">
            {fill(pick(lang, MCX.compatFor), {
              client: MCP_CLIENT_NAMES[query.client],
            })}
            {" · "}
            {pick(lang, MCX.compatTitle)}
          </p>
          {[...MCP_COMPAT_LEVELS].reverse().map((lv) => (
            <p key={lv} className="mcp-compat-legend-item">
              <span className="mcp-compat" data-level={lv}>
                {pick(lang, MCP_COMPAT_LABELS[lv])}
              </span>
              {pick(lang, MCP_COMPAT_HINTS[lv])}
            </p>
          ))}
        </div>
      ) : null}

      {page.items.length ? (
        <ul className="rs-grid mcp-grid" data-dense="">
          {page.items.map((c) => (
            <CardItem key={c.slug} lang={lang} card={c} client={query.client} />
          ))}
        </ul>
      ) : (
        <div className="surface mcp-empty">
          <p className="mcp-empty-title">{pick(lang, MC.emptyTitle)}</p>
          <p className="mcp-empty-body">{pick(lang, MC.emptyBody)}</p>
          <div className="rs-actions">
            <button
              type="button"
              className="btn btn-secondary h-10 px-4"
              onClick={() => setQuery(EMPTY_QUERY)}
            >
              {pick(lang, MC.clear)}
            </button>
            <Link
              href={`/${lang}/mcps/submit`}
              className="btn btn-ghost h-10 px-4"
            >
              {pick(lang, MC.submit)}
            </Link>
          </div>
        </div>
      )}

      {page.pages > 1 ? (
        <nav className="mcp-pages" aria-label={pick(lang, MC.pagination)}>
          <button
            type="button"
            className="btn btn-ghost h-10 px-4"
            disabled={page.page <= 1}
            onClick={() => goTo(page.page - 1)}
          >
            {pick(lang, MC.prev)}
          </button>
          <span className="mcp-page-of">
            {fill(pick(lang, MC.pageOf), { p: page.page, n: page.pages })}
          </span>
          <button
            type="button"
            className="btn btn-ghost h-10 px-4"
            disabled={page.page >= page.pages}
            onClick={() => goTo(page.page + 1)}
          >
            {pick(lang, MC.next)}
          </button>
        </nav>
      ) : null}
    </section>
  );
}
