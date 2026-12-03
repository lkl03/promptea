"use client";

// components/motion/motion.ts — v2.0.0. The one place GSAP is set up.
//
// Ported from Estudio Operar (src/components/site/motion.ts). ScrollTrigger is
// registered once, on the client only (GSAP touches window at registration).
// Every motion component imports gsap/ScrollTrigger from here so the plugin is
// always registered before use and the bundler keeps a single copy.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

declare global {
  interface Window {
    /** The page's Lenis instance while smooth scrolling is on (SmoothScroll). */
    __lenis?: Lenis;
  }
}

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
/** Windows High Contrast and similar: system colours replace ours. */
export const FORCED_COLORS_QUERY = "(forced-colors: active)";

/** True when the visitor asked for reduced motion (false on the server). */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;

/** True on devices with a mouse-like pointer that can hover (false on the server). */
export const hasFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia(FINE_POINTER_QUERY).matches;

/**
 * Smooth-scroll to the element with this id (through Lenis when it runs, so
 * the two never fight), then move focus there for keyboard and screen-reader
 * users. Offsets the sticky chrome by `offset` px.
 */
export function scrollToId(id: string, { offset = -16 }: { offset?: number } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = window.__lenis;
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.2 });
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
    el.setAttribute("tabindex", "-1");
  }
  el.focus({ preventScroll: true });
}

export function scrollToTop() {
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(0, { duration: 1.2 });
  else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * Subscribe to a media query; returns the unsubscribe function. Motion
 * components re-evaluate when the visitor flips reduced motion or plugs a mouse.
 */
export function watchMedia(query: string, onChange: (matches: boolean) => void): () => void {
  const mq = window.matchMedia(query);
  const handler = (e: MediaQueryListEvent) => onChange(e.matches);
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
