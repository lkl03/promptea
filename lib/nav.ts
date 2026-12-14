// lib/nav.ts
//
// The navigation's dictionary shape and its list of destinations. They lived in
// components/TopBar.tsx (the floating navbar of the first v2.0.0 draft), which
// was removed before release: the sidebar (components/SideNav.tsx) and the
// footer are the navigation now, and both read from here.

import { linkFunctions, type FunctionTier, type NavKey } from "@/lib/functions";

export type NavDict = {
  main: string; // aria-label of the navigation
  home: string; // aria-label of the logo link
  menu: string;
  closeMenu: string;
  language: string; // aria-label of the language switcher
  tools: string;
  resources: string;
  analyzer: string;
  bestAi: string;
  /** v1.8.9: Prompt flow. */
  flow: string;
  /** v1.9.0: Agent-Ready. */
  agentReady: string;
  /** v2.1.0: the MCP Hub. */
  mcps: string;
  daily: string;
  benchmarks: string;
  prompts: string;
  guides: string;
  models: string;
  glossary: string;
  library: string;
};

/**
 * Every destination of the navigation, in order, with its group (`tier`).
 * Derived from lib/functions.ts; what the tests and the footer rely on.
 */
export const NAV_LINKS: ReadonlyArray<{ key: NavKey; path: string; tier: FunctionTier }> = linkFunctions().map((f) => ({
  key: f.navKey,
  path: f.path,
  tier: f.tier,
}));
