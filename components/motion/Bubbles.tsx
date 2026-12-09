"use client";

import { useEffect, useRef } from "react";
import { PREFS_EVENT, readPrefs } from "@/lib/prefs";
import { REDUCED_MOTION_QUERY, watchMedia } from "./motion";

/*
  components/motion/Bubbles.tsx — v2.0.0, a port of Estudio Operar's HeroDots
  (src/components/site/HeroDots.tsx) for the whole viewport.

  Glassy, hollow bubbles and a few soft specks rise slowly over the grey mesh
  (Backdrop), drift sideways, give way to the mouse (springy repulsion) and
  move a little slower than the page when it scrolls (depth). Subtle on
  purpose: they are atmosphere, never content.

  Keep-out zones: any element marked `data-bubbles-keepout` fades the bubbles
  that pass behind it (to ~6 % over a feather of 90 px, or the number of px
  given as the attribute's value, e.g. data-bubbles-keepout="140"). Use it on
  the home logo/hub and on reading columns so text never competes with motion.
  v2.0.0 (final pass): the page's content blocks are implicit keep-outs too —
  glass cards (.surface) and the <header>/<section>/<article>/<aside> inside
  <main> — with a short feather (IMPLICIT_FEATHER), so no page can put text
  over a bubble by forgetting the attribute; bubbles stay in the gutters and
  the gaps between blocks.

  Calm zones (v2.0.0, second pass): an element marked `data-bubbles-calm` is
  structure the atmosphere stays out of altogether — the home hub, whose own
  glass dots must not be confused with these bubbles. Inside it the bubbles
  fade to nothing (not to 6 %), over the feather given by its
  data-bubbles-keepout, and while the pointer is over it the pointer repels
  nothing: the background holds still around the thing being used.

  Cost: one canvas, one rAF capped at ~30 fps, DPR ≤ 2, sprites rendered once
  and stamped with drawImage + globalAlpha (no per-frame gradients or colour
  strings), keep-out rects re-read at most every 250 ms or after a scroll
  (reads only; the canvas never writes to the DOM, so no layout thrash),
  nothing drawn while the tab is hidden. Reduced motion: one static frame,
  redrawn on resize/scroll so the keep-outs stay right. Turned off by the
  visitor (Customize panel): no loop at all.
*/

const FRAME_MS = 33;
const KEEP_OUT_REFRESH_MS = 250;
const KEEP_OUT_FEATHER = 90;
const IMPLICIT_FEATHER = 40;
// main nav: breadcrumbs, the blog's tabs and in-page tab bars; .changelog-entry: the
// changelog's cards are plain divs (v2.0.0 review: rings showed over their text).
const KEEP_OUT_SELECTOR =
  "[data-bubbles-keepout], main .surface, main header, main section, main article, main aside, main nav, main .changelog-entry, main .mode-switch";
const SPRITE = 160;

type Particle = {
  kind: "bubble" | "speck";
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  ph: number;
  alpha: number;
  depth: number;
  ox: number;
  oy: number;
};

type KeepOut = { l: number; t: number; r: number; b: number; feather: number; calm: boolean };

/** A hollow glass bubble: faint body, brighter rim, a specular arc top-left. */
function bubbleSprite(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE;
  const g = c.getContext("2d")!;
  const m = SPRITE / 2;
  const R = m - 3;
  const body = g.createRadialGradient(m - R * 0.25, m - R * 0.3, R * 0.1, m, m, R);
  body.addColorStop(0, "rgba(255,255,255,0.015)");
  body.addColorStop(0.7, "rgba(255,255,255,0.04)");
  body.addColorStop(0.93, "rgba(255,255,255,0.12)");
  body.addColorStop(1, "rgba(255,255,255,0.2)");
  g.fillStyle = body;
  g.beginPath();
  g.arc(m, m, R, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = Math.max(1.5, R * 0.035);
  g.strokeStyle = "rgba(255,255,255,0.34)";
  g.stroke();
  g.lineCap = "round";
  g.lineWidth = R * 0.075;
  g.strokeStyle = "rgba(255,255,255,0.6)";
  g.beginPath();
  g.arc(m, m, R * 0.74, Math.PI * 1.1, Math.PI * 1.42);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.55)";
  g.beginPath();
  g.arc(m + R * 0.38, m + R * 0.42, R * 0.06, 0, Math.PI * 2);
  g.fill();
  return c;
}

/** A soft speck of light. */
function speckSprite(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const s = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  s.addColorStop(0, "rgba(244,244,245,0.95)");
  s.addColorStop(0.35, "rgba(228,228,231,0.5)");
  s.addColorStop(1, "rgba(228,228,231,0)");
  g.fillStyle = s;
  g.fillRect(0, 0, 32, 32);
  return c;
}

