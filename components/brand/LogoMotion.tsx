"use client";

// components/brand/LogoMotion.tsx
//
// v2.0.0 — the only client code behind the logo (it replaces v1.8's
// BrandMascotHop). Wraps a lock-up (BrandLogo) or a lone Mascot and drives the
// parts that CSS alone cannot:
//
//   hover (mouse) / tap (touch, pen)
//       one wave across the wordmark's letters (.wm.is-waving) and one hop +
//       arm wave of the mascot (.mascot.is-hopping.is-waving), which also takes
//       its mint for a moment (.is-lit; at rest it is monochrome). The classes stay
//       until the animation has run to the end, so leaving mid-hop never cuts
//       it short (a :hover rule would), and re-entering while it plays does
//       not restart it (no jitter when the pointer grazes the edge).
//   eye-follow (fine pointer only)
//       the mascot's face leans a few SVG units toward the pointer: one shared
//       pointermove listener for every logo on the page, one rAF per frame,
//       --look-x / --look-y (−1 … 1) written on each visible .mascot.
//   off-screen
//       .is-offscreen pauses the idle loops (float, blink, wave) of a logo
//       nobody can see (IntersectionObserver).
//
// Under prefers-reduced-motion none of this is wired (and brand.css turns every
// mascot / wordmark animation off), so the logo is a still image. The child
// markup is server-rendered; this island only adds and removes classes.

import { useEffect, useRef } from "react";
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from "@/components/motion/motion";

/** Longest one-shot animation (wordmark wave: 520 ms + 7 letters × 40 ms; hop 720 ms) plus slack. */
const PLAY_MS = 900;
/** How long the mascot keeps its mint after a hover / tap started (touch has no hover to hold it). */
const LIT_MS = 2600;

// ── Shared eye-follow tracker ───────────────────────────────────────────────
const tracked = new Set<HTMLElement>();
let pointer: { x: number; y: number } | null = null;
let frame = 0;

function paint() {
  frame = 0;
  for (const el of tracked) {
    if (el.classList.contains("is-offscreen")) continue;
    if (!pointer) {
      el.style.removeProperty("--look-x");
      el.style.removeProperty("--look-y");
      continue;
    }
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.45; // the eyes sit a little above the middle
    // Full lean at ~35 % of the viewport away; beyond that it just holds.
    const lx = Math.max(-1, Math.min(1, (pointer.x - cx) / (window.innerWidth * 0.35)));
    const ly = Math.max(-1, Math.min(1, (pointer.y - cy) / (window.innerHeight * 0.35)));
    el.style.setProperty("--look-x", lx.toFixed(3));
    el.style.setProperty("--look-y", ly.toFixed(3));
  }
}
const schedule = () => {
  if (!frame) frame = requestAnimationFrame(paint);
};
const onMove = (e: PointerEvent) => {
  if (e.pointerType !== "mouse") return;
  pointer = { x: e.clientX, y: e.clientY };
  schedule();
};
const onLeave = () => {
  pointer = null;
  schedule();
};

function track(el: HTMLElement): () => void {
  if (tracked.size === 0) {
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
  }
  tracked.add(el);
  return () => {
    tracked.delete(el);
    el.style.removeProperty("--look-x");
    el.style.removeProperty("--look-y");
    if (tracked.size === 0) {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
    }
  };
}

export default function LogoMotion({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    // Hover / tap anywhere on the lock-up (the BrandLogo box), else on this wrapper.
    const host = root.closest<HTMLElement>(".brand-logo") ?? root;
    const wordmarks = Array.from(root.querySelectorAll<SVGElement>(".wm"));
    const mascots = Array.from(root.querySelectorAll<HTMLElement>(".mascot"));
    let playing = 0;
    let lit = 0;
    // The entrance is over when its animation ends, hop or no hop.
    const onEntranceEnd = (e: AnimationEvent) => {
      const m = e.currentTarget as HTMLElement;
      if (e.target === m && e.animationName === "m-pop") m.dataset.entrance = "done";
    };
    for (const m of mascots) m.addEventListener("animationend", onEntranceEnd);
    let untrack: Array<() => void> = [];

    const play = () => {
      if (playing || reduce.matches) return;
      for (const w of wordmarks) w.classList.add("is-waving");
      for (const m of mascots) {
        // The entrance has had its turn: once the hop's class comes off, the
        // intro rule must not match again (it replayed, hiding the mascot).
        if (m.dataset.entrance === "intro") m.dataset.entrance = "done";
        m.classList.add("is-hopping", "is-waving", "is-lit");
      }
      window.clearTimeout(lit);
      lit = window.setTimeout(() => {
        for (const m of mascots) m.classList.remove("is-lit");
      }, LIT_MS);
      playing = window.setTimeout(() => {
        playing = 0;
        for (const w of wordmarks) w.classList.remove("is-waving");
        for (const m of mascots) m.classList.remove("is-hopping", "is-waving");
      }, PLAY_MS);
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") play();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") play();
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
    });
    for (const m of mascots) io.observe(m);

    const syncFollow = () => {
      for (const u of untrack) u();
      untrack = fine.matches && !reduce.matches ? mascots.map(track) : [];
    };

    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerdown", onDown);
    syncFollow();
    fine.addEventListener("change", syncFollow);
    reduce.addEventListener("change", syncFollow);
    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointerdown", onDown);
      fine.removeEventListener("change", syncFollow);
      reduce.removeEventListener("change", syncFollow);
      io.disconnect();
      for (const u of untrack) u();
      window.clearTimeout(playing);
      window.clearTimeout(lit);
      for (const m of mascots) m.removeEventListener("animationend", onEntranceEnd);
    };
  }, []);

  return (
    <span ref={ref} className={className} style={style}>
      {children}
    </span>
  );
}
