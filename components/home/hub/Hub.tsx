// components/home/hub/Hub.tsx
//
// v2.0.0 — the home page IS this: the logo (the page's <h1>, passed in as
// `children`) with thin lines radiating to one glass bubble per function, read
// from lib/functions.ts. Analyzer is the largest and sits right under the logo;
// Resources is a disclosure that fans out its five children (HubGroup).
//
// Server component. Everything a crawler or a visitor without JavaScript needs
// is in the HTML: every function is a real link inside <nav aria-label>, with
// its one-line description in the DOM (the hover / focus card on desktop, a
// line under the label on phones; the link points at it with
// aria-describedby). The lines are decorative SVG (aria-hidden).
//
// Two layouts, one DOM (app/styles/sections/home.css):
//   - radial (wide screens): the dots on an ellipse around the logo, placed by
//     ./geometry.ts on a stage that scales as one piece; lines draw in, dots
//     float, magnetic + glow on hover (the magnet is MagneticField's
//     data-magnetic; everything else is CSS);
//   - tree (phones, tablets): the logo on top and the functions as a vertical
//     list hanging from a trunk line, each with its description visible.

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { FUNCTIONS, functionHref, type PrompteaFunction } from "@/lib/functions";
import type { HubDotsDict } from "@/lib/uiDict";
import type { Lang } from "@/lib/domain";
import HubGroup, { type HubGroupChild } from "./HubGroup";
import HubIcon from "./HubIcon";
import HubMotion from "./HubMotion";
import { DOT_R, VIEW, hubDots, hubFan, type HubDot } from "./geometry";

type Props = {
  lang: Lang;
  dict: HubDotsDict;
  /** The logo heading, placed at the hub's centre. */
  children: ReactNode;
};

/** A slow, slightly different float per dot (deterministic: same on server and client). */
function floatStyle(i: number): Record<string, string | number> {
  return {
    "--float-dur": `${(7.2 + ((i * 1.37) % 2.6)).toFixed(2)}s`,
    "--float-delay": `${(-(i * 1.9) % 7).toFixed(2)}s`,
    "--float-x": `${i % 2 === 0 ? 3 : -3}px`,
    "--float-y": `${i % 3 === 0 ? -6 : -4.5}px`,
  };
}

function nodeProps(d: HubDot, i: number) {
  return {
    "data-id": d.fn.id,
    "data-label": d.labelSide,
    "data-tip": d.tipSide,
    style: {
      "--x": d.left,
      "--y": d.top,
      "--i": i,
      ...floatStyle(i),
    } as CSSProperties,
  };
}

function DotLink({ d, i, lang, badge }: { d: HubDot; i: number; lang: Lang; badge: string }) {
  const f = d.fn as PrompteaFunction & { path: string };
  const cardId = `hub-tip-${f.id}`;
  return (
    <li className="hub-node" data-primary={f.primary ? "" : undefined} {...nodeProps(d, i)}>
      <div className="hub-float">
        <Link href={functionHref(lang, f)} className="hub-dot" aria-describedby={cardId} data-magnetic="0.3" data-magnetic-max={f.primary ? "16" : "12"}>
          <span className="hub-bubble" aria-hidden="true">
            {f.primary ? <span className="hub-ring" /> : null}
            <HubIcon id={f.id} className="hub-icon" />
          </span>
          <span className="hub-label">
            <span className="hub-title">{f.title[lang]}</span>
            {f.badge === "new" ? <span className="hub-badge">{badge}</span> : null}
          </span>
        </Link>
        <p className="hub-tip" id={cardId}>
          {f.body[lang]}
        </p>
      </div>
    </li>
  );
}

export default function Hub({ lang, dict, children }: Props) {
  const dots = hubDots(FUNCTIONS);

  return (
    <div className="hub" data-bubbles-keepout="110" data-bubbles-calm="">
      <HubMotion />
      <div
        className="hub-stage"
        style={{ "--dot-r": DOT_R.regular, "--dot-r-primary": DOT_R.primary } as CSSProperties}
      >
        {/* The radiating lines (radial layout only). One base stroke that draws in, one faint pulse that travels out. */}
        <svg className="hub-lines" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
          {dots.map((d, i) => (
            <g key={d.fn.id} className="hub-line" data-id={d.fn.id} style={{ "--i": i } as CSSProperties}>
              <line className="hub-line-base" pathLength={1} {...d.line} />
              <line className="hub-line-pulse" pathLength={1} {...d.line} />
            </g>
          ))}
        </svg>

        <div className="hub-center">
          {children}
        </div>

        <nav aria-label={dict.aria} className="hub-nav">
          <ul className="hub-dots" role="list">
            {dots.map((d, i) => {
              if (!d.fn.children) return <DotLink key={d.fn.id} d={d} i={i} lang={lang} badge={dict.badgeNew} />;
              const items: HubGroupChild[] = hubFan(d.fn.children, d)
                .filter((c) => c.fn.path)
                .map((c) => ({
                  id: c.fn.id,
                  href: functionHref(lang, { path: c.fn.path as string }),
                  title: c.fn.title[lang],
                  body: c.fn.body[lang],
                  dx: c.dx,
                  dy: c.dy,
                  angle: c.angle,
                  length: c.length,
                }));
              return (
                <HubGroup
                  key={d.fn.id}
                  title={d.fn.title[lang]}
                  body={d.fn.body[lang]}
                  icon={<HubIcon id={d.fn.id} className="hub-icon" />}
                  showLabel={dict.resourcesToggle}
                  hideLabel={dict.resourcesHide}
                  items={items}
                  nodeProps={nodeProps(d, i)}
                />
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
