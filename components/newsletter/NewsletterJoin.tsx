// components/newsletter/NewsletterJoin.tsx
//
// v2.0.0 — the newsletter as a standalone glass strip: eyebrow (a mint live
// dot + "Promptea Weekly"-style label), a light title, one line of value on the
// left; the subscription form on the right (email + button on one line from
// sm up). Built for the home page, under the hub, but usable on any page.
//
// Server component; the form is the shared client island (SubscribeForm) with
// surface="inline", so it carries data-newsletter-inline and the floating card
// steps aside while the strip is on screen (one way to subscribe at a time).
// Copy comes from the caller (e.g. dict.hub.newsletter.{title,body} and
// dict.newsletter.bar for the form): this file adds no strings.

import SubscribeForm, { type SubscribeFormDict } from "./SubscribeForm";
import { type Lang } from "@/lib/domain";

export default function NewsletterJoin({
  lang,
  title,
  body,
  eyebrow,
  formDict,
  headingId = "newsletter-join-title",
  className = "",
}: {
  lang: Lang;
  title: string;
  body: string;
  /** Optional small label above the title (e.g. the newsletter's name). */
  eyebrow?: string;
  formDict: SubscribeFormDict;
  /** id of the <h2>, for aria-labelledby (unique per page). */
  headingId?: string;
  className?: string;
}) {
  return (
    <section aria-labelledby={headingId} className={["nl-join surface", className].filter(Boolean).join(" ")} data-reveal data-bubbles-keepout>
      <div>
        {eyebrow ? (
          <p className="nl-join-eyebrow daily-eyebrow">
            <span className="daily-live" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <h2 id={headingId} className="nl-join-title">
          {title}
        </h2>
        <p className="nl-join-body">{body}</p>
      </div>
      <SubscribeForm lang={lang} dict={formDict} surface="inline" layout="row" />
    </section>
  );
}
