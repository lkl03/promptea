"use client";

import { useEffect } from "react";
import { PALETTE } from "@/lib/brand/palette";
import { PREFS_EVENT, readPrefs } from "@/lib/prefs";

/*
  components/motion/HoverTint.tsx — v2.0.0, fourth pass.

  The colour of hover. Pure Glass is a grey scale; what the pointer is on takes
  one colour of the approved palette (lib/brand/palette.ts), a different one
  each time: this island writes it as the custom property --hc on the element
  under the pointer (and on the pressable things around it, so a card and the
  link inside it agree) and on the custom cursor, whose spinning dots wear the
  same colour, and the hover rules in app/styles/accent.css read
  var(--hc, var(--mint)).

  One delegated, passive `pointerover` listener for the whole page; it only
  writes when the pointer enters a different pressable element, and it only
  writes a custom property on that element (no layout, no class changes).
  Moving between a container and something inside it keeps the colour, so an
  edge does not change tone while the pointer is still on the card.

  It stays out of the way when it cannot help: no fine pointer (touch has no
  hover), or the visitor fixed one accent colour in the Customize panel
  (lib/prefs.ts) — hover is then that accent, everywhere. Without JavaScript
  the same rules fall back to the accent too.
*/

/** What can carry a hover colour: pressable things and the blocks whose hover rule lives on a container. */
export const TINT_SELECTOR = [
  "a",
  "button",
  "summary",
  "label",
  '[role="button"]',
  '[role="tab"]',
  '[role="option"]',
  ".surface",
  ".surface-soft",
  ".hub-node",
  ".hub-child",
  ".news-marquee",
  ".newsletter-pill",
  ".agents-pill",
  ".site-lang",
  ".site-tool-wrap",
  ".rs-template",
  ".daily-row",
  ".flow-prompt",
  ".flow-gate",
].join(",");

/** A random palette colour other than `not`. */
export function pickTint(not: string | null, random: () => number = Math.random): string {
  const pool = PALETTE.filter((c) => c.hex !== not);
  return pool[Math.floor(random() * pool.length) % pool.length].hex;
}

export default function HoverTint() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let last: Element | null = null;
    let colour: string | null = null;
    let cursor: HTMLElement | null = null;
    let fixed = readPrefs().accent !== "palette";

    const onOver = (e: PointerEvent) => {
      if (fixed || e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const el = e.target.closest<HTMLElement>(TINT_SELECTOR);
      if (!el || el === last) return;
      // Same block (in or out of something inside it): keep the colour.
      const related = last !== null && last.isConnected && (last.contains(el) || el.contains(last));
      if (!related || !colour) colour = pickTint(colour);
      last = el;
      // The custom cursor's spinning dots wear the same colour (motion.css .cur-grid).
      (cursor ??= document.querySelector<HTMLElement>(".cur"))?.style.setProperty("--hc", colour);
      for (let node: HTMLElement | null = el; node; node = node.parentElement?.closest<HTMLElement>(TINT_SELECTOR) ?? null) {
        node.style.setProperty("--hc", colour);
      }
    };
    const clear = () => {
      for (const node of document.querySelectorAll<HTMLElement>('[style*="--hc"]')) node.style.removeProperty("--hc");
      last = null;
    };
    const onPrefs = () => {
      fixed = readPrefs().accent !== "palette";
      if (fixed) clear();
    };
    const sync = () => {
      document.removeEventListener("pointerover", onOver);
      if (fine.matches) document.addEventListener("pointerover", onOver, { passive: true });
    };

    sync();
    fine.addEventListener("change", sync);
    window.addEventListener(PREFS_EVENT, onPrefs);
    return () => {
      document.removeEventListener("pointerover", onOver);
      fine.removeEventListener("change", sync);
      window.removeEventListener(PREFS_EVENT, onPrefs);
    };
  }, []);

  return null;
}
