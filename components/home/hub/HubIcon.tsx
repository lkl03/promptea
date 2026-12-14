// components/home/hub/HubIcon.tsx
//
// v2.0.0 — one quiet line icon per function, drawn on a 24-unit grid with the
// same stroke as the rest of the UI (currentColor, round caps). Decorative:
// every icon is aria-hidden, the dot's label names the function.

import type { FunctionId } from "@/lib/functions";

const PATHS: Partial<Record<FunctionId, React.ReactNode>> = {
  // A score gauge.
  analyzer: (
    <>
      <path d="M4.5 16.5a7.5 7.5 0 0 1 15 0" />
      <path d="M12 16.5l3.6-4.4" />
      <circle cx="12" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
      <path d="M7.2 11.4l.9.8M12 9v1.2M16.8 11.4l-.9.8" />
    </>
  ),
  // A crosshair: the one model that fits.
  "best-ai": (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  // A small tree of steps.
  flow: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="19" r="2" />
      <path d="M12 7v4.5M12 11.5H6V17M12 11.5h6V17" />
    </>
  ),
  // A page with a check: readable by agents.
  "agent-ready": (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M3.5 8.5h17" />
      <path d="M9 14l2 2 4-4.2" />
    </>
  ),
  // A plug: a server your agent connects to.
  mcps: (
    <>
      <path d="M9 3.5v4M15 3.5v4" />
      <path d="M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0z" />
      <path d="M12 16v4.5" />
    </>
  ),
  // A news page.
  daily: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 12.5h8M8 16h5" />
    </>
  ),
  // Ranked bars.
  benchmarks: (
    <>
      <path d="M4 20h16" />
      <path d="M6.5 20v-6M10.5 20V7M14.5 20v-9M18.5 20v-4" />
    </>
  ),
  // A grid of shelves.
  resources: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
    </>
  ),
};

export default function HubIcon({ id, className }: { id: FunctionId; className?: string }) {
  const body = PATHS[id];
  if (!body) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {body}
    </svg>
  );
}
