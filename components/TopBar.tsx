"use client";

// components/TopBar.tsx
//
// The site header: ONE floating glass pill for every page (v1.8.1 unified the
// header; v2.0.0 made it calm). Until v1.9 the bar listed eleven links and
// kept overlapping the logo at 1280 px; the home page is now the map of every
// function (lib/functions.ts), so the bar is just wayfinding:
//
//   left    the small logo, a link home. Hidden on the home page, where the big
//           logo is the page's <h1>.
//   centre  "Tools ▾" (Analyzer, Best AI, Flow, Agent-Ready, each with its
//           one-line description) · AI Daily · Benchmarks · "Resources ▾"
//           (Prompts, Guides, Models, Glossary, Library). From lg up.
//   right   the language menu and, below lg, the menu button that opens a glass
//           sheet with the same groups.
//
// Menus are disclosures, not ARIA menus: a button with aria-expanded /
// aria-controls, links that are ordinary tab stops. Esc closes the open one and
// returns focus to its button; so do a pointer press outside it, focus leaving
// it, and navigating. With a mouse the dropdowns also open on hover (short
// intent delays so passing over them does nothing). Every link is in the
// server HTML whether a menu is open or not (CSS collapses the dropdowns; the
// sheet uses the hidden attribute), so crawlers and no-JS visitors see them.
//
// Scroll: past the first few pixels the bar compacts (denser glass, less
// padding); scrolling down hides it, scrolling up brings it back. It never
// hides while a menu is open or focus is inside it, and under reduced motion
// it only compacts. Written straight to data-* attributes (no React state per
// scroll event).
//
// Labels come from the dictionary (dict.nav); the one-line descriptions from
// lib/functions.ts (the single source of truth for Promptea's functions).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import LanguageSwitcher from "./LanguageSwitcher";
import BrandLogo from "./BrandLogo";
import { functionHref, linkFunctions, type FunctionTier, type LinkFunction, type NavKey } from "@/lib/functions";
import type { Lang } from "@/lib/domain";
import { REDUCED_MOTION_QUERY } from "@/components/motion/motion";

export type NavDict = {
  main: string; // aria-label of the navigation
  home: string; // aria-label of the logo link
  menu: string;
  closeMenu: string;
  language: string; // aria-label of the language switcher
  /** v2.0.0: the two dropdowns of the bar. */
  tools: string;
  resources: string;
  analyzer: string;
  bestAi: string;
  /** v1.8.9: Prompt flow. */
  flow: string;
  /** v1.9.0: Agent-Ready. */
  agentReady: string;
  daily: string;
  benchmarks: string;
  prompts: string;
  guides: string;
  models: string;
  glossary: string;
  library: string;
};

/**
 * Every destination of the navigation, in order, with its place in the bar
 * (`tier`: inside "Tools ▾", directly on the bar, inside "Resources ▾").
 * Derived from lib/functions.ts; also what the tests and the footer rely on.
 */
export const NAV_LINKS: ReadonlyArray<{ key: NavKey; path: string; tier: FunctionTier }> = linkFunctions().map((f) => ({
  key: f.navKey,
  path: f.path,
  tier: f.tier,
}));

type MenuId = "tools" | "resources" | "sheet";
type DropId = Exclude<MenuId, "sheet">;

// v1.8.3: fixed ids (there is exactly one site header per page). useId() depends on the
// position in the React tree, and under load in development the server and client trees
// disagreed on it ("a tree hydrated but some attributes… didn't match": aria-controls / id).
const DROP_IDS: Record<DropId, string> = { tools: "site-nav-tools", resources: "site-nav-resources" };

/** Hover intent (mouse): open after a short rest, close after a short grace. */
const OPEN_DELAY = 70;
const CLOSE_DELAY = 200;

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" className="nav-chevron" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

/** One destination, resolved for the current language and route. */
type Item = { key: NavKey; tier: FunctionTier; primary: boolean; href: string; label: string; body: string; active: boolean };

