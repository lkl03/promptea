"use client";

import { useEffect, useId, useRef, useState } from "react";
import Portal from "@/components/Portal";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { type Lang } from "@/lib/domain";

type HowItWorksMode = "improve" | "best-ai";

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5v.01" />
    </svg>
  );
}

type ModeCopy = {
  button: string;
  title: string;
  intro: string;
  steps: Array<{ title: string; body: string }>;
  close: string;
};

const COPY: Record<HowItWorksMode, Record<Lang, ModeCopy>> = {
  improve: {
    es: {
      button: "¿Nuevo? Mirá cómo funciona →",
      title: "Cómo funciona Promptea",
      intro:
        "Cinco pasos rápidos para pasar de un prompt vago a una versión optimizada para la IA que estés usando.",
      steps: [
        {
          title: "1. Elegí modelo y tipo de prompt",
          body:
            "Seleccioná la familia de IA (GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen…) y para qué es el prompt: texto, código, datos, marketing, estudio, imagen, traducción o resumen.",
        },
        {
          title: "2. Pegá, escribí o dictá tu prompt",
          body:
            "Pegá el texto, escribilo o dictalo con tu voz usando el micrófono. Si tenés contexto extra (logs, código, datos, notas), adjuntá hasta 3 archivos.",
        },
        {
          title: "3. Revisá el análisis",
          body:
            "Mirá el score, las áreas a mejorar, las preguntas de seguimiento y los riesgos detectados. Ajustá lo crítico y volvé a analizar.",
        },
        {
          title: "4. Copiá el prompt optimizado",
          body:
            "Ya optimizado podés copiarlo y pegarlo en tu IA preferida. La estructura se adapta a cada modelo y a cada tipo de tarea.",
        },
        {
          title: "5. Elegí el formato",
          body:
            "Modo checklist: ideal para chat con humanos. Modo JSON: ideal para automatizaciones, APIs y workflows.",
        },
      ],
      close: "Cerrar",
    },
    en: {
      button: "New? See how it works →",
      title: "How Promptea works",
      intro: "Five quick steps to turn a vague prompt into an optimized version for the AI you use.",
      steps: [
        {
          title: "1. Pick model and prompt type",
          body:
            "Select the AI family (GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen…) and what the prompt is for: text, code, data, marketing, study, image, translation, or summarization.",
        },
        {
          title: "2. Paste, write, or dictate your prompt",
          body:
            "Paste the text, write it, or dictate it with your voice using the mic. If you have extra context (logs, code, data, notes), attach up to 3 files.",
        },
        {
          title: "3. Review the analysis",
          body:
            "Check the score, areas to improve, follow-up questions, and detected risks. Fix the critical issues and re-analyze.",
        },
        {
          title: "4. Copy the optimized prompt",
          body:
            "Once optimized, copy it and paste into your preferred AI. The structure adapts to each model and each kind of task.",
        },
        {
          title: "5. Choose the output format",
          body:
            "Checklist mode: best for chat with humans. Pure JSON mode: best for automations, APIs, and workflows.",
        },
      ],
      close: "Close",
    },
    pt: {
      button: "Primeira vez? Veja como funciona →",
      title: "Como o Promptea funciona",
      intro: "Cinco passos rápidos para transformar um prompt vago em uma versão otimizada para a IA que você usa.",
      steps: [
        {
          title: "1. Escolha o modelo e o tipo de prompt",
          body:
            "Selecione a família de IA (GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen…) e para que serve o prompt: texto, código, dados, marketing, estudo, imagem, tradução ou resumo.",
        },
        {
          title: "2. Cole, escreva ou dite seu prompt",
          body:
            "Cole o texto, escreva ou dite com a voz usando o microfone. Se tiver contexto extra (logs, código, dados, anotações), anexe até 3 arquivos.",
        },
        {
          title: "3. Revise a análise",
          body:
            "Veja a pontuação, os pontos a melhorar, as perguntas de acompanhamento e os riscos detectados. Corrija os problemas críticos e analise de novo.",
        },
        {
          title: "4. Copie o prompt otimizado",
          body:
            "Com o prompt otimizado, copie e cole na sua IA preferida. A estrutura se adapta a cada modelo e a cada tipo de tarefa.",
        },
        {
          title: "5. Escolha o formato de saída",
          body:
            "Modo Checklist: melhor para conversar no chat. Modo JSON puro: melhor para automações, APIs e fluxos de trabalho.",
        },
      ],
      close: "Fechar",
    },
    zh: {
      button: "第一次使用？看看如何操作 →",
      title: "Promptea如何运作",
      intro: "五个简单步骤，把模糊的提示词变成针对你所用AI优化后的版本。",
      steps: [
        {
          title: "1. 选择模型和提示词类型",
          body:
            "选择AI系列（GPT、Claude、Gemini、Grok、DeepSeek、Kimi、Qwen…）以及提示词的用途：文本、代码、数据、营销、学习、图像、翻译或摘要。",
        },
        {
          title: "2. 粘贴、输入或口述你的提示词",
          body:
            "粘贴文本、直接输入，或用麦克风语音输入。如果有额外的上下文（日志、代码、数据、笔记），最多可以附加3个文件。",
        },
        {
          title: "3. 查看分析结果",
          body:
            "查看评分、需要改进的地方、追问和发现的风险。修正关键问题后重新分析。",
        },
        {
          title: "4. 复制优化后的提示词",
          body:
            "优化完成后，复制并粘贴到你常用的AI中。结构会根据每个模型和每类任务进行调整。",
        },
        {
          title: "5. 选择输出格式",
          body:
            "清单模式：最适合与人对话的聊天场景。纯JSON模式：最适合自动化、API和工作流程。",
        },
      ],
      close: "关闭",
    },
  },
  "best-ai": {
    es: {
      button: "¿Nuevo? Mirá cómo funciona →",
      title: "Cómo funciona Elegir la mejor IA",
      intro:
        "Pegá un prompt que ya tengas y descubrí qué IA le queda mejor — sin necesidad de conocer jerga técnica.",
      steps: [
        {
          title: "1. Pegá o dictá tu prompt",
          body:
            "Escribí, pegá o dictá con tu voz el prompt que ya tenés. No hace falta configurar nada más.",
        },
        {
          title: "2. Detectamos señales en tu texto",
          body:
            "Buscamos pistas concretas: rutas de código y comandos, pedidos de fuentes o información actual, datos en JSON, referencias a imágenes, traducciones, resúmenes y más.",
        },
        {
          title: "3. Comparamos las IA",
          body:
            "Con esas señales puntuamos cada IA y entorno (ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao, Perplexity) según capacidades verificadas. El ranking es 100% determinístico: ninguna IA decide por vos.",
        },
        {
          title: "4. Recibí la recomendación",
          body:
            "Ves la mejor opción con su puntaje y nivel de confianza, por qué la elegimos (citando lo que encontramos en tu prompt), y hasta 3 alternativas con sus contras. Si hay empate, te lo decimos.",
        },
        {
          title: "5. Mejorá tu prompt para esa IA",
          body:
            "Con un clic pasás al modo Mejorar prompt con la IA, el modelo y el propósito recomendados ya preseleccionados.",
        },
      ],
      close: "Cerrar",
    },
    en: {
      button: "New? See how it works →",
      title: "How Find the Best AI works",
      intro:
        "Paste a prompt you already have and find out which AI fits it best — no AI jargon required.",
      steps: [
        {
          title: "1. Paste or dictate your prompt",
          body: "Write, paste, or dictate the prompt you already have. Nothing else to configure.",
        },
        {
          title: "2. We detect signals in your text",
          body:
            "We look for concrete clues: code paths and commands, requests for sources or current information, JSON data, image references, translations, summaries, and more.",
        },
        {
          title: "3. We compare the AIs",
          body:
            "Those signals score each AI and environment (ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao, Perplexity) against verified capabilities. The ranking is 100% deterministic: no AI decides for you.",
        },
        {
          title: "4. Get the recommendation",
          body:
            "You see the best fit with its score and confidence level, why we picked it (citing what we found in your prompt), and up to 3 alternatives with their trade-offs. If it's a tie, we say so.",
        },
        {
          title: "5. Improve your prompt for that AI",
          body:
            "One click takes you to Improve Prompt with the recommended AI, model, and purpose preselected.",
        },
      ],
      close: "Close",
    },
    pt: {
      button: "Primeira vez? Veja como funciona →",
      title: "Como funciona o Encontrar a melhor IA",
      intro:
        "Cole um prompt que você já tem e descubra qual IA combina mais com ele — sem precisar de jargão de IA.",
      steps: [
        {
          title: "1. Cole ou dite seu prompt",
          body: "Escreva, cole ou dite o prompt que você já tem. Não há mais nada para configurar.",
        },
        {
          title: "2. Detectamos sinais no seu texto",
          body:
            "Procuramos pistas concretas: caminhos de código e comandos, pedidos de fontes ou de informação atual, dados em JSON, referências a imagens, traduções, resumos e mais.",
        },
        {
          title: "3. Comparamos as IAs",
          body:
            "Esses sinais pontuam cada IA e ambiente (ChatGPT, Claude, Claude Code, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax, Doubao, Perplexity) com base em capacidades verificadas. O ranking é 100% determinístico: nenhuma IA decide por você.",
        },
        {
          title: "4. Receba a recomendação",
          body:
            "Você vê a melhor opção com a pontuação e o nível de confiança, por que a escolhemos (citando o que encontramos no seu prompt) e até 3 alternativas com seus pontos de atenção. Se der empate, a gente avisa.",
        },
        {
          title: "5. Melhore seu prompt para essa IA",
          body:
            "Um clique leva você ao Melhorar prompt com a IA, o modelo e o propósito recomendados já selecionados.",
        },
      ],
      close: "Fechar",
    },
    zh: {
      button: "第一次使用？看看如何操作 →",
      title: "“找到最合适的AI”如何运作",
      intro:
        "粘贴你已有的提示词，看看哪款AI最适合它，不需要懂任何AI术语。",
      steps: [
        {
          title: "1. 粘贴或口述你的提示词",
          body: "输入、粘贴或口述你已有的提示词，无需其他设置。",
        },
        {
          title: "2. 我们识别文本中的信号",
          body:
            "我们会寻找具体线索：代码路径和命令、对来源或最新信息的需求、JSON数据、图像引用、翻译、摘要等。",
        },
        {
          title: "3. 我们比较各款AI",
          body:
            "根据这些信号，对照经过核实的能力，为每款AI和环境（ChatGPT、Claude、Claude Code、Gemini、Grok、DeepSeek、Kimi、Qwen、GLM、MiniMax、Doubao、Perplexity）打分。排名100%是确定性的：没有任何AI替你做决定。",
        },
        {
          title: "4. 获取推荐",
          body:
            "你会看到最合适的选项及其评分和置信度、我们选择它的理由（引用我们在你的提示词中找到的内容），以及最多3个备选方案及其利弊。如果出现平局，我们也会告诉你。",
        },
        {
          title: "5. 针对这款AI优化你的提示词",
          body:
            "只需点击一下，就能进入“优化提示词”，推荐的AI、模型和用途都已预先选好。",
        },
      ],
      close: "关闭",
    },
  },
};

