// app/[lang]/analyzer/page.tsx
//
// v1.7.0 — the prompt analyzer/optimizer, moved here from the homepage (which
// is now a hub). Everything the homepage did is preserved: URL prefill
// (?prompt, ?purpose, ?target, ?model), the matcher → optimizer handoff
// (?handoff=1), attachments, voice, per-model results, Prompt of the Day.
// Legacy homepage deep links (/{lang}?prompt=…) are redirected here with
// their query string intact by proxy.ts.

import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import type { Metadata } from "next";
import { getDictionary, hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";
import PromptBox from "@/components/PromptBox";
import AdSlot from "@/components/AdSlot";
import PromptOfTheDay from "@/components/PromptOfTheDay";
import HowItWorks from "@/components/HowItWorks";
import ModeSwitcher from "@/components/ModeSwitcher";
import AnalyzerAbout from "@/components/analyzer/AnalyzerAbout";
import Link from "next/link";
import { weeklyArchivePath } from "@/lib/newsletter/paths";
import { ANALYZER_PAGE_FAQ } from "@/lib/seo/content/analyzerContent";
import { ANALYZER_UI } from "@/components/analyzer/copy";

// v1.2.0: types + normalization come from the shared domain module, so URL
// prefill supports every purpose (translation/summarization were silently
// dropped before) and can never drift from PromptBox or the API schema.
import { isPurpose, isTarget, normalizePurpose as normalizePurposeAlias, type PromptPurpose, type TargetAI, toLang, type Lang } from "@/lib/domain";
import { pageMetadata } from "@/lib/seo/metadata";

function pickFirst(v: string | string[] | undefined): string | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

function safeDecode(v: string) {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

function normalizeTarget(v: string | null): TargetAI | undefined {
  const x = (v ?? "").toLowerCase().trim();
  return isTarget(x) ? x : undefined;
}

function normalizePurpose(v: string | null): PromptPurpose | undefined {
  if (!v) return undefined;
  const normalized = normalizePurposeAlias(v);
  // normalizePurposeAlias falls back to "text" for unknown values; only
  // prefill when the URL actually named a valid purpose or alias.
  const x = v.toLowerCase().trim();
  const wasAlias = ["data_json", "json", "data/json", "translate", "summary", "summarize"].includes(x);
  return isPurpose(x) || wasAlias ? normalized : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const dict = await getDictionary(l);
  const t = dict.analyzerPage;
  return pageMetadata({ lang: l, path: `/${l}/analyzer`, title: t.metaTitle, description: t.metaDescription, markdownPath: `/${l}/analyzer.md` });
}

export default async function AnalyzerPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const l = lang as Lang;
  const dict = await getDictionary(l);

  const sp = (await searchParams) ?? {};
  const rawPrompt = pickFirst(sp.prompt);
  const rawPurpose = pickFirst(sp.purpose);
  const rawTarget = pickFirst(sp.target);
  const rawModel = pickFirst(sp.model);

  const initialPrompt = rawPrompt ? safeDecode(rawPrompt).slice(0, 6000) : "";
  const initialPurpose = normalizePurpose(rawPurpose);
  const initialTarget = normalizeTarget(rawTarget);
  const initialModelId = rawModel ? safeDecode(rawModel).slice(0, 80) : undefined;
  // v1.3.0 matcher → optimizer handoff: the payload travels via
  // sessionStorage (promptea:handoff); the flag just tells PromptBox to read it.
  const handoff = pickFirst(sp.handoff) === "1";

  const showAds = process.env.NEXT_PUBLIC_ENABLE_ADS === "true";

  return (
    <main className="px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <JsonLd
        data={registryPageGraph(lang, `/${lang}/analyzer`, {
          aboutSoftware: true,
          faq: ANALYZER_PAGE_FAQ.map((x) => ({ q: x.q[lang as Lang], a: x.a[lang as Lang] })),
        })}
      />

      {/* v2.0.0 hero: centred on the page (not on the console column), the
          title and lead kept clear of the background bubbles. */}
      <header className="az-hero mx-auto w-full max-w-4xl">
        <p className="az-eyebrow" data-reveal="fade">
          {ANALYZER_UI.eyebrow[l]}
        </p>
        <h1 className="az-title mt-5" data-bubbles-keepout>
          {dict.analyzerPage.title}
        </h1>
        <p className="az-sub mt-5" data-bubbles-keepout>
          {dict.analyzerPage.subtitle}
        </p>
        {/* How it works + the two editorial promos, as one row of quiet chips
            (v1.4.1 kept AI Daily above the tool; the chips keep it there). */}
        <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-2" data-reveal-stagger="0.06">
          <HowItWorks lang={l} />
          <Link href={`/${l}/blog`} className="az-chip">
            <span className="badge badge-accent">{dict.blog.promo.badge}</span>
            <span className="az-chip-strong">{dict.blog.promo.title}</span>
            <span className="hidden text-ink-faint md:inline">{dict.blog.promo.blurb}</span>
            <span className="az-chip-arrow" aria-hidden>
              →
            </span>
          </Link>
          <Link href={weeklyArchivePath(l)} className="az-chip">
            <span className="min-w-0 truncate">{dict.newsletter.marquee.text}</span>
            <span className="az-chip-strong shrink-0">{dict.newsletter.marquee.cta}</span>
            <span className="az-chip-arrow" aria-hidden>
              →
            </span>
          </Link>
        </div>
      </header>

      <div className="mx-auto mt-10 w-full max-w-3xl sm:mt-12">
        <ModeSwitcher lang={l} active="improve" dict={dict.mode} />
      </div>

      <div
        className={[
          "mx-auto mt-10 grid w-full gap-6 xl:gap-8",
          showAds
            ? "grid-cols-1 xl:grid-cols-[300px_minmax(0,1fr)_300px] 2xl:max-w-[1640px]"
            : "max-w-4xl grid-cols-1 xl:max-w-[1180px] xl:grid-cols-[minmax(0,1fr)_320px]",
        ].join(" ")}
      >
        {/* Centre: the console and its results. */}
        <section className={["min-w-0", showAds ? "xl:col-start-2" : ""].join(" ")}>
          {/* Phones and tablets: Prompt of the Day folds into one line above the console. */}
          <div className="mb-6 xl:hidden">
            <PromptOfTheDay lang={l} collapsible />
          </div>
          <PromptBox
            dict={dict}
            lang={l}
            initialPrompt={initialPrompt}
            initialPurpose={initialPurpose}
            initialTarget={initialTarget}
            initialModelId={initialModelId}
            handoff={handoff}
          />
        </section>

        {/* Ad: left column on XL+ (only when enabled). */}
        {showAds && (
          <aside className="xl:col-start-1 xl:row-start-1 xl:sticky xl:top-28 xl:self-start">
            <div className="mx-auto w-full max-w-[300px] xl:mx-0">
              <AdSlot label={dict.app.ad} />
            </div>
          </aside>
        )}

        {/* Desktop: Prompt of the Day rides along in the side column. */}
        <aside className={["hidden xl:block", showAds ? "xl:col-start-3 xl:row-start-1" : ""].join(" ")}>
          <div className="xl:sticky xl:top-28">
            <PromptOfTheDay lang={l} />
          </div>
        </aside>
      </div>

      {/* v1.8.6: what the analyzer checks + FAQ (below the tool, never above it). */}
      <AnalyzerAbout lang={l} />
    </main>
  );
}
