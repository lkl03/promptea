// lib/themes.ts
//
// Central theme registry (v1.3.0). Adding a theme = one entry here + one
// token block in app/styles/tokens.css (v2.0: the stylesheet is split, see
// app/globals.css). Components never hardcode theme names.
//
// v2.0.0 — ONE theme: "pureglass". Dark greyscale glass (not black: a grey
// mesh behind translucent panes), near-white accent, the mascot mint as the
// only colour of the brand. The provider forces it (components/Providers.tsx,
// `forcedTheme`), the root layout renders it on <html> server-side, and every
// stored preference migrates to it before first paint.
//
// The v1.7.0 lineup is RETIRED but kept intact in the code and the CSS
// (app/styles/legacy/*.css), unreachable: nothing can select it any more.
// - "aqua"  → light. Faithful port of pro-all-in-one's Aqua (macOS Liquid
//             Glass): layered radial background, saturate+blur glass
//             surfaces, Apple accent palette, SF-stack typography.
// - "metro" → dark. Faithful port of pro-all-in-one's Square (Windows 8
//             "Metro"): flat #1A1A1A tiles, azure #0078D7, Segoe UI light
//             type ramp, zero radii, zero shadows.
// - "glass" → (v1.7.0) Promptea's own glass material: translucent surfaces
//             over a mint wash, luminous edges, a soft specular highlight and
//             real depth, with the mascot green as accent. Follows the system
//             preference between a light and a dark material.
// Re-enabling one later = drop `forcedTheme`, restore a picker (ThemeToggle
// must learn about "pureglass" first: its swatch map has no entry for it) and
// stop the migration from rewriting stored picks.
//
// "classic" ("Old version", v1.3.0–v1.6.x) was retired in v1.7.0.

import type { Lang } from "@/lib/domain";

export const THEMES = ["aqua", "metro", "glass", "pureglass"] as const;
export type ThemeName = (typeof THEMES)[number];

/** The theme every page renders with (v2.0.0). */
export const ACTIVE_THEME = "pureglass" as const satisfies ThemeName;

/** Kept in the code and the CSS, but no longer reachable (v2.0.0). */
export const RETIRED_THEMES = ["aqua", "metro", "glass"] as const satisfies readonly ThemeName[];

/** Themes rendered on a dark base (drives color-scheme + Tailwind's dark variant). */
export const DARK_THEMES: ThemeName[] = ["metro", "pureglass"];

export const THEME_LABELS: Record<ThemeName | "system", Record<Lang, string>> = {
  system: { es: "Sistema", en: "System", pt: "Sistema", zh: "跟随系统" },
  aqua: { es: "Aqua", en: "Aqua", pt: "Aqua", zh: "Aqua" },
  metro: { es: "Metro", en: "Metro", pt: "Metro", zh: "Metro" },
  glass: { es: "Glass", en: "Glass", pt: "Glass", zh: "Glass" },
  pureglass: { es: "Pure Glass", en: "Pure Glass", pt: "Pure Glass", zh: "Pure Glass" },
};

/**
 * Persisted-theme migration (localStorage key "theme"), run before
 * next-themes boots. v2.0.0: every value a visitor can have stored — the
 * v1.2 names (light/paper/dark/night), the retired "classic", the v1.7.0
 * picks (aqua/metro/glass) and "system" — becomes "pureglass". The forced
 * theme already ignores storage; rewriting it keeps the stored value honest
 * (AppFeedbackButton and next-themes' `theme` read it) and drops junk.
 * Mirrored by THEME_MIGRATION_SCRIPT in app/[lang]/layout.tsx (test-enforced).
 */
export const LEGACY_THEME_MAP: Record<string, ThemeName> = {
  light: "pureglass",
  paper: "pureglass",
  dark: "pureglass",
  night: "pureglass",
  classic: "pureglass",
  system: "pureglass",
  aqua: "pureglass",
  metro: "pureglass",
  glass: "pureglass",
};
