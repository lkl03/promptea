// components/benchmarks/ProviderMark.tsx
//
// v2.0.0 — the provider swatch used by every legend and row of the benchmarks
// dashboard: the provider's colour AND its shape (lib/benchmarks/chart.ts), so
// the ten desaturated Pure Glass colours stay distinguishable without relying
// on hue alone. Decorative (aria-hidden): the provider's name is always
// printed next to it. `markPath` is shared with the scatter, whose points are
// drawn with the same shapes.

import { providerColor, providerShape, type ProviderShape } from "@/lib/benchmarks/chart";

/** SVG path of a shape centred on (cx, cy) with "radius" r (area roughly matched across shapes). */
export function markPath(shape: ProviderShape, cx: number, cy: number, r: number): string {
  const f = (n: number) => Math.round(n * 100) / 100;
  if (shape === "square") {
    const s = r * 0.9;
    return `M${f(cx - s)},${f(cy - s)}H${f(cx + s)}V${f(cy + s)}H${f(cx - s)}Z`;
  }
  if (shape === "diamond") {
    const s = r * 1.22;
    return `M${f(cx)},${f(cy - s)}L${f(cx + s)},${f(cy)}L${f(cx)},${f(cy + s)}L${f(cx - s)},${f(cy)}Z`;
  }
  if (shape === "triangle") {
    const s = r * 1.3;
    return `M${f(cx)},${f(cy - s)}L${f(cx + s * 0.95)},${f(cy + s * 0.68)}L${f(cx - s * 0.95)},${f(cy + s * 0.68)}Z`;
  }
  return `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1,0 ${f(-r * 2)},0Z`;
}

export default function ProviderMark({
  provider,
  color,
  shape,
  size = 10,
  className = "",
}: {
  provider?: string;
  /** Overrides (comparison series, the grouped "other" slice). */
  color?: string;
  shape?: ProviderShape;
  size?: number;
  className?: string;
}) {
  const c = color ?? (provider ? providerColor(provider) : "var(--ink-faint)");
  const s = shape ?? (provider ? providerShape(provider) : "circle");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      width={size}
      height={size}
      className={["bm-mark inline-block shrink-0 align-middle", className].join(" ")}
    >
      <path d={markPath(s, 6, 6, 4.4)} fill={c} />
    </svg>
  );
}
