"use client";

// components/home/HomePromptBox.tsx
//
// v1.8.0 — the homepage's main action: paste a prompt, go straight to the
// analyzer with it loaded. The page stays statically rendered: nothing is read
// from the URL here. Nothing is sent anywhere until the analyzer's own button
// is pressed.
//
// v1.8.1:
//   - a short explanation under the title says what the box is for and what
//     the visitor gets back (the box itself, its place and its style are
//     unchanged);
//   - the prompt no longer travels in the URL. It is handed to the analyzer
//     through sessionStorage — the same one-shot hand-off the "Best AI" matcher
//     already uses (lib/matcher/handoff.ts, /{lang}/analyzer?handoff=1) — so
//     the text never appears in an address, a referrer or a server log, and
//     the 1,500-character URL cap no longer applies.
//   - Fallbacks: if sessionStorage is blocked the old ?prompt=… navigation is
//     used; without JavaScript the form is a plain GET to the analyzer with the
//     textarea named "prompt" (capped at HOME_PROMPT_MAX).
//
// v2.0.0 — a slim glass bar under the home hub, presented as the Analyzer's
// quick entry: one line that grows as you type (up to ~6 lines), the light
// primary pill at its end, the explanation in small print underneath. Same
// form, same hand-off, same WebMCP declarative attributes.
//
// v2.1.1 — the easy way in: a real heading ("Want an easy start?"), one line
// that says what to do, and the analyzer's voice dictation under the bar
// (components/voice/VoiceRecorderButton.tsx, the same /api/transcribe route
// with the same per-visitor limits). A transcript is shown for review first
// and only fills the bar when the visitor chooses to; nothing is analyzed
// until they press the button.

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { HANDOFF_KEY } from "@/lib/matcher/handoff";
import { type Lang, INTL_LOCALE } from "@/lib/domain";
import type { VoiceDict } from "@/lib/uiDict";
import VoiceRecorderButton from "@/components/voice/VoiceRecorderButton";

type Dict = { title: string; lead: string; explain: string; label: string; placeholder: string; submit: string; hint: string; tooLong: string };

/** Characters carried in the URL by the fallbacks. Percent-encoding can triple this, which still fits every browser and CDN. */
export const HOME_PROMPT_MAX = 1500;
/** The analyzer's own input limit: what the sessionStorage hand-off can carry. */
export const HANDOFF_PROMPT_MAX = 6000;

/** Stores the prompt for the analyzer. False when storage is unavailable (private mode, blocked). */
export function stashPromptForAnalyzer(prompt: string, storage: Pick<Storage, "setItem"> | null): boolean {
  try {
    if (!storage) return false;
    storage.setItem(HANDOFF_KEY, JSON.stringify({ prompt: prompt.slice(0, HANDOFF_PROMPT_MAX) }));
    return true;
  } catch {
    return false;
  }
}

/**
 * v1.9.1 — WebMCP (webmachinelearning.github.io/webmcp), declarative form: the form is a tool
 * named `analyze_prompt` whose one parameter is the textarea. Submitting it does what a person's
 * submit does: it opens the analyzer with the prompt loaded. Agent-facing, so English only.
 * The same tool is registered through the script API in components/home/WebMcpTools.tsx.
 */
export const WEBMCP_TOOL = {
  name: "analyze_prompt",
  description: "Open Promptea's analyzer with a prompt loaded. The analyzer scores the prompt from 0 to 100, lists what is missing and writes an improved version for the AI the person picks.",
  param: "The prompt to analyze, as plain text.",
} as const;
const WEBMCP_FORM = { toolname: WEBMCP_TOOL.name, tooldescription: WEBMCP_TOOL.description } as Record<string, string>;
const WEBMCP_PROMPT_PARAM = { toolparamdescription: WEBMCP_TOOL.param } as Record<string, string>;

/** The bar grows with its text up to this height (px), then scrolls. */
const MAX_INPUT_PX = 168;

export default function HomePromptBox({ lang, dict, voice }: { lang: Lang; dict: Dict; voice: VoiceDict }) {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const tooLong = value.length > HANDOFF_PROMPT_MAX;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const prompt = value.trim();
    if (!prompt) return router.push(`/${lang}/analyzer`);
    let storage: Storage | null = null;
    try {
      storage = window.sessionStorage;
    } catch {
      storage = null;
    }
    if (stashPromptForAnalyzer(prompt, storage)) return router.push(`/${lang}/analyzer?handoff=1`);
    router.push(`/${lang}/analyzer?prompt=${encodeURIComponent(prompt.slice(0, HOME_PROMPT_MAX))}`);
  }

  /** One line at rest; grows with the text (field-sizing where supported, this elsewhere). */
  function fit(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_PX)}px`;
  }

  /** A reviewed transcript lands in the bar; the visitor still presses the button. */
  function fillFromVoice(text: string) {
    setValue(text);
    requestAnimationFrame(() => {
      if (!input.current) return;
      fit(input.current);
      input.current.focus();
    });
  }

  return (
    <form
      action={`/${lang}/analyzer`}
      method="get"
      onSubmit={onSubmit}
      className="prompt-bar surface"
      aria-labelledby={`${id}-title`}
      // v1.9.1 — WebMCP, declarative: a browser agent can call this form as a tool.
      // The attributes are not in React's types yet; they reach the HTML as written.
      {...WEBMCP_FORM}
    >
      <h2 id={`${id}-title`} className="prompt-bar-title">
        {dict.title}
      </h2>
      <p className="prompt-bar-lead">{dict.lead}</p>
      <div className="prompt-bar-field">
        <label htmlFor={`${id}-prompt`} className="sr-only">
          {dict.label}
        </label>
        <textarea
          id={`${id}-prompt`}
          ref={input}
          name="prompt"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            fit(e.target);
          }}
          onKeyDown={(e) => {
            // Enter sends (like a search bar); Shift+Enter is a new line.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          placeholder={dict.placeholder}
          className="prompt-bar-input"
          aria-describedby={`${id}-explain ${id}-hint`}
          {...WEBMCP_PROMPT_PARAM}
        />
        <button type="submit" className="btn btn-primary prompt-bar-submit">
          {dict.submit} <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="prompt-bar-voice">
        <VoiceRecorderButton lang={lang} dict={voice} hasExistingText={value.trim().length > 0} onInsert={fillFromVoice} onAppend={(text) => fillFromVoice(`${value.trimEnd()}\n\n${text}`)} />
      </div>
      <div className="prompt-bar-notes">
        <p id={`${id}-explain`} className="prompt-bar-explain">
          {dict.explain}
        </p>
        <p id={`${id}-hint`} className="prompt-bar-hint" aria-live="polite">
          {tooLong ? dict.tooLong.replace("{n}", new Intl.NumberFormat(INTL_LOCALE[lang]).format(HANDOFF_PROMPT_MAX)) : dict.hint}
        </p>
      </div>
    </form>
  );
}
