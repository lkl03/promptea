"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger, REDUCED_MOTION_QUERY } from "./motion";

/*
  components/motion/SmoothScroll.tsx — v2.0.0, ported from Estudio Operar
  (src/components/site/SmoothScroll.tsx), for a multi-page App Router site.

  Lenis eases the page scroll and drives ScrollTrigger from the same ticker,
  so scroll-linked animation and the scroll position never disagree. Its CSS
  (lenis/dist/lenis.css) is imported by the root layout; html{scroll-behavior:
  smooth} was removed in v2.0 because it fights Lenis.

  Policy for things that scroll on their own:
  - inner scrollers (feeds, code blocks, tables, menus) scroll natively:
    `allowNestedScroll` detects them, and `data-lenis-prevent` (Lenis' own
    attribute) opts any element out explicitly — use it on dialogs' bodies,
    the Flow canvas, anything with wheel/drag handling of its own;
  - dialogs, menus, listboxes and selects are never smoothed (`prevent`);
  - while a modal locks the page (body or html `overflow: hidden`, as our
    modals do), Lenis is stopped so the wheel cannot scroll the page behind.
  Route changes: Next has already scrolled (to the top, a hash, or the restored
  position on Back) when the new path commits; Lenis is re-synced to that
  position instead of animating from the old one, then ScrollTrigger
  re-measures the new page. Reduced motion: no Lenis at all (native scroll);
  flipping the setting creates or destroys it live.
*/

const NEVER_SMOOTH = "dialog, [role=dialog], [role=alertdialog], [role=menu], [role=listbox], select";

export default function SmoothScroll() {
  const pathname = usePathname();
  const firstPath = useRef(true);

  useEffect(() => {
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    let lenis: Lenis | undefined;
    let lockObserver: MutationObserver | undefined;
    const tick = (t: number) => lenis?.raf(t * 1000);

    // Back/Forward: the browser restores the previous scroll position right
    // after popstate. A smooth scroll still easing toward its old target
    // (Lenis keeps writing it every frame, and ignores native scroll while it
    // does) would overwrite that restore — measured: Back to a home scrolled
    // to 1600 px landed at the 300 px of the page just left. Lenis.reset()
    // stops the animation where it is without scrolling anything, so the
    // restore stands and Lenis picks it up as a native scroll.
    const onPopState = () => lenis?.reset();

    const syncLock = () => {
      if (!lenis) return;
      const locked = document.body.style.overflow === "hidden" || document.documentElement.style.overflow === "hidden";
      if (locked && !lenis.isStopped) lenis.stop();
      else if (!locked && lenis.isStopped) lenis.start();
    };

    const create = () => {
      if (lenis) return;
      lenis = new Lenis({
        lerp: 0.095,
        smoothWheel: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        prevent: (node) => typeof node.matches === "function" && node.matches(NEVER_SMOOTH),
      });
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      // Lenis owns the timing; GSAP must not "catch up" after a long frame.
      gsap.ticker.lagSmoothing(0);
      // Capture: run before Next's own popstate handler re-renders the page.
      window.addEventListener("popstate", onPopState, true);
      lockObserver = new MutationObserver(syncLock);
      lockObserver.observe(document.body, { attributes: true, attributeFilter: ["style"] });
      lockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
      syncLock();
    };
    const destroy = () => {
      if (!lenis) return;
      window.removeEventListener("popstate", onPopState, true);
      lockObserver?.disconnect();
      lockObserver = undefined;
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenis = undefined;
      window.__lenis = undefined;
    };
    const sync = () => (reduce.matches ? destroy() : create());

    sync();
    reduce.addEventListener("change", sync);
    // Late fonts change heights: re-measure the triggers once they are in.
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) ScrollTrigger.refresh();
    });

    return () => {
      alive = false;
      reduce.removeEventListener("change", sync);
      destroy();
    };
  }, []);

  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    const lenis = window.__lenis;
    if (lenis) {
      lenis.resize();
      // Adopt the position Next already set, and drop any animation left over
      // from the previous page. (scrollTo(window.scrollY, { immediate }) is a
      // no-op when that equals Lenis' current target, and would leave a
      // running ease in place.)
      lenis.reset();
    }
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
