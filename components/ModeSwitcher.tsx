// components/ModeSwitcher.tsx
//
// v1.3.0 two-mode switcher. Server-renderable: plain links between the two
// route-addressable experiences, styled as a segmented control. Links (not
// buttons) so refresh, back/forward, and deep links all work for free, and
// keyboard users get native focus + Enter activation.

import Link from "next/link";
import type { AppMode, Lang } from "@/lib/domain";
import type { ModeDict } from "@/lib/uiDict";

/**
 * v2.0.0 — phone labels. At 390 px each segment is ~110 px wide, and the full
 * labels wrapped ("Elegir la mejor / IA"). The full label shows from sm up.
 */
const SHORT: Record<Lang, Record<AppMode, string>> = {
  es: { improve: "Mejorar", "best-ai": "Elegir IA", flow: "En pasos" },
  en: { improve: "Improve", "best-ai": "Best AI", flow: "Steps" },
  pt: { improve: "Melhorar", "best-ai": "Melhor IA", flow: "Etapas" },
  zh: { improve: "优化", "best-ai": "选AI", flow: "拆分" },
};

export default function ModeSwitcher({
  lang,
  active,
  dict,
}: {
  lang: Lang;
  active: AppMode;
  dict: ModeDict;
}) {
  const items: Array<{ mode: AppMode; href: string; label: string; hint: string }> = [
    { mode: "improve", href: `/${lang}/analyzer`, label: dict.improveLabel, hint: dict.improveHint },
    { mode: "best-ai", href: `/${lang}/best-ai`, label: dict.bestAiLabel, hint: dict.bestAiHint },
    // v1.8.9: Prompt flow.
    { mode: "flow", href: `/${lang}/flow`, label: dict.flowLabel, hint: dict.flowHint },
  ];

  const activeItem = items.find((item) => item.mode === active) ?? items[0];

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* v2.0.0: the glass segmented control (.mode-switch primitive + .az-modes
          in sections/analyzer.css); a small dot marks the current mode. */}
      <nav aria-label={dict.switcherAria} className="mode-switch az-modes w-full">
        {items.map((item) => (
          <Link
            key={item.mode}
            href={item.href}
            aria-current={item.mode === active ? "true" : undefined}
            className="mode-switch-item"
            title={item.label}
          >
            <span className="az-mode-dot hidden sm:block" aria-hidden />
            <span className="hidden sm:inline">{item.label}</span>
            <span className="sm:hidden">{SHORT[lang][item.mode] ?? item.label}</span>
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-center text-[13px] text-ink-faint">{activeItem.hint}</p>
    </div>
  );
}
