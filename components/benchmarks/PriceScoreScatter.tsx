"use client";

// components/benchmarks/PriceScoreScatter.tsx
//
// v1.8.0 — price vs. score scatter for ONE benchmark, in plain SVG. X is the
// input price (US$ per million tokens) on a log axis — prices span several
// orders of magnitude — and Y is the benchmark score. The dashed line joins
// the models nobody beats on both axes at once (the cost/performance
// frontier). Models without a price are NOT plotted (they are counted in a
// note): a missing price is never drawn as 0.
//
// Interaction: hover/tap a point for a tooltip; keyboard users focus the
// chart and use ←/→ (or ↑/↓) to step through the models from cheapest to
// priciest, Home/End to jump, Esc to clear. The active model is also written
// into an aria-live status line, and the complete data lives in the table
// below the chart. The plot itself is role="img" with a textual description.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { logScale, niceTicks, providerColor, providerShape, type PricePoint } from "@/lib/benchmarks/chart";
import ProviderMark, { markPath } from "./ProviderMark";
import { formatPrice } from "@/lib/benchmarks/normalize";
import type { BenchmarkDef } from "@/lib/benchmarks/catalog";
import { INTL_LOCALE, type Lang } from "@/lib/domain";

export type ScatterCopy = {
  title: string; // "{benchmark} vs. price"
  xAxis: string;
  yAxis: string;
  efficientLegend: string;
  keys: string;
  excluded: string; // "{n} models without a price are not shown."
  empty: string;
  desc: string; // "Scatter plot: {n} models …"
  score: string;
  inputPrice: string;
  outputPrice: string;
  rank: string;
  efficientBadge: string;
  perMillion: string;
};

/** Server/first-paint size; v2.0.0: on the client the plot takes its container's real width,
 *  so its text renders at true pixel sizes on phones and on wide screens alike. */
const W0 = 640;
const H0 = 340;
const M = { l: 46, r: 14, t: 14, b: 44 };
/** Approximate label metrics (11 px, weight 500) for the collision pass. */
const CHAR_W = 6.1;
const LABEL_H = 13;

function heightFor(w: number): number {
  return w < 560 ? Math.round(Math.max(280, w * 0.95)) : Math.round(Math.min(460, Math.max(340, w * 0.42)));
}

type Label = { id: string; name: string; x: number; y: number; anchor: "start" | "end" };

/**
 * v2.0.0 — frontier names without overlaps: each label tries above-right of its
 * point, then below, then the other side; a label that fits nowhere is left out
 * (the point keeps its tooltip, and the frontier is listed in the description).
 */
function placeLabels(items: Array<{ id: string; name: string; cx: number; cy: number }>, dots: Array<{ cx: number; cy: number }>, W: number, H: number): Label[] {
  const placed: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
  const out: Label[] = [];
  const pts = dots.map((p) => ({ x0: p.cx - 6, x1: p.cx + 6, y0: p.cy - 6, y1: p.cy + 6 }));
  const hit = (b: { x0: number; x1: number; y0: number; y1: number }) =>
    placed.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) ||
    pts.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  for (const p of items) {
    const w = p.name.length * CHAR_W;
    const prefersLeft = p.cx > W - 140;
    const sides: Array<"start" | "end"> = prefersLeft ? ["end", "start"] : ["start", "end"];
    let done = false;
    for (const anchor of sides) {
      for (const dy of [-9, 15, -23, 29]) {
        const x = anchor === "start" ? p.cx + 9 : p.cx - 9;
        const y = p.cy + dy;
        const box = anchor === "start" ? { x0: x, x1: x + w, y0: y - LABEL_H + 2, y1: y + 2 } : { x0: x - w, x1: x, y0: y - LABEL_H + 2, y1: y + 2 };
        if (box.x0 < M.l || box.x1 > W - 2 || box.y0 < 2 || box.y1 > H - M.b) continue;
        if (hit(box)) continue;
        placed.push(box);
        out.push({ id: p.id, name: p.name, x, y, anchor });
        done = true;
        break;
      }
      if (done) break;
    }
  }
  return out;
}

