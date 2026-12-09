"use client";

// components/footer/BackToTop.tsx
//
// v2.0.0 — "Back to top" at the foot of every page. Scrolls through Lenis when
// it runs (components/motion/motion.ts scrollToTop: smooth, or instant under
// reduced motion), then moves keyboard focus to the first control of the
// header, so a keyboard or screen-reader user lands where the eyes land
// instead of staying on a button at the bottom of the page.

import { scrollToTop } from "@/components/motion/motion";

export default function BackToTop({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="foot-up"
      onClick={() => {
        scrollToTop();
        // Keyboard focus goes back to the top too: the first control of the top row
        // or of the rail that is actually on screen (v2.0.0: the old header is gone,
        // and this used to find nothing).
        const first = [...document.querySelectorAll<HTMLElement>(".site-top button, .site-top a[href], .sn a[href]")].find((el) => el.offsetParent !== null);
        first?.focus({ preventScroll: true });
      }}
    >
      {label}
      <span className="foot-up-icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 10l4-4 4 4" />
        </svg>
      </span>
    </button>
  );
}
