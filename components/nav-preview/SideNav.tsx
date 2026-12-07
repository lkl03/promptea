"use client";

// components/nav-preview/SideNav.tsx
//
// v2.0.0 (second pass) — PROTOTYPE, not shipped: an icon sidebar as an
// alternative to the floating navbar pill (components/TopBar.tsx), for the
// owner to compare. The pill stays the site's navigation until a decision is
// made; this file renders only under `next dev` or in a build made with
// NEXT_PUBLIC_NAV_PREVIEW=1 (production has neither), and even then the pill
// is the default: open any page with ?nav=sidebar to switch (kept for the
// tab's session), ?nav=pill to go back, or use the small switch this component
// draws at the bottom-left.
//
// What it is:
//   lg and up   a 68 px glass rail fixed at the left: the mascot (home), one
//               icon per function (lib/functions.ts, the same icons as the
//               home hub), Resources as a disclosure, the language at the
//               bottom. It widens to 264 px — over the page, nothing reflows —
//               while the pointer or keyboard focus is inside, and a pin button
//               (aria-expanded) keeps it open and then pushes the page.
//   below lg    a slim top bar (menu button, logo) and the same list as an
//               off-canvas drawer with a scrim: Esc, the scrim, a link or the
//               close button close it; it is inert while closed.
// Collapsed, every link keeps its accessible name (the label is clipped, not
// removed) and a native tooltip.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Mascot from "@/components/brand/Mascot";
import Wordmark from "@/components/brand/Wordmark";
import HubIcon from "@/components/home/hub/HubIcon";
import { replaceLocale } from "@/components/LanguageSwitcher";
import type { NavDict } from "@/components/TopBar";
import { functionHref, linkFunctions, type FunctionId, type LinkFunction } from "@/lib/functions";
import { LANGS, LANG_LABEL, LANG_NAME, LANG_TAG, type Lang } from "@/lib/domain";
import "./sidenav.css";

const STORE_KEY = "promptea-nav-preview";
type Variant = "pill" | "sidebar";

