"use client";

import { useEffect } from "react";
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from "./motion";

/*
  components/motion/MagneticField.tsx — v2.0.0. Magnetic hover, site-wide,
  from one delegated listener (Operar's DotButton magnet, without a wrapper
  per button).

  Pulled toward the pointer while it is over them:
  - every element with `data-magnetic` (value = strength, default 0.25; e.g.
    data-magnetic="0.4"; "off" opts out), max travel `data-magnetic-max` px
    (default 10) — use <Magnetic> (./Magnetic.tsx) to wrap anything;
  - every `.btn-primary` (strength 0.18, max 6 px) unless it says
    data-magnetic="off".
  The offset is written to the element's own `translate` property (it
  composes with `transform`, which hover lifts and :active presses use), eased
  by one rAF that stops when everything has settled; the inline style is
  removed at rest. Do not put Tailwind translate utilities on a magnetic
  element itself (they use the same property): wrap it instead.

  Only for a fine pointer that can hover, never under reduced motion.
  Rects are read once on enter and again after a scroll, not per move.
*/

const SELECTOR = '[data-magnetic]:not([data-magnetic="off"]), .btn-primary:not([data-magnetic="off"])';

type Pull = { x: number; y: number; tx: number; ty: number };

export default function MagneticField() {
  useEffect(() => {
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    const pulls = new Map<HTMLElement, Pull>();
    let current: HTMLElement | null = null;
    let rect: DOMRect | null = null;
    let raf = 0;
    let on = false;

    const step = () => {
      raf = 0;
      let moving = false;
      for (const [el, p] of pulls) {
        p.x += (p.tx - p.x) * 0.18;
        p.y += (p.ty - p.y) * 0.18;
        const settled = Math.abs(p.tx - p.x) < 0.05 && Math.abs(p.ty - p.y) < 0.05;
        if (settled && p.tx === 0 && p.ty === 0 && el !== current) {
          el.style.removeProperty("translate");
          pulls.delete(el);
          continue;
        }
        if (settled) {
          p.x = p.tx;
          p.y = p.ty;
        } else moving = true;
        el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
      }
      if (moving) raf = requestAnimationFrame(step);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };

    const release = (el: HTMLElement | null) => {
      if (!el) return;
      const p = pulls.get(el);
      if (p) {
        p.tx = 0;
        p.ty = 0;
      }
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = e.target as Element | null;
      const el = (t && typeof t.closest === "function" ? t.closest<HTMLElement>(SELECTOR) : null) ?? null;
      if (el !== current) {
        release(current);
        current = el;
        rect = null;
      }
      if (!el) return;
      if (el.matches(":disabled, [aria-disabled='true']")) return;
      const p = pulls.get(el) ?? { x: 0, y: 0, tx: 0, ty: 0 };
      pulls.set(el, p);
      if (!rect) {
        const r = el.getBoundingClientRect();
        // Measure the resting box: take the current pull back out.
        rect = new DOMRect(r.left - p.x, r.top - p.y, r.width, r.height);
      }
      const isPrimary = !el.hasAttribute("data-magnetic") && el.classList.contains("btn-primary");
      const strength = isPrimary ? 0.18 : Number(el.dataset.magnetic) || 0.25;
      const max = isPrimary ? 6 : Number(el.dataset.magneticMax) || 10;
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength * 1.4;
      p.tx = Math.max(-max, Math.min(max, dx));
      p.ty = Math.max(-max, Math.min(max, dy));
      wake();
    };
    const onScroll = () => {
      rect = null;
    };
    const onLeave = () => {
      release(current);
      current = null;
      rect = null;
    };

    const enable = () => {
      if (on) return;
      on = true;
      document.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
    };
    const disable = () => {
      if (!on) return;
      on = false;
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      cancelAnimationFrame(raf);
      raf = 0;
      for (const el of pulls.keys()) el.style.removeProperty("translate");
      pulls.clear();
      current = null;
      rect = null;
    };
    const sync = () => (fine.matches && !reduce.matches ? enable() : disable());

    sync();
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
      disable();
    };
  }, []);

  return null;
}
