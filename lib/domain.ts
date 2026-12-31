// lib/domain.ts
//
// Single authoritative domain model for Promptea.
//
// Every union that used to drift across pages, components, templates, API
// routes, and the engine (languages, targets, purposes, task types, formats)
// is defined ONCE here as a readonly array + derived type. UI options, Zod
// schemas, and registries derive from these arrays so they cannot fall out
// of sync. `lib/__tests__/domain.sync.test.ts` fails when a consumer drifts.

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------

/**
 * The ONE list of interface languages (v1.8.2 added Brazilian Portuguese,
 * v1.8.7 Simplified Chinese). Routes (`/es`, `/en`, `/pt`, `/zh`), the proxy,
 * the dictionaries, the sitemap, hreflang, llms.txt, validators and the engine
 * all derive from it: lib/seo/site.ts re-exports it as LOCALES and nothing else
 * may spell the list out (`lib/__tests__/i18n.locales.test.ts` enforces it).
 */
export const LANGS = ["es", "en", "pt", "zh"] as const;
export type Lang = (typeof LANGS)[number];

export function isLang(v: unknown): v is Lang {
  return LANGS.includes(v as Lang);
}

/** Where a visitor lands when nothing matches their language (also hreflang x-default). */
export const DEFAULT_LANG: Lang = "en";

/** A route segment that may not be a locale → a locale (the default when it is not). */
export function toLang(v: unknown): Lang {
  return isLang(v) ? v : DEFAULT_LANG;
}

/**
 * BCP 47 tag for `<html lang>`, JSON-LD `inLanguage` and `Intl` formatters.
 * v1.8.7: Chinese is Simplified Chinese for mainland readers, `zh-CN`.
 */
export const LANG_TAG: Record<Lang, string> = { es: "es", en: "en", pt: "pt-BR", zh: "zh-CN" };

/** Locale passed to `Intl.*` / `toLocaleString` for dates, numbers and currency. */
export const INTL_LOCALE: Record<Lang, string> = { es: "es-AR", en: "en-US", pt: "pt-BR", zh: "zh-CN" };

/** Short label of each language in the language switcher (the language's own name for its script). */
export const LANG_LABEL: Record<Lang, string> = { es: "ES", en: "EN", pt: "PT", zh: "中文" };

/**
 * v1.8.7 — the language TEXT INSIDE GENERATED IMAGES is written in (Open Graph
 * cards, the share card). next/og ships no CJK font, so Han characters would
 * render as empty boxes: a Chinese page gets its image text in the default
 * language. The other languages are written in Latin script and keep theirs.
 */
export const IMAGE_TEXT_LANG: Record<Lang, Lang> = { es: "es", en: "en", pt: "pt", zh: DEFAULT_LANG };

export function imageLang(lang: Lang): Lang {
  return IMAGE_TEXT_LANG[lang];
}

/** Full name of each language, in that language (aria-labels, selects). */
export const LANG_NAME: Record<Lang, string> = { es: "Español", en: "English", pt: "Português", zh: "简体中文" };

/**
 * v1.8.7: punctuation that code puts between two pieces of copy ("Clarity. Measures…",
 * "Source: …"). Chinese writes it full width and with no space after ("清晰度。衡量…"), and
 * puts no space between words either (`gap`: before an inline link that ends a sentence).
 */
export const PUNCT: Record<Lang, { colon: string; stop: string; gap: string }> = {
  es: { colon: ": ", stop: ". ", gap: " " },
  en: { colon: ": ", stop: ". ", gap: " " },
  pt: { colon: ": ", stop: ". ", gap: " " },
  zh: { colon: "：", stop: "。", gap: "" },
};

/**
 * Pick the text for `lang` from an inline `{ es, en, pt }` literal. For copy
 * that lives next to the markup instead of in the dictionaries; TypeScript
 * rejects a literal that misses a language.
 */
export function pick<T>(lang: Lang, by: Record<Lang, T>): T {
  return by[lang];
}

/**
 * Languages the editorial content is WRITTEN in: AI Daily articles, the weekly
 * summary and the newsletter are published by an external routine in Spanish
 * and English only (lib/blog/types.ts is that contract). The interface can be in
 * more languages than the content.
 */