export default function Bubbles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;

    const bubble = bubbleSprite();
    const speck = speckSprite();
    let still = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let lastFrame = 0;
    let particles: Particle[] = [];
    let keepOuts: KeepOut[] = [];
    let keepOutAt = -Infinity;
    let scrollY = window.scrollY;
    let pendingStill = 0;
    const mouse = { x: -9999, y: -9999 };

    const seed = () => {
      const count = Math.round(Math.min(34, Math.max(12, w / 42)));
      particles = Array.from({ length: count }, (_, i) => {
        const depth = Math.random();
        const speckle = i % 4 === 3;
        return {
          kind: speckle ? "speck" : "bubble",
          x: Math.random() * w,
          y: Math.random() * h,
          r: speckle ? 1.4 + depth * 2.4 : 5 + depth * depth * 30,
          vy: 0.08 + depth * 0.28,
          sway: 4 + Math.random() * 18,
          ph: Math.random() * Math.PI * 2,
          alpha: speckle ? 0.22 + depth * 0.38 : 0.32 + depth * 0.45,
          depth,
          ox: 0,
          oy: 0,
        };
      });
    };

    const resize = () => {
      // clientWidth leaves the scrollbar out; the CSS size is set in px so the
      // bitmap is never stretched (circles stay round on mobile, where the
      // viewport height changes with the URL bar).
      const nextW = document.documentElement.clientWidth || window.innerWidth;
      const nextH = window.innerHeight;
      const reseed = nextW !== w || particles.length === 0;
      w = nextW;
      h = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // A height-only change (mobile URL bar) keeps the particles where they are.
      if (reseed) seed();
      keepOutAt = -Infinity;
    };

    const readKeepOuts = () => {
      const nodes = document.querySelectorAll<HTMLElement>(KEEP_OUT_SELECTOR);
      const next: KeepOut[] = [];
      nodes.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -KEEP_OUT_FEATHER || r.top > h + KEEP_OUT_FEATHER || r.width === 0) return;
        const explicit = el.dataset.bubblesKeepout;
        const f = Number(explicit);
        next.push({
          l: r.left,
          t: r.top,
          r: r.right,
          b: r.bottom,
          feather: f > 0 ? f : explicit !== undefined ? KEEP_OUT_FEATHER : IMPLICIT_FEATHER,
          calm: el.dataset.bubblesCalm !== undefined,
        });
      });
      keepOuts = next;
    };

    /** 0.06 behind a keep-out (0 behind a calm zone), 1 clear of it, a smooth ramp across the feather. */
    const keepOutFade = (x: number, y: number) => {
      let alpha = 1;
      for (const k of keepOuts) {
        const dx = Math.max(k.l - x, 0, x - k.r);
        const dy = Math.max(k.t - y, 0, y - k.b);
        const d = Math.hypot(dx, dy);
        if (d >= k.feather) continue;
        const fade = d / k.feather;
        const floor = k.calm ? 0 : 0.06;
        alpha = Math.min(alpha, floor + (1 - floor) * fade * fade);
      }
      return alpha;
    };
    /** The pointer repels nothing while it is over a calm zone (the home hub). */
    const pointerIsCalm = () => {
      for (const k of keepOuts) {
        if (k.calm && mouse.x >= k.l && mouse.x <= k.r && mouse.y >= k.t && mouse.y <= k.b) return true;
      }
      return false;
    };

    const draw = (now: number, moving: boolean) => {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      if (now - keepOutAt > KEEP_OUT_REFRESH_MS) {
        readKeepOuts();
        keepOutAt = now;
      }
      ctx.clearRect(0, 0, w, h);
      const t = now * 0.001;
      const span = h + 120;
      const repel = !pointerIsCalm();

      for (const p of particles) {
        if (moving) {
          p.y -= p.vy * dt;
          if (p.y < -60) {
            p.y += span;
            p.x = Math.random() * w;
          }
        }
        // Depth parallax: far particles follow the page less than near ones.
        const lag = still ? 0 : scrollY * (0.04 + p.depth * 0.14);
        const by = ((((p.y - lag + 60) % span) + span) % span) - 60;
        const bx = p.x + (still ? 0 : Math.sin(t * 0.5 + p.ph) * p.sway);

        let tx = 0;
        let ty = 0;
        const dx = bx - mouse.x;
        const dy = by - mouse.y;
        const dist = Math.hypot(dx, dy);
        const reach = 130 + p.r * 2;
        if (repel && dist < reach && dist > 0.01) {
          const f = (1 - dist / reach) * 48;
          tx = (dx / dist) * f;
          ty = (dy / dist) * f;
        }
        p.ox += (tx - p.ox) * (still ? 1 : 0.08);
        p.oy += (ty - p.oy) * (still ? 1 : 0.08);
        const x = bx + p.ox;
        const y = by + p.oy;

        ctx.globalAlpha = p.alpha * keepOutFade(x, y);
        const sprite = p.kind === "bubble" ? bubble : speck;
        const size = p.kind === "bubble" ? p.r * 2 : p.r * 4;
        ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - lastFrame < FRAME_MS) return;
      lastFrame = now;
      draw(now, true);
    };
    // The visitor may turn the bubbles off (Customize panel, lib/prefs.ts): the
    // canvas is hidden by CSS and nothing is computed or drawn meanwhile.
    // The same when another background is chosen (Motif.tsx; fifth pass).
    const isOff = () => {
      const p = readPrefs();
      return !p.bubbles || p.motif !== "bubbles";
    };
    let off = isOff();
    const play = () => {
      if (off || still || raf || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    /** Reduced motion: one frame, batched to the next animation frame. */
    const drawStill = () => {
      if (pendingStill || off) return;
      pendingStill = requestAnimationFrame(() => {
        pendingStill = 0;
        keepOutAt = -Infinity;
        draw(performance.now(), false);
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onScroll = () => {
      scrollY = window.scrollY;
      keepOutAt = -Infinity;
      if (still) drawStill();
    };
    const onResize = () => {
      resize();
      if (still) drawStill();
    };
    const onVisibility = () => (document.hidden ? pause() : play());
    const onPrefs = () => {
      off = isOff();
      if (off) pause();
      else if (still) drawStill();
      else play();
    };

    resize();
    if (still) drawStill();
    else play();

    const unwatch = watchMedia(REDUCED_MOTION_QUERY, (reduce) => {
      still = reduce;
      if (reduce) {
        pause();
        drawStill();
      } else play();
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(PREFS_EVENT, onPrefs);
    return () => {
      window.removeEventListener(PREFS_EVENT, onPrefs);
      pause();
      cancelAnimationFrame(pendingStill);
      unwatch();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="pg-bubbles" aria-hidden="true" />;
}