export default function PriceScoreScatter({
  points,
  excluded,
  def,
  lang,
  copy,
  activeId,
  onActive,
  onOpen,
  openLabel,
}: {
  points: PricePoint[];
  excluded: number;
  def: BenchmarkDef;
  lang: Lang;
  copy: ScatterCopy;
  activeId: string | null;
  onActive: (id: string | null) => void;
  /** v1.8.7 — opens the model's analysis (Enter on the focused chart, or the button under it). */
  onOpen?: (id: string) => void;
  /** "Analysis of {name}" */
  openLabel?: string;
}) {
  const uid = useId();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  // The last point clicked or reached with the keyboard: the "open its analysis" button stays for it.
  const [picked, setPicked] = useState<string | null>(null);
  const locale = INTL_LOCALE[lang];
  const [size, setSize] = useState({ w: W0, h: H0 });
  const W = size.w;
  const H = size.h;
  const hasPoints = points.length > 0;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      if (w < 200) return;
      const h = heightFor(w);
      setSize((cur) => (cur.w === w && cur.h === h ? cur : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasPoints]);

  const model = useMemo(() => {
    if (points.length === 0) return null;
    const x = logScale(points.map((p) => p.inputPerM));
    const scores = points.map((p) => p.score);
    const lo = Math.min(...scores);
    const hi = Math.max(...scores);
    const pad = Math.max((hi - lo) * 0.08, 1);
    const yMin = Math.max(0, lo - pad);
    const yMax = hi + pad;
    const yTicks = niceTicks(yMin, yMax, 4);
    // Rounded: Math.log10 differs in the last digits between Node and the browser, which would
    // otherwise trip a hydration mismatch on the SVG coordinates.
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const px = (v: number) => r2(M.l + x.at(v) * (W - M.l - M.r));
    const py = (v: number) => r2(H - M.b - ((v - yMin) / (yMax - yMin || 1)) * (H - M.t - M.b));
    const byPrice = [...points].sort((a, b) => a.inputPerM - b.inputPerM || b.score - a.score);
    const frontier = byPrice.filter((p) => p.efficient);
    const path = frontier.map((p, i) => `${i ? "L" : "M"}${px(p.inputPerM).toFixed(1)},${py(p.score).toFixed(1)}`).join(" ");
    const labels = placeLabels(
      [...frontier].sort((a, b) => b.score - a.score).map((p) => ({ id: p.modelId, name: p.name, cx: px(p.inputPerM), cy: py(p.score) })),
      points.map((p) => ({ cx: px(p.inputPerM), cy: py(p.score) })),
      W,
      H
    );
    return { x, yTicks, px, py, byPrice, frontier, path, labels };
  }, [points, W, H]);

  if (!model) {
    return <p className="surface-soft p-4 text-sm text-ink-muted">{copy.empty}</p>;
  }

  const { x, yTicks, px, py, byPrice, frontier, path, labels } = model;
  const active = points.find((p) => p.modelId === activeId) ?? null;
  const providers = [...new Map(points.map((p) => [p.provider, p.providerLabel])).entries()];

  const fmtScore = (v: number) =>
    def.metric === "accuracy" || def.metric === "f1" ? `${v.toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%` : v.toLocaleString(locale, { maximumFractionDigits: def.metric === "elo" ? 0 : 1 });

  function onKeyDown(e: React.KeyboardEvent) {
    const i = active ? byPrice.findIndex((p) => p.modelId === active.modelId) : -1;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = Math.min(byPrice.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = i <= 0 ? 0 : i - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = byPrice.length - 1;
    else if (e.key === "Escape") {
      onActive(null);
      return;
    } else if ((e.key === "Enter" || e.key === " ") && active && onOpen) {
      e.preventDefault();
      onOpen(active.modelId);
      return;
    } else return;
    e.preventDefault();
    onActive(byPrice[next].modelId);
    setPicked(byPrice[next].modelId);
  }

  const statusText = active
    ? `${active.name}, ${active.providerLabel}. ${copy.score}: ${fmtScore(active.score)}. ${copy.inputPrice}: ${formatPrice(active.inputPerM, lang)}${active.outputPerM !== null ? `, ${copy.outputPrice}: ${formatPrice(active.outputPerM, lang)}` : ""}.${active.efficient ? ` ${copy.efficientBadge}.` : ""}`
    : "";

  const desc = copy.desc
    .replace("{n}", String(points.length))
    .replace("{benchmark}", def.label[lang])
    .replace("{m}", String(frontier.length))
    .replace("{frontier}", frontier.map((p) => `${p.name} (${fmtScore(p.score)}, ${formatPrice(p.inputPerM, lang)})`).join("; "));

  // Tooltip placement as % of the box so it scales with the SVG.
  const tipLeft = active ? (px(active.inputPerM) / W) * 100 : 0;
  const tipTop = active ? (py(active.score) / H) * 100 : 0;
  const flipX = tipLeft > 60;

  return (
    <div>
      <div
        ref={wrapRef}
        tabIndex={0}
        role="group"
        aria-label={`${copy.title}. ${copy.keys}`}
        aria-describedby={`${uid}-status`}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
        }}
        className="bm-plot relative rounded-xl focus-visible:outline-offset-4"
        data-focused={focused || undefined}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={copy.title} aria-describedby={`${uid}-desc`}>
          <desc id={`${uid}-desc`}>{desc}</desc>

          {/* Grid + axes */}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={M.l} x2={W - M.r} y1={py(t)} y2={py(t)} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <text x={M.l - 8} y={py(t) + 4} textAnchor="end" fontSize="11" fill="var(--ink-faint)" className="tabular-nums">
                {t.toLocaleString(locale)}
              </text>
            </g>
          ))}
          {x.ticks.map((t) => (
            <g key={`x${t}`}>
              <line x1={px(t)} x2={px(t)} y1={M.t} y2={H - M.b} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <text x={px(t)} y={H - M.b + 17} textAnchor="middle" fontSize="11" fill="var(--ink-faint)" className="tabular-nums">
                {t >= 1 ? `$${t.toLocaleString(locale)}` : `$${t.toLocaleString(locale, { maximumFractionDigits: 3 })}`}
              </text>
            </g>
          ))}
          <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" fontSize={W < 480 ? 10 : 11.5} fill="var(--ink-faint)">
            {copy.xAxis}
          </text>
          <text transform={`translate(11 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fill="var(--ink-faint)">
            {copy.yAxis}
          </text>

          {/* Frontier line */}
          {frontier.length > 1 ? <path className="bm-frontier-line" d={path} fill="none" stroke="var(--ink-muted)" strokeWidth="1.25" strokeDasharray="4 4" /> : null}

          {/* Points */}
          {points.map((p) => {
            const isActive = p.modelId === activeId;
            const cx = px(p.inputPerM);
            const cy = py(p.score);
            return (
              <g key={p.modelId}>
                {/* generous hit area for pointer/touch */}
                <circle
                  cx={cx}
                  cy={cy}
                  r="13"
                  fill="transparent"
                  onMouseEnter={() => onActive(p.modelId)}
                  onMouseLeave={() => onActive(null)}
                  onClick={() => {
                    onActive(isActive ? null : p.modelId);
                    setPicked(p.modelId);
                  }}
                />
                {isActive ? <circle cx={cx} cy={cy} r="13" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" pointerEvents="none" /> : null}
                <path
                  className="bm-point"
                  d={markPath(providerShape(p.provider), cx, cy, isActive ? 7 : p.efficient ? 5.6 : 4.4)}
                  fill={providerColor(p.provider)}
                  fillOpacity={activeId && !isActive ? 0.35 : 1}
                  stroke={p.efficient || isActive ? "var(--ink)" : "#16161a"}
                  strokeWidth={p.efficient || isActive ? 1.5 : 1.25}
                  strokeOpacity={activeId && !isActive ? 0.4 : 1}
                  pointerEvents="none"
                />
              </g>
            );
          })}

          {/* Names for the frontier only (placed without overlaps), to keep the plot legible */}
          {labels.map((lb) => (
            <text
              key={`l${lb.id}`}
              x={lb.x}
              y={lb.y}
              textAnchor={lb.anchor}
              fontSize="11"
              fontWeight="500"
              fill="var(--ink)"
              fillOpacity={activeId && activeId !== lb.id ? 0.55 : 1}
              stroke="#1d1d21"
              strokeWidth="3"
              strokeLinejoin="round"
              paintOrder="stroke"
              pointerEvents="none"
            >
              {lb.name}
            </text>
          ))}
        </svg>

        {active ? (
          <div
            aria-hidden="true"
            className="bm-tip pointer-events-none absolute z-10 w-56 p-3 text-xs"
            style={{
              left: `${tipLeft}%`,
              top: `${tipTop}%`,
              transform: `translate(${flipX ? "calc(-100% - 12px)" : "12px"}, -50%)`,
            }}
          >
            <p className="font-medium text-ink">{active.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-ink-muted">
              <ProviderMark provider={active.provider} size={8} />
              {active.providerLabel}
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
              <dt className="text-ink-muted">{copy.score}</dt>
              <dd className="text-right font-medium text-ink">{fmtScore(active.score)}</dd>
              <dt className="text-ink-muted">{copy.inputPrice}</dt>
              <dd className="text-right text-ink">{formatPrice(active.inputPerM, lang)}</dd>
              <dt className="text-ink-muted">{copy.outputPrice}</dt>
              <dd className="text-right text-ink">{formatPrice(active.outputPerM, lang)}</dd>
              <dt className="text-ink-muted">{copy.rank}</dt>
              <dd className="text-right text-ink">#{active.rank}</dd>
            </dl>
            {active.efficient ? <p className="mt-2 border-t border-line pt-2 font-medium text-success">{copy.efficientBadge}</p> : null}
          </div>
        ) : null}
      </div>

      <p id={`${uid}-status`} className="sr-only" aria-live="polite">
        {statusText}
      </p>

      {onOpen && (picked ?? activeId) ? (
        (() => {
          const p = points.find((x) => x.modelId === (picked ?? activeId));
          return p ? (
            <p className="mt-4">
              <button type="button" className="btn btn-ghost h-9 px-4 text-sm" onClick={() => onOpen(p.modelId)} aria-haspopup="dialog">
                {openLabel ? openLabel.replace("{name}", p.name) : p.name} →
              </button>
            </p>
          ) : null;
        })()
      ) : null}

      <div className="bm-legend mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <svg width="22" height="8" aria-hidden="true">
            <line x1="0" y1="4" x2="22" y2="4" stroke="var(--ink-muted)" strokeWidth="1.25" strokeDasharray="4 4" />
          </svg>
          {copy.efficientLegend}
        </span>
        {providers.map(([id, label]) => (
          <span key={id} className="inline-flex items-center gap-1.5">
            <ProviderMark provider={id} size={10} />
            {label}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-faint">
        {copy.keys}
        {excluded > 0 ? ` ${copy.excluded.replace("{n}", String(excluded))}` : ""}
      </p>
    </div>
  );
}
