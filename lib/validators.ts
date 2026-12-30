import { z } from "zod";
import { MAX_ATTACHMENTS, MAX_ATTACHMENT_SIZE_BYTES } from "@/lib/attachments";
import { PURPOSES, TARGETS, LANGS, FORMAT_CHOICES } from "@/lib/domain";

// Schemas derive from the canonical domain arrays so API validation can
// never drift from the UI or engine unions.
export const PurposeSchema = z.enum(PURPOSES);

export type PromptPurpose = z.infer<typeof PurposeSchema>;

export const AttachmentInputSchema = z.object({
  name: z.string().min(1).max(120),
  mime: z.string().max(120).optional().nullable(),
  text: z.string().min(1).max(30000),
  size: z.number().int().min(0).max(MAX_ATTACHMENT_SIZE_BYTES),
});

/**
 * v2.2.0 — an answer to one of the analyzer's follow-up questions. Bounds match
 * lib/refine/review.ts, which also cleans them before use.
 */
export const ClarificationInputSchema = z.object({
  question: z.string().min(1).max(300),
  answer: z.string().min(1).max(500),
});

export const AnalyzeSchema = z.object({
  prompt: z.string().min(1).max(20000),
  target: z.enum(TARGETS),
  lang: z.enum(LANGS),
  sessionId: z.string().min(10),
  purpose: PurposeSchema,
  attachments: z.array(AttachmentInputSchema).max(MAX_ATTACHMENTS).optional(),
  format: z.enum(FORMAT_CHOICES).optional(),
  modelId: z.string().min(1).max(80).optional().nullable(),
  clarifications: z.array(ClarificationInputSchema).max(3).optional(),
});

/** v2.2.0 — "test both prompts": the original and the improved one, run once each. */
export const PromptTestSchema = z.object({
  original: z.string().min(1).max(6000),
  optimized: z.string().min(1).max(8000),
  lang: z.enum(LANGS).optional(),
  sessionId: z.string().min(10).optional(),
});

/** v1.3.0 — Find the Best AI. */
export const MatchSchema = z.object({
  prompt: z.string().min(1).max(20000),
  lang: z.enum(LANGS).optional(),
  sessionId: z.string().min(10).optional(),
  attachments: z.array(AttachmentInputSchema).max(MAX_ATTACHMENTS).optional(),
});
