// components/analyzer/Step.tsx
//
// v2.0.0 — the numbered step heading of the analyzer console. The number sits
// in a small dial that turns into a check once the step is complete (CSS
// transition on [data-done], sections/analyzer.css). Purely presentational:
// the number is decorative, the label is real text (and can label a control
// through `id` / htmlFor).

import type { ReactNode } from "react";

function Check() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

export default function Step({
  n,
  done = false,
  id,
  htmlFor,
  hint,
  children,
  className = "",
}: {
  n: number;
  done?: boolean;
  id?: string;
  /** Render as a <label> for this control id. */
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const inner = (
    <>
      <span className="az-step-n" aria-hidden="true">
        <span>{String(n).padStart(2, "0")}</span>
        <Check />
      </span>
      <span>
        {children}
        {hint ? <span className="az-step-hint"> · {hint}</span> : null}
      </span>
    </>
  );
  return htmlFor ? (
    <label id={id} htmlFor={htmlFor} className={["az-step", className].join(" ")} data-done={done}>
      {inner}
    </label>
  ) : (
    <div id={id} className={["az-step", className].join(" ")} data-done={done}>
      {inner}
    </div>
  );
}
