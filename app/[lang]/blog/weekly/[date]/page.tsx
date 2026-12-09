// app/[lang]/blog/weekly/[date]/page.tsx
//
// v1.7.0 — one Promptea Weekly edition, at a stable shareable URL keyed by
// the Monday it was (or will be) sent: /{lang}/blog/weekly/2026-10-05.
// Drafts and unknown weeks 404; an outage renders the honest "unavailable"
// state instead of a 404 so a temporary failure is never cached as "gone".

import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getDictionary, hasLocale } from "../../../dictionaries";
import DailyTabs from "@/components/blog/DailyTabs";
import WeeklyEditionView from "@/components/newsletter/WeeklyEditionView";
import NewsletterDock from "@/components/newsletter/NewsletterDock";
import ShareLink from "@/components/newsletter/ShareLink";
import { getEditionById } from "@/lib/newsletter/server";
import { editionIdForMonday, weeklyArchivePath, weeklyEditionPath } from "@/lib/newsletter/paths";
import { formatEditorialDate } from "@/lib/blog/dates";
import type { NewsletterEdition } from "@/lib/newsletter/types";
import { clampTitle, pageMetadata } from "@/lib/seo/metadata";
import ContentLangNotice from "@/components/blog/ContentLangNotice";
import BackLink from "@/components/blog/BackLink";
import JsonLd from "@/components/seo/JsonLd";
import { weeklyEditionGraph } from "@/lib/seo/pageGraphs";
import { toLang, type Lang, contentLangFor } from "@/lib/domain";

export const revalidate = 300;

/**
 * v1.9.1 hotfix — no edition at build time; each is rendered on its first request
 * and cached by `revalidate`. Without a generateStaticParams the route rendered on
 * every request (`private, no-store`).
 */
export function generateStaticParams(): Array<{ date: string }> {
  return [];
}

type Params = Promise<{ lang: string; date: string }>;

/** cache(): generateMetadata and the page share one read. */
const load = cache(async (date: string): Promise<NewsletterEdition | null | "unavailable"> => {
  const id = editionIdForMonday(date);
  if (!id) return null;
  try {
    return await getEditionById(id);
  } catch {
    return "unavailable";
  }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, date } = await params;
  const l = toLang(lang);
  const edition = await load(date);
  if (!edition || edition === "unavailable") return { robots: { index: false, follow: true } };
  const cl = contentLangFor(l);
  const c = edition.locales[cl];
  return pageMetadata({
    lang: l,
    contentLang: cl,
    path: weeklyEditionPath(l, edition.editionId),
    // The hero headline is editorial and often runs past 120 characters: the <title> is
    // clamped at a word boundary; social cards keep the full headline.
    title: clampTitle(c.heroHeadline),
    socialTitle: c.heroHeadline,
    description: c.preheader,
    type: "article",
    publishedTime: edition.publishedAt ?? edition.sentAt ?? undefined,
    modifiedTime: edition.sentAt ?? edition.publishedAt ?? undefined,
  });
}

export default async function WeeklyEditionPage({ params }: { params: Params }) {
  const { lang, date } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  const cl = contentLangFor(l);
  const dict = await getDictionary(l);
  const t = dict.weekly;

  const edition = await load(date);
  if (edition === null) notFound();

  // v2.0.0 — Pure Glass: the reading column (back pill, the edition's header,
  // the edition itself) and the newsletter card in the side column.
  return (
    <main className="daily-page">
      <DailyTabs lang={l} active="weekly" dict={dict.dailyTabs} />

      <div className="daily-grid">
        <div className="daily-main daily-main--narrow">
          <BackLink href={weeklyArchivePath(l)} label={t.backToArchive} />

          {edition === "unavailable" ? (
            <section className="daily-empty surface mt-8" data-reveal="fade">
              <p className="mt-0">{t.unavailable}</p>
            </section>
          ) : (
            <article className="mt-8">
              <ContentLangNotice
                lang={l}
                text={dict.blog.langNotice}
                hrefs={{ es: weeklyEditionPath("es", edition.editionId), en: weeklyEditionPath("en", edition.editionId) }}
                className="mb-8"
              />
              <JsonLd data={weeklyEditionGraph(edition, cl)} />
              <header data-reveal="fade">
                <p className="daily-eyebrow">
                  <span className="daily-live" aria-hidden="true" />
                  {dict.newsletter.title}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums normal-case tracking-normal">
                    {t.weekOf.replace("{from}", formatEditorialDate(edition.weekStart, l)).replace("{to}", formatEditorialDate(edition.weekEnd, l))}
                  </span>
                </p>
              </header>
              <div className="mt-4">
                <WeeklyEditionView edition={edition} lang={l} dict={{ ...dict.newsletter, techLabel: dict.weekly.techTitle, techIntro: dict.weekly.techIntro }} headingLevel={1} />
              </div>
              <div className="wk-share">
                <ShareLink label={t.share} copied={t.copied} title={edition.locales[cl].subject} />
              </div>
            </article>
          )}
        </div>

        <NewsletterDock lang={l} dict={dict.newsletterDock} formDict={dict.newsletter.bar} />
      </div>
    </main>
  );
}
