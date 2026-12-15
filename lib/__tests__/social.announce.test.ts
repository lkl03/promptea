import { describe, expect, it } from "vitest";
import { announceConfig, announceOnX, buildAnnouncement, hashtag, mondayOf, xLength, X_MAX_CHARS, type AnnounceStory } from "@/lib/social/announce";

const CHANNEL = "a".repeat(24);
const story: AnnounceStory = {
  title: "A lab ships a new open model for long documents",
  slug: "lab-ships-open-model",
  section: "ai",
  tags: ["open source", "long context"],
  companies: ["Example Labs"],
  day: "2026-12-15",
};

describe("Blog → X (v2.1.1): off unless explicitly enabled", () => {
  it("is off by default and when any setting is missing", () => {
    expect(announceConfig({})).toEqual({ enabled: false, reason: "flag_off" });
    expect(announceConfig({ BLOG_X_AUTOPOST: "true", BUFFER_API_KEY: "k", BUFFER_X_CHANNEL_ID: CHANNEL })).toEqual({ enabled: false, reason: "flag_off" });
    expect(announceConfig({ BLOG_X_AUTOPOST: "on", BUFFER_X_CHANNEL_ID: CHANNEL })).toEqual({ enabled: false, reason: "no_api_key" });
    expect(announceConfig({ BLOG_X_AUTOPOST: "on", BUFFER_API_KEY: "k" })).toEqual({ enabled: false, reason: "no_channel" });
    expect(announceConfig({ BLOG_X_AUTOPOST: "on", BUFFER_API_KEY: "k", BUFFER_X_CHANNEL_ID: "not-an-id" })).toEqual({ enabled: false, reason: "no_channel" });
  });

  it("queues by default and publishes at once only when asked", () => {
    const env = { BLOG_X_AUTOPOST: "on", BUFFER_API_KEY: "k", BUFFER_X_CHANNEL_ID: CHANNEL };
    expect(announceConfig(env)).toMatchObject({ enabled: true, mode: "addToQueue", channelId: CHANNEL });
    expect(announceConfig({ ...env, BLOG_X_AUTOPOST_MODE: "now" })).toMatchObject({ mode: "shareNow" });
  });
});

describe("the post", () => {
  it("has the English title, a tagged promptea.me link and up to two hashtags", () => {
    const { text, link } = buildAnnouncement(story);
    expect(link).toBe("https://www.promptea.me/en/blog/lab-ships-open-model?utm_source=x&utm_medium=social&utm_campaign=tweets-2026-12-14&utm_content=ai-daily");
    expect(text).toBe(`${story.title}\n\n${link}\n\n#AI #ExampleLabs`);
  });

  it("uses #Tech for the tech section and skips a duplicate hashtag", () => {
    expect(buildAnnouncement({ ...story, section: "tech", companies: [], tags: ["tech", "chips"] }).text.endsWith("#Tech #chips")).toBe(true);
    expect(buildAnnouncement({ ...story, companies: [], tags: ["AI"] }).text.endsWith("\n\n#AI")).toBe(true);
  });

  it("fits X's 280 weighted characters even with the longest title", () => {
    const long = { ...story, title: "word ".repeat(32).trim() };
    expect(long.title.length).toBe(159);
    const a = buildAnnouncement({ ...long, title: `${long.title} ${long.title}` });
    expect(xLength(a.text, a.link)).toBeLessThanOrEqual(X_MAX_CHARS);
    expect(a.text).toContain("…");
    expect(a.text).toContain(a.link);
    const b = buildAnnouncement(long);
    expect(xLength(b.text, b.link)).toBeLessThanOrEqual(X_MAX_CHARS);
  });

  it("helpers", () => {
    expect(mondayOf("2026-12-15")).toBe("2026-12-14");
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
    expect(hashtag("open source")).toBe("#OpenSource");
    expect(hashtag("OpenAI")).toBe("#OpenAI");
    expect(hashtag("2026")).toBeNull();
    expect(hashtag("—")).toBeNull();
  });
});

describe("the Buffer call", () => {
  const config = { enabled: true as const, apiKey: "secret-key", channelId: CHANNEL, mode: "addToQueue" as const };
  const respond = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("sends one createPost with the channel, the mode and the text", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ data: { createPost: { post: { id: "post-1" } } } }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await announceOnX(config, story, { fetchImpl });
    expect(r).toEqual({ ok: true, postId: "post-1" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.buffer.com");
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.query).toContain("createPost");
    expect(sent.variables.input).toEqual({ text: buildAnnouncement(story).text, channelId: CHANNEL, schedulingType: "automatic", mode: "addToQueue" });
  });

  it("reports a short code and never throws or leaks the key", async () => {
    const rejected = await announceOnX(config, story, { fetchImpl: respond({ data: { createPost: { message: "Text is too long" } } }) as unknown as typeof fetch });
    expect(rejected).toEqual({ ok: false, reason: "buffer_rejected" });
    const limited = await announceOnX(config, story, { fetchImpl: respond({ errors: [{ extensions: { code: "RATE_LIMIT_EXCEEDED" } }] }, 429) as unknown as typeof fetch });
    expect(limited).toEqual({ ok: false, reason: "rate_limited" });
    const down = await announceOnX(config, story, { fetchImpl: (async () => { throw new Error("secret-key"); }) as unknown as typeof fetch });
    expect(down).toEqual({ ok: false, reason: "upstream_error" });
    expect(JSON.stringify([rejected, limited, down])).not.toContain("secret-key");
    expect(await announceOnX(config, { ...story, day: "nope" }, { fetchImpl: respond({}) as unknown as typeof fetch })).toEqual({ ok: false, reason: "invalid_story" });
  });
});
