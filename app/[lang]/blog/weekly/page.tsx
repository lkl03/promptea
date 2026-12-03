// app/[lang]/blog/weekly/page.tsx
//
// v1.7.0 — AI Daily → Weekly digest: the archive of every published Promptea
// Weekly edition, newest first. Replaces the v1.5–v1.6 /weekly preview page,
// which only ever tried to show the latest edition — and, because its query
// needed a Firestore index that never existed, showed none (see
// lib/newsletter/server.ts). /{lang}/weekly now redirects here.
//
// An outage is not "no editions": the two states have different copy.

import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getDictionary, hasLocale } from "../../dictionaries";
import DailyTabs from "@/components/blog/DailyTabs";
import NewsletterDock from "@/components/newsletter/NewsletterDock";
import { ArrowIcon } from "@/components/blog/ArticleCardItem";
import Mascot from "@/components/brand/Mascot";
import { listPublicEditions } from "@/lib/newsletter/server";
import { summarizeEdition, type EditionSummary } from "@/lib/newsletter/archive";
import { weeklyArchivePath, weeklyEditionPath } from "@/lib/newsletter/paths";
import { formatEditorialDate } from "@/lib/blog/dates";
import { pageMetadata } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { contentIsFallback, contentLangFor, toLang, type Lang } from "@/lib/domain";
import ContentLangNotice from "@/components/blog/ContentLangNotice";

export const revalidate = 300;

async function loadArchive(): Promise<{ ok: true; editions: EditionSummary[] } | { ok: false }> {
  try {
    return { ok: true, editions: (await listPublicEditions()).map(summarizeEdition) };
  } catch {
    return { ok: false };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  const dict = await getDictionary(l);
  const t = dict.weekly;
  return pageMetadata({ lang: l, contentLang: contentLangFor(l), path: weeklyArchivePath(l), title: `${t.archiveTitle} — ${dict.blog.indexTitle}`, description: t.archiveIntro });
}

function weekRange(e: EditionSummary, l: Lang, template: string) {
  return template
    .replace("{from}", formatEditorialDate(e.weekStart, l))
    .replace("{to}", formatEditorialDate(e.weekEnd, l));
}

export default async function WeeklyArchivePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  // Editions exist in the content languages; /pt lists the English ones.
  const cl = contentLangFor(l);

  const dict = await getDictionary(l);
  const t = dict.weekly;
  const archive = await loadArchive();
  const editions = archive.ok ? archive.editions : [];
  const [latest, ...past] = editions;

  const count = (e: EditionSummary) => (e.stories[cl] === 1 ? t.storyCount : t.storiesCount.replace("{n}", String(e.stories[cl])));
  const badge = (e: EditionSummary) =>
    e.status === "sent" ? <span className="badge badge-accent">{t.sentBadge}</span> : <span className="badge badge-neutral">{t.publishedBadge}</span>;

  // v2.0.0 — Pure Glass: same frame as the AI Daily index (tabs, light
  // masthead, the newest edition as the lead pane, the past ones as rows on
  // one glass pane, the newsletter card in the side column).
  return (
    <main className="daily-page">
      {/* A /pt view is canonicalised to the English archive, which carries the structured data. */}
      {contentIsFallback(l) ? null : <JsonLd data={registryPageGraph(lang, `/${lang}/blog/weekly`, { collection: true })} />}
      <DailyTabs lang={l} active="weekly" dict={dict.dailyTabs} />

      <div className="daily-grid">
        <div className="daily-main">
          <header data-reveal="fade" data-bubbles-keepout>
            <p className="daily-eyebrow">
              <span className="daily-live" aria-hidden="true" />
              {dict.newsletter.title}
            </p>
            <h1 className="daily-title">{t.archiveTitle}</h1>
            <p className="daily-tagline">{t.archiveIntro}</p>
            <ContentLangNotice lang={l} text={dict.blog.langNotice} hrefs={{ es: weeklyArchivePath("es"), en: weeklyArchivePath("en") }} className="mt-6" />
          </header>

          {!archive.ok ? (
            <section className="daily-empty surface mt-10" data-reveal="fade">
              <p className="mt-0">{t.unavailable}</p>
            </section>
          ) : !latest ? (
            <section className="daily-empty surface mt-10" data-reveal data-bubbles-keepout>
              <Mascot className="daily-empty-mascot" interactive={false} />
              <h2 className="daily-empty-title">{t.emptyTitle}</h2>
              <p>{t.empty}</p>
              <div className="daily-empty-actions">
                <Link className="btn btn-primary" href={`/${l}/blog`}>
                  {dict.dailyTabs.news}
                </Link>
              </div>
            </section>
          ) : (
            <>
              <section aria-labelledby="weekly-latest" className="mt-10 sm:mt-12" data-reveal="scale" data-bubbles-keepout>
                <h2 id="weekly-latest" className="daily-label mb-3 px-1">
                  {t.latestLabel}
                </h2>
                <Link href={weeklyEditionPath(l, latest.editionId)} className="daily-lead surface" data-glass-hover>
                  <div className="daily-row-chips">{badge(latest)}</div>
                  <h3 className="daily-lead-title">{latest.headline[cl]}</h3>
                  <p className="daily-lead-deck">{latest.deck[cl]}</p>
                  <div className="daily-lead-foot">
                    <p className="daily-row-meta mt-0">
                      <span className="tabular-nums">{weekRange(latest, l, t.weekOf)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{count(latest)}</span>
                    </p>
                    <span className="daily-read">
                      {t.readEdition}
                      <span className="daily-read-arrow" aria-hidden="true">
                        <ArrowIcon />
                      </span>
                    </span>
                  </div>
                </Link>
              </section>

              {past.length > 0 ? (
                <section aria-labelledby="weekly-past" className="mt-12">
                  <div className="daily-section-head">
                    <h2 id="weekly-past" className="daily-section-title">
                      {t.archiveLabel}
                    </h2>
                  </div>
                  <div className="daily-list surface" data-bubbles-keepout>
                    <ul data-reveal-stagger="0.06">
                      {past.map((e) => (
                        <li key={e.editionId}>
                          <Link href={weeklyEditionPath(l, e.editionId)} className="daily-row">
                            <div className="daily-row-body">
                              <p className="daily-row-meta mt-0">
                                <span className="tabular-nums">{weekRange(e, l, t.weekOf)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{count(e)}</span>
                              </p>
                              <h3 className="daily-row-title mt-2.5">{e.headline[cl]}</h3>
                              <p className="daily-row-deck line-clamp-2">{e.deck[cl]}</p>
                            </div>
                            <span className="daily-row-go" aria-hidden="true">
                              <ArrowIcon />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              ) : null}
            </>
          )}
        </div>

        <NewsletterDock lang={l} dict={dict.newsletterDock} formDict={dict.newsletter.bar} />
      </div>
    </main>
  );
}
