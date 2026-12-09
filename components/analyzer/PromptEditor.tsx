"use client";

// Step 3 — the prompt itself. The main actor of the page: generous size,
// mono-adjacent counter, one example helper, no visual competition.
//
// v2.0.0 (Pure Glass): one large frosted field. The textarea is its borderless
// body and the counter/example helper sit in a footer inside the same frame,
// so the focus ring wraps the whole instrument (.field:focus-within). Shared
// with the matcher (/best-ai) and Flow, which import it unchanged.

import { forwardRef, useMemo } from "react";
import { approxTokens, countWords, tpl } from "./format";

type EditorDict = {
  words_one: string;
  words_other: string;
  tokensApprox: string;
  tryExample: string;
  editorLabel: string;
};

const PromptEditor = forwardRef<
  HTMLTextAreaElement,
  {
    dict: EditorDict;
    placeholder: string;
    value: string;
    disabled: boolean;
    onChange: (value: string) => void;
    onSubmit: () => void;
    /** Omit to hide the example helper (e.g. matcher mode). */
    onTryExample?: () => void;
    /** id for the textarea (lets a visible step heading label it). */
    id?: string;
  }
>(function PromptEditor({ dict, placeholder, value, disabled, onChange, onSubmit, onTryExample, id }, ref) {
  const words = useMemo(() => countWords(value), [value]);
  const tokens = useMemo(() => (value.trim().length > 0 ? approxTokens(value) : 0), [value]);

  const counterText =
    value.trim().length > 0
      ? `${words} ${words === 1 ? dict.words_one : dict.words_other} · ${tpl(dict.tokensApprox, { n: tokens })}`
      : "";

  return (
    <div className="field az-editor" data-bubbles-keepout data-disabled={disabled || undefined}>
      <textarea
        ref={ref}
        id={id}
        aria-label={dict.editorLabel}
        className="az-editor-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        data-lenis-prevent
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSubmit();
          }
        }}
      />

      {/* Collapses to nothing while empty (no counter, no example helper); the
          live region stays mounted so the first count is announced. */}
      <div className="az-editor-foot" data-empty={(!counterText && !(onTryExample && !disabled)) || undefined}>
        <div className="text-ink-faint tabular-nums" aria-live="polite" aria-atomic="true">
          {counterText}
        </div>
        {!disabled && onTryExample && (
          <button type="button" onClick={onTryExample} className="az-link text-xs">
            {dict.tryExample}
          </button>
        )}
      </div>
    </div>
  );
});

export default PromptEditor;
