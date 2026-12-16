// lib/social/announce.ts
//
// v2.1.1 — Blog → X. When a story is published, queue one English post on
// Promptea's X channel through Buffer (the same account API key the X feed
// card already reads with, lib/social/sources/buffer.ts).
//
// OFF by default. It runs only when ALL of these are set on the server:
//   BLOG_X_AUTOPOST=on        the flag; anything else means off
//   BUFFER_API_KEY            already used by the X feed (secret, server-only)
//   BUFFER_X_CHANNEL_ID       the X channel; never guessed from the account
// Optional: BLOG_X_AUTOPOST_MODE=now publishes at once; the default adds the
// post to the channel's Buffer queue, so it goes out at the next free slot.
//
// It uses no new secret and never sees BLOG_PUBLISH_SECRET: the publish route
// calls it after the story is stored, once the request is already authentic.
//
// Limits (developers.buffer.com/guides/api-limits.html, read 2026-12-15), free
// plan: 150 requests per 15 minutes, 600 per day, 1,000 per channel per 30
// days, shared by every key and MCP connection of the account. One story is
// one request. X counts a link as 23 characters and allows 280 on a free X
// account, so the text is cut to fit.
//
// Not verified against the live API: this code has never created a real post
// (that would publish). The mutation follows Buffer's documented example.
//
// Pure: fetch and the environment are passed in.

import { tweetLink } from "@/lib/analytics/utm";
import { bufferGraphql, isBufferId, type BufferDeps } from "./sources/buffer";

export const X_MAX_CHARS = 280;
/** X counts any link as 23 characters, whatever its length. */
export const X_LINK_CHARS = 23;

export const CREATE_POST_MUTATION =
  "mutation PrompteaAnnounce($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }";

export type AnnounceConfig = { enabled: false; reason: "flag_off" | "no_api_key" | "no_channel" } | { enabled: true; apiKey: string; channelId: string; mode: "addToQueue" | "shareNow" };

/** Reads the flag and the Buffer settings. Fails closed: anything missing means off. */
export function announceConfig(env: Record<string, string | undefined>): AnnounceConfig {
  if ((env.BLOG_X_AUTOPOST ?? "").trim().toLowerCase() !== "on") return { enabled: false, reason: "flag_off" };
  const apiKey = (env.BUFFER_API_KEY ?? "").trim();
  if (!apiKey) return { enabled: false, reason: "no_api_key" };
  const channelId = (env.BUFFER_X_CHANNEL_ID ?? "").trim();
  if (!isBufferId(channelId)) return { enabled: false, reason: "no_channel" };
  const mode = (env.BLOG_X_AUTOPOST_MODE ?? "").trim().toLowerCase() === "now" ? "shareNow" : "addToQueue";
  return { enabled: true, apiKey, channelId, mode };
}

export type AnnounceStory = {
  /** English title. */
  title: string;
  /** English slug. */
  slug: string;
  /** "ai" or "tech" (lib/domain sectionOfEdition). */
  section: "ai" | "tech";
  tags: string[];
  companies: string[];
  /** YYYY-MM-DD, the day the story is published. */
  day: string;
};

/** The Monday (YYYY-MM-DD, UTC) of the week `day` falls in: the UTM campaign. */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`day must be YYYY-MM-DD, got "${day}"`);
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

/** "Open AI" → "#OpenAI"; null when nothing usable is left. */
export function hashtag(raw: string): string | null {
  const words = raw.normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!words.length) return null;
  const tag = words.map((w) => (/^[a-z]/.test(w) && words.length > 1 ? w[0].toUpperCase() + w.slice(1) : w)).join("");
  if (!/[A-Za-z]/.test(tag) || tag.length < 2 || tag.length > 24) return null;
  return `#${tag}`;
}

/** X's weighted length for our text: the link counts 23, everything else by code point. */
export function xLength(text: string, link: string): number {
  return [...text.replace(link, "")].length + (text.includes(link) ? X_LINK_CHARS : 0);
}

/**
 * The post: title, link, up to two hashtags. English only. The title is cut
 * at a word boundary when it does not fit; the link and hashtags are kept.
 */
export function buildAnnouncement(story: AnnounceStory, siteUrl = "https://www.promptea.me"): { text: string; link: string } {
  const link = tweetLink(`${siteUrl.replace(/\/$/, "")}/en/blog/${story.slug}`, "ai-daily", mondayOf(story.day));
  const base = story.section === "tech" ? "#Tech" : "#AI";
  const extra = [...story.companies, ...story.tags].map(hashtag).find((h) => h && h.toLowerCase() !== base.toLowerCase());
  const tags = [base, extra].filter(Boolean).join(" ");
  const fixed = 2 + X_LINK_CHARS + 2 + [...tags].length; // two blank-line breaks
  let title = story.title.replace(/\s+/g, " ").trim();
  const room = X_MAX_CHARS - fixed;
  if ([...title].length > room) {
    const cut = [...title].slice(0, room - 1).join("");
    title = `${cut.replace(/\s+\S*$/, "") || cut}…`;
  }
  return { text: `${title}\n\n${link}\n\n${tags}`, link };
}

export type AnnounceOutcome = { ok: true; postId: string } | { ok: false; reason: string };

/** Creates the Buffer post. Never throws; the reason is a short code, never the key or the text. */
export async function announceOnX(config: Extract<AnnounceConfig, { enabled: true }>, story: AnnounceStory, deps: Omit<BufferDeps, "apiKey"> = {}, siteUrl?: string): Promise<AnnounceOutcome> {
  let text: string;
  try {
    text = buildAnnouncement(story, siteUrl).text;
  } catch {
    return { ok: false, reason: "invalid_story" };
  }
  const r = await bufferGraphql({ ...deps, apiKey: config.apiKey }, CREATE_POST_MUTATION, {
    input: { text, channelId: config.channelId, schedulingType: "automatic", mode: config.mode },
  });
  if (!r.ok) return { ok: false, reason: r.reason };
  const out = (r.data as { createPost?: { post?: { id?: unknown }; message?: unknown } })?.createPost;
  if (typeof out?.post?.id === "string") return { ok: true, postId: out.post.id };
  return { ok: false, reason: typeof out?.message === "string" ? "buffer_rejected" : "invalid_response" };
}
