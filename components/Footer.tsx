// components/Footer.tsx
//
// v2.0.0 — the footer is the full sitemap. The navbar shrank to two menus and
// two links (components/TopBar.tsx), so this is where every page of the site
// is one click away, sitewide, in the server HTML (crawl paths and link
// equity for the long-tail pages: guides, models, glossary, prompt packs):
//
//   Tools       Analyzer · Best AI · Flow · Agent-Ready        (lib/functions.ts)
//   News & data AI Daily · Tech · Weekly digest · Benchmarks
//   Resources   Prompts · Guides · Models · Glossary · Library (lib/functions.ts)
//   Promptea    How it works · About · Methodology · Sources · Changelog ·
//               Privacy · RSS (AI Daily, Tech) · llms.txt
//
// Above the columns: the logo (a link home), the tagline, the feedback button
// and the X link. Below: Operar's giant thin wordmark rising in on scroll
// (FooterWordmark), then version, credit and "back to top".
//
// Labels: dict.footer (new in v2.0, four languages) and dict.nav for the
// function names, so the bar, the menus and the footer say the same thing.
// Server component; the two interactive bits (wordmark, back to top) are
// small islands.

import Link from "next/link";
import AppFeedbackButton from "@/components/AppFeedbackButton";
import BrandLogo from "@/components/BrandLogo";
import BackToTop from "@/components/footer/BackToTop";
import FooterWordmark from "@/components/footer/FooterWordmark";
import { APP_VERSION } from "@/lib/version";
import type { AppFeedbackDict, FooterDict } from "@/lib/uiDict";
import type { NavDict } from "@/components/TopBar";
import { weeklyArchivePath } from "@/lib/newsletter/paths";
import { getXLinks } from "@/lib/social";
import { functionHref, functionsInTier, linkFunctions } from "@/lib/functions";
import type { Lang } from "@/lib/domain";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.3L6.5 22H3.4l7.3-8.4L1 2h6.4l4.4 5.6L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z"
      />
    </svg>
  );
}

type Col = { id: string; title: string; links: Array<{ href: string; label: string }> };

export default function Footer({
  lang,
  dict,
  nav,
  appFeedbackDict,
}: {
  lang: Lang;
  dict: FooterDict;
  /** Function names and the logo link's label, shared with the navbar. */
  nav: NavDict;
  appFeedbackDict: AppFeedbackDict;
}) {
  const year = new Date().getFullYear();
  const xUrl = getXLinks().url;
  const l = `/${lang}`;
  const byKey = new Map(linkFunctions().map((f) => [f.navKey, f]));
  const fn = (key: "daily" | "benchmarks") => ({ href: functionHref(lang, byKey.get(key)!), label: nav[key] });

  const cols: Col[] = [
    { id: "tools", title: dict.tools, links: functionsInTier("tools").map((f) => ({ href: functionHref(lang, f), label: nav[f.navKey] })) },
    {
      id: "news",
      title: dict.news,
      links: [fn("daily"), { href: `${l}/blog/tech`, label: dict.tech }, { href: weeklyArchivePath(lang), label: dict.weekly }, fn("benchmarks")],
    },
    { id: "resources", title: dict.resources, links: functionsInTier("resources").map((f) => ({ href: functionHref(lang, f), label: nav[f.navKey] })) },
    {
      id: "promptea",
      title: dict.promptea,
      links: [
        { href: `${l}/how-it-works`, label: dict.howItWorks },
        { href: `${l}/about`, label: dict.about },
        { href: `${l}/methodology`, label: dict.methodology },
        { href: `${l}/sources`, label: dict.sources },
        { href: `${l}/changelog`, label: dict.changelog },
        { href: `${l}/privacy`, label: dict.privacy },
      ],
    },
  ];
  // Feeds are files, not pages: plain <a> (no client-side navigation, no prefetch).
  const feeds = [
    { href: `${l}/blog/feed.xml`, label: dict.rss, type: "application/rss+xml" },
    { href: `${l}/blog/tech/feed.xml`, label: dict.rssTech, type: "application/rss+xml" },
    { href: `${l}/llms.txt`, label: dict.llms, type: "text/plain" },
  ];

  return (
    <footer className="site-footer">
      <div className="foot-panel">
        <div className="foot-top">
          <div className="foot-brand">
            <Link href={l} className="foot-logo" aria-label={nav.home}>
              <BrandLogo height={26} />
            </Link>
            <p className="foot-tag">{dict.tagline}</p>
            <div className="foot-actions">
              <span className="foot-feedback">
                <AppFeedbackButton lang={lang} dict={appFeedbackDict} />
              </span>
              <a href={xUrl} target="_blank" rel="noreferrer" aria-label={dict.follow} title={dict.follow} className="foot-x" data-magnetic="0.3" data-magnetic-max="4">
                <XIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <nav aria-label={dict.aria} className="foot-cols">
            {cols.map((c) => (
              <div key={c.id} className="foot-col">
                <h2 className="foot-col-title" id={`foot-${c.id}`}>
                  {c.title}
                </h2>
                <ul aria-labelledby={`foot-${c.id}`}>
                  {c.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="foot-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  {c.id === "promptea"
                    ? feeds.map((f) => (
                        <li key={f.href}>
                          <a href={f.href} type={f.type} className="foot-link foot-link-file">
                            {f.label}
                          </a>
                        </li>
                      ))
                    : null}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <FooterWordmark />

        <div className="foot-bottom">
          <span className="foot-version">{dict.version.replace("{version}", APP_VERSION)}</span>
          <span>
            {/* "{studio}" marks where the studio's name goes: Chinese puts the verb after it. */}
            © {year} · {dict.credit.split("{studio}")[0]}
            <a href="https://eterlab.co" className="foot-credit">
              eterlab
            </a>
            {dict.credit.split("{studio}")[1]}
          </span>
          <BackToTop label={dict.backToTop} />
        </div>
      </div>
    </footer>
  );
}
