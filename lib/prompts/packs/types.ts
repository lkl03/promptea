// lib/prompts/packs/types.ts — v2.1.0. One prompt template of a pack.

import type { Lang } from "@/lib/domain";

export type PackTemplate = {
  /** Stable id: `<pack>-<slug of the English title>`. Used by the promptea-mcp package. */
  id: string;
  title: Record<Lang, string>;
  /** The model the template is tuned for (a TargetAI id). */
  target: string;
  /** The analyzer purpose it opens with. */
  purpose: string;
  prompt: Record<Lang, string>;
};
