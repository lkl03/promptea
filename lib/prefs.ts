// lib/prefs.ts
//
// v2.0.0 (fourth pass) — what a visitor may change about the look of the site
// (the Customize panel, components/customize/CustomizePanel.tsx):
//
//   bubbles  the animated background, on or off (on by default; the name is
//            from the fourth pass, when bubbles were the only one);
//   motif    what that background is (fifth pass): the floating bubbles, the
//            default; ripples that open and fade; or drifting glows of the
//            palette (components/motion/Motif.tsx);
//   font     the typeface of the whole interface: Promptea's own (Space
//            Grotesk + Inter), the device's, a serif (Lora), a high-legibility
//            face (Atkinson Hyperlegible) or the monospace (JetBrains Mono).
//            All self-hosted; a face is downloaded only once it is chosen;
//   accent   the colour of hover: "palette" (a random colour of the approved
//            palette each time, the default), one fixed palette colour, or
//            "grey" (no colour at all).
//
// Stored in localStorage only (nothing is sent anywhere, no cookie) and applied
// as attributes on <html>, which app/styles/customize.css reads:
//   data-bubbles="off"   data-motif="ripples"   data-font="serif"   data-accent="orange"
// The defaults write no attribute. PREFS_BOOT_SCRIPT applies the stored values
// in <head>, before the first paint, so a customized site never flashes the
// default look. This module is pure apart from the three browser helpers at
// the end; the boot script is generated from the same lists (test-enforced).

import { PALETTE, type PaletteId } from "@/lib/brand/palette";

export const PREFS_KEY = "promptea-prefs";
/** Dispatched on window after the preferences change (same tab). */
export const PREFS_EVENT = "promptea:prefs";

export const FONT_IDS = ["default", "system", "serif", "legible", "mono"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const MOTIF_IDS = ["bubbles", "ripples", "aurora"] as const;
export type MotifId = (typeof MOTIF_IDS)[number];

export const ACCENT_IDS = ["palette", ...PALETTE.map((c) => c.id), "grey"] as const;
export type AccentId = "palette" | PaletteId | "grey";

export type Prefs = { bubbles: boolean; motif: MotifId; font: FontId; accent: AccentId };

export const DEFAULT_PREFS: Prefs = { bubbles: true, motif: "bubbles", font: "default", accent: "palette" };

/** Anything (stored JSON, junk, null) → valid preferences. Unknown values fall back to the default. */
export function parsePrefs(raw: unknown): Prefs {
  let v: unknown = raw;
  if (typeof raw === "string") {
    try {
      v = JSON.parse(raw);
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }
  if (!v || typeof v !== "object") return { ...DEFAULT_PREFS };
  const o = v as Record<string, unknown>;
  return {
    bubbles: o.bubbles !== false,
    motif: (MOTIF_IDS as readonly unknown[]).includes(o.motif) ? (o.motif as MotifId) : DEFAULT_PREFS.motif,
    font: (FONT_IDS as readonly unknown[]).includes(o.font) ? (o.font as FontId) : DEFAULT_PREFS.font,
    accent: (ACCENT_IDS as readonly unknown[]).includes(o.accent) ? (o.accent as AccentId) : DEFAULT_PREFS.accent,
  };
}

/** The <html> attributes of a set of preferences (null = the attribute is absent). */
export function prefsAttributes(p: Prefs): Record<"data-bubbles" | "data-motif" | "data-font" | "data-accent", string | null> {
  return {
    "data-bubbles": p.bubbles ? null : "off",
    "data-motif": p.motif === "bubbles" ? null : p.motif,
    "data-font": p.font === "default" ? null : p.font,
    "data-accent": p.accent === "palette" ? null : p.accent,
  };
}

const alt = (ids: readonly string[], skip: string) => ids.filter((id) => id !== skip).join("|");

/** Runs in <head> before paint: the same mapping as prefsAttributes, without imports. */
export const PREFS_BOOT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"null");if(!p||typeof p!=="object")return;var d=document.documentElement;if(p.bubbles===false)d.setAttribute("data-bubbles","off");if(/^(${alt(MOTIF_IDS, "bubbles")})$/.test(p.motif))d.setAttribute("data-motif",p.motif);if(/^(${alt(FONT_IDS, "default")})$/.test(p.font))d.setAttribute("data-font",p.font);if(/^(${alt(ACCENT_IDS, "palette")})$/.test(p.accent))d.setAttribute("data-accent",p.accent);}catch(e){}})();`;

// ── Browser helpers ─────────────────────────────────────────────────────────

/** The stored preferences (defaults on the server, without storage, or with junk in it). */
export function readPrefs(): Prefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    return parsePrefs(window.localStorage.getItem(PREFS_KEY));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

/** Put the preferences on <html>. */
export function applyPrefs(p: Prefs, root: HTMLElement = document.documentElement): void {
  for (const [name, value] of Object.entries(prefsAttributes(p))) {
    if (value === null) root.removeAttribute(name);
    else root.setAttribute(name, value);
  }
}

/** Store, apply and announce. Storage may be unavailable (private mode): the page still changes. */
export function savePrefs(p: Prefs): void {
  try {
    const isDefault = p.bubbles && p.motif === "bubbles" && p.font === "default" && p.accent === "palette";
    if (isDefault) window.localStorage.removeItem(PREFS_KEY);
    else window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {}
  applyPrefs(p);
  window.dispatchEvent(new Event(PREFS_EVENT));
}
