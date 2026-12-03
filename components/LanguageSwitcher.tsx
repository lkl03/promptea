"use client";

// components/LanguageSwitcher.tsx
//
// Every interface language (lib/domain.ts LANGS: ES | EN | PT | 中文, v1.8.7).
// Each option is a plain link to the same page in that language, so it works
// without JavaScript and crawlers can follow it. The current language is
// marked with aria-current; each link names its language in that language
// (aria-label + lang) for screen readers.
//
// Two presentations:
//   "segmented"  (default) the four links side by side, one pill;
//   "menu"       v2.0.0, the navbar's compact control: a small button showing
//                the current language that discloses the four links. Same
//                disclosure contract as the navbar menus (aria-expanded /
//                aria-controls, Esc returns focus to the button, a press
//                outside or focus leaving closes it). The links are always in
//                the HTML; CSS only collapses the panel.
// The wrapper carries data-language-switcher either way
// (scripts/release/i18n-qa.mjs checks it stays one row inside the header).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { LANGS, LANG_LABEL, LANG_NAME, LANG_TAG, PUNCT, isLang, type Lang } from "@/lib/domain";

/** The same path under another locale: `/es/guides/x` → `/pt/guides/x`. */
export function replaceLocale(pathname: string, nextLocale: Lang) {
  const parts = pathname.split("/");
  // parts[0] = "" ; parts[1] = locale
  if (isLang(parts[1])) {
    parts[1] = nextLocale;
  } else {
    parts.splice(1, 0, nextLocale);
  }
  return parts.join("/") || "/";
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" />
      <path d="M1.8 8h12.4M8 1.8c1.8 1.7 2.6 3.8 2.6 6.2S9.8 12.5 8 14.2M8 1.8C6.2 3.5 5.4 5.6 5.4 8s.8 4.5 2.6 6.2" />
    </svg>
  );
}

function LangLinks({ lang, pathname, onPick, className }: { lang: Lang; pathname: string; onPick?: () => void; className: (active: boolean) => string }) {
  return (
    <>
      {LANGS.map((l) => {
        const active = l === lang;
        return (
          <Link
            key={l}
            href={replaceLocale(pathname, l)}
            hrefLang={LANG_TAG[l]}
            lang={LANG_TAG[l]}
            aria-label={LANG_NAME[l]}
            aria-current={active ? "true" : undefined}
            title={LANG_NAME[l]}
            onClick={onPick}
            className={className(active)}
          >
            {LANG_LABEL[l]}
          </Link>
        );
      })}
    </>
  );
}

const MENU_ID = "site-lang-menu";

export default function LanguageSwitcher({ lang, label, variant = "segmented" }: { lang: Lang; label: string; variant?: "segmented" | "menu" }) {
  const pathname = usePathname() ?? `/${lang}`;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  // Close on navigation (the language links navigate).
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  if (variant === "menu") {
    return (
      <div
        ref={rootRef}
        className="lang-switch"
        data-language-switcher
        onBlur={(e) => {
          const next = e.relatedTarget as Node | null;
          if (!next || !rootRef.current?.contains(next)) setOpen(false);
        }}
      >
        <button
          ref={btnRef}
          type="button"
          className="nav-link lang-trigger"
          aria-expanded={open}
          aria-controls={MENU_ID}
          aria-label={`${label}${PUNCT[lang].colon}${LANG_NAME[lang]}`}
          onClick={() => setOpen((v) => !v)}
        >
          <GlobeIcon />
          <span>{LANG_LABEL[lang]}</span>
        </button>
        <nav id={MENU_ID} aria-label={label} className="nav-drop lang-drop" data-open={open || undefined}>
          <LangLinks
            lang={lang}
            pathname={pathname}
            onPick={() => setOpen(false)}
            className={(active) => `lang-option${active ? " is-current" : ""}`}
          />
        </nav>
      </div>
    );
  }

  return (
    <nav aria-label={label} data-language-switcher className="inline-flex h-9 shrink-0 items-center rounded-full border border-line bg-transparent p-0.5 text-xs sm:p-1">
      <LangLinks
        lang={lang}
        pathname={pathname}
        className={(active) =>
          [
            // v1.8.7: four languages (ES | EN | PT | 中文) on a 320–375 px header: tighter on
            // phones, the v1.8.1 size from `sm` up. 中文 is two Han characters, about as wide
            // as "EN" + padding, so the control stays one row (scripts/release/i18n-qa.mjs checks it).
            "whitespace-nowrap rounded-full px-1.5 py-1 transition max-[360px]:px-1 sm:px-3",
            active ? "bg-ink text-canvas font-medium" : "text-ink-muted hover:text-ink",
          ].join(" ")
        }
      />
    </nav>
  );
}
