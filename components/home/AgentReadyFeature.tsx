// components/home/AgentReadyFeature.tsx
//
// v1.9.1 — Agent-Ready on the home page, as a block of its own instead of a
// fourth quiet link: what it is in one line, three facts, one call to action,
// and a 16:10 frame. The frame holds the walkthrough video once it exists
// (lib/agentReady/walkthrough.ts); until then it holds an illustration of the
// result: the ring of 21 checks with a score, and the same page as a person
// sees it and as an agent reads it.
//
// A server component: the illustration is static SVG and markup (its entrance
// is CSS, off under reduced motion), and the video, when there is one, is a
// plain <video preload="none"> with its poster, so nothing loads until the
// visitor presses play. The frame has the same size with either, so the page
// does not shift.

import Link from "next/link";

import { RING_RADIUS, RING_SIZE, ringSegments } from "@/lib/agentReady/ring";
import type { CheckId } from "@/lib/agentReady/types";
import { AGENT_READY_WALKTHROUGH } from "@/lib/agentReady/walkthrough";
import { CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { LANG_NAME, type Lang } from "@/lib/domain";

export type AgentReadyFeatureDict = {
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  cta: string;
  note: string;
  artHuman: string;
  artAgent: string;
  artOutOf: string;
  videoTitle: string;
};

/** The illustration's sample result: everything passes but these. It adds up to the score it shows. */
const SAMPLE: Partial<Record<CheckId, "warn" | "fail">> = { "content.semantics": "warn", "api.webmcp": "fail", "api.skills": "fail" };
const SAMPLE_SCORE = 100 - Object.entries(SAMPLE).reduce((s, [id, st]) => s + CHECK_WEIGHTS[id as CheckId] * (st === "fail" ? 1 : 0.5), 0);

function Illustration({ dict }: { dict: AgentReadyFeatureDict }) {
  const c = RING_SIZE / 2;
  return (
    <div className="ar-feature-art" aria-hidden="true">
      <div className="ar-feature-ring">
        <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}>
          <circle className="ar-ring-track" cx={c} cy={c} r={RING_RADIUS} />
          {ringSegments().map((s, i) => (
            <path key={s.id} className="ar-ring-seg" d={s.d} data-status={SAMPLE[s.id] ?? "pass"} style={{ ["--i" as string]: i }} />
          ))}
        </svg>
        <div className="ar-ring-center">
          <div>
            <span className="ar-ring-number font-title">{SAMPLE_SCORE}</span>
            <span className="ar-ring-unit">{dict.artOutOf}</span>
          </div>
        </div>
      </div>
      <div className="ar-feature-readers">
        <div className="ar-feature-reader">
          <span className="ar-feature-tag">{dict.artHuman}</span>
          <span className="ar-feature-block" style={{ height: "34%" }} />
          <span className="ar-wire-line" style={{ width: "82%" }} />
          <span className="ar-wire-line" style={{ width: "64%" }} />
          <span className="ar-feature-pill" />
        </div>
        <div className="ar-feature-reader ar-feature-reader-agent">
          <span className="ar-feature-tag">{dict.artAgent}</span>
          <span className="ar-feature-code"># Title</span>
          <span className="ar-feature-code">&gt; summary</span>
          <span className="ar-feature-code">## Section</span>
          <span className="ar-feature-code">- item</span>
        </div>
      </div>
    </div>
  );
}

export default function AgentReadyFeature({ lang, dict }: { lang: Lang; dict: AgentReadyFeatureDict }) {
  const video = AGENT_READY_WALKTHROUGH;
  return (
    <section className="ar-feature surface" aria-labelledby="home-agent-ready-title">
      <div className="ar-feature-copy">
        <p className="ar-feature-eyebrow">{dict.eyebrow}</p>
        <h2 id="home-agent-ready-title" className="mt-2 font-title text-2xl font-semibold leading-tight sm:text-3xl">
          {dict.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">{dict.body}</p>
        <ul className="ar-feature-points">
          {dict.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={`/${lang}/agent-ready`} className="btn btn-primary h-11 px-6">
            {dict.cta} <span aria-hidden="true">→</span>
          </Link>
          <span className="text-xs text-ink-faint">{dict.note}</span>
        </div>
      </div>

      {/* 16:10 with the illustration or with the video: the block has the same size either way. */}
      <div className="ar-feature-media">
        {video ? (
          <video className="ar-feature-video" controls playsInline preload="none" poster={video.poster} aria-label={dict.videoTitle}>
            {video.sources.map((s) => (
              <source key={s.src} src={s.src} type={s.type} />
            ))}
            {Object.entries(video.captions ?? {}).map(([l, src]) =>
              src ? <track key={l} kind="captions" src={src} srcLang={l} label={LANG_NAME[l as Lang] ?? l} default={l === lang} /> : null,
            )}
          </video>
        ) : (
          <Illustration dict={dict} />
        )}
      </div>
    </section>
  );
}
