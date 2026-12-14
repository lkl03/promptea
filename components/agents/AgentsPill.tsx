"use client";

// components/agents/AgentsPill.tsx
//
// v2.0.0 — "Are you an agent? Come in here": the door to /{lang}/agents as a
// floating glass pill. Fourth pass: it sits in the bottom-right corner, right
// above the newsletter pill (third pass had it alone at the bottom-left), so
// the two floating invitations read as one stack: people get the newsletter,
// agents get this. It is a plain link, rendered by the server on every page,
// so a program reading the HTML or the accessibility tree finds it; the script
// only adds what a person needs: a button to hide it (kept in localStorage),
// stepping aside when the footer comes into view (the footer has the same
// link), not showing on the agents page itself, and staying clear of whatever
// the newsletter shows in that corner (its pill, or the taller sign-up card):
// that element's height is measured and published as --agents-lift.
//
// Phones: the pill is the icon alone; the link keeps its full accessible name.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Lang } from "@/lib/domain";

export const AGENTS_PILL_HIDDEN_KEY = "promptea-agents-pill-hidden";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
function readHidden(): boolean {
  try {
    return window.localStorage.getItem(AGENTS_PILL_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

export type AgentsPillDict = { ask: string; go: string; hide: string };

export default function AgentsPill({ lang, dict }: { lang: Lang; dict: AgentsPillDict }) {
  const pathname = usePathname() ?? "";
  const hidden = useSyncExternalStore(subscribe, readHidden, () => false);
  const [atFooter, setAtFooter] = useState(false);

  useEffect(() => {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const io = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting), { rootMargin: "0px 0px -72px 0px" });
    io.observe(footer);
    return () => io.disconnect();
  }, [pathname]);

  // Stay above what the newsletter shows in the same corner. Its controller
  // (NewsletterNudges) mounts it a moment after the page, so look again a few
  // times; once found, follow its size and its shown / hidden state.
  const [lift, setLift] = useState(0);
  const [crowded, setCrowded] = useState(false);
  useEffect(() => {
    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;
    const timers: number[] = [];
    const measure = (el: HTMLElement) => {
      const shown = el.classList.contains("is-visible");
      const h = shown ? el.offsetHeight : 0;
      setLift(h ? h + 10 : 0);
      // A sign-up card that fills the corner leaves no room above it.
      setCrowded(h > window.innerHeight * 0.55);
    };
    const find = () => {
      if (ro) return;
      const el = document.querySelector<HTMLElement>(".newsletter-pill-wrap");
      if (!el) return;
      ro = new ResizeObserver(() => measure(el));
      ro.observe(el);
      mo = new MutationObserver(() => measure(el));
      mo.observe(el, { attributes: true, attributeFilter: ["class"] });
      measure(el);
    };
    find();
    for (const ms of [300, 1200, 3500, 8000]) timers.push(window.setTimeout(find, ms));
    return () => {
      for (const t of timers) window.clearTimeout(t);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [pathname]);

  // v2.1.1: folded to its icon once the reader has scrolled (CSS, wide desktops only).
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const on = () => setCompact(window.scrollY > 240);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);

  const href = `/${lang}/agents`;
  if (hidden || pathname === href || pathname.startsWith(`${href}/`)) return null;

  const hide = () => {
    try {
      window.localStorage.setItem(AGENTS_PILL_HIDDEN_KEY, "1");
    } catch {}
    for (const l of listeners) l();
  };

  return (
    // data-nudge-root: the newsletter's controller must not count this pill as a
    // control it has to keep clear of (it would hide its own pill).
    <div
      className="agents-pill-wrap"
      data-nudge-root
      data-away={atFooter || crowded || undefined}
      data-compact={compact || undefined}
      inert={atFooter || crowded || undefined}
      style={{ "--agents-lift": `${lift}px` } as React.CSSProperties}
    >
      <div className="agents-pill">
        <Link href={href} className="agents-pill-open" data-agent-entry="" aria-label={`${dict.ask} ${dict.go}`}>
          <span className="agents-pill-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4.5" y="8" width="15" height="10.5" rx="3.2" />
              <path d="M12 8V4.6M9.4 13v1.2M14.6 13v1.2M2.6 12.4v2.4M21.4 12.4v2.4" />
              <circle cx="12" cy="3.6" r="1" />
            </svg>
          </span>
          <span className="agents-pill-text" aria-hidden="true">
            <span className="agents-pill-ask">{dict.ask}</span> <span className="agents-pill-go">{dict.go}</span>
          </span>
        </Link>
        <button type="button" onClick={hide} className="agents-pill-hide btn-icon" aria-label={dict.hide} title={dict.hide}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
