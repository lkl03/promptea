"use client";

// components/home/ShowcaseVideo.tsx
//
// v1.7.0 — the product showcase. The video is a real automated recording of
// the v1.7.0 interface (see scripts/showcase/README.md for how to regenerate
// it); lib/showcase.ts says whether the rendered files exist. Since v1.8.1 it
// lives on /how-it-works.
//
// Loading and motion:
//   - preload="none" + a poster: nothing but the poster is fetched until the
//     visitor plays it or it scrolls into view.
//   - Autoplay happens only when the video is at least half visible, always
//     muted, and never when the visitor prefers reduced motion. It pauses
//     when it scrolls away and never resumes after the visitor paused it.
//   - Native controls (play/pause, seek, fullscreen, captions) are always on.
//   - WebM (VP9) first, MP4 (H.264) fallback; captions in both languages (a
//     WebVTT track, off by default because the frames carry the same strip).
//
// v2.0.0 (Pure Glass): the player sits in a frosted glass frame (.showcase-*
// in app/styles/sections/howitworks.css). The recording shows the earlier,
// light interface, so it rests slightly dimmed on the dark page and comes to
// full brightness while it plays or is hovered/focused. The frame is a keep-out
// zone for the background bubbles and the native player scrolls natively.

import { useEffect, useRef, useState } from "react";
import { SHOWCASE, SHOWCASE_LANG } from "@/lib/showcase";
import { LANG_NAME, type Lang } from "@/lib/domain";

type Props = { lang: Lang; caption: string; pending: string; title: string };

export default function ShowcaseVideo({ lang, caption, pending, title }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const userPaused = useRef(false);
  const auto = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !SHOWCASE.available) return;

    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onStop);
    video.addEventListener("ended", onStop);
    const unbindState = () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onStop);
      video.removeEventListener("ended", onStop);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return unbindState;

    const onPause = () => {
      // A pause we did not cause (controls, keyboard) is the visitor's choice.
      if (!auto.current) userPaused.current = true;
      auto.current = false;
    };
    video.addEventListener("pause", onPause);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!userPaused.current && video.paused && !video.ended) {
            video.muted = true;
            void video.play().catch(() => {});
          }
        } else if (!video.paused) {
          auto.current = true;
          video.pause();
        }
      },
      { threshold: [0, 0.5] }
    );
    io.observe(video);
    return () => {
      io.disconnect();
      video.removeEventListener("pause", onPause);
      unbindState();
    };
  }, []);

  if (!SHOWCASE.available) {
    return (
      <div className="showcase-frame showcase-pending surface" data-bubbles-keepout="">
        <span className="showcase-pending-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
            <path d="M5.5 3.8v8.4L12.5 8 5.5 3.8Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
        </span>
        <span>{pending}</span>
      </div>
    );
  }

  return (
    <figure className="showcase m-0">
      <div className="showcase-frame surface" data-bubbles-keepout="" data-playing={playing ? "" : undefined}>
        <video
          ref={ref}
          className="showcase-video"
          controls
          muted
          playsInline
          preload="none"
          poster={SHOWCASE.poster[lang]}
          width={SHOWCASE.width}
          height={SHOWCASE.height}
          aria-label={title}
        >
          <source src={SHOWCASE.webm[lang]} type="video/webm" />
          <source src={SHOWCASE.mp4[lang]} type="video/mp4" />
          {/* Off by default: the recording already carries the same caption strip. */}
          <track kind="captions" src={SHOWCASE.captions[lang]} srcLang={SHOWCASE_LANG[lang]} label={LANG_NAME[SHOWCASE_LANG[lang]]} />
        </video>
      </div>
      <figcaption className="showcase-caption">{caption}</figcaption>
    </figure>
  );
}
