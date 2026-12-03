// components/blog/BlogFilters.tsx
//
// v1.4.1 — the AI Daily filter panel.
// v1.4.2 — the panel is gone. What is left is a search bar and a facet bar.
//
// This is still a SERVER component rendering a plain `<form method="GET">`, and
// that is still the whole design:
//
//   * Submitting navigates back to /[lang]/blog with the controls as query
//     parameters, so the server does the filtering and the page stays
//     server-rendered. No client bundle, no hydration, no request waterfall.
//   * Every filtered view is therefore a real, shareable, crawlable URL rather
//     than transient client state.
//   * With JavaScript disabled it still works, because there is no JavaScript
//     to disable.
//
// What changed in v1.4.2 is the shape, not the architecture. The old six-select
// panel was the largest object on the page and made the index read as a search
// tool rather than a publication. Now:
//
//   * SEARCH is one input plus one button, the same `.field` the home page
//     editor uses. It is the only thing above the fold besides the masthead.
//   * EDITION — four values, always relevant — is promoted to a row of chips
//     rendered as <Link>s. Zero vertical cost, and each chip is its own
//     crawlable URL rather than a form value.
//   * Everything else lives in a native <details>. Collapsed it costs one line;
//     open it is a small grid. Form controls inside a CLOSED <details> are
//     still submitted with the form, so the disclosure needs no JavaScript and
//     changes nothing about how filtering works.
//
// The two halves must not fight: a chip href carries the current q/company/
// category/date/sort via filtersToQuery, and the form carries the current
// edition back through a hidden input. Whichever one the reader touches, the
// other survives.
//
// v2.0.0 — Pure Glass: the search is one glass pill with the button inset, the
// chips scroll sideways on phones, the folded filters close the chip row and
// open into a dense glass pane. Styles: app/styles/sections/daily.css.

import Link from "next/link";

import { editionsOfSection, type Lang } from "@/lib/domain";
import type { BlogCategory, BlogEdition } from "@/lib/domain";
import { filtersToQuery, hasActiveFilters } from "@/lib/blog/filters";
import type { BlogFilterState } from "@/lib/blog/filters";

/** Exactly the `blog.filters.*` strings this bar renders, plus the two label maps. */
export type BlogFiltersDict = {
  /** Names the search landmark; never rendered as visible text. */
  heading: string;
  searchLabel: string;
  /** Submit button text. */
  searchAction: string;
  searchPlaceholder: string;
  /** <details> summary label. */
  moreFilters: string;
  /** "{n} filter(s) active" — announced next to the summary. */
  activeCount: string;
  companyLabel: string;
  allCompanies: string;
  editionLabel: string;
  /** Label of the "no edition selected" chip. Short: it sits in a chip row. */
  allEditions: string;
  categoryLabel: string;
  allCategories: string;
  fromLabel: string;
  toLabel: string;
  sortLabel: string;
  sortNewest: string;
  sortOldest: string;
  apply: string;
  clear: string;
  /** `blog.edition.*` — one label per BlogEdition. */
  editionLabels: Record<string, string>;
  /** `blog.category.*` — one label per BlogCategory. */
  categoryLabels: Record<string, string>;
};

const CONTROL_CLASS = "field";

