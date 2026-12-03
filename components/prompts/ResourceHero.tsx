// components/prompts/ResourceHero.tsx — v2.0.0. The page head shared by every
// Resources page (prompt packs, guides, glossary, landings, about, methodology,
// sources, privacy, changelog): a breadcrumb, the page's only <h1>, a lede and
// a slot for the meta line, notices and actions. Server component; it is plain
// HTML in the first response. The background bubbles keep out of it.

import Link from "next/link";
import type { ReactNode } from "react";

import { pick, type Lang } from "@/lib/domain";
import { RS } from "./copy";

export type Crumb = { label: string; href?: string; lang?: string };

/** The breadcrumb of ResourceHero, on its own for pages with their own hero (the /models pages). */
export function ResourceCrumbs({ lang, crumbs }: { lang: Lang; crumbs: Crumb[] }) {
  return (
    <nav aria-label={pick(lang, RS.breadcrumb)} className="rs-crumbs">
      <ol>
        <li>
          <Link href={`/${lang}`}>{pick(lang, RS.home)}</Link>
        </li>
        {crumbs.map((c, i) => (
          <li key={i} lang={c.lang}>
            {c.href ? (
              <Link href={c.href}>{c.label}</Link>
            ) : (
              <span aria-current="page">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function ResourceHero({
  lang,
  crumbs,
  title,
  lede,
  contentLang,
  size = "lg",
  align = "start",
  children,
}: {
  lang: Lang;
  /** After "Home"; the last one is the current page (no href). */
  crumbs: Crumb[];
  title: ReactNode;
  lede?: ReactNode;
  /** BCP 47 tag when the title and lede are in another language than the interface. */
  contentLang?: string;
  /** "lg" on index pages, "md" on reading pages. */
  size?: "lg" | "md";
  align?: "start" | "center";
  children?: ReactNode;
}) {
  return (
    <header className="rs-hero" data-size={size} data-align={align} data-bubbles-keepout="">
      <ResourceCrumbs lang={lang} crumbs={crumbs} />
      <h1 className="rs-title" lang={contentLang}>
        {title}
      </h1>
      {lede ? (
        <p className="rs-lede" lang={contentLang}>
          {lede}
        </p>
      ) : null}
      {children}
    </header>
  );
}
