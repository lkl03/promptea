// app/[lang]/layout.tsx
// v2.0.0: library stylesheets first, ours last. glisse/styles.css (112 KB) is
// NOT imported here: no Glisse component ships yet (the chrome uses the
// plain-CSS glass recipe), so it would be dead, render-blocking CSS on every
// route. When one ships, import its CSS in that client module so it lands in
// that route's chunk; the --lg-* token block in tokens.css is ready for it.
import "lenis/dist/lenis.css";
import "../globals.css";
import { getDictionary, hasLocale } from "./dictionaries";
import { notFound } from "next/navigation";
import localFont from "next/font/local";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";

import Providers from "@/components/Providers";
import AgentsPill from "@/components/agents/AgentsPill";
import SideNav from "@/components/SideNav";
import { getXLinks } from "@/lib/social";
import { getXFeed } from "@/lib/social/server";
import { relativeDate } from "@/lib/social/feed";
import { APP_VERSION } from "@/lib/version";
import { PREFS_BOOT_SCRIPT } from "@/lib/prefs";
import HoverTint from "@/components/motion/HoverTint";
import Footer from "@/components/Footer";
import ToastProvider from "@/components/ToastProvider";
import Backdrop from "@/components/motion/Backdrop";
import Bubbles from "@/components/motion/Bubbles";
import Motif from "@/components/motion/Motif";
import Cursor from "@/components/motion/Cursor";
import SmoothScroll from "@/components/motion/SmoothScroll";
import Reveal from "@/components/motion/Reveal";
import MagneticField from "@/components/motion/MagneticField";
import NewsletterNudges from "@/components/newsletter/NewsletterNudges";
import JsonLd from "@/components/seo/JsonLd";
import { siteGraph } from "@/lib/seo/jsonld";
import { LOCALES, LOCALE_TAG, OG_LOCALE, getSiteUrl } from "@/lib/seo/site";
import { INTL_LOCALE, LANGS, toLang, type Lang } from "@/lib/domain";
import { ACTIVE_THEME } from "@/lib/themes";

/**
 * v1.8.3 — the locales are known at build time. Without this, every page under
 * /[lang] that has no generateStaticParams of its own was rendered on EVERY
 * request (Cache-Control: private, no-store; measured in production: the home
 * took ~1.1 s to first byte against ~0.25 s for a prerendered guide), and its
 * `export const revalidate` did nothing. With the locales enumerated here, pages
 * that read no request data (the home, benchmarks, how it works, about,
 * methodology, privacy, the hubs…) are prerendered and revalidated in the
 * background (ISR); pages that read `searchParams` (AI Daily filters, the
 * analyzer deep link, /share) stay dynamic on their own. An unknown locale
 * still reaches notFound() below.
 */
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID; // e.g. "AW-17937226636"

