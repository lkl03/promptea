"use client";

// app/[lang]/how-it-works/HowItWorksIndex.tsx — v2.0.0.
//
// The in-page index of /how-it-works: a sticky glass column on desktop (lg+),
// a horizontal row of chips on smaller screens (styles: .hiw-index* in
// app/styles/sections/howitworks.css).
//
// Server HTML: a plain <nav> of #anchor links, so it works with no JS at all.
// With JS it adds two things:
//   - scroll-spy: the section in view gets aria-current="location" (the
//     highlighted row), read with an IntersectionObserver band near the top of
//     the viewport — no scroll listener;
//   - smooth jumps: a click scrolls through Lenis when it runs (scrollToId, so
//     smooth scrolling and the jump never fight), moves focus to the section
//     for keyboard and screen-reader users, and updates the URL hash without
//     adding history entries. Modified clicks (new tab…) are left alone.

import { useEffect, useState, type MouseEvent } from "react";
import { scrollToId } from "@/components/motion/motion";

export type IndexItem = { id: string; label: string; index?: string };

export default function HowItWorksIndex({ items, label }: { items: IndexItem[]; label: string }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = items.map((it) => document.getElementById(it.id)).filter((el): el is HTMLElement => !!el);
    if (els.length === 0 || typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        // The first section (in page order) inside the band wins.
        const hit = els.find((el) => visible.get(el.id));
        if (hit) setActive(hit.id);
      },
      // A band from 20 % to 45 % of the viewport height: a section is "current"
      // once its top has passed under the header and it fills that band.
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!document.getElementById(id)) return;
    e.preventDefault();
    scrollToId(id, { offset: -88 });
    const url = new URL(window.location.href);
    url.hash = id;
    history.replaceState(history.state, "", url);
    setActive(id);
  };

  return (
    <nav aria-label={label} className="hiw-index">
      <p className="hiw-index-title" aria-hidden="true">
        {label}
      </p>
      <ol className="hiw-index-list" data-lenis-prevent="">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className="hiw-index-link"
              aria-current={active === it.id ? "location" : undefined}
              onClick={(e) => onClick(e, it.id)}
            >
              {it.index ? <span className="hiw-index-num">{it.index}</span> : <span className="hiw-index-dot" aria-hidden="true" />}
              <span className="hiw-index-label">{it.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
