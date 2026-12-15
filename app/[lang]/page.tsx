// app/[lang]/page.tsx
//
// The homepage. v2.0.0 — Promptea is a set of functions now, not one analyzer,
// so the home is the map of them and nothing else, in reading order:
//
//   0. the site header (components/TopBar.tsx; its small logo steps aside here,
//      the big one is this page's <h1>) and, in the same row, the news strip:
//      "Latest AI news", AI Daily headlines from the last 72 hours (hidden
//      when nothing qualifies). v2.0.0, second pass: it used to sit under the
//      prompt bar; now the navbar pill is at the left and the strip fills the
//      row to its right (home.css .home-top);
//   1. the hub (components/home/hub): the logo — the page's only <h1>, with the
//      rest of the heading for screen readers and search engines — and thin
//      lines radiating to one glass bubble per function, read from
//      lib/functions.ts: Analyzer (the largest, right under the logo), Best AI,
//      Flow, Agent-Ready, AI Daily, Benchmarks and Resources, a disclosure that
//      fans out Prompts, Guides, Models, Glossary and Library. Every bubble is a
//      real link with its one-line description in the HTML. On phones the
//      same list hangs from a trunk line under the logo;
//   2. the easy way in (v2.1.1: "Want an easy start?"): a card with the
//      prompt bar (paste a prompt, land in the analyzer with it loaded; also
//      the WebMCP tool `analyze_prompt`) and voice dictation under it.
//      The invitation to How it works is one centred line between the news
//      strip and the hub (fourth pass);
//   3. the weekly newsletter sign-up;
//   4. the footer (the full sitemap).
//
// What left the page in v2.0 (the components stay in the repo): the action
// links (the hub replaces them), the Agent-Ready feature block, "Latest in AI
// Daily", the Benchmarks teaser (each function's own page carries them) and the
// X feed card (it stays on AI Daily). v1.8.1 had already moved the long "what
// Promptea is" text, the FAQ and the video to /{lang}/how-it-works.
//
// Firestore never breaks the home: an outage (or no credentials) hides the
// news strip, nothing else reads it. The page stays statically rendered with a
// short revalidation window and never reads search params; legacy deep links
// (/{lang}?prompt=...) are forwarded to /{lang}/analyzer by proxy.ts.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getDictionary, hasLocale } from "./dictionaries";
import BrandLogo from "@/components/BrandLogo";
import Hub from "@/components/home/hub/Hub";
import NewsMarquee from "@/components/home/NewsMarquee";
import HomePromptBox from "@/components/home/HomePromptBox";
import WebMcpTools from "@/components/home/WebMcpTools";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import JsonLd from "@/components/seo/JsonLd";
import { loadPublishedCards } from "@/lib/blog/cached";
import { selectMarqueeItems, type MarqueeItem } from "@/lib/blog/marquee";
import { homeAboutDoc } from "@/lib/seo/content/sitePages";
import { homeGraph } from "@/lib/seo/pageGraphs";
import { markdownPathOf } from "@/lib/seo/registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { type Lang, toLang, PUNCT, blogLangFor } from "@/lib/domain";

export const revalidate = 300;

/** How many recent stories are read to pick the marquee's last-72-hours headlines from. */
const NEWS_WINDOW = 30;

/**
 * The news strip's headlines. AI Daily is written in es/en; /pt shows the English
 * headlines (and says so); /zh shows each story in Chinese when it has a Chinese
 * version. The same cached rows as the AI Daily index (lib/blog/cached.ts), so a
 * regeneration of the home reads nothing from Firestore; any error hides the strip.
 */
async function loadMarquee(lang: Lang): Promise<MarqueeItem[]> {
  try {
    const articles = (await loadPublishedCards(blogLangFor(lang))).slice(0, NEWS_WINDOW);
    return selectMarqueeItems(articles, new Date());
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = toLang(lang);
  const doc = homeAboutDoc(l);
  // Search-intent title + description, canonical, hreflang (+ x-default), OG/Twitter
  // and the markdown twin: lib/seo/metadata.ts.
  return pageMetadata({
    lang: l,
    path: `/${l}`,
    title: doc.title,
    absoluteTitle: doc.absoluteTitle,
    description: doc.description,
    markdownPath: markdownPathOf(`/${l}`),
    modifiedTime: doc.updated,
  });
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l: Lang = lang;

  const dict = await getDictionary(l);
  const t = dict.hub;
  const doc = homeAboutDoc(l);
  const marquee = await loadMarquee(l);

  return (
    <main className="home-main">
      {/* WebPage node of the home (+ the list of functions it links to), tied to the site-wide graph. */}
      <JsonLd data={homeGraph(doc, l)} />

      {/* 0. The news strip, in the header's row: the navbar pill sits at the left and this fills
          the rest (on phones: strip at the left, the menu pill at the right). Renders nothing
          when no story of the last 72 h qualifies; the navbar then stays centred. */}
      {marquee.length > 0 ? (
        <div className="home-top">
          <NewsMarquee items={marquee} lang={l} dict={{ label: t.marqueeLabel, all: t.marqueeAll, allAria: t.marqueeAllAria }} />
        </div>
      ) : null}

      {/* For a first visit: one centred line under the news strip, over the hub, to "How it works". */}
      <p className="home-how">
        {t.howFirst}{" "}
        <Link href={`/${l}/how-it-works`} className="home-how-link">
          {t.howGo}
          <span aria-hidden="true" className="home-how-arrow">
            →
          </span>
        </Link>
      </p>

      {/* 1. The hub: the logo with a bubble per function around it. */}
      <Hub lang={l} dict={t.dots}>
        {/* The logo stays the visual element; BrandLogo contributes the text "Promptea" and the
            hidden span completes the heading ("Promptea — analyze, score and optimize your AI prompts"). */}
        <h1 className="hub-logo">
          <BrandLogo height={44} smHeight={64} priority />
          {/* No space before the rest in Chinese ("Promptea——…"). */}
          <span className="sr-only">
            {PUNCT[l].gap}
            {doc.h1.replace(/^Promptea\s*/, "")}
          </span>
        </h1>
      </Hub>

      {/* 2. The Analyzer's quick entry: paste a prompt, land in the analyzer with it loaded. */}
      <div className="home-quick" data-reveal data-bubbles-keepout="40">
        <HomePromptBox lang={l} dict={t.promptBox} voice={dict.voice} />
        {/* The same action as a WebMCP tool for in-browser agents (renders nothing). */}
        <WebMcpTools lang={l} />
      </div>

      {/* 3. The weekly newsletter. */}
      <section aria-labelledby="home-newsletter-title" className="home-newsletter surface" data-reveal data-bubbles-keepout="40">
        <div className="home-newsletter-copy">
          <h2 id="home-newsletter-title" className="home-newsletter-title">
            {t.newsletter.title}
          </h2>
          <p className="home-newsletter-body">{t.newsletter.body}</p>
        </div>
        <div className="home-newsletter-form">
          <SubscribeForm lang={l} dict={dict.newsletter.bar} />
        </div>
      </section>
    </main>
  );
}
