"use client";

// components/newsletter/SubscribeForm.tsx
//
// v1.7.0 — the one newsletter subscription form, shared by every surface (the
// floating card, the home side card, the AI Daily dock, the modal). It
// replaces the v1.5 NewsletterBar and SubscribeCTA, which carried two copies
// of the same logic. Behaviour is unchanged:
//   - client-side email check, then POST /api/newsletter/subscribe;
//   - explicit consent checkbox — submit stays disabled until it is ticked,
//     and the API rejects requests without `consent: true`;
//   - preferred language (defaults to the page language);
//   - states: idle, submitting, success, already subscribed (informational,
//     not an error), invalid email, rate limited (429), generic error.
//
// v1.8.0: a successful (or already-subscribed) submit marks this browser as
// subscribed in the newsletter prompt store, so no pill, dock or modal is shown
// again, and records one telemetry event with the surface (no email, no PII).

import { FormEvent, useId, useState } from "react";
import { nudgeActions } from "@/lib/newsletter/promptStore";
import { trackAppEvent, type NewsletterSurface } from "@/lib/telemetry/appEvents.client";
import { type Lang, CONTENT_LANGS, LANG_NAME, contentIsFallback, contentLangFor, type ContentLang } from "@/lib/domain";

export type SubscribeFormDict = {
  emailPlaceholder: string;
  languageLabel: string;
  /** Shown only when the interface language has no edition of its own (pt). */
  languageHint: string;
  consentLabel: string;
  submit: string;
  submitting: string;
  success: string;
  alreadySubscribed: string;
  invalidEmail: string;
  rateLimit: string;
  error: string;
};

type Status = "idle" | "submitting" | "success" | "already_subscribed" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function SubscribeForm({
  lang,
  dict,
  autoFocus = false,
  onDone,
  surface = "inline",
  layout = "stack",
}: {
  lang: Lang;
  dict: SubscribeFormDict;
  autoFocus?: boolean;
  onDone?: () => void;
  /** Where this form lives, for telemetry only. */
  surface?: NewsletterSurface;
  /**
   * v2.0.0 — "stack" (default: cards, dock, modal) or "row": from sm up the email
   * and the button share one line, language and consent below (the home strip).
   */
  layout?: "stack" | "row";
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  // The newsletter is written in Spanish and English: under /pt the form offers
  // those two editions (English preselected) and says so.
  const [preferredLang, setPreferredLang] = useState<ContentLang>(contentLangFor(lang));
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setStatus("error");
      setMessage(dict.invalidEmail);
      return;
    }
    setStatus("submitting");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, lang: preferredLang, uiLang: lang, consent: true }),
      });
      if (res.status === 429) {
        setStatus("error");
        setMessage(dict.rateLimit);
        return;
      }
      const data = await res.json();
      if (data.ok && data.outcome === "already_subscribed") {
        setStatus("already_subscribed");
        setMessage(dict.alreadySubscribed);
        nudgeActions.markSubscribed();
        onDone?.();
        return;
      }
      if (data.ok) {
        setStatus("success");
        setMessage(dict.success);
        nudgeActions.markSubscribed();
        trackAppEvent({ event: "newsletter_prompt_subscribed", lang, surface });
        onDone?.();
        return;
      }
      setStatus("error");
      setMessage(dict.error);
    } catch {
      setStatus("error");
      setMessage(dict.error);
    }
  }

  if (status === "success") {
    return (
      <p role="status" className="nl-success">
        <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="mt-0.5 shrink-0">
          <circle cx="7" cy="7" r="7" fill="currentColor" opacity="0.15" />
          <path d="M4 7l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-medium">{message}</span>
      </p>
    );
  }

  return (
    // In-page forms (the home side card, v1.8.7 also the AI Daily dock) announce themselves: while one is
    // on screen the floating card stays away (components/newsletter/NewsletterNudges.tsx).
    // v2.0.0 — Pure Glass: pill field, drawn checkbox, light pill button (styles: sections/daily.css → .nl-*).
    <form
      onSubmit={handleSubmit}
      className={layout === "row" ? "nl-form nl-form--row" : "nl-form"}
      noValidate
      data-newsletter-inline={surface === "inline" || surface === "dock" ? "" : undefined}
    >
      <div className="nl-email-wrap">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email
        </label>
        <input
          id={`${id}-email`}
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "error") setStatus("idle");
          }}
          placeholder={dict.emailPlaceholder}
          className="nl-email field"
          autoComplete="email"
          autoFocus={autoFocus}
          aria-invalid={status === "error" && message === dict.invalidEmail ? true : undefined}
          aria-describedby={message ? `${id}-msg` : undefined}
        />
      </div>

      <div className="nl-lang">
        <label htmlFor={`${id}-lang`}>{dict.languageLabel}</label>
        <select
          id={`${id}-lang`}
          value={preferredLang}
          onChange={(e) => setPreferredLang(e.target.value as ContentLang)}
          aria-describedby={contentIsFallback(lang) ? `${id}-lang-hint` : undefined}
          className="field"
        >
          {CONTENT_LANGS.map((cl) => (
            <option key={cl} value={cl}>
              {LANG_NAME[cl]}
            </option>
          ))}
        </select>
      </div>
      {contentIsFallback(lang) ? (
        <p id={`${id}-lang-hint`} data-newsletter-lang-hint className="nl-hint">
          {dict.languageHint}
        </p>
      ) : null}

      <label className="nl-consent">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="nl-check" />
        <span>{dict.consentLabel}</span>
      </label>

      <button type="submit" disabled={status === "submitting" || !consent} className="nl-submit btn btn-primary">
        {status === "submitting" ? dict.submitting : dict.submit}
      </button>

      {message ? (
        <p id={`${id}-msg`} role={status === "error" ? "alert" : "status"} className={`nl-msg ${status === "already_subscribed" ? "text-ink-muted" : "text-danger"}`}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
