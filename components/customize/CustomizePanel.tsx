"use client";

// components/customize/CustomizePanel.tsx
//
// v2.0.0 (fourth pass) — "Customize": the pill next to the language one, and
// the panel it opens. A visitor can turn the animated background off or choose what it is
// (bubbles, ripples, glows), pick the
// typeface of the interface and choose the colour of hover (the full palette
// at random, one fixed colour, or none). What each option does, where it is
// stored and how it reaches the page: lib/prefs.ts and app/styles/customize.css.
//
// Disclosure contract, the same as the language menu: a button with
// aria-expanded / aria-controls; Esc closes and returns focus to it; a press
// outside or focus leaving closes it. The panel's body is rendered only while
// it is open, so the sample text of a typeface nobody chose does not make the
// browser download that typeface on every page.
//
// Every control is a native button with a role (switch, radio inside a
// radiogroup; arrow keys move the choice), so it works with the keyboard and
// reads correctly. A change applies at once: there is nothing to confirm.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { PALETTE } from "@/lib/brand/palette";
import { ACCENT_IDS, DEFAULT_PREFS, FONT_IDS, MOTIF_IDS, PREFS_EVENT, PREFS_KEY, parsePrefs, savePrefs, type AccentId, type FontId, type MotifId, type Prefs } from "@/lib/prefs";

export type CustomizeDict = {
  title: string;
  note: string;
  reset: string;
  background: string;
  /** The on / off switch of the animated background. */
  bubbles: string;
  /** Legend of the choice of background, and its options. */
  motif: string;
  motifs: Record<MotifId, string>;
  font: string;
  accent: string;
  close: string;
  fonts: Record<FontId, string>;
  accents: Record<AccentId, string>;
};

const PANEL_ID = "site-customize";
const HEX: Partial<Record<AccentId, string>> = Object.fromEntries(PALETTE.map((c) => [c.id, c.hex]));

function subscribe(cb: () => void) {
  window.addEventListener(PREFS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREFS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
/** The raw stored string: a stable snapshot (parsing it would make a new object every call). */
function snapshot(): string {
  try {
    return window.localStorage.getItem(PREFS_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Arrow keys inside a radiogroup: move to, and choose, the previous / next option. */
function onRadioKeys<T extends string>(e: React.KeyboardEvent, ids: readonly T[], current: T, pick: (id: T) => void) {
  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  const next = ids[(ids.indexOf(current) + step + ids.length) % ids.length];
  pick(next);
  const group = e.currentTarget as HTMLElement;
  requestAnimationFrame(() => group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
}

export default function CustomizePanel({ label, dict, defaultFont }: { label: string; dict: CustomizeDict; defaultFont: string }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const prefs = useMemo<Prefs>(() => parsePrefs(raw || null), [raw]);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      btnRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const set = (patch: Partial<Prefs>) => savePrefs({ ...prefs, ...patch });
  const isDefault = prefs.bubbles === DEFAULT_PREFS.bubbles && prefs.motif === DEFAULT_PREFS.motif && prefs.font === DEFAULT_PREFS.font && prefs.accent === DEFAULT_PREFS.accent;

  return (
    <div
      ref={rootRef}
      className="site-tool-wrap"
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && !rootRef.current?.contains(next)) setOpen(false);
      }}
    >
      <button ref={btnRef} type="button" className="site-tool" aria-expanded={open} aria-controls={PANEL_ID} aria-label={label} title={label} onClick={() => setOpen((v) => !v)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </svg>
        <span className="site-tool-label" aria-hidden="true">
          {label}
        </span>
      </button>

      <div id={PANEL_ID} className="cz-panel" role="group" aria-label={dict.title} data-open={open || undefined} data-lenis-prevent style={{ "--cz-font-default": defaultFont } as React.CSSProperties}>
        {open ? (
          <>
            <div className="cz-head">
              <h2 className="cz-title">{dict.title}</h2>
              <button type="button" className="cz-reset" disabled={isDefault} onClick={() => savePrefs({ ...DEFAULT_PREFS })}>
                {dict.reset}
              </button>
            </div>
            <p className="cz-note">{dict.note}</p>

            <fieldset className="cz-group">
              <legend className="cz-legend">{dict.background}</legend>
              <button type="button" role="switch" aria-checked={prefs.bubbles} className="cz-switch" onClick={() => set({ bubbles: !prefs.bubbles })}>
                <span>{dict.bubbles}</span>
                <span className="cz-switch-track" aria-hidden="true" />
              </button>
              {/* What moves in the background: bubbles, ripples or glows. Choosing one turns the background on. */}
              <div className="cz-motifs" role="radiogroup" aria-label={dict.motif} data-off={prefs.bubbles ? undefined : ""} onKeyDown={(e) => onRadioKeys(e, MOTIF_IDS, prefs.motif, (motif) => set({ motif, bubbles: true }))}>
                {MOTIF_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={prefs.motif === id}
                    tabIndex={prefs.motif === id ? 0 : -1}
                    data-motif-id={id}
                    className="cz-motif"
                    onClick={() => set({ motif: id, bubbles: true })}
                  >
                    <span className="cz-motif-art" aria-hidden="true" />
                    <span className="cz-motif-name">{dict.motifs[id]}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="cz-group">
              <legend className="cz-legend" id="cz-font-legend">
                {dict.font}
              </legend>
              <div className="cz-fonts" role="radiogroup" aria-labelledby="cz-font-legend" onKeyDown={(e) => onRadioKeys(e, FONT_IDS, prefs.font, (font) => set({ font }))}>
                {FONT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={prefs.font === id}
                    tabIndex={prefs.font === id ? 0 : -1}
                    data-font-id={id}
                    className="cz-font"
                    onClick={() => set({ font: id })}
                  >
                    <span className="cz-font-sample" aria-hidden="true">
                      Aa Promptea
                    </span>
                    <span className="cz-font-name">{dict.fonts[id]}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="cz-group">
              <legend className="cz-legend" id="cz-accent-legend">
                {dict.accent}
              </legend>
              <div className="cz-swatches" role="radiogroup" aria-labelledby="cz-accent-legend" onKeyDown={(e) => onRadioKeys(e, ACCENT_IDS, prefs.accent, (accent) => set({ accent }))}>
                {ACCENT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={prefs.accent === id}
                    aria-label={dict.accents[id]}
                    title={dict.accents[id]}
                    tabIndex={prefs.accent === id ? 0 : -1}
                    data-accent-id={id}
                    className="cz-swatch"
                    style={HEX[id] ? ({ "--cz-c": HEX[id] } as React.CSSProperties) : undefined}
                    onClick={() => set({ accent: id })}
                  />
                ))}
              </div>
              <p className="cz-accent-name" aria-hidden="true">
                {dict.accents[prefs.accent]}
              </p>
            </fieldset>
          </>
        ) : null}
      </div>
    </div>
  );
}