export default function HowItWorks({ lang, mode = "improve" }: { lang: Lang; mode?: HowItWorksMode }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const copy = COPY[mode][lang];

  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    requestAnimationFrame(() => closeRef.current?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function handleClose() {
    setOpen(false);
    // Focus returns to trigger via useFocusTrap cleanup; explicit fallback:
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  // v2.0.0 (Pure Glass): the trigger is a small glass chip; the dialog is a
  // dense glass sheet (the shared overlay rule paints it) with numbered steps.
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="az-chip"
      >
        <InfoIcon className="h-3.5 w-3.5 text-ink-faint" />
        <span>{copy.button.replace(/\s*→\s*$/, "")}</span>
        <span className="az-chip-arrow" aria-hidden>
          →
        </span>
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
                "az-modal-in relative z-10 w-full max-w-xl",
                "surface p-6 sm:p-8",
                "max-h-[88dvh] overflow-y-auto overscroll-contain",
              ].join(" ")}
              data-lenis-prevent
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id={titleId} className="font-title text-2xl font-light tracking-[-0.03em] text-ink sm:text-[1.75rem]">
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

              <ol className="mt-6 space-y-2.5">
                {copy.steps.map((step, i) => (
                  <li key={step.title} className="surface-soft az-modal-step p-4">
                    <span className="az-modal-n" aria-hidden>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-ink">{step.title.replace(/^\d+\.\s*/, "")}</div>
                      <div className="mt-1 text-sm leading-relaxed text-ink-muted">{step.body}</div>
                    </div>
                  </li>
                ))}
              </ol>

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
