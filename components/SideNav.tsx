"use client";

// components/SideNav.tsx
//
// The site's navigation (v2.0.0, third pass): an icon sidebar. It started as a
// prototype next to the floating navbar pill (components/TopBar.tsx, kept in
// the repo, no longer rendered) and replaced it after the owner's review.
//
//   lg and up   a 68 px glass rail fixed at the left: the logo (home), one
//               icon per function (lib/functions.ts, the same icons as the
//               home hub), Resources as a disclosure and, at the bottom, the
//               link to X and the studio's credit. It widens to 264 px — over
//               the page, nothing reflows — while the pointer or keyboard
//               focus is inside, and a pin button keeps it open and then
//               pushes the page.
//   below lg    the same list as an off-canvas drawer with a scrim: Esc, the
//               scrim, a link or the close button close it.
//   the top row (.site-top) carries, at every width, the language pill and
//               the Customize pill at the right; below lg also the menu button
//               and, off the home page, the logo. On the home page the news
//               strip shares this row (home.css .home-top), to their left.
//   the foot    (fourth pass) Promptea's latest posts on X (the same cached
//               feed as AI Daily's card, lib/social; no script of X), the
//               link to follow, the studio's credit, and the copyright with
//               the version. The posts show while the rail is open and the
//               screen is tall enough.
// Collapsed, every link keeps its accessible name (the label is clipped, not
// removed) and a native tooltip. Every link is in the server HTML.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import LogoMotion from "@/components/brand/LogoMotion";
import Mascot from "@/components/brand/Mascot";
import Wordmark from "@/components/brand/Wordmark";
import HubIcon from "@/components/home/hub/HubIcon";
import CustomizePanel, { type CustomizeDict } from "@/components/customize/CustomizePanel";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { NavDict } from "@/components/TopBar";
import { functionHref, linkFunctions, type FunctionId, type LinkFunction } from "@/lib/functions";
import { INTL_LOCALE, type Lang } from "@/lib/domain";
import { relativeDate } from "@/lib/social/feed";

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

/** One post of Promptea's X account, ready to print (the date is already relative and localized). */
/** A post as /api/x-feed serves it. */
export type SideNavPost = { id: string; url: string; text: string; createdAt: string; dateOnly: boolean };

export type SideNavExtras = {
  /** Promptea's profile on X. */
  xUrl: string;
  /** "Follow us on X". */
  follow: string;
  /** "Made by {studio}": {studio} marks where the studio's name goes. */
  madeBy: string;
  /** "© 2026 Promptea · v2.0.0", already filled in. */
  rights: string;
  /** Heading of the posts ("Promptea on X") and the posts themselves (newest first; may be empty). */
  xTitle: string;
  /** The Customize pill: its label, the panel's texts and the family of the default title face. */
  customize: string;
  cz: CustomizeDict;
  defaultFont: string;
};

export default function SideNav({ lang, dict, xUrl, follow, madeBy, rights, xTitle, customize, cz, defaultFont }: { lang: Lang; dict: NavDict } & SideNavExtras) {
  const pathname = usePathname() ?? `/${lang}`;
  const [pinned, setPinned] = useState(false);
  const [resources, setResources] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // "Promptea on X": one static, CDN-cached document for the whole site
  // (app/api/x-feed), asked for once the page is idle. Not a prop of the layout
  // on purpose: there it tied every page's cache to the feed's. No posts (an
  // outage, no JavaScript) = the block is simply not there.
  const [xPosts, setXPosts] = useState<{ id: string; url: string; text: string; when: string }[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch("/api/x-feed")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { posts?: SideNavPost[] } | null) => {
          if (!alive || !d || !Array.isArray(d.posts)) return;
          const now = Date.now();
          setXPosts(d.posts.slice(0, 5).map((p) => ({ id: p.id, url: p.url, text: p.text, when: relativeDate(p.createdAt, now, INTL_LOCALE[lang], p.dateOnly) })));
        })
        .catch(() => {});
    };
    const t = window.setTimeout(load, 1200);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [lang]);
  const asideRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  // A pinned rail pushes the page (sidenav.css reads the attribute on <html>).
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-nav-pinned", pinned);
    return () => root.removeAttribute("data-nav-pinned");
  }, [pinned]);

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

  return (
    <>
      {/* The top row: menu button and logo below lg, the language pill at every width. */}
      <div className="site-top">
        <button
          ref={menuBtnRef}
          type="button"
          className="sn-iconbtn site-top-menu"
          aria-expanded={drawer}
          aria-controls="sn-aside"
          aria-label={drawer ? dict.closeMenu : dict.menu}
          onClick={() => setDrawer((d) => !d)}
        >
          <Glyph d={drawer ? "M6 6l12 12M18 6 6 18" : "M4 8h16M4 16h16"} />
        </button>
        {isHome ? null : (
          <Link href={`/${lang}`} className="site-top-brand" aria-label={dict.home}>
            <LogoMotion className="site-top-art">
              <Wordmark className="site-top-word" />
              <Mascot className="site-top-mascot" interactive={false} />
            </LogoMotion>
          </Link>
        )}
        <div className="site-lang">
          <LanguageSwitcher lang={lang} label={dict.language} variant="menu" />
        </div>
        {/* Customize sits at the far right, where the language pill was (fifth pass). */}
        <CustomizePanel label={customize} dict={cz} defaultFont={defaultFont} />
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
            <LogoMotion className="sn-brand-art">
              <Mascot className="sn-brand-mascot" interactive={false} />
              <Wordmark className="sn-brand-word" />
            </LogoMotion>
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

        <div className="sn-foot">
          {xPosts.length ? (
            <section className="sn-x-feed" aria-labelledby="sn-x-title">
              <p className="sn-heading" id="sn-x-title">
                {xTitle}
              </p>
              <ol className="sn-x-list" data-lenis-prevent>
                {xPosts.map((p) => (
                  <li key={p.id}>
                    <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="sn-x-post">
                      <span className="sn-x-text">{p.text}</span>
                      <span className="sn-x-when">
                        {p.when}
                        <span aria-hidden="true"> ↗</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <a href={xUrl} target="_blank" rel="noreferrer" className="sn-link sn-x" title={follow}>
            <svg viewBox="0 0 24 24" className="sn-icon sn-icon-x" fill="currentColor" aria-hidden="true" focusable="false">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span className="sn-label">{follow}</span>
          </a>
          {/* The studio's credit: text only (fifth pass: the "e" mark was not eterlab's logo). */}
          <a href="https://eterlab.co" target="_blank" rel="noreferrer" className="sn-credit">
            {madeBy.split("{studio}")[0]}
            <strong>eterlab</strong>
            {madeBy.split("{studio}")[1]}
          </a>
          <p className="sn-meta">{rights}</p>
        </div>
      </aside>
    </>
  );
}
