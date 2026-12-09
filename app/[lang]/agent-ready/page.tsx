// app/[lang]/agent-ready/page.tsx
//
// v1.9.0 — Agent-Ready: how ready a site is for AI agents. The interactive part
// (canvas, live scan, the two-reader view, the findings board, "connect your
// agent") is AgentReadyStage. Everything below it is server-rendered: how it
// works, what the score measures and the FAQ — which is also the page's FAQPage
// structured data, so it is visible text, word for word.

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import AgentReadyStage from "@/components/agentReady/AgentReadyStage";
import JsonLd from "@/components/seo/JsonLd";
import { CHECK_TIER, CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { CATEGORIES, CHECK_IDS } from "@/lib/agentReady/types";
import { toLang, type Lang } from "@/lib/domain";
import { agentReadyCopy, categoryPoints, weightsText } from "@/lib/seo/content/agentReadyContent";
import { pageMetadata } from "@/lib/seo/metadata";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { CORE_PAGES, markdownPathOf } from "@/lib/seo/registry";
import { hasLocale } from "../dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = toLang(rawLang);
  const entry = CORE_PAGES.find((p) => p.id === "agent-ready")!;
  const path = `/${lang}/agent-ready`;
  return pageMetadata({ lang, path, title: entry.title[lang], description: entry.description[lang], markdownPath: markdownPathOf(path) });
}

const RESTORING_SCRIPT = `(function(){try{var s=new URLSearchParams(location.search).get("s");if(s&&/^[A-Za-z0-9_-]{22}$/.test(s))document.documentElement.setAttribute("data-ar-restoring","")}catch(e){}})();`;

export default async function AgentReadyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const t = agentReadyCopy(l);

  return (
    <main className="px-4 pb-16 pt-8 sm:pt-12">
      <JsonLd data={registryPageGraph(l, `/${l}/agent-ready`, { aboutSoftware: true, faq: t.faq })} />
      <div className="mx-auto w-full max-w-6xl">
        <header className="text-center" data-reveal data-bubbles-keepout>
          {/* v2.0.0 — the tool's name as a quiet eyebrow (a product name: the same in every language). */}
          <p className="ar-eyebrow">
            <span className="ar-eyebrow-dot" aria-hidden="true" />
            Agent-Ready
          </p>
          <h1 className="page-title ar-title mx-auto mt-5 max-w-4xl">{t.title}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">{t.subtitle}</p>
        </header>

        <div className="mt-10 sm:mt-12">
          {/* v1.9.1 — runs before first paint: when the address carries a saved audit (?s=<22 chars>),
              mark <html> so the stage reserves its space and the result replaces the drop zone without
              moving anything on screen (see "data-ar-restoring" in app/styles/sections/agent-ready.css). The stage removes
              the mark once the audit is on screen, or when it is gone. */}
          <script dangerouslySetInnerHTML={{ __html: RESTORING_SCRIPT }} />
          <AgentReadyStage dict={t} lang={l} />
        </div>

        {/* v1.9.1 — the reference text is one click away instead of under the stage: the page opens on
            the tool. Everything stays in the HTML (and in the markdown twin and the FAQ JSON-LD). */}
        <details className="ar-fold mx-auto mt-16 max-w-3xl" data-reveal data-bubbles-keepout>
          <summary>
            <h2 id="ar-how" className="ar-fold-title font-title text-lg sm:text-xl">
              {t.howTitle}
            </h2>
          </summary>
          <div className="ar-fold-body">
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
              {t.how.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
        </details>

        <details className="ar-fold mx-auto mt-3 max-w-3xl" data-reveal data-bubbles-keepout>
          <summary>
            <h2 id="ar-weights" className="ar-fold-title font-title text-lg sm:text-xl">
              {t.weightsTitle}
            </h2>
          </summary>
          <div className="ar-fold-body">
            <p className="text-sm leading-relaxed text-ink-muted">{weightsText(l)}</p>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CATEGORIES.map((category) => (
                <div key={category} className="ar-weight">
                  <dt className="flex items-baseline justify-between gap-2 text-sm font-semibold">
                    <span>{t.categories[category]}</span>
                    <span className="badge badge-neutral tabular-nums">{t.weightsUnit.replace("{n}", String(categoryPoints(category)))}</span>
                  </dt>
                  <dd className="mt-2">
                    <ul className="m-0 list-none space-y-1 p-0 text-sm text-ink-muted">
                      {CHECK_IDS.filter((id) => id.startsWith(`${category}.`)).map((id) => (
                        <li key={id} className="flex justify-between gap-3">
                          <span className="min-w-0">
                            {t.checks[id].title}
                            {/* v1.9.3 — emerging signals are tagged; the rest are core. */}
                            {CHECK_TIER[id] === "emerging" ? <span className="badge badge-neutral ms-1.5 align-middle">{t.score.tiers.short.emerging}</span> : null}
                          </span>
                          <span className="shrink-0 tabular-nums text-ink-faint">{CHECK_WEIGHTS[id]}</span>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </details>

        <details className="ar-fold mx-auto mt-3 max-w-3xl" data-reveal data-bubbles-keepout>
          <summary>
            <h2 id="ar-faq" className="ar-fold-title font-title text-lg sm:text-xl">
              {t.faqTitle}
            </h2>
          </summary>
          <div className="ar-fold-body space-y-4">
            {t.faq.map((item) => (
              <div key={item.q}>
                <h3 className="text-sm font-semibold text-ink">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    </main>
  );
}
