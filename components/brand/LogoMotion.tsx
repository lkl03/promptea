"use client";

// components/brand/LogoMotion.tsx
//
// v2.0.0 — the only client code behind the logo (it replaces v1.8's
// BrandMascotHop). Wraps a lock-up (BrandLogo) or a lone Mascot and drives the
// parts that CSS alone cannot:
//
//   colour (always)
//       the mascot turns, on its own, through the approved palette
//       (lib/brand/palette.ts; brand.css .mascot[data-tone]): every few
//       seconds a tone picked at random, never the one it has. Every mascot
//       on the page (the home's, the rail's, the footer's) shows the SAME
//       tone and changes at the same moment: one shared clock for all the
//       islands (fifth pass). It waits while no logo is on screen or the tab
//       is hidden.
//   hover (mouse) / tap (touch, pen)
//       on the wordmark: one wave across its letters (.wm.is-waving); each
//       letter also takes its own palette colour under the pointer (CSS).
//       on the mascot, and only there: one hop + arm wave
//       (.mascot.is-hopping.is-waving) and a new colour at once. The classes
//       stay until the animation has run to the end, so leaving mid-hop never
//       cuts it short (a :hover rule would), and re-entering while it plays
//       does not restart it (no jitter when the pointer grazes the edge).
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
import { MASCOT_TONES } from "@/lib/brand/palette";
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from "@/components/motion/motion";

/** Longest one-shot animation (wordmark wave: 520 ms + 7 letters × 40 ms; hop 720 ms) plus slack. */
const PLAY_MS = 900;
/** The mascots change colour this often (plus up to TONE_JITTER_MS, so it never feels like a metronome). */
const TONE_EVERY_MS = 2600;
const TONE_JITTER_MS = 1400;
/** Length of the dip that carries a change of tone (brand.css m-turn); the colour is swapped half-way. */
const TURN_MS = 420;

// ── Shared colour clock ─────────────────────────────────────────────────────
// One tone for every mascot on the page, so the logos always match.
const toned = new Set<HTMLElement>();
/** 0 = mint, the artwork's own colour. */
let tone = 0;
let turning = 0;
let swapping = 0;
let settling = 0;

const paintTone = (m: HTMLElement) => {
  if (tone) m.dataset.tone = String(tone);
  else delete m.dataset.tone;
};
function setTone(n: number, animate: boolean) {
  tone = n;
  window.clearTimeout(swapping);
  window.clearTimeout(settling);
  if (!animate) {
    for (const m of toned) {
      m.classList.remove("is-turning");
      paintTone(m);
    }
    return;
  }
  for (const m of toned) m.classList.add("is-turning");
  swapping = window.setTimeout(() => toned.forEach(paintTone), TURN_MS / 2);
  settling = window.setTimeout(() => {
    for (const m of toned) m.classList.remove("is-turning");
  }, TURN_MS + 60);
}
/** A random tone of the palette, never the current one. */
function randomTone() {
  let n = Math.floor(Math.random() * (MASCOT_TONES - 1));
  if (n >= tone) n += 1;
  setTone(n, true);
}
function scheduleTone() {
  window.clearTimeout(turning);
  turning = 0;
  if (toned.size === 0) return;
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
    // Reduced motion: mint, still.
    if (tone) setTone(0, false);
    return;
  }
  turning = window.setTimeout(() => {
    const seen = !document.hidden && [...toned].some((m) => !m.classList.contains("is-offscreen"));
    if (seen) randomTone();
    scheduleTone();
  }, TONE_EVERY_MS + Math.random() * TONE_JITTER_MS);
}
/** Put these mascots on the shared clock; returns how to take them off it. */
function joinTones(mascots: HTMLElement[]): () => void {
  const first = toned.size === 0;
  for (const m of mascots) {
    toned.add(m);
    paintTone(m);
  }
  if (first) scheduleTone();
  return () => {
    for (const m of mascots) toned.delete(m);
    if (toned.size === 0) scheduleTone();
  };
}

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
    const wordmarks = Array.from(root.querySelectorAll<SVGElement>(".wm"));
    const mascots = Array.from(root.querySelectorAll<HTMLElement>(".mascot"));
    let waving = 0;
    let hopping = 0;
    // The entrance is over when its animation ends, hop or no hop.
    const onEntranceEnd = (e: AnimationEvent) => {
      const m = e.currentTarget as HTMLElement;
      if (e.target === m && e.animationName === "m-pop") m.dataset.entrance = "done";
    };
    for (const m of mascots) m.addEventListener("animationend", onEntranceEnd);
    let untrack: Array<() => void> = [];

    const wave = () => {
      if (waving || reduce.matches) return;
      for (const w of wordmarks) w.classList.add("is-waving");
      waving = window.setTimeout(() => {
        waving = 0;
        for (const w of wordmarks) w.classList.remove("is-waving");
      }, PLAY_MS);
    };
    const hop = () => {
      if (reduce.matches) return;
      randomTone();
      scheduleTone();
      if (hopping) return;
      for (const m of mascots) {
        // The entrance has had its turn: once the hop's class comes off, the
        // intro rule must not match again (it replayed, hiding the mascot).
        if (m.dataset.entrance === "intro") m.dataset.entrance = "done";
        m.classList.add("is-hopping", "is-waving");
      }
      hopping = window.setTimeout(() => {
        hopping = 0;
        for (const m of mascots) m.classList.remove("is-hopping", "is-waving");
      }, PLAY_MS);
    };
    const onWordEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") wave();
    };
    const onMascotEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hop();
    };
    const onMascotDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") hop();
    };
    const onWordDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") wave();
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
    });
    for (const m of mascots) io.observe(m);

    const syncFollow = () => {
      for (const u of untrack) u();
      untrack = fine.matches && !reduce.matches ? mascots.map(track) : [];
    };

    for (const w of wordmarks) {
      w.addEventListener("pointerenter", onWordEnter);
      w.addEventListener("pointerdown", onWordDown);
    }
    for (const m of mascots) {
      m.addEventListener("pointerenter", onMascotEnter);
      m.addEventListener("pointerdown", onMascotDown);
    }
    syncFollow();
    const leaveTones = joinTones(mascots);
    const onReduce = () => {
      syncFollow();
      scheduleTone();
    };
    fine.addEventListener("change", syncFollow);
    reduce.addEventListener("change", onReduce);
    return () => {
      for (const w of wordmarks) {
        w.removeEventListener("pointerenter", onWordEnter);
        w.removeEventListener("pointerdown", onWordDown);
      }
      for (const m of mascots) {
        m.removeEventListener("pointerenter", onMascotEnter);
        m.removeEventListener("pointerdown", onMascotDown);
        m.removeEventListener("animationend", onEntranceEnd);
      }
      fine.removeEventListener("change", syncFollow);
      reduce.removeEventListener("change", onReduce);
      io.disconnect();
      for (const u of untrack) u();
      window.clearTimeout(waving);
      window.clearTimeout(hopping);
      leaveTones();
    };
  }, []);

  return (
    <span ref={ref} className={className} style={style}>
      {children}
    </span>
  );
}