export const CONTENT_LANGS = ["es", "en"] as const;
export type ContentLang = (typeof CONTENT_LANGS)[number];

export function isContentLang(v: unknown): v is ContentLang {
  return CONTENT_LANGS.includes(v as ContentLang);
}

/**
 * The content language shown under an interface language. Portuguese readers
 * get the English edition: it is the site's default language (x-default) and
 * the one the sources of AI Daily are written in. The page says so and offers
 * the Spanish edition next to it.
 */
export const CONTENT_LANG_FOR: Record<Lang, ContentLang> = { es: "es", en: "en", pt: "en", zh: "en" };

export function contentLangFor(lang: Lang): ContentLang {
  return CONTENT_LANG_FOR[lang];
}

/** True when the interface language has no edition of its own (today: pt and zh). */
export function contentIsFallback(lang: Lang): boolean {
  return CONTENT_LANG_FOR[lang] !== lang;
}

/**
 * v1.8.8 — languages an AI Daily story can be WRITTEN in. Every story has es and
 * en (the routine contract); since v1.8.8 the routines also write Simplified
 * Chinese, as an optional third locale (`locales.zh`). Stories published before
 * that have no zh text and keep showing in English under /zh. The weekly
 * summary and the newsletter stay es/en (CONTENT_LANGS).
 */
export const ARTICLE_LANGS = ["es", "en", "zh"] as const;
export type ArticleLang = (typeof ARTICLE_LANGS)[number];

export function isArticleLang(v: unknown): v is ArticleLang {
  return ARTICLE_LANGS.includes(v as ArticleLang);
}

/**
 * The language AI Daily is read in under an interface language: zh prefers the
 * story's own Chinese text (falling back to English story by story, see
 * lib/blog/server.ts); pt reads the English edition, es and en their own.
 */
export function blogLangFor(lang: Lang): ArticleLang {
  return lang === "zh" ? "zh" : contentLangFor(lang);
}

// ---------------------------------------------------------------------------
// Target AI families (providers as the user picks them in the UI)
// ---------------------------------------------------------------------------

// v1.8.6: Qwen, GLM, MiniMax and Doubao join Kimi and DeepSeek. New targets go at
// the end so stored telemetry and existing links keep their meaning.
export const TARGETS = ["gpt", "claude", "gemini", "grok", "kimi", "deepseek", "perplexity", "qwen", "glm", "minimax", "doubao"] as const;
export type TargetAI = (typeof TARGETS)[number];

export function isTarget(v: unknown): v is TargetAI {
  return TARGETS.includes(v as TargetAI);
}

// ---------------------------------------------------------------------------
// Prompt purposes (what the user says the prompt is for)
// ---------------------------------------------------------------------------

export const PURPOSES = [
  "text",
  "study",
  "code",
  "data",
  "image",
  "marketing",
  "translation",
  "summarization",
] as const;
export type PromptPurpose = (typeof PURPOSES)[number];

export function isPurpose(v: unknown): v is PromptPurpose {
  return PURPOSES.includes(v as PromptPurpose);
}

/**
 * Normalize legacy/external aliases (old links, older API clients) to the
 * canonical purpose. Single implementation — was previously duplicated in
 * app/api/analyze/route.ts, lib/engine/index.ts, and app/[lang]/page.tsx.
 */
export function normalizePurpose(p: unknown): PromptPurpose {
  const x = String(p ?? "").toLowerCase().trim();
  if (x === "data_json" || x === "json" || x === "data/json") return "data";
  if (x === "translate") return "translation";
  if (x === "summary" || x === "summarize") return "summarization";
  return isPurpose(x) ? x : "text";
}

// ---------------------------------------------------------------------------
// Task types (what the engine detects the prompt actually is)
// ---------------------------------------------------------------------------

