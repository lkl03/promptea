"use client";

// components/footer/FooterWordmark.tsx
//
// v2.0.0 — the giant thin "promptea" across the bottom of every page (Estudio
// Operar's footer word): its letters rise into place, one after another, the
// first time the footer scrolls into view, and each letter lights up under
// the mouse. Purely decorative (aria-hidden): the footer's logo link carries
// the name.
//
// The rise itself is CSS (app/styles/brand.css, `.wm[data-entrance="reveal"]`):
// this island only marks the word as bound and adds .is-in when it enters the
// viewport. Hidden letters exist only under html.motion-ok; a CSS failsafe
// shows them if this island never binds, and under reduced motion they are
// simply there.

import { useEffect, useRef } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { REDUCED_MOTION_QUERY } from "@/components/motion/motion";

export default function FooterWordmark() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const word = ref.current?.querySelector<SVGElement>(".wm");
    if (!word) return;
    word.setAttribute("data-bound", "");
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      word.classList.add("is-in");
      return;
    }
    // Operar's trigger: when the word's top passes 92 % of the viewport, once.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          word.classList.add("is-in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(word);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="foot-word" aria-hidden="true">
      <Wordmark entrance="reveal" letterHover />
    </div>
  );
}