// v1.2.0: fonts are self-hosted (app/fonts, sourced from Fontsource, OFL).
// No build-time Google Fonts fetch -> reproducible offline builds, no CDN
// dependency, no layout shift from late font swaps.
const titleFont = localFont({
  src: [
    // v2.0.0: 300/400 for the thin wordmark and the lighter Pure Glass titles.
    { path: "../fonts/space-grotesk-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "../fonts/space-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/space-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-title",
  display: "swap",
  // v1.8.3 turned the preload off because only the Glass theme drew this
  // family. v2.0.0: Pure Glass, the only theme, sets every title in it, so it
  // is needed for first paint again (each file is ~13 KB).
  preload: true,
});

const bodyFont = localFont({
  src: [
    { path: "../fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
  preload: true, // v2.0.0: Pure Glass body text — see titleFont.
});

const monoFont = localFont({
  src: [
    { path: "../fonts/jetbrains-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

// v2.0.0 (fourth pass): the typefaces a visitor may pick in the Customize
// panel (lib/prefs.ts, app/styles/customize.css). Self-hosted like the rest
// (Fontsource, OFL) and never preloaded: the @font-face rules ship, the files
// are fetched only when a page actually renders text in them.
const serifFont = localFont({
  src: [
    { path: "../fonts/lora-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/lora-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/lora-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-serif",
  display: "swap",
  preload: false,
});

const legibleFont = localFont({
  src: [
    { path: "../fonts/atkinson-hyperlegible-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/atkinson-hyperlegible-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-legible",
  display: "swap",
  preload: false,
});

/** How many of Promptea's posts on X the sidebar lists. */
const SIDEBAR_POSTS = 5;

const SEO: Record<Lang, { title: string; description: string; keywords: string[] }> = {
  en: {
    title: "Promptea — Prompt analyzer & optimizer for GPT, Claude, Gemini, Grok",
    description:
      "Free prompt analyzer and optimizer for ChatGPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao and Perplexity: score, fix and rewrite prompts. Plus the best AI for each task, Flow, Agent-Ready site audits, AI Daily news and model benchmarks.",
    keywords: [
      "prompt analyzer",
      "prompt optimizer",
      "prompt engineering",
      "ChatGPT prompts",
      "Claude prompts",
      "Gemini prompts",
      "JSON prompts",
      "coding prompts",
      "AI prompt scoring",
    ],
  },
  es: {
    title: "Promptea — Analizá y optimizá prompts para GPT, Claude, Gemini, Grok",
    description:
      "Analizador y optimizador de prompts gratis para ChatGPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao y Perplexity: puntuá, mejorá y reescribí tus prompts. Y además: la mejor IA para cada tarea, Flujo, auditorías Agent-Ready, IA al Día y benchmarks de modelos.",
    keywords: [
      "analizador de prompts",
      "optimizador de prompts",
      "prompts para ChatGPT",
      "prompts para Claude",
      "prompts para Gemini",
      "prompts JSON",
      "prompts de código",
      "prompt engineering",
    ],
  },
  pt: {
    title: "Promptea — Analise e otimize prompts para GPT, Claude, Gemini, Grok",
    description:
      "Analisador e otimizador de prompts gratuito para ChatGPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao e Perplexity: pontue, corrija e reescreva prompts. E ainda: a melhor IA para cada tarefa, Fluxo, auditorias Agent-Ready, AI Daily e benchmarks de modelos.",
    keywords: [
      "analisador de prompts",
      "otimizador de prompts",
      "engenharia de prompt",
      "prompts para ChatGPT",
      "prompts para Claude",
      "prompts para Gemini",
      "prompts JSON",
      "prompts de código",
      "prompt engineering",
    ],
  },
  zh: {
    title: "Promptea — 适用于GPT、Claude、Gemini、Grok的提示词分析器与优化器",
    description:
      "免费的提示词分析器与优化器，支持ChatGPT、Claude、Gemini、Grok、DeepSeek、Kimi、Qwen、GLM、MiniMax、Doubao和Perplexity：为提示词评分、修正并改写。另有：为任务选择最佳AI、流程、Agent-Ready网站审核、AI Daily资讯和模型基准测试。",
    keywords: [
      "提示词分析器",
      "提示词优化器",
      "提示词工程",
      "ChatGPT提示词",
      "Claude提示词",
      "Gemini提示词",
      "JSON提示词",
      "编程提示词",
      "AI提示词评分",
    ],
  },
};

function seoForLang(lang: Lang) {
  return { ...SEO[lang], locale: OG_LOCALE[lang] };
}

// v2.0.0: one dark theme, one browser-chrome colour (the Pure Glass canvas;
// app/manifest.ts uses the same value).
export const viewport: Viewport = {
  themeColor: "#0e0e10",
  colorScheme: "dark",
};

// Persisted-theme migration. Must run BEFORE next-themes' own inline script
// reads localStorage, so it lives at the top of <head>. v2.0.0: whatever is
// stored (the v1.2 light/paper/dark/night, the retired classic, the v1.7.0
// aqua/metro/glass, system, or junk) becomes "pureglass". The forced theme
// ignores storage anyway; this keeps what next-themes and the feedback form
// read truthful. Keep the map in sync with LEGACY_THEME_MAP in lib/themes.ts
// (test-enforced: the test executes this script).
const THEME_MIGRATION_SCRIPT = `(function(){try{var k="theme",v=localStorage.getItem(k);if(!v)return;var m={light:"pureglass",paper:"pureglass",dark:"pureglass",night:"pureglass",classic:"pureglass",system:"pureglass",aqua:"pureglass",metro:"pureglass",glass:"pureglass"};if(v!=="pureglass"){localStorage.setItem(k,m[v]||"pureglass");}}catch(e){}})();`;

// v2.0.0 motion gate. Scroll reveals hide their targets only under
// html.motion-ok, and only this script adds it: without JavaScript (crawlers,
// no-JS visitors) or with reduced motion requested, nothing is ever hidden.
// It runs in <head>, before the body paints, so revealed content does not
// flash visible → hidden → animated. CSS keeps a failsafe that shows any
// target the reveal script did not pick up (app/styles/motion.css).
const MOTION_GATE_SCRIPT = `(function(){try{if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("motion-ok");}catch(e){}})();`;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = toLang(rawLang);

  const siteUrl = getSiteUrl();
  const seo = seoForLang(lang);

  return {
    metadataBase: new URL(siteUrl),
    title: { default: seo.title, template: `%s · Promptea` },
    description: seo.description,
    keywords: seo.keywords,
    // No canonical / hreflang here: every page states its own (lib/seo/metadata.ts).
    // A canonical set at the layout is inherited by any page that does not
    // override `alternates`, which would point it at the home page.
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Promptea",
      title: seo.title,
      description: seo.description,
      locale: seo.locale,
      alternateLocale: LOCALES.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
    // v1.8.0: icons come from the file conventions (app/favicon.ico, app/icon.png,
    // app/apple-icon.png — all derived from the mascot) and app/manifest.ts.
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();

  const lang = toLang(rawLang);
  const dict = await getDictionary(lang);
  // One connected graph (Organization, studio, logo, WebSite, SoftwareApplication) with stable @ids.
  const jsonLd = siteGraph(lang, seoForLang(lang).description);
  // The sidebar's "Promptea on X": the same cached feed as AI Daily's card
  // (lib/social/server.ts: at most one upstream call per window whatever the
  // traffic; never throws, an outage is an empty list and the block is not rendered).
  const feed = await getXFeed();
  const renderedAt = new Date();
  const xPosts = feed.posts.slice(0, SIDEBAR_POSTS).map((p) => ({
    id: p.id,
    url: p.url,
    text: p.text,
    when: relativeDate(p.createdAt, renderedAt.getTime(), INTL_LOCALE[lang], p.dateOnly),
  }));

  return (
    // v2.0.0: the theme is rendered on <html> by the server (class for
    // Tailwind's dark variant, data-theme for the token block), so first paint,
    // no-JS visitors and crawlers' screenshots are already Pure Glass.
    // suppressHydrationWarning: the inline scripts add classes (motion-ok,
    // next-themes) before React hydrates.
    <html lang={LOCALE_TAG[lang]} className={ACTIVE_THEME} data-theme={ACTIVE_THEME} suppressHydrationWarning>
      <head>
        {/* Legacy theme migration — before next-themes boots. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_MIGRATION_SCRIPT }} />
        {/* Scroll-reveal gate — before the body paints. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_GATE_SCRIPT }} />
        {/* The visitor's look (bubbles, typeface, accent) — before the body paints. */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />

        {/* ✅ Google Ads (gtag.js) */}
        {GOOGLE_ADS_ID && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${GOOGLE_ADS_ID}');
                `,
              }}
            />
          </>
        )}

        {/* JSON-LD: site-wide entity graph */}
        <JsonLd data={jsonLd} />
      </head>

      <body
        className={[
          titleFont.variable,
          bodyFont.variable,
          monoFont.variable,
          serifFont.variable,
          legibleFont.variable,
          "min-h-dvh",
        ].join(" ")}
      >
        {/* v2.0.0 motion layer (components/motion): two fixed canvases behind
            everything (the grey mesh Glisse refracts, then the bubbles), the
            custom cursor, Lenis + ScrollTrigger, the global data-reveal
            batches and the data-magnetic hover. All client-only, all inert
            under prefers-reduced-motion (static frames, native cursor and
            scroll, nothing hidden). AnimatedBackground and GlassEnhancer are
            retired with the v1.7 themes (files kept). */}
        <Backdrop />
        <Bubbles />
        {/* The other backgrounds of the Customize panel (ripples, glows): CSS only, hidden by default. */}
        <Motif />
        <Providers>
          <ToastProvider>
            {/* The navigation: the icon sidebar and the top row with the language pill
                (v2.0.0, third pass; the navbar pill of components/TopBar.tsx is retired). */}
            <SideNav
              lang={lang}
              dict={dict.nav}
              xUrl={getXLinks().url}
              follow={dict.footer.follow}
              madeBy={dict.nav.madeBy}
              rights={`© ${renderedAt.getFullYear()} Promptea · v${APP_VERSION}`}
              xTitle={dict.nav.xTitle}
              xPosts={xPosts}
              customize={dict.nav.customize}
              cz={dict.nav.cz}
              defaultFont={titleFont.style.fontFamily}
            />
            {children}
            <Footer lang={lang} dict={dict.footer} nav={dict.nav} appFeedbackDict={dict.appFeedback} />
            {/* The one controller of newsletter prompts (v1.8.1: first-visit card + pill; AI Daily modal; coordinates the dock) */}
            <NewsletterNudges lang={lang} dict={dict.newsletterNudge} formDict={dict.newsletter.bar} />
            {/* Its counterpart for AI agents, right above it: the door to /{lang}/agents. */}
            <AgentsPill lang={lang} dict={{ ask: dict.hub.agentsAsk, go: dict.hub.agentsGo, hide: dict.hub.agentsHide }} />
          </ToastProvider>
        </Providers>
        <SmoothScroll />
        <Reveal />
        <MagneticField />
        {/* The colour of hover: a random colour of the approved palette each time. */}
        <HoverTint />
        <Cursor />
        <Analytics />
      </body>
    </html>
  );
}
