// lib/prompts/packs/index.ts
//
// v2.1.0 — the prompt packs' templates in one place. The pack pages
// (app/[lang]/prompts/<id>/page.tsx) render them and the promptea-mcp package
// (packages/promptea-mcp) serves them through its list_templates/get_template tools.

import type { Lang } from "@/lib/domain";

import { CODE_TEMPLATES } from "./code";
import { DATA_TEMPLATES } from "./data";
import { IMAGE_TEMPLATES } from "./image";
import { MARKETING_TEMPLATES } from "./marketing";
import { PACK_IDS, PROMPT_PACKS, type PackId, type PromptPack } from "./meta";
import { STUDY_TEMPLATES } from "./study";
import { TEXT_TEMPLATES } from "./text";
import type { PackTemplate } from "./types";

export type { PackId, PackTemplate, PromptPack };
export { PACK_IDS, PROMPT_PACKS };

export const PACK_TEMPLATES: Record<PackId, PackTemplate[]> = {
  study: STUDY_TEMPLATES,
  code: CODE_TEMPLATES,
  marketing: MARKETING_TEMPLATES,
  image: IMAGE_TEMPLATES,
  text: TEXT_TEMPLATES,
  data: DATA_TEMPLATES,
};

/** A pack's templates in one language, shaped as the pack page shows them. */
export function localizePackTemplates(pack: PackId, lang: Lang): Array<{ title: string; target: string; purpose: string; prompt: string }> {
  return PACK_TEMPLATES[pack].map((t) => ({ title: t.title[lang], target: t.target, purpose: t.purpose, prompt: t.prompt[lang] }));
}

/** Every template with the pack it belongs to. */
export function allPackTemplates(): Array<PackTemplate & { pack: PackId }> {
  return PACK_IDS.flatMap((pack) => PACK_TEMPLATES[pack].map((t) => ({ ...t, pack })));
}

export function findPackTemplate(id: string): (PackTemplate & { pack: PackId }) | undefined {
  return allPackTemplates().find((t) => t.id === id);
}
