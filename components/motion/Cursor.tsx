"use client";

import { useEffect, useRef } from "react";
import { FINE_POINTER_QUERY, FORCED_COLORS_QUERY, REDUCED_MOTION_QUERY } from "./motion";

/*
  components/motion/Cursor.tsx — v2.0.0, ported from Estudio Operar
  (src/components/site/Cursor.tsx), in greys; the spinning dots are coloured.

  A dot pinned to the pointer and a ring that follows it with a lag. Over
  anything clickable the ring opens into four dots that spin, in the colour of
  what the pointer is on (HoverTint writes --hc on this layer), beside the
  pointer (offset so they never cover the label); pressing squeezes it; over a
  drag handle ([data-cursor="drag"], [draggable="true"]) the ring widens; over
  a text field the custom cursor steps aside and the native I-beam shows (the
  caret position must stay exact). Disabled controls dim the ring. Over an
  iframe (Agent-Ready's live preview) it hides: the frame shows its own
  native cursor and ours would freeze at its edge.

  Only for a mouse-like pointer that can hover, and never under reduced
  motion (a lagging ring IS motion), nor in forced-colors mode (system
  colours could erase our dot): then html.has-cursor is never set, the
  layer stays display:none and the native cursor is untouched. The class is
  also what hides the native cursor (app/styles/motion.css), so the two can
  never both be missing.

  Cost: one rAF that stops when the ring has caught up and restarts on the
  next move; transforms only (translate3d); passive, delegated listeners.
  The layer uses mix-blend-mode: difference, so the light dot stays visible
  over the light primary buttons.
*/

const TEXT_FIELD =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="color"]):not([type="file"]):not([type="image"]), textarea, [contenteditable=""], [contenteditable="true"]';
const CLICKABLE =
  'a[href], button, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="menuitemradio"], [role="option"], [data-cursor], summary, label, select, input';
const DRAG = '[data-cursor="drag"], [draggable="true"]';
const DISABLED = ':disabled, [aria-disabled="true"]';

export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const html = document.documentElement;
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
    // Windows High Contrast / forced colours repaints backgrounds with system
    // colours: our dot and ring could vanish while the native cursor is hidden,
    // leaving no cursor at all. Keep the native one there.
    const forced = window.matchMedia(FORCED_COLORS_QUERY);

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let visible = false;
    let on = false;

    const paint = () => {
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    };
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      // Caught up: stop until the next move (no rAF while the mouse rests).
      if (Math.abs(x - rx) < 0.1 && Math.abs(y - ry) < 0.1) {
        rx = x;
        ry = y;
        paint();
        raf = 0;
        return;
      }
      paint();
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        // A touch or a pen took over: get out of the way until the mouse is back.
        if (visible) {
          visible = false;
          el.classList.add("is-hidden");
        }
        return;
      }
      // The boundary event of an iframe (see onOver): stay hidden.
      if ((e.target as Element | null)?.tagName === "IFRAME") return;
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        el.classList.remove("is-hidden");
      }
      wake();
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || typeof t.closest !== "function") return;
      // An iframe is another document: our listeners go quiet inside it and
      // its own native cursor shows (the has-cursor rule cannot reach it), so
      // a ring left frozen at its edge would be a second cursor. Step aside
      // until the pointer moves in this document again (onMove re-shows it).
      if (t.tagName === "IFRAME") {
        visible = false;
        el.classList.add("is-hidden");
        return;
      }
      const field = t.closest(TEXT_FIELD);
      const drag = !field && t.closest(DRAG);
      const hit = !field && !drag && t.closest(CLICKABLE);
      el.classList.toggle("is-field", !!field);
      el.classList.toggle("is-drag", !!drag);
      el.classList.toggle("is-hover", !!hit);
      el.classList.toggle("is-disabled", !!(hit && hit.matches(DISABLED)));
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") el.classList.add("is-down");
    };
    const onUp = () => el.classList.remove("is-down");
    const onLeave = () => {
      visible = false;
      el.classList.add("is-hidden");
    };

    const enable = () => {
      if (on) return;
      on = true;
      html.classList.add("has-cursor");
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("blur", onLeave);
      html.addEventListener("pointerleave", onLeave);
    };
    const disable = () => {
      if (!on) return;
      on = false;
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      el.classList.add("is-hidden");
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
      html.removeEventListener("pointerleave", onLeave);
    };
    const sync = () => (fine.matches && !reduce.matches && !forced.matches ? enable() : disable());

    sync();
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    forced.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
      forced.removeEventListener("change", sync);
      disable();
    };
  }, []);

  return (
    <div ref={root} className="cur is-hidden" aria-hidden="true">
      <div ref={ring} className="cur-follow">
        <div className="cur-ring" />
        <div className="cur-grid">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <div ref={dot} className="cur-pin">
        <div className="cur-dot" />
      </div>
    </div>
  );
}
