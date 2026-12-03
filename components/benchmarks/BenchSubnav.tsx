"use client";

// components/benchmarks/BenchSubnav.tsx
//
// v2.0.0 — the sticky in-page navigation of /benchmarks as a glass pill. The
// links are plain anchors in the server HTML (it works without JS); once
// hydrated, an IntersectionObserver marks the section being read with
// aria-current="location" and a sliding highlight follows it. The strip
// scrolls sideways on phones (the active link is kept in view) and keeps its
// own native scrolling (data-lenis-prevent).

import { useEffect, useRef, useState } from "react";

export type SubnavItem = { id: string; label: string };

export default function BenchSubnav({ items, label }: { items: SubnavItem[]; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.boundingClientRect.top);
          else visible.delete(e.target.id);
        }
        // The first section (in page order) whose band is on screen.
        const next = items.find((i) => visible.has(i.id))?.id ?? null;
        // Above the first section (back at the hero): nothing is current.
        const beforeFirst = sections[0].getBoundingClientRect().top > window.innerHeight * 0.3;
        setActive((cur) => (beforeFirst ? null : next === null ? cur : next));
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items]);

  // Keep the active link visible inside the strip (phones).
  useEffect(() => {
    if (!listRef.current) return;
    if (!active) {
      listRef.current.parentElement?.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    const link = listRef.current.querySelector<HTMLElement>(`a[href="#${CSS.escape(active)}"]`);
    const strip = listRef.current.parentElement;
    if (!link || !strip || strip.scrollWidth <= strip.clientWidth) return;
    const left = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label={label} className="bm-subnav sticky z-30" data-lenis-prevent>
      <ul ref={listRef} className="bm-subnav-list m-0 flex min-w-max list-none items-center p-0">
        {items.map((n) => (
          <li key={n.id}>
            <a href={`#${n.id}`} className="bm-subnav-link" aria-current={active === n.id ? "location" : undefined}>
              {n.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
