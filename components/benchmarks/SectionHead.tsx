// components/benchmarks/SectionHead.tsx
//
// v2.0.0 — the head of each /benchmarks section: a quiet index number, a light
// Space Grotesk title and one line of intro (styles in
// app/styles/sections/benchmarks.css). Plus the chevron the dashboard's
// disclosures share.

export function SectionHead({
  index,
  id,
  title,
  intro,
  children,
}: {
  index: string;
  id: string;
  title: string;
  intro?: string;
  /** Extra lines under the intro, aligned with it (e.g. a "why" disclosure). */
  children?: React.ReactNode;
}) {
  return (
    <div className="bm-section-head" data-reveal>
      <span aria-hidden="true" className="bm-section-index">
        {index}
      </span>
      <h2 id={id} className="bm-h2">
        {title}
      </h2>
      {intro ? <p className="bm-section-intro">{intro}</p> : null}
      {children ? <div className="bm-section-extra">{children}</div> : null}
    </div>
  );
}

export function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="bm-disclosure-chevron h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}
