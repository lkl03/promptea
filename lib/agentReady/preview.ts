// lib/agentReady/preview.ts
//
// v1.9.2 — what the "person" side of the two-reader stage draws.
//
// Most sites forbid being framed by another site (X-Frame-Options or CSP
// frame-ancestors): Promptea itself, Vercel, Stripe, Anthropic's docs. For those
// the stage used to fall back to a schematic of the page, which read as "the
// preview does not load". Now there are three modes:
//
//   live       the site allows framing: the real page, in a sandboxed frame
//              (its own scripts run, in an opaque origin);
//   render     it does not: the HTML the scan fetched, drawn in a frame with
//              every sandbox restriction (no scripts, no forms, no popups, no
//              navigation of this page). Its stylesheets, images and fonts load
//              from the site itself through <base>. This is the page as its
//              server sends it, before any JavaScript runs;
//   schematic  the HTML carries almost no text (an app shell that draws itself
//              with JavaScript), so a render would be a blank frame: the
//              landmark outline, as before.
//
// Scripts are not allowed in the render on purpose: in an opaque-origin frame a
// framework that hydrates (Next.js, for one) cannot touch storage or history and
// replaces the page with its error screen. Without them the server HTML stays on
// screen, which is what most sites send.
//
// Pure (no Node-only imports), so the page and the API share it.

import type { Audit } from "./types";

export type HumanViewMode = "live" | "render" | "schematic";

/** Below this many words of text in the HTML, a render would be an empty frame. */
export const RENDER_MIN_WORDS = 50;

/** The most HTML a render carries, in characters (the scan itself reads up to 1.5 MB). */
export const PREVIEW_MAX_CHARS = 600_000;

export function humanViewMode(view: { frameable: boolean; words: number }): HumanViewMode {
  if (view.frameable) return "live";
  return view.words >= RENDER_MIN_WORDS ? "render" : "schematic";
}

export function auditViewMode(audit: Pick<Audit, "humanView" | "agentView">): HumanViewMode {
  return humanViewMode({ frameable: audit.humanView.frameable, words: audit.agentView.words });
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Resource hints that only make sense for a page that will run its scripts. */
const HINT_RELS = new Set(["preload", "modulepreload", "prefetch", "prerender", "preconnect", "dns-prefetch", "manifest", "serviceworker"]);

/** The tokens of a tag's rel attribute, quoted or not. */
function relTokens(tag: string): string[] {
  const m = /\srel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag);
  return (m?.[1] ?? m?.[2] ?? m?.[3] ?? "").toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * The page's HTML as a document that is safe and useful to draw with srcdoc in a
 * frame with `sandbox=""` (it is never served as a page of this origin):
 *   - every <script> goes (they could not run anyway; they are most of the bytes),
 *     and so do resource hints for them;
 *   - <base>, refresh and CSP <meta> tags go (a CSP meant for the site's own
 *     origin would block its stylesheets in an opaque one), and so does the
 *     page's referrer policy;
 *   - a <base href> to the page makes its relative URLs load from the site, and
 *     target="_blank" turns every link into a popup, which the sandbox blocks;
 *   - referrer "no-referrer": requests for the site's images and stylesheets do
 *     not carry the address of the Agent-Ready page (which holds the session id);
 *   - the common "load CSS without blocking" pattern (media="print" swapped by an
 *     onload handler) is switched on, since the handler will not run.
 */
export function renderableHtml(html: string, pageUrl: string): string {
  let out = html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    // A script left open (the page was cut at the byte limit) would show its code as text.
    .replace(/<script\b[\s\S]*$/i, "")
    .replace(/<base\b[^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*["']?\s*(?:refresh|content-security-policy)\b[^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bname\s*=\s*["']?referrer\b[^>]*>/gi, "")
    .replace(/<link\b[^>]*>/gi, (tag) => {
      if (relTokens(tag).some((t) => HINT_RELS.has(t))) return "";
      if (/\bonload\s*=/i.test(tag) && /\bmedia\s*=\s*["']?print\b/i.test(tag)) return tag.replace(/\bmedia\s*=\s*(["']?)print\1/i, 'media="all"');
      return tag;
    });

  const head = `<base href="${escapeAttr(pageUrl)}" target="_blank"><meta name="referrer" content="no-referrer">`;
  if (/<head\b[^>]*>/i.test(out)) out = out.replace(/<head\b[^>]*>/i, (m) => `${m}${head}`);
  else if (/<html\b[^>]*>/i.test(out)) out = out.replace(/<html\b[^>]*>/i, (m) => `${m}<head>${head}</head>`);
  else {
    // Never before the doctype: anything ahead of it puts the page in quirks mode.
    const doctype = /^\s*<!doctype[^>]*>/i.exec(out);
    out = doctype ? `${doctype[0]}<head>${head}</head>${out.slice(doctype[0].length)}` : `<head>${head}</head>${out}`;
  }
  return out.length > PREVIEW_MAX_CHARS ? out.slice(0, PREVIEW_MAX_CHARS) : out;
}
