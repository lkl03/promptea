"use client";

import { useEffect, useId, useRef, useState } from "react";
import Portal from "@/components/Portal";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { type Lang } from "@/lib/domain";

type Props = {
  lang: Lang;
};

const COPY: Record<
  Lang,
  {
    trigger: string;
    title: string;
    intro: string;
    checklistTitle: string;
    checklistBody: string[];
    jsonTitle: string;
    jsonBody: string[];
    recommendationTitle: string;
    recommendation: string[];
    close: string;
  }
> = {
  es: {
    trigger: "¿Cuál conviene?",
    title: "Checklist vs JSON",
    intro: "Las dos versiones contienen el mismo análisis. Solo cambia cómo se entrega el prompt optimizado.",
    checklistTitle: "Checklist (formato normal)",
    checklistBody: [
      "Más fácil de leer y editar a mano.",
      "Ideal para pegar directo en ChatGPT, Claude, Gemini o Grok.",
      "Es la opción que te conviene la mayoría del tiempo.",
    ],
    jsonTitle: "JSON puro",
    jsonBody: [
      "Estructura estricta, parseable con JSON.parse().",
      "Ideal para automatizaciones, APIs, agentes y workflows reproducibles.",
      "Más rígido y menos conversacional.",
    ],
    recommendationTitle: "Recomendación rápida",
    recommendation: [
      "Usá Checklist si vas a pegar el prompt manualmente.",
      "Usá JSON si otra herramienta o pipeline lo va a consumir.",
    ],
    close: "Cerrar",
  },
  en: {
    trigger: "Which one should I use?",
    title: "Checklist vs JSON",
    intro: "Both versions contain the same analysis. Only the way the optimized prompt is delivered changes.",
    checklistTitle: "Checklist (normal format)",
    checklistBody: [
      "Easier to read and tweak by hand.",
      "Best for pasting straight into ChatGPT, Claude, Gemini, or Grok.",
      "The right pick for most use cases.",
    ],
    jsonTitle: "Pure JSON",
    jsonBody: [
      "Strict, parseable with JSON.parse().",
      "Best for automations, APIs, agents, and repeatable workflows.",
      "More rigid and less conversational.",
    ],
    recommendationTitle: "Quick recommendation",
    recommendation: [
      "Use Checklist if you'll paste the prompt manually.",
      "Use JSON if another tool or pipeline will consume it.",
    ],
    close: "Close",
  },
  pt: {
    trigger: "Qual devo usar?",
    title: "Checklist vs JSON",
    intro: "As duas versões contêm a mesma análise. Só muda a forma de entrega do prompt otimizado.",
    checklistTitle: "Checklist (formato normal)",
    checklistBody: [
      "Mais fácil de ler e de ajustar à mão.",
      "Ideal para colar direto no ChatGPT, Claude, Gemini ou Grok.",
      "A escolha certa para a maioria dos casos.",
    ],
    jsonTitle: "JSON puro",
    jsonBody: [
      "Estrito, pode ser lido com JSON.parse().",
      "Ideal para automações, APIs, agentes e fluxos repetíveis.",
      "Mais rígido e menos conversacional.",
    ],
    recommendationTitle: "Recomendação rápida",
    recommendation: [
      "Use Checklist se você vai colar o prompt manualmente.",
      "Use JSON se outra ferramenta ou pipeline vai consumi-lo.",
    ],
    close: "Fechar",
  },
  zh: {
    trigger: "该选哪一个？",
    title: "清单与JSON",
    intro: "两个版本包含相同的分析，区别只在于优化后的提示词以什么形式呈现。",
    checklistTitle: "清单（常规格式）",
    checklistBody: [
      "更容易阅读，也方便手动修改。",
      "最适合直接粘贴到ChatGPT、Claude、Gemini或Grok中。",
      "大多数情况下的正确选择。",
    ],
    jsonTitle: "纯JSON",
    jsonBody: [
      "结构严格，可以用JSON.parse()解析。",
      "最适合自动化、API、智能体和可复现的工作流程。",
      "更死板，对话感也更弱。",
    ],
    recommendationTitle: "快速建议",
    recommendation: [
      "如果你要手动粘贴提示词，就用清单。",
      "如果要交给其他工具或流水线处理，就用JSON。",
    ],
    close: "关闭",
  },
};

export default function FormatExplainModal({ lang }: Props) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const copy = COPY[lang];

  useFocusTrap(dialogRef, open);

  function handleClose() {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);

    requestAnimationFrame(() => closeRef.current?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const blocks = [
    { title: copy.checklistTitle, lines: copy.checklistBody },
    { title: copy.jsonTitle, lines: copy.jsonBody },
    { title: copy.recommendationTitle, lines: copy.recommendation },
  ];

  // v2.0.0 (Pure Glass): an inline text trigger and a dense glass dialog.
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="az-link text-xs decoration-dotted"
      >
        {copy.trigger}
      </button>

      {open && (
        <Portal>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="fixed inset-0 z-50 flex items-end justify-center px-3 py-4 sm:items-center"
          >
            <div className="az-scrim az-scrim-in absolute inset-0" onClick={handleClose} aria-hidden />
            <div
              className={[
                "az-modal-in relative z-10 w-full max-w-md",
                "surface p-6 sm:p-7",
                "max-h-[88dvh] overflow-y-auto overscroll-contain",
              ].join(" ")}
              data-lenis-prevent
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id={titleId} className="font-title text-xl font-light tracking-[-0.03em] text-ink sm:text-2xl">
                    {copy.title}
                  </h2>
                  <p id={descId} className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {copy.intro}
                  </p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={handleClose}
                  aria-label={copy.close}
                  className="btn-icon h-9 w-9 shrink-0"
                >
                  <span aria-hidden>×</span>
                </button>
              </div>

              <div className="mt-5 grid gap-2.5">
                {blocks.map((b) => (
                  <section key={b.title} className="surface-soft p-4">
                    <h3 className="text-sm font-medium text-ink">{b.title}</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
                      {b.lines.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink-faint" aria-hidden />
                          <span className="leading-relaxed">{line}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <button type="button" className="btn btn-primary h-10 px-6" onClick={handleClose}>
                  {copy.close}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}
