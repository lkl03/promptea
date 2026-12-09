"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger, REDUCED_MOTION_QUERY } from "./motion";

/*
  components/motion/Reveal.tsx — v2.0.0. Global scroll reveals, one attribute.

  Markup API (server components need no JS of their own):
    <section data-reveal>…               rises 24 px and fades in
    <div data-reveal="fade">…            fades in, no travel
    <div data-reveal="scale">…           settles from 96 % with a short rise
    <ul data-reveal-stagger>…            its direct children come in one by one
    <ul data-reveal-stagger="0.12">…     …with this many seconds between them

  Content is never hidden without JavaScript: the initial (hidden) state
  applies only under html.motion-ok, which the root layout's head script adds
  when motion is allowed. Under reduced motion the class is never set (and is
  removed if the setting flips), so everything is simply there. A CSS
  failsafe (app/styles/motion.css) shows any target this script did not bind
  within a few seconds, so a failed bundle can never leave a page blank.

  Mechanics (Operar's SmoothScroll reveals): ScrollTrigger.batch, once, at
  90 % of the viewport, expo-out, small stagger inside a batch. Targets are
  bound once (data-reveal-bound) and found again after every route change and
  every DOM insertion (debounced MutationObserver), so client-rendered results
  reveal too. Finished targets get data-revealed and lose their inline styles.
  Triggers of nodes that left the DOM are killed on the next scan. On unmount
  unrevealed targets are unbound so a remount (StrictMode in dev) rebinds
  them, and a scroll-time sweep plays any bound target that is on screen or
  above it but whose trigger never fired.
*/

/** Dispatch on window to make Reveal look for new targets right away. */
export const RESCAN_EVENT = "promptea:reveal-scan";

const TARGETS = "[data-reveal]:not([data-reveal-bound]), [data-reveal-stagger]:not([data-reveal-bound])";

type Variant = "up" | "fade" | "scale";
const FROM: Record<Variant, gsap.TweenVars> = {
  up: { opacity: 0, y: 24 },
  fade: { opacity: 0 },
  scale: { opacity: 0, y: 12, scale: 0.96 },
};
const TO: gsap.TweenVars = { opacity: 1, y: 0, scale: 1 };

function variantOf(el: Element): Variant {
  const v = el.getAttribute("data-reveal");
  return v === "fade" || v === "scale" ? v : "up";
}

/** The elements that actually move: the target itself, or a stagger group's children. */
function partsOf(el: HTMLElement): HTMLElement[] {
  return el.hasAttribute("data-reveal-stagger") ? (Array.from(el.children) as HTMLElement[]) : [el];
}

export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    const triggers = new Set<ScrollTrigger>();
    // Targets whose tween has begun, so the safety net never restarts one.
    const started = new WeakSet<HTMLElement>();
    let timer = 0;
    let netTimer = 0;

    const done = (el: HTMLElement) => {
      el.setAttribute("data-revealed", "");
      gsap.set(partsOf(el), { clearProps: "opacity,transform" });
    };

    const play = (batch: Element[]) => {
      batch.forEach((node, k) => {
        const el = node as HTMLElement;
        if (started.has(el)) return;
        started.add(el);
        const parts = partsOf(el);
        const step = Number(el.getAttribute("data-reveal-stagger")) || 0.08;
        gsap.fromTo(parts, FROM[variantOf(el)], {
          ...TO,
          duration: 1,
          ease: "expo.out",
          delay: k * 0.08,
          stagger: parts.length > 1 ? step : 0,
          overwrite: true,
          onComplete: () => done(el),
        });
      });
    };

    const scan = () => {
      for (const st of triggers) {
        const t = st.trigger as Element | undefined;
        if (!t || !t.isConnected) {
          st.kill();
          triggers.delete(st);
        }
      }
      if (!html.classList.contains("motion-ok") || reduce.matches) return;
      const fresh = Array.from(document.querySelectorAll<HTMLElement>(TARGETS));
      if (fresh.length === 0) return;
      for (const el of fresh) el.setAttribute("data-reveal-bound", "");
      const made = ScrollTrigger.batch(fresh, { start: "top 90%", once: true, onEnter: play });
      for (const st of made) triggers.add(st);
    };
    // Safety net: a bound target that is already on screen (or scrolled
    // past) but whose trigger never fired gets played anyway, so a lost or
    // mis-measured trigger can never leave content invisible.
    const sweep = () => {
      if (!html.classList.contains("motion-ok") || reduce.matches) return;
      const vh = window.innerHeight;
      const late = Array.from(
        document.querySelectorAll<HTMLElement>("[data-reveal-bound]:not([data-revealed])"),
      ).filter((el) => !started.has(el) && el.getBoundingClientRect().top < vh);
      if (late.length > 0) play(late);
    };
    const sweepSoon = () => {
      if (netTimer) return;
      netTimer = window.setTimeout(() => {
        netTimer = 0;
        sweep();
      }, 400);
    };
    const scanSoon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(scan, 120);
    };

    // Reduced motion switched on mid-visit: show everything, stop listening.
    const onReduce = () => {
      if (!reduce.matches) return;
      html.classList.remove("motion-ok");
      for (const st of triggers) st.kill();
      triggers.clear();
      document.querySelectorAll<HTMLElement>("[data-reveal-bound]:not([data-revealed])").forEach(done);
    };

    scan();
    const mo = new MutationObserver(scanSoon);
    mo.observe(document.body, { childList: true, subtree: true });
    reduce.addEventListener("change", onReduce);
    // Route changes (below) and any component that swaps content in can ask
    // for a rescan: window.dispatchEvent(new Event("promptea:reveal-scan")).
    window.addEventListener(RESCAN_EVENT, scanSoon);
    window.addEventListener("scroll", sweepSoon, { passive: true });
    const firstSweep = window.setTimeout(sweep, 1500);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(netTimer);
      window.clearTimeout(firstSweep);
      mo.disconnect();
      reduce.removeEventListener("change", onReduce);
      window.removeEventListener(RESCAN_EVENT, scanSoon);
      window.removeEventListener("scroll", sweepSoon);
      for (const st of triggers) st.kill();
      triggers.clear();
      // Unbind what never revealed so the next mount (React StrictMode runs
      // this effect twice in dev; any remount does the same) binds it again.
      // Without this the second scan finds nothing fresh, the targets keep
      // data-reveal-bound (which switches the CSS failsafe off) and stay
      // hidden for good.
      document
        .querySelectorAll<HTMLElement>("[data-reveal-bound]:not([data-revealed])")
        .forEach((el) => el.removeAttribute("data-reveal-bound"));
    };
  }, []);

  useEffect(() => {
    // New page: let it commit and lay out, then bind its targets. The mutation
    // observer usually got there first; this is the guarantee.
    const id = window.setTimeout(() => window.dispatchEvent(new Event(RESCAN_EVENT)), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}
