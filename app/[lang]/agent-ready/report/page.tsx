// app/[lang]/agent-ready/report/page.tsx
//
// v1.9.1 — the printable executive report of an Agent-Ready audit
// (/{lang}/agent-ready/report?s=<session id>). The sheet is ReportView; "Save
// as PDF" is the browser's print dialog, and the print rules are in
// app/styles/sections/agent-ready.css ("Print"). The page is addressed by a private session id:
// it is kept out of the indexes and it is not in the sitemap.

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ReportView from "@/components/agentReady/ReportView";
import { toLang, type Lang } from "@/lib/domain";
import { agentReadyCopy } from "@/lib/seo/content/agentReadyContent";
import { hasLocale } from "../../dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: agentReadyCopy(toLang(lang)).report.metaTitle,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function AgentReadyReportPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = lang as Lang;
  return (
    <main className="ar-report-page px-4 pb-12 pt-6">
      <ReportView dict={agentReadyCopy(l)} lang={l} />
    </main>
  );
}
