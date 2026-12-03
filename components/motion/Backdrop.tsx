"use client";

import { useEffect, useRef } from "react";
import { REDUCED_MOTION_QUERY, watchMedia } from "./motion";

/*
  components/motion/Backdrop.tsx — v2.0.0, ported from Estudio Operar's admin
  Backdrop (src/app/admin/_components/Backdrop.tsx).

  The page behind everything: a slow grey mesh. Pure Glass is NOT black — a
  uniform dark background makes glass look flat, so the mesh mixes light and
  dark greys with real luminance range for the panes to frost and refract.
  It is marked data-glisse-backdrop: Glisse glass placed over it bends it
  (Chromium) or frosts it (elsewhere).

  Cost: radial gradients need no resolution, so the canvas is drawn at 0.4× the
  viewport and stretched by CSS; frames are capped at ~20 fps inside one rAF;
  nothing is drawn while the tab is hidden; reduced motion gets one static
  frame (redrawn only on resize). Fixed, aria-hidden, pointer-events: none.
*/

type Blob = {
  rgb: [number, number, number];
  alpha: number;
  /** Fraction of the longer side. */
  radius: number;
  x: number;
  y: number;
  ax: number;
  ay: number;
  /** Seconds per turn. */
  period: number;
  phase: number;
};

// Greys only. Low alpha, but from near-white to near-black, so there is
// always some light and some shade under any pane.
const BLOBS: Blob[] = [
  { rgb: [200, 200, 210], alpha: 0.1, radius: 0.5, x: 0.14, y: 0.12, ax: 0.08, ay: 0.07, period: 46, phase: 0 },
  { rgb: [120, 120, 128], alpha: 0.18, radius: 0.36, x: 0.9, y: 0.16, ax: 0.06, ay: 0.08, period: 58, phase: 1.7 },
  { rgb: [70, 70, 76], alpha: 0.3, radius: 0.34, x: 0.8, y: 0.86, ax: 0.07, ay: 0.05, period: 64, phase: 3.1 },
  { rgb: [255, 255, 255], alpha: 0.05, radius: 0.26, x: 0.5, y: 0.45, ax: 0.12, ay: 0.1, period: 40, phase: 2.2 },
  { rgb: [150, 150, 160], alpha: 0.12, radius: 0.3, x: 0.3, y: 0.95, ax: 0.09, ay: 0.04, period: 52, phase: 4.4 },
  { rgb: [40, 40, 44], alpha: 0.6, radius: 0.32, x: 0.42, y: 0.66, ax: 0.1, ay: 0.08, period: 70, phase: 5.2 },
];

const SCALE = 0.4;
const FRAME_MS = 50;

export default function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    let still = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = 0;
    // Start 12 s in, so the first frame is not the symmetric t = 0 layout.
    const start = performance.now() - 12_000;

    const resize = () => {
      width = Math.max(64, Math.ceil(window.innerWidth * SCALE));
      height = Math.max(64, Math.ceil(window.innerHeight * SCALE));
      canvas.width = width;
      canvas.height = height;
    };

    const draw = (seconds: number) => {
      const base = ctx.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, "#0e0e10");
      base.addColorStop(0.55, "#121215");
      base.addColorStop(1, "#17171a");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);

      const side = Math.max(width, height);
      for (const b of BLOBS) {
        const turn = (seconds / b.period) * Math.PI * 2 + b.phase;
        const cx = (b.x + b.ax * Math.sin(turn)) * width;
        const cy = (b.y + b.ay * Math.cos(turn * 0.8)) * height;
        const r = b.radius * side * (1 + 0.06 * Math.sin(turn * 1.3));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const [red, green, blue] = b.rgb;
        g.addColorStop(0, `rgba(${red},${green},${blue},${b.alpha})`);
        g.addColorStop(0.55, `rgba(${red},${green},${blue},${b.alpha * 0.45})`);
        g.addColorStop(1, `rgba(${red},${green},${blue},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const now = () => (performance.now() - start) / 1000;

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < FRAME_MS) return;
      last = t;
      draw((t - start) / 1000);
    };
    const play = () => {
      if (still || raf || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw(now());
    play();

    const onResize = () => {
      resize();
      draw(now());
    };
    const onVisibility = () => (document.hidden ? pause() : play());
    const unwatch = watchMedia(REDUCED_MOTION_QUERY, (reduce) => {
      still = reduce;
      if (reduce) pause();
      else play();
    });

    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      pause();
      unwatch();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="pg-backdrop" data-glisse-backdrop="" aria-hidden="true" />;
}