export const TASK_TYPES = [
  "text",
  "study",
  "coding",
  "debugging",
  "refactor",
  "research",
  "planning",
  "customer_support",
  "writing",
  "data_extraction",
  "image",
  "marketing",
  "translation",
  "summarization",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export function isTaskType(v: unknown): v is TaskType {
  return TASK_TYPES.includes(v as TaskType);
}

/** Default task type when only the purpose is known. */
export const TASK_FROM_PURPOSE: Record<PromptPurpose, TaskType> = {
  text: "text",
  study: "study",
  code: "coding",
  data: "data_extraction",
  image: "image",
  marketing: "marketing",
  translation: "translation",
  summarization: "summarization",
};

// ---------------------------------------------------------------------------
// Output format of the optimized prompt
// ---------------------------------------------------------------------------

export const FORMAT_CHOICES = ["checklist", "json"] as const;
export type FormatChoice = (typeof FORMAT_CHOICES)[number];

// ---------------------------------------------------------------------------
// Adaptive refinement domain
// ---------------------------------------------------------------------------

export const COMPLEXITIES = ["simple", "moderate", "complex"] as const;
export type Complexity = (typeof COMPLEXITIES)[number];

/**
 * Refinement strategies the router can select. The strategy decides how much
 * structure the rewritten prompt receives — a short WhatsApp message must not
 * get the same scaffolding as a repository migration plan.
 */
export const REFINEMENT_STRATEGIES = [
  "message_polish", // short wording/message improvement — minimal structure
  "long_form_writing",
  "summarization",
  "translation",
  "study_tutoring",
  "coding_implementation",
  "debugging_review",
  "agent_workflow", // repository/agent task instructions (paths, commands, delivery)
  "data_schema", // extraction & strict JSON/schema output
  "analysis_research",
  "marketing_copy",
  "image_generation",
  "brainstorming",
  "planning_execution",
  "general",
] as const;
export type RefinementStrategy = (typeof REFINEMENT_STRATEGIES)[number];

export type EnginePath = "adaptive" | "deterministic";

/** Why the adaptive path fell back to the deterministic result. */
export const FALLBACK_REASONS = [
  "disabled",
  "missing_api_key",
  "invalid_api_key",
  "timeout",
  "rate_limited",
  "provider_error",
  "invalid_json",
  "schema_mismatch",
  "empty_response",
  "unsafe_response",
  "protected_literal_loss",
  "quality_gate_failed",
  "superseded",
  "already_optimized", // input is already a strong/Promptea-shaped prompt — minimal edits, no LLM call
  "budget_exhausted", // v1.8.9: the Claude spend guard refused the call (month/day cap or store down)
] as const;
export type FallbackReason = (typeof FALLBACK_REASONS)[number];

// ---------------------------------------------------------------------------
// Application modes (v1.3.0 two-mode product)
// ---------------------------------------------------------------------------

/** The route-addressable product experiences (v1.8.9: + "flow", the prompt flow). */
export const APP_MODES = ["improve", "best-ai", "flow"] as const;
export type AppMode = (typeof APP_MODES)[number];

export function isAppMode(v: unknown): v is AppMode {
  return APP_MODES.includes(v as AppMode);
}

// ---------------------------------------------------------------------------
// Matcher domain (Find the Best AI)
// ---------------------------------------------------------------------------

/**
 * Task categories the matcher scores against. Each model in the registry
 * carries a 0-3 fit score per category; the rubric weights detected prompt
 * signals into these categories.
 */
export const MATCH_CATEGORIES = [
  "chat",
  "coding",
  "codingAgent",
  "research",
  "longContext",
  "multimodal",
  "dataExtraction",
  "creativeWriting",
  "marketing",
  "translation",
  "summarization",
  "tutoring",
  "imagePrompts",
  "complexReasoning",
  "fastLightweight",
] as const;
export type MatchCategory = (typeof MATCH_CATEGORIES)[number];

/**
 * Interaction profiles: HOW the user should work with the AI, beyond which
 * model family. "codingAgent" (e.g. Claude Code) is an environment with
 * different prompt requirements than plain chat — never treated as a model.
 */
export const INTERACTION_PROFILES = [
  "chat",
  "codingAgent",
  "researchAssistant",
  "multimodalAssistant",
  "codeSpecialist",
] as const;
export type InteractionProfile = (typeof INTERACTION_PROFILES)[number];

export const MATCH_CONFIDENCES = ["high", "medium", "low"] as const;
export type MatchConfidence = (typeof MATCH_CONFIDENCES)[number];

/**
 * v1.6.0 prompting profiles: how a model's CURRENT official prompting guidance
 * shapes the optimized prompt. Several models share one profile when their
 * guidance does not materially differ; a new profile is added only when a
 * provider documents a real behavioral difference. Specs live in
 * lib/engine/modelProfiles.ts; every selectable registry entry names one.
 */
export const PROMPT_PROFILES = [
  "opus-adaptive", // Claude Opus 5.6 — thinking always on, effort-driven, outcome specs
  "fable-autonomous", // Claude Fable 5.1 — intent + boundaries, long autonomous runs
  "claude-literal", // Claude Sonnet 5 — literal instruction following, XML structure
  "claude-compact", // Claude Haiku 4.5 — short, explicit, exact format
  "gpt-autonomous", // GPT-6.3 Astra / GPT-6 Astra — judgment + permissions, bias to action
  "gpt-guided", // GPT-6.x Sol / Luna — tighter, explicit prompts
  "gemini-context-first", // Gemini — context first, question last, terse by default
  "grok-general", // Grok 4.x — stable content first, tone, live search for recency
  "grok-code", // Grok Build (retired by xAI 2026-11-19): no selectable model uses it today
  "deepseek-reasoner", // DeepSeek — acceptance criteria, JSON-mode requirements
  "kimi-general", // Kimi — source vs instruction separation, JSON objects
  "kimi-code", // Kimi Code — agent-loop coding
  "perplexity-search", // Perplexity Agent API — the prompt seeds the search
  "qwen-general", // Qwen (Alibaba Cloud Model Studio) — framework sections, ### delimiters, examples
  "glm-reasoner", // GLM (Z.ai / Zhipu) — always reasons; key constraints early, duty-only roles
  "minimax-agent", // MiniMax M4 — agentic coding; sampling fixed, no documented JSON mode
  "doubao-seed", // Doubao Seed (Volcengine Ark) — goal + scenario, no step-by-step over-constraint
] as const;
export type PromptProfileId = (typeof PROMPT_PROFILES)[number];

// ---------------------------------------------------------------------------
// Voice transcription
// ---------------------------------------------------------------------------

/** Typed server-side transcription failure reasons (bilingual UI maps them). */
export const TRANSCRIBE_ERROR_REASONS = [
  "unsupported_media",
  "file_too_large",
  "empty_audio",
  "no_speech",
  "recording_too_long",
  "missing_api_key",
  "invalid_api_key",
  "timeout",
  "rate_limited",
  "provider_error",
  "invalid_response",
  "network",
] as const;
export type TranscribeErrorReason = (typeof TRANSCRIBE_ERROR_REASONS)[number];

// ---------------------------------------------------------------------------
// General app feedback (stored in Firestore, never contains prompt content)
// ---------------------------------------------------------------------------

export const APP_FEEDBACK_CATEGORIES = [
  "bug",
  "suggestion",
  "design",
  "result_quality",
  "other",
] as const;
export type AppFeedbackCategory = (typeof APP_FEEDBACK_CATEGORIES)[number];

export function isAppFeedbackCategory(v: unknown): v is AppFeedbackCategory {
  return APP_FEEDBACK_CATEGORIES.includes(v as AppFeedbackCategory);
}

// ---------------------------------------------------------------------------
// AI Daily editorial blog (v1.4.0)
//
// Every union the blog needs lives here so the Zod schemas in lib/blog/types.ts,
// the Firestore reader, and the UI cannot drift. Same rule as the rest of this
// file: readonly array + derived type + guard.
// ---------------------------------------------------------------------------

/**
 * Publication lifecycle. Only `published` and `corrected` are publicly visible;
 * `draft` and `archived` are hidden from the feed, article routes, sitemap and
 * the RSS feed.
 */
export const BLOG_STATUSES = ["draft", "published", "corrected", "archived"] as const;
export type BlogStatus = (typeof BLOG_STATUSES)[number];

export function isBlogStatus(v: unknown): v is BlogStatus {
  return BLOG_STATUSES.includes(v as BlogStatus);
}

/** Statuses that render publicly. Used by every public query and by the sitemap. */
export const PUBLIC_BLOG_STATUSES = ["published", "corrected"] as const;
export type PublicBlogStatus = (typeof PUBLIC_BLOG_STATUSES)[number];

export function isPubliclyVisible(status: unknown): status is PublicBlogStatus {
  return PUBLIC_BLOG_STATUSES.includes(status as PublicBlogStatus);
}

/**
 * Which edition a post belongs to (v1.4.1).
 *
 * `daily` is a same-day news story and is the only edition the freshness guard
 * applies to. The two weekly editions are published ON their date but describe
 * a range or a forward view, so "event date" for them simply means the day the
 * edition ran — they are not claiming a past event happened today.
 *
 * `extra` is the manual slot: one story a person publishes by hand on a day whose
 * routine slots are already taken. No routine uses it, so lib/ops/routineHealth.ts
 * does not watch it. Like every edition, it holds one story per date.
 */
export const BLOG_EDITIONS = ["daily", "daily-morning", "weekly-recap", "week-ahead", "tech-daily", "extra"] as const;
export type BlogEdition = (typeof BLOG_EDITIONS)[number];

export function isBlogEdition(v: unknown): v is BlogEdition {
  return BLOG_EDITIONS.includes(v as BlogEdition);
}

/** Document-id and idempotency-key prefix per edition, so two editions can coexist on one date. */
export const EDITION_KEY_PREFIX: Record<BlogEdition, string> = {
  daily: "ai-daily",
  "daily-morning": "ai-morning",
  "weekly-recap": "ai-weekly",
  "week-ahead": "ai-ahead",
  // v1.8.3 — the Tech edition. Its own prefix, so the tech story of a day lives
  // in its own document next to that day's AI story (ai-tech_2026-11-12 beside
  // ai-daily_2026-11-12) and neither can overwrite the other.
  "tech-daily": "ai-tech",
  extra: "ai-extra",
};

/**
 * Editions that are ONE same-day story (v1.8.3: the single list every rule
 * reads, instead of `edition === "daily" || edition === "daily-morning"` spelled
 * out in the schema, the freshness guard and the newsletter). A story edition
 * covers one event, declares no coverage window, must be dated today, and is the
 * only kind a human may backdate. Everything else is a weekly edition.
 */
export const STORY_EDITIONS = ["daily", "daily-morning", "tech-daily", "extra"] as const satisfies readonly BlogEdition[];
export type StoryEdition = (typeof STORY_EDITIONS)[number];

export function isStoryEdition(v: unknown): v is StoryEdition {
  return (STORY_EDITIONS as readonly unknown[]).includes(v);
}

/** Editions that summarise or preview a week and carry the range they cover. */
export const WEEKLY_EDITIONS = ["weekly-recap", "week-ahead"] as const satisfies readonly BlogEdition[];
export type WeeklyEdition = (typeof WEEKLY_EDITIONS)[number];

export function isWeeklyEdition(v: unknown): v is WeeklyEdition {
  return (WEEKLY_EDITIONS as readonly unknown[]).includes(v);
}

/**
 * The two reader-facing sections of AI Daily (v1.8.3), each with its own index
 * URL: `ai` at /{lang}/blog (the AI news desk: both daily slots, the manual
 * extra and the two weekly editions) and `tech` at /{lang}/blog/tech (one tech story a day, always
 * tied to AI or software development). Every edition belongs to exactly one.
 */
export const BLOG_SECTIONS = ["ai", "tech"] as const;
export type BlogSection = (typeof BLOG_SECTIONS)[number];

export function isBlogSection(v: unknown): v is BlogSection {
  return BLOG_SECTIONS.includes(v as BlogSection);
}

export const SECTION_OF_EDITION: Record<BlogEdition, BlogSection> = {
  daily: "ai",
  "daily-morning": "ai",
  "weekly-recap": "ai",
  "week-ahead": "ai",
  "tech-daily": "tech",
  extra: "ai",
};

/**
 * Section of an edition. Total on purpose: a document written by a newer
 * deployment (an edition this build has never heard of) reads as `ai`, the
 * section that existed first, instead of throwing or vanishing.
 */
export function sectionOfEdition(edition: unknown): BlogSection {
  return isBlogEdition(edition) ? SECTION_OF_EDITION[edition] : "ai";
}

export function editionsOfSection(section: BlogSection): BlogEdition[] {
  return BLOG_EDITIONS.filter((e) => SECTION_OF_EDITION[e] === section);
}

/**
 * Path segments under /{lang}/blog/ that are pages of their own, so an article
 * can never be published with one of them as its slug (it would be unreachable:
 * the static route wins).
 */
export const RESERVED_BLOG_SLUGS = ["tech", "weekly", "feed"] as const;

/**
 * v2.1.5 — from this hour (editorial timezone) an event belongs to the NEXT
 * day's morning edition: the evening edition runs at 20:00, so what happens
 * after it had no edition to go to. On Mondays the window is all of Sunday
 * (v2.1.8), whose evening edition looks at the week ahead; see morningEditionDay.
 */
export const MORNING_WINDOW_START_HOUR = 20;

/** How far back a manually backdated post may reach, in days. */
export const MAX_BACKDATE_DAYS = 14;

/** Editorial category of the day's story. */
export const BLOG_CATEGORIES = [
  "model-release",
  "product",
  "research",
  "policy",
  "funding",
  "infrastructure",
  "security",
  "developer-tools",
  "open-source",
  "agents",
  "benchmarks",
  "business",
  "energy",
  "digest",
  "other",
  // v1.8.3 — added with the Tech edition (usable by any edition). Appended at
  // the end, so the position of every existing category is untouched.
  "cloud", // cloud and hosting platforms: Vercel, Cloudflare, Supabase, Netlify, AWS, GCP, Azure…
  "web-platform", // browsers, web standards, frameworks and runtimes: Next.js, React, Node…
  "hardware", // chips, accelerators, devices
] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export function isBlogCategory(v: unknown): v is BlogCategory {
  return BLOG_CATEGORIES.includes(v as BlogCategory);
}

/**
 * Editorial priority, per the routine's scoring rubric.
 * P0 breaking/industry-shaping, P1 major, P2 useful.
 */
export const BLOG_IMPORTANCE = ["P0", "P1", "P2"] as const;
export type BlogImportance = (typeof BLOG_IMPORTANCE)[number];

export function isBlogImportance(v: unknown): v is BlogImportance {
  return BLOG_IMPORTANCE.includes(v as BlogImportance);
}

/**
 * Source classification. `primary` on the source object is the authoritative
 * "is this a first-party source" flag; sourceType records what kind it is so
 * the article can visually distinguish an official model card from reporting.
 */
export const BLOG_SOURCE_TYPES = [
  "announcement",
  "documentation",
  "model-card",
  "research-paper",
  "changelog",
  "repository",
  "regulatory",
  "reporting",
  "other",
] as const;
export type BlogSourceType = (typeof BLOG_SOURCE_TYPES)[number];

export function isBlogSourceType(v: unknown): v is BlogSourceType {
  return BLOG_SOURCE_TYPES.includes(v as BlogSourceType);
}

/**
 * Block kinds allowed in an article body. The renderer supports exactly these
 * and nothing else — there is no HTML passthrough anywhere in the pipeline.
 */
export const BLOG_BLOCK_TYPES = ["paragraph", "heading", "list", "quote"] as const;
export type BlogBlockType = (typeof BLOG_BLOCK_TYPES)[number];

export function isBlogBlockType(v: unknown): v is BlogBlockType {
  return BLOG_BLOCK_TYPES.includes(v as BlogBlockType);
}

/** Terminal outcome of one routine run, recorded in `blog_runs`. */
export const BLOG_RUN_STATUSES = [
  "PUBLISHED",
  "ALREADY_PUBLISHED",
  "NO_ELIGIBLE_STORY",
  "RESEARCH_FAILED",
  "VERIFICATION_FAILED",
  "PUBLICATION_FAILED",
] as const;
export type BlogRunStatus = (typeof BLOG_RUN_STATUSES)[number];

export function isBlogRunStatus(v: unknown): v is BlogRunStatus {
  return BLOG_RUN_STATUSES.includes(v as BlogRunStatus);
}

/** Editorial author shown publicly. Never a fabricated human byline. */
export const BLOG_AUTHOR = "Promptea Editorial" as const;

/** The editorial timezone that defines "today" for the freshness guard. */
export const EDITORIAL_TIMEZONE = "America/Argentina/Buenos_Aires" as const;
