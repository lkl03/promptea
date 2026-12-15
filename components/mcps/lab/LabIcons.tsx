// components/mcps/lab/LabIcons.tsx
//
// v2.1.1 — the MCP Lab's icons: one per block kind, plus the small controls of
// a block on the canvas. Inline SVG on a 20×20 grid, stroked with currentColor,
// always decorative (the control or the block carries the name).

import type { BlockKind } from "@/lib/mcps/creator/spec";

const PATHS: Record<BlockKind, React.ReactNode> = {
  read_file: (
    <>
      <path d="M11.5 2.5H6A1.5 1.5 0 0 0 4.5 4v12A1.5 1.5 0 0 0 6 17.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5z" />
      <path d="M11.5 2.5v4h4M7.5 10.5h5M7.5 13.5h3.5" />
    </>
  ),
  write_file: (
    <>
      <path d="M10 17.5H6A1.5 1.5 0 0 1 4.5 16V4A1.5 1.5 0 0 1 6 2.5h5.5l4 4V9" />
      <path d="M11.5 2.5v4h4M12 17.5l.6-2.6 4-4a1.1 1.1 0 0 1 1.6 1.6l-4 4z" />
    </>
  ),
  call_api: (
    <>
      <path d="M6.5 6.5L3 10l3.5 3.5M13.5 6.5L17 10l-3.5 3.5M11.3 4.5l-2.6 11" />
    </>
  ),
  search: (
    <>
      <circle cx="9" cy="9" r="5.2" />
      <path d="M13 13l4 4" />
    </>
  ),
  fetch_page: (
    <>
      <circle cx="10" cy="10" r="7.2" />
      <path d="M2.8 10h14.4M10 2.8c2.2 2 3.2 4.4 3.2 7.2s-1 5.2-3.2 7.2c-2.2-2-3.2-4.4-3.2-7.2s1-5.2 3.2-7.2z" />
    </>
  ),
  transform: (
    <>
      <path d="M3.5 6.5h11M11.5 3.5l3 3-3 3M16.5 13.5h-11M8.5 10.5l-3 3 3 3" />
    </>
  ),
  database: (
    <>
      <ellipse cx="10" cy="5" rx="6" ry="2.5" />
      <path d="M4 5v10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5M4 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" />
    </>
  ),
  notify: (
    <>
      <path d="M17 3L8.6 11.4M17 3l-5.2 14-3.2-5.6L3 8.200z" />
    </>
  ),
  custom: (
    <>
      <rect x="3.5" y="3.5" width="13" height="13" rx="3" strokeDasharray="2.6 2.6" />
      <path d="M10 7v6M7 10h6" />
    </>
  ),
};

export function BlockIcon({ kind, size = 20 }: { kind: BlockKind; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[kind]}
    </svg>
  );
}

const CONTROLS = {
  grip: <path d="M7.5 5.5h.01M12.5 5.5h.01M7.5 10h.01M12.5 10h.01M7.5 14.5h.01M12.5 14.5h.01" strokeWidth="2.2" />,
  up: <path d="M5.5 12l4.5-4.5 4.5 4.5" />,
  down: <path d="M5.5 8l4.5 4.5L14.500 8" />,
  remove: <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />,
  plus: <path d="M10 4.5v11M4.5 10h11" />,
  download: <path d="M10 3.5v9M6 9l4 4 4-4M4 16.500h12" />,
  check: <path d="M4.500 10.5l3.500 3.500 7.500-8.500" />,
} as const;

export function ControlIcon({ name, size = 16 }: { name: keyof typeof CONTROLS; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {CONTROLS[name]}
    </svg>
  );
}
