// components/blog/BackLink.tsx
//
// v2.0.0 — the small glass "back" pill of the article and weekly edition pages
// (styles: app/styles/sections/daily.css → .daily-back). The arrow is drawn
// here (it travels left on hover), so a leading "←" in the label is dropped.

import Link from "next/link";

export default function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="daily-back">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 8H3M7 4 3 8l4 4" />
      </svg>
      {label.replace(/^\s*←\s*/, "")}
    </Link>
  );
}
