"use client";

// v2.0.0: a quiet glass placeholder (only rendered when ads are enabled).
export default function AdSlot({ label }: { label: string }) {
  if (process.env.NEXT_PUBLIC_ENABLE_ADS !== "true") return null;

  return (
    <div className="surface p-5 text-sm">
      <div className="az-kicker">{label}</div>
      <div className="mt-2 text-xs text-ink-faint">300x600 / Responsive</div>
    </div>
  );
}
