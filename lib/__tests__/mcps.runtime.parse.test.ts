// v2.2.0 — the parsers a generated MCP server reads a website with (and that
// Promptea's own URL analysis uses): robots.txt, HTML to text, sitemaps, feeds.

import { describe, expect, it } from "vitest";

import {
  CLOSED_ROBOTS,
  EMPTY_ROBOTS,
  clip,
  htmlToText,
  parseFeed,
  parseRobots,
  parseSitemap,
  queryTokens,
  robotsAllows,
  robotsCrawlDelay,
  scoreText,
  urlWords,
} from "@/lib/mcps/creator/runtime/parse";

describe("robots.txt", () => {
  const robots = parseRobots(`
# comment
User-agent: *
Disallow: /private/
Allow: /private/press/
Disallow: /*.pdf$
Disallow: /search?
Crawl-delay: 3

User-agent: site-mcp
User-agent: OtherBot
Disallow: /only-for-named/

Sitemap: https://example.com/sitemap.xml
`);

  it("the longest matching rule wins, and Allow wins a tie", () => {
    expect(robotsAllows(robots, "anybot", "/")).toBe(true);
    expect(robotsAllows(robots, "anybot", "/private/x")).toBe(false);
    expect(robotsAllows(robots, "anybot", "/private/press/2026")).toBe(true);
    const tie = parseRobots("User-agent: *\nDisallow: /a\nAllow: /a");
    expect(robotsAllows(tie, "x", "/a")).toBe(true);
  });

  it("understands * and $ in a pattern", () => {
    expect(robotsAllows(robots, "anybot", "/files/report.pdf")).toBe(false);
    expect(robotsAllows(robots, "anybot", "/files/report.pdf?x=1")).toBe(true);
    expect(robotsAllows(robots, "anybot", "/search?q=mate")).toBe(false);
    expect(robotsAllows(robots, "anybot", "/search")).toBe(true);
  });

  it("a crawler named by the site follows its own group, not the * group", () => {
    expect(robotsAllows(robots, "site-mcp", "/private/x")).toBe(true);
    expect(robotsAllows(robots, "site-mcp", "/only-for-named/x")).toBe(false);
    expect(robotsAllows(robots, "anybot", "/only-for-named/x")).toBe(true);
    expect(robotsCrawlDelay(robots, "anybot")).toBe(3);
    expect(robotsCrawlDelay(robots, "site-mcp")).toBe(0);
  });

  it("keeps the sitemaps, always allows robots.txt itself, and has an open and a closed default", () => {
    expect(robots.sitemaps).toEqual(["https://example.com/sitemap.xml"]);
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow: /"), "x", "/robots.txt")).toBe(true);
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow: /"), "x", "/anything")).toBe(false);
    expect(robotsAllows(EMPTY_ROBOTS, "x", "/anything")).toBe(true);
    expect(robotsAllows(CLOSED_ROBOTS, "x", "/anything")).toBe(false);
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow:"), "x", "/anything")).toBe(true);
  });
});

describe("htmlToText", () => {
  const page = `<!doctype html><html><head><title>Mate &amp; bombilla</title>
<meta name="description" content="How to prepare mate.">
<script>window.secret = "do not show"</script><style>p{color:red}</style></head>
<body><header><nav><a href="/">Home</a><a href="/shop">Shop</a></nav></header>
<main><h1>How to prepare mate</h1>
<p>Fill two thirds of the gourd with <a href="/yerba">yerba</a>. ${"Good water is never boiling. ".repeat(12)}</p>
<ul><li>Gourd</li><li>Bombilla</li></ul>
<h2>Water</h2><p>Between 70 and 80 degrees.</p></main>
<footer>Copyright 2026</footer></body></html>`;

  it("returns the main region as lines: headings, list items, no chrome, no scripts", () => {
    const t = htmlToText(page, "https://example.com/mate");
    expect(t.title).toBe("Mate & bombilla");
    expect(t.description).toBe("How to prepare mate.");
    expect(t.text).toContain("# How to prepare mate");
    expect(t.text).toContain("## Water");
    expect(t.text).toContain("- Gourd");
    expect(t.text).not.toContain("Shop");
    expect(t.text).not.toContain("Copyright");
    expect(t.text).not.toContain("secret");
    expect(t.text).not.toContain("color:red");
    expect(t.needsJavaScript).toBe(false);
    expect(t.words).toBeGreaterThan(60);
  });

  it("keeps links as absolute addresses only when asked", () => {
    expect(htmlToText(page, "https://example.com/mate").text).not.toContain("](");
    expect(htmlToText(page, "https://example.com/mate", { links: true }).text).toContain("[yerba](https://example.com/yerba)");
  });

  it("tells a page drawn in the browser from a short page", () => {
    const spa = `<html><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`;
    expect(htmlToText(spa, "https://app.example/").needsJavaScript).toBe(true);
    const noscript = `<html><body><noscript>You need to enable JavaScript to run this app.</noscript><div id="app"></div><script src="/a.js"></script></body></html>`;
    expect(htmlToText(noscript, "https://app.example/").needsJavaScript).toBe(true);
    // A short page with a script is still a page.
    const short = `<html><body><p>This domain is for use in documentation examples without needing permission. Avoid use in operations.</p><script src="/s.js"></script></body></html>`;
    const t = htmlToText(short, "https://example.com/");
    expect(t.needsJavaScript).toBe(false);
    expect(t.words).toBeGreaterThan(12);
  });

  it("falls back to the body when there is no main region", () => {
    const t = htmlToText(`<html><body><nav>Menu</nav><div><h2>Hours</h2><p>Open every day from nine to six.</p></div></body></html>`, "https://x.example/");
    expect(t.text).toContain("## Hours");
    expect(t.text).toContain("Open every day");
    expect(t.text).not.toContain("Menu");
  });
});