export default function TopBar({ lang, dict }: { lang: Lang; dict: NavDict }) {
  const pathname = usePathname() ?? "";
  const isHome = pathname === `/${lang}` || pathname === `/${lang}/`;
  const [menu, setMenu] = useState<MenuId | null>(null);
  const open = menu === "sheet";
  const panelId = "site-nav-panel";
  const rootRef = useRef<HTMLElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const dropRefs = useRef<Record<DropId, HTMLLIElement | null>>({ tools: null, resources: null });
  const triggerRefs = useRef<Record<DropId, HTMLButtonElement | null>>({ tools: null, resources: null });
  const hoverTimer = useRef(0);
  const hoverOpenedAt = useRef(0);
  // The open menu, for event handlers and the scroll listener (which must not re-subscribe).
  const menuRef = useRef<MenuId | null>(null);
  useEffect(() => {
    menuRef.current = menu;
  }, [menu]);

  // Close on navigation: a menu belongs to the page it was opened on.
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setMenu(null);
  }

  // Esc, a press outside the open menu, and the sheet when the bar goes wide.
  useEffect(() => {
    if (!menu) return;
    const container = (): Array<HTMLElement | null> =>
      menu === "sheet" ? [sheetRef.current, btnRef.current] : [dropRefs.current[menu]];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault(); // this Escape is ours: nothing else should also close on it
        setMenu(null);
        (menu === "sheet" ? btnRef.current : triggerRefs.current[menu])?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!container().some((el) => el?.contains(t))) setMenu(null);
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => {
      if (wide.matches && menu === "sheet") setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      wide.removeEventListener("change", onWide);
    };
  }, [menu]);

  // Compact on scroll, hide going down, show going up (see the header comment).
  useEffect(() => {
    const header = rootRef.current;
    if (!header) return;
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    let lastY = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      header.toggleAttribute("data-compact", y > 12);
      const busy = menuRef.current !== null || header.contains(document.activeElement);
      if (reduce.matches || busy || y < 140) header.removeAttribute("data-hidden");
      else if (delta > 6) header.setAttribute("data-hidden", "");
      else if (delta < -6) header.removeAttribute("data-hidden");
      if (Math.abs(delta) > 6 || y < 140) lastY = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onFocus = () => header.removeAttribute("data-hidden");
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", onFocus);
    };
  }, []);

  // A soft light that follows the mouse across the glass bar (the Glisse-style
  // pointer glow): one CSS variable pair, written at most once per frame.
  useEffect(() => {
    const bar = rootRef.current?.querySelector<HTMLElement>(".site-header-bar");
    if (!bar) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      bar.style.setProperty("--gx", `${x}px`);
      bar.style.setProperty("--gy", `${y}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = bar.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    bar.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      bar.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  // The pill's width, published as --site-nav-w: the home's news strip shares
  // the header's row and starts where the pill ends (home.css .home-top).
  useEffect(() => {
    const bar = rootRef.current?.querySelector<HTMLElement>(".site-header-bar");
    if (!bar || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--site-nav-w", `${Math.ceil(bar.getBoundingClientRect().width)}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--site-nav-w");
    };
  }, []);

  const items: Item[] = linkFunctions().map((f: LinkFunction) => {
    const href = functionHref(lang, f);
    return {
      key: f.navKey,
      tier: f.tier,
      primary: f.primary === true,
      href,
      label: dict[f.navKey],
      body: f.body[lang],
      active: pathname === href || pathname.startsWith(`${href}/`),
    };
  });
  const tier = (t: FunctionTier) => items.filter((i) => i.tier === t);
  const groups: Array<{ id: DropId; label: string; items: Item[] }> = [
    { id: "tools", label: dict.tools, items: tier("tools") },
    { id: "resources", label: dict.resources, items: tier("resources") },
  ];
  const [toolsGroup, resourcesGroup] = groups;
  const bar = tier("bar");

  // ── Dropdown handlers ────────────────────────────────────────────────────
  const hoverOpen = (id: DropId) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => {
      if (menuRef.current !== id) hoverOpenedAt.current = Date.now();
      setMenu(id);
    }, OPEN_DELAY);
  };
  const hoverClose = (id: DropId) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setMenu((m) => (m === id ? null : m)), CLOSE_DELAY);
  };
  const toggle = (id: DropId) => () => {
    window.clearTimeout(hoverTimer.current);
    // A click right after the hover opened it means "open", not "close again".
    if (menuRef.current === id && Date.now() - hoverOpenedAt.current < 400) return;
    hoverOpenedAt.current = 0;
    setMenu((m) => (m === id ? null : id));
  };
  const onTriggerKey = (id: DropId) => (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown") return;
    e.preventDefault();
    setMenu(id);
    // The panel is in the DOM already (only collapsed): focus its first link once it is visible.
    requestAnimationFrame(() => dropRefs.current[id]?.querySelector<HTMLAnchorElement>(".nav-drop a")?.focus());
  };
  const onDropBlur = (id: DropId) => (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (!next || !dropRefs.current[id]?.contains(next)) setMenu((m) => (m === id ? null : m));
  };

  // The sheet overlays the page: when Tab leaves it (or its toggle), close it,
  // or the next focused control would sit hidden under it (WCAG 2.4.11). A
  // null target (a click on plain text inside, the window losing focus) keeps it.
  const onSheetBlur = (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (!next || sheetRef.current?.contains(next) || btnRef.current?.contains(next)) return;
    setMenu((m) => (m === "sheet" ? null : m));
  };

  const dropdown = (g: (typeof groups)[number]) => {
    const expanded = menu === g.id;
    const holdsActive = g.items.some((i) => i.active);
    return (
      <li
        key={g.id}
        ref={(el) => {
          dropRefs.current[g.id] = el;
        }}
        className="nav-item"
        onPointerEnter={hoverOpen(g.id)}
        onPointerLeave={hoverClose(g.id)}
        onBlur={onDropBlur(g.id)}
      >
        <button
          ref={(el) => {
            triggerRefs.current[g.id] = el;
          }}
          type="button"
          className="nav-link nav-trigger"
          aria-expanded={expanded}
          aria-controls={DROP_IDS[g.id]}
          data-active={holdsActive || undefined}
          data-magnetic="0.2"
          data-magnetic-max="3"
          onClick={toggle(g.id)}
          onKeyDown={onTriggerKey(g.id)}
        >
          {g.label}
          <Chevron />
        </button>
        <div id={DROP_IDS[g.id]} className="nav-drop" data-open={expanded || undefined} data-lenis-prevent>
          <ul className={`nav-drop-list nav-drop-${g.id}`}>
            {g.items.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  onClick={() => setMenu(null)}
                  className="nav-drop-link"
                  data-primary={item.primary || undefined}
                >
                  <span className="nav-drop-title">{item.label}</span>
                  <span className="nav-drop-body">{item.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </li>
    );
  };

  const sheetLink = (item: Item, withBody: boolean) => (
    <li key={item.key}>
      <Link
        href={item.href}
        aria-current={item.active ? "page" : undefined}
        onClick={() => setMenu(null)}
        className="nav-sheet-link"
      >
        <span className="nav-drop-title">{item.label}</span>
        {withBody ? <span className="nav-drop-body">{item.body}</span> : null}
      </Link>
    </li>
  );

  return (
    <header ref={rootRef} className="site-header" data-home={isHome || undefined}>
      <div className="site-header-bar">
        {/* Left: brand (not repeated on the home page, where the logo is the <h1>) */}
        {isHome ? null : (
          <Link href={`/${lang}`} className="nav-logo" aria-label={dict.home}>
            <BrandLogo height={21} smHeight={24} intro />
          </Link>
        )}

        {/* Centre (lg+): two dropdowns around the two direct links. */}
        <nav aria-label={dict.main} className="nav-main">
          <ul className="nav-list">
            {dropdown(toolsGroup)}
            {bar.map((item) => (
              <li key={item.key} className="nav-item">
                <Link
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className="nav-link"
                  data-magnetic="0.2"
                  data-magnetic-max="3"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {dropdown(resourcesGroup)}
          </ul>
        </nav>

        {/* Right: language (+ the menu button below lg) */}
        <div className="nav-right">
          <LanguageSwitcher lang={lang} label={dict.language} variant="menu" />
          <button
            ref={btnRef}
            type="button"
            data-nav-toggle
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? dict.closeMenu : dict.menu}
            title={open ? dict.closeMenu : dict.menu}
            onClick={() => setMenu((m) => (m === "sheet" ? null : "sheet"))}
            onBlur={onSheetBlur}
            className="nav-toggle"
          >
            <MenuIcon open={open} />
          </button>
        </div>
      </div>

      {/* The sheet (below lg): the same groups, every function with its one-liner. */}
      <nav ref={sheetRef} id={panelId} aria-label={dict.main} hidden={!open} className="nav-sheet" data-lenis-prevent onBlur={onSheetBlur}>
        <div className="nav-sheet-group">
          <p className="nav-sheet-heading">{toolsGroup.label}</p>
          <ul className="nav-sheet-grid">{toolsGroup.items.map((i) => sheetLink(i, true))}</ul>
        </div>
        <div className="nav-sheet-group">
          <ul className="nav-sheet-grid">{bar.map((i) => sheetLink(i, true))}</ul>
        </div>
        <div className="nav-sheet-group">
          <p className="nav-sheet-heading">{resourcesGroup.label}</p>
          <ul className="nav-sheet-grid nav-sheet-grid-compact">{resourcesGroup.items.map((i) => sheetLink(i, false))}</ul>
        </div>
      </nav>
    </header>
  );
}
