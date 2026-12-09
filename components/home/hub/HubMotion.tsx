"use client";

// components/home/hub/HubMotion.tsx
//
// v2.0.0 — the hub's small behaviour island (the hub itself is server HTML):
//
// - Off-screen gate: an IntersectionObserver sets `data-offscreen` on `.hub`
//   while it is out of view, and home.css pauses every hub animation under it
//   (the floats, the ring and the line pulses cost style + paint each frame).
// - Dismissable cards (WCAG 1.4.13): Escape hides the hover / focus card of a
//   dot (`data-tip-dismissed` on `.hub-dots`) until the pointer enters another
//   element or focus moves.
//
// Renders a hidden marker only, to find its `.hub`.

import { useEffect, useRef } from "react";

export default function HubMotion() {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const hub = ref.current?.closest<HTMLElement>(".hub");
    if (!hub) return;
    const dots = hub.querySelector<HTMLElement>(".hub-dots");

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        for (const entry of entries) hub.toggleAttribute("data-offscreen", !entry.isIntersecting);
      });
      io.observe(hub);
    }

    let dismissed: Element | null = null;
    const clear = () => {
      if (!dismissed) return;
      dismissed = null;
      dots?.removeAttribute("data-tip-dismissed");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !dots) return;
      const shown = dots.querySelector(".hub-node:hover") ?? dots.querySelector(".hub-node:focus-within");
      if (!shown) return;
      dismissed = shown;
      dots.setAttribute("data-tip-dismissed", "");
    };
    // Moving within the same dot keeps it hidden; another dot (or leaving the dots) brings cards back.
    const onOver = (e: PointerEvent) => {
      if (dismissed && (e.target as Element | null)?.closest?.(".hub-node") !== dismissed) clear();
    };
    document.addEventListener("keydown", onKey);
    hub.addEventListener("pointerover", onOver);
    hub.addEventListener("focusin", clear);
    return () => {
      io?.disconnect();
      document.removeEventListener("keydown", onKey);
      hub.removeEventListener("pointerover", onOver);
      hub.removeEventListener("focusin", clear);
    };
  }, []);

  return <span ref={ref} hidden />;
}