describe("sitemaps", () => {
  it("reads a urlset with its dates", () => {
    const doc = parseSitemap(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://example.com/</loc><lastmod>2026-12-01</lastmod></url>
<url><loc>https://example.com/a?x=1&amp;y=2</loc></url></urlset>`);
    expect(doc.kind).toBe("urlset");
    expect(doc.entries).toEqual([
      { loc: "https://example.com/", lastmod: "2026-12-01" },
      { loc: "https://example.com/a?x=1&y=2", lastmod: "" },
    ]);
  });

  it("reads an index, the plain-text form, a cap, and refuses anything else", () => {
    const index = parseSitemap(`<sitemapindex><sitemap><loc>https://example.com/s1.xml</loc></sitemap><sitemap><loc>https://example.com/s2.xml</loc></sitemap></sitemapindex>`);
    expect(index.kind).toBe("index");
    expect(index.entries.map((e) => e.loc)).toEqual(["https://example.com/s1.xml", "https://example.com/s2.xml"]);
    expect(parseSitemap("https://example.com/a\nhttps://example.com/b\n").entries).toHaveLength(2);
    const many = `<urlset>${Array.from({ length: 30 }, (_, i) => `<url><loc>https://example.com/${i}</loc></url>`).join("")}</urlset>`;
    expect(parseSitemap(many, 10).entries).toHaveLength(10);
    expect(parseSitemap("<html><body>Not found</body></html>").kind).toBe("none");
    expect(parseSitemap(`<urlset><url><loc>javascript:alert(1)</loc></url></urlset>`).entries).toHaveLength(0);
  });
});

describe("feeds", () => {
  it("reads RSS, with relative links and CDATA", () => {
    const feed = parseFeed(
      `<rss version="2.0"><channel><title>Blog</title><link>https://example.com</link>
<item><title><![CDATA[First & foremost]]></title><link>/posts/1</link><pubDate>Mon, 07 Dec 2026 00:00:00 GMT</pubDate><description><![CDATA[<p>Hello <b>world</b></p>]]></description></item>
<item><title>Second</title><guid>https://example.com/posts/2</guid></item></channel></rss>`,
      "https://example.com/feed.xml",
    );
    expect(feed.kind).toBe("rss");
    expect(feed.title).toBe("Blog");
    expect(feed.items[0]).toEqual({ title: "First & foremost", url: "https://example.com/posts/1", date: "Mon, 07 Dec 2026 00:00:00 GMT", summary: "Hello world" });
    expect(feed.items[1]!.url).toBe("https://example.com/posts/2");
  });

  it("reads Atom, and escaped HTML in a summary comes out as text", () => {
    const feed = parseFeed(
      `<feed xmlns="http://www.w3.org/2005/Atom"><title>Notes</title>
<entry><title>One</title><link rel="alternate" href="https://example.com/1"/><updated>2026-12-30T12:00:00Z</updated><summary type="html">&lt;blockquote cite="x"&gt;Quoted &amp;amp; kept&lt;/blockquote&gt;</summary></entry></feed>`,
      "https://example.com/atom.xml",
    );
    expect(feed.kind).toBe("atom");
    expect(feed.items[0]).toMatchObject({ title: "One", url: "https://example.com/1", date: "2026-12-30T12:00:00Z" });
    expect(feed.items[0]!.summary).toBe("Quoted & kept");
  });

  it("reads JSON Feed, drops links that are not http(s), and refuses other documents", () => {
    const feed = parseFeed(JSON.stringify({ version: "https://jsonfeed.org/version/1.1", title: "J", items: [{ title: "A", url: "https://example.com/a", date_published: "2026-12-01", content_html: "<p>Body</p>" }, { title: "B", url: "javascript:alert(1)" }] }), "https://example.com/feed.json");
    expect(feed.kind).toBe("json");
    expect(feed.items[0]).toEqual({ title: "A", url: "https://example.com/a", date: "2026-12-01", summary: "Body" });
    expect(feed.items[1]!.url).toBe("");
    expect(parseFeed("<html><body>hi</body></html>", "https://example.com/").kind).toBe("none");
    expect(parseFeed('{"openapi":"3.1.0"}', "https://example.com/").kind).toBe("none");
  });
});

describe("clipping and matching", () => {
  it("clips a long text into parts", () => {
    const text = "x".repeat(25);
    expect(clip(text, 0, 10)).toEqual({ text: "x".repeat(10), total: 25, nextOffset: 10 });
    expect(clip(text, 20, 10)).toEqual({ text: "x".repeat(5), total: 25, nextOffset: null });
    expect(clip(text, 999, 10).text).toBe("");
    expect(clip(text, -5, 10).nextOffset).toBe(10);
  });

  it("scores a text by the query's words", () => {
    const tokens = queryTokens("  Precios de   PLANES ");
    expect(tokens).toContain("precios");
    expect(tokens).toContain("planes");
    expect(scoreText(urlWords("https://example.com/es/planes-y-precios"), tokens)).toBeGreaterThan(scoreText(urlWords("https://example.com/es/planes"), tokens));
    expect(scoreText(urlWords("https://example.com/es/contacto"), tokens)).toBe(0);
    expect(queryTokens("   ")).toEqual([]);
  });
});