export default function BlogFilters({
  lang,
  filters,
  companies,
  categories,
  editions,
  basePath,
  dict,
}: {
  lang: Lang;
  filters: BlogFilterState;
  /**
   * v1.8.3 — the editions present in this index, in domain order. The chip row
   * offers exactly these (it used to list every edition of the domain); with
   * one edition or none — the Tech index — there is nothing to choose and the
   * row is not rendered.
   */
  editions?: readonly BlogEdition[];
  /** v1.8.3 — the index this bar filters: `/{lang}/blog` (default) or `/{lang}/blog/tech`. */
  basePath?: string;
  /** Distinct companies across the loaded window, already sorted. */
  companies: readonly string[];
  /** Categories actually present in the window, in domain order. */
  categories: readonly BlogCategory[];
  dict: BlogFiltersDict;
}) {
  // Anything the disclosure owns. Sort counts: it is not "narrowing" (see
  // hasActiveFilters) but it is a deviation the reader should see reflected.
  const secondaryCount =
    [filters.company, filters.category, filters.from, filters.to].filter(Boolean).length +
    (filters.sort !== "newest" ? 1 : 0);

  // Open on arrival only when the reader already has a secondary filter set —
  // otherwise landing on the index would be greeted by the panel we just spent
  // this release collapsing.
  const disclosureOpen = secondaryCount > 0;

  const anythingActive = hasActiveFilters(filters) || filters.sort !== "newest";

  /** Switching edition preserves every other facet and drops back to page 1. */
  const base = basePath ?? `/${lang}/blog`;
  const editionHref = (edition: BlogEdition | null) => `${base}${filtersToQuery({ ...filters, edition })}`;

  // Without the list (older callers) every AI edition is offered, as before v1.8.3.
  const offered: readonly BlogEdition[] = editions ?? editionsOfSection("ai");
  const editionChips: ReadonlyArray<{ value: BlogEdition | null; label: string }> =
    offered.length > 1
      ? [
          { value: null, label: dict.allEditions },
          ...offered.map((edition) => ({
            value: edition,
            label: dict.editionLabels[edition] ?? edition,
          })),
        ]
      : [];

  return (
    <form method="GET" action={base} role="search" aria-label={dict.heading} className="daily-tools">
      {/* ── Search: one glass pill, the button inset on its right ─────────── */}
      <div className="daily-search field">
        <label htmlFor="blog-filter-q" className="sr-only">
          {dict.searchLabel}
        </label>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="daily-search-icon"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.4-3.4" />
        </svg>
        <input
          id="blog-filter-q"
          name="q"
          type="search"
          // Mirrors the cap parseFilters() applies, so the browser refuses
          // what the server would truncate anyway.
          maxLength={120}
          defaultValue={filters.q ?? ""}
          placeholder={dict.searchPlaceholder}
        />
        <button type="submit" className="btn btn-primary">
          {dict.searchAction}
        </button>
      </div>

      {/* The chips below are links, so the edition they carry is not a form
          control. Without this the first search after picking an edition would
          silently drop it. Rendered only when set, so the clean index never
          grows an empty `edition=` parameter. */}
      {filters.edition ? <input type="hidden" name="edition" value={filters.edition} /> : null}

      {/* ── Facet bar ──────────────────────────────────────────────────────
          Edition chips (each a crawlable URL; one sideways-scrolling row on
          phones), "clear", and the folded secondary filters at the end of the
          row. Opened, the disclosure takes a line of its own. */}
      <div className="daily-facets">
        {editionChips.length > 0 ? (
          <div role="group" aria-label={dict.editionLabel} className="daily-chips" data-lenis-prevent>
            {editionChips.map((chip) => {
              const active = filters.edition === chip.value;
              return (
                <Link key={chip.value ?? "all"} href={editionHref(chip.value)} aria-current={active ? "page" : undefined} className="pill">
                  {chip.label}
                </Link>
              );
            })}
          </div>
        ) : null}

        {/* A link, not a reset button: clearing must produce the clean URL so
            the reader lands on the canonical, indexable front page. */}
        {anythingActive ? (
          <Link href={base} className="daily-clear">
            {dict.clear}
          </Link>
        ) : null}

        {/* ── Everything else, folded away ─────────────────────────────────
            A native <details>: no state, no JavaScript, and its controls are
            submitted with the form whether it is open or closed. */}
        <details open={disclosureOpen} className="daily-more">
          <summary className="summary-pill pill">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>

            <span>{dict.moreFilters}</span>

            {secondaryCount > 0 ? (
              <>
                <span aria-hidden="true" className="badge badge-accent px-1.5 tabular-nums">
                  {secondaryCount}
                </span>
                <span className="sr-only">{dict.activeCount.replace("{n}", String(secondaryCount))}</span>
              </>
            ) : null}

            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="summary-chevron h-3.5 w-3.5">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>

          <div className="daily-more-panel surface surface-dense">
            <div>
              <label htmlFor="blog-filter-company">{dict.companyLabel}</label>
              <select id="blog-filter-company" name="company" defaultValue={filters.company ?? ""} className={CONTROL_CLASS}>
                <option value="">{dict.allCompanies}</option>
                {companies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="blog-filter-category">{dict.categoryLabel}</label>
              <select id="blog-filter-category" name="category" defaultValue={filters.category ?? ""} className={CONTROL_CLASS}>
                <option value="">{dict.allCategories}</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {dict.categoryLabels[category] ?? category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="blog-filter-sort">{dict.sortLabel}</label>
              <select id="blog-filter-sort" name="sort" defaultValue={filters.sort} className={CONTROL_CLASS}>
                <option value="newest">{dict.sortNewest}</option>
                <option value="oldest">{dict.sortOldest}</option>
              </select>
            </div>

            <div>
              <label htmlFor="blog-filter-from">{dict.fromLabel}</label>
              <input id="blog-filter-from" name="from" type="date" defaultValue={filters.from ?? ""} className={CONTROL_CLASS} />
            </div>

            <div>
              <label htmlFor="blog-filter-to">{dict.toLabel}</label>
              <input id="blog-filter-to" name="to" type="date" defaultValue={filters.to ?? ""} className={CONTROL_CLASS} />
            </div>

            <div className="flex items-end">
              <button type="submit" className="btn btn-primary">
                {dict.apply}
              </button>
            </div>
          </div>
        </details>
      </div>
    </form>
  );
}