// ── The chosen variant: ?nav= wins and is remembered for the tab's session ──
const listeners = new Set<() => void>();
function readVariant(): Variant {
  try {
    const q = new URLSearchParams(window.location.search).get("nav");
    if (q === "sidebar" || q === "pill") sessionStorage.setItem(STORE_KEY, q);
    return sessionStorage.getItem(STORE_KEY) === "sidebar" ? "sidebar" : "pill";
  } catch {
    return "pill";
  }
}
function writeVariant(v: Variant) {
  try {
    sessionStorage.setItem(STORE_KEY, v);
  } catch {}
  for (const l of listeners) l();
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="sn-icon" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
/** Small icons for the Resources children (the hub has none for them). */
const CHILD_GLYPH: Partial<Record<FunctionId, string>> = {
  prompts: "M5 6.5h14M5 12h9M5 17.5h11",
  guides: "M5 5.5h9.5a3 3 0 0 1 3 3V19H8a3 3 0 0 1-3-3V5.5ZM9 9.5h5",
  models: "M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7L12 3.5ZM12 12l7.3-4.2M12 12v8.3M12 12L4.7 7.8",
  glossary: "M6 4.5h10a2 2 0 0 1 2 2v13l-4-2.5-4 2.5-4-2.5V4.5ZM9.5 9h5M9.5 12.5h3",
  library: "M5 4.5v15M9.5 4.5v15M14 5l4.5 14",
};

export default function SideNav({ lang, dict }: { lang: Lang; dict: NavDict }) {
  const pathname = usePathname() ?? `/${lang}`;
  const variant = useSyncExternalStore<Variant>(subscribe, readVariant, () => "pill");
  const [pinned, setPinned] = useState(false);
  const [resources, setResources] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const asideRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  // The page's layout follows the variant through attributes on <html> (sidenav.css).
  useEffect(() => {
    const root = document.documentElement;
    if (variant === "sidebar") root.dataset.nav = "sidebar";
    else delete root.dataset.nav;
    root.toggleAttribute("data-nav-pinned", variant === "sidebar" && pinned);
    return () => {
      delete root.dataset.nav;
      root.removeAttribute("data-nav-pinned");
    };
  }, [variant, pinned]);

  // Close the drawer on navigation.
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setDrawer(false);
  }

  // Drawer: Esc closes and returns focus; it closes itself when the screen goes wide.
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setDrawer(false);
      menuBtnRef.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setDrawer(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    asideRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [drawer]);

  // Rail: Esc lets go of a hover / focus expansion (blur what is focused inside).
  const onRailKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || drawer) return;
    setResources(false);
    if (!pinned) (document.activeElement as HTMLElement | null)?.blur();
  };

  const items = linkFunctions();
  const isActive = (f: LinkFunction) => {
    const href = functionHref(lang, f);
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  const link = (f: LinkFunction, child = false) => (
    <li key={f.id}>
      <Link
        href={functionHref(lang, f)}
        className={`sn-link${child ? " sn-link-child" : ""}`}
        aria-current={isActive(f) ? "page" : undefined}
        title={dict[f.navKey]}
        onClick={() => setDrawer(false)}
      >
        {child ? <Glyph d={CHILD_GLYPH[f.id] ?? "M6 12h12"} /> : <HubIcon id={f.id} className="sn-icon" />}
        <span className="sn-label">{dict[f.navKey]}</span>
      </Link>
    </li>
  );
  const tools = items.filter((f) => f.tier === "tools");
  const bar = items.filter((f) => f.tier === "bar");
  const res = items.filter((f) => f.tier === "resources");
  const resActive = res.some(isActive);
  const isHome = pathname === `/${lang}` || pathname === `/${lang}/`;

  const switcher = (
    <div className="sn-switch" role="group" aria-label="Navigation preview">
      <span className="sn-switch-tag">Preview</span>
      {(["pill", "sidebar"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={variant === v} onClick={() => writeVariant(v)}>
          {v === "pill" ? "Navbar" : "Sidebar"}
        </button>
      ))}
    </div>
  );

  if (variant !== "sidebar") return switcher;

  return (
    <>
      {/* Below lg: the slim top bar that opens the drawer. */}
      <div className="sn-topbar">
        <button
          ref={menuBtnRef}
          type="button"
          className="sn-iconbtn"
          aria-expanded={drawer}
          aria-controls="sn-aside"
          aria-label={drawer ? dict.closeMenu : dict.menu}
          onClick={() => setDrawer((d) => !d)}
        >
          <Glyph d={drawer ? "M6 6l12 12M18 6 6 18" : "M4 8h16M4 16h16"} />
        </button>
        {isHome ? null : (
          <Link href={`/${lang}`} className="sn-topbar-brand" aria-label={dict.home}>
            <Wordmark className="sn-topbar-word" />
            <Mascot className="sn-topbar-mascot" interactive={false} />
          </Link>
        )}
      </div>
      <div className="sn-scrim" data-open={drawer || undefined} onClick={() => setDrawer(false)} aria-hidden="true" />

      <aside
        id="sn-aside"
        ref={asideRef}
        className="sn"
        data-pinned={pinned || undefined}
        data-drawer={drawer || undefined}
        data-lenis-prevent
        onKeyDown={onRailKey}
      >
        <div className="sn-head">
          <Link href={`/${lang}`} className="sn-brand" aria-label={dict.home} aria-current={isHome ? "page" : undefined} onClick={() => setDrawer(false)}>
            <Mascot className="sn-brand-mascot" interactive={false} />
            <Wordmark className="sn-brand-word" />
          </Link>
          <button
            type="button"
            className="sn-iconbtn sn-pin"
            aria-pressed={pinned}
            aria-label={pinned ? dict.closeMenu : dict.menu}
            title={pinned ? dict.closeMenu : dict.menu}
            onClick={() => setPinned((p) => !p)}
          >
            <Glyph d={pinned ? "M4.5 5.5h15v13h-15zM9.5 5.5v13M15.5 10l-2 2 2 2" : "M4.5 5.5h15v13h-15zM9.5 5.5v13M13.5 10l2 2-2 2"} />
          </button>
          <button type="button" className="sn-iconbtn sn-close" aria-label={dict.closeMenu} onClick={() => setDrawer(false)}>
            <Glyph d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>

        <nav aria-label={dict.main} className="sn-nav">
          <p className="sn-heading">{dict.tools}</p>
          <ul role="list">{tools.map((f) => link(f))}</ul>
          <div className="sn-rule" aria-hidden="true" />
          <ul role="list">{bar.map((f) => link(f))}</ul>
          <div className="sn-rule" aria-hidden="true" />
          <ul role="list">
            <li>
              <button
                type="button"
                className="sn-link sn-group"
                aria-expanded={resources}
                aria-controls="sn-resources"
                data-active={resActive || undefined}
                title={dict.resources}
                onClick={() => setResources((r) => !r)}
              >
                <HubIcon id="resources" className="sn-icon" />
                <span className="sn-label">{dict.resources}</span>
                <svg viewBox="0 0 16 16" className="sn-chevron" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </button>
              <ul id="sn-resources" role="list" className="sn-sub" hidden={!resources}>
                {res.map((f) => link(f, true))}
              </ul>
            </li>
          </ul>
        </nav>

        <nav aria-label={dict.language} className="sn-lang">
          <span className="sn-lang-now" aria-hidden="true">
            <Glyph d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM3.5 12h17M12 3.5c2.4 2.3 3.5 5.2 3.5 8.5s-1.1 6.2-3.5 8.5M12 3.5C9.6 5.800 8.5 8.700 8.500 12s1.100 6.200 3.500 8.500" />
            <span className="sn-lang-code">{LANG_LABEL[lang]}</span>
          </span>
          <span className="sn-lang-list">
            {LANGS.map((l) => (
              <Link
                key={l}
                href={replaceLocale(pathname, l)}
                hrefLang={LANG_TAG[l]}
                lang={LANG_TAG[l]}
                aria-label={LANG_NAME[l]}
                aria-current={l === lang ? "true" : undefined}
                className="sn-lang-link"
              >
                {LANG_LABEL[l]}
              </Link>
            ))}
          </span>
        </nav>
      </aside>
      {switcher}
    </>
  );
}
