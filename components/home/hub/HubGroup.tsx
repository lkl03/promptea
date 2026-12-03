"use client";

// components/home/hub/HubGroup.tsx
//
// v2.0.0 — the Resources dot of the home hub: a disclosure button that fans out
// its children (Prompts, Guides, Models, Glossary, Library).
//
// The children are real links in the server HTML and stay in the DOM whatever
// the state, so crawlers and visitors without JavaScript see (and can follow)
// every one of them: before hydration the group is shown open. Once this
// island runs it marks the group `data-ready` and starts closed; closed
// children are visually folded into the dot by CSS and `inert` (not focusable,
// not announced). The button is a plain disclosure (aria-expanded +
// aria-controls), not a menu. Escape closes the group and returns focus to
// the button; a press outside closes it too.

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

export type HubGroupChild = {
  id: string;
  href: string;
  title: string;
  body: string;
  /** Fan offset from the group's dot and connector geometry (stage units). */
  dx: number;
  dy: number;
  angle: number;
  length: number;
};

type Props = {
  title: string;
  body: string;
  icon: ReactNode;
  /** Native tooltip of the button: "Show resources" / "Hide resources". */
  showLabel: string;
  hideLabel: string;
  items: HubGroupChild[];
  /** The <li>'s data/style hooks, shared with the link dots (position, float, sides). */
  nodeProps: { style: CSSProperties; "data-label": string; "data-tip": string; "data-id": string };
};

const noopSubscribe = () => () => {};

export default function HubGroup({ title, body, icon, showLabel, hideLabel, items, nodeProps }: Props) {
  const uid = useId();
  const listId = `${uid}-list`;
  const cardId = `${uid}-card`;
  const rootRef = useRef<HTMLLIElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  // False on the server and during hydration, true once this island runs: from
  // then on the group starts closed (the server HTML shows it open).
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    // Escape closes the group only while focus is inside it: elsewhere (the
    // prompt bar, the navbar's menus) it belongs to whatever has focus.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !rootRef.current?.contains(document.activeElement)) return;
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const expanded = !ready || open;

  return (
    <li
      ref={rootRef}
      className="hub-node hub-node-group"
      data-ready={ready || undefined}
      data-expanded={expanded ? "true" : "false"}
      {...nodeProps}
      // Focus leaving the group (Tab past its last child) closes it, like the navbar's menus.
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (open && next && !e.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <div className="hub-float">
        <button
          ref={buttonRef}
          type="button"
          className="hub-dot"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-describedby={cardId}
          title={expanded ? hideLabel : showLabel}
          onClick={() => setOpen((o) => !o)}
          data-magnetic="0.3"
          data-magnetic-max="12"
        >
          <span className="hub-bubble" aria-hidden="true">
            {icon}
          </span>
          <span className="hub-label">
            <span className="hub-title">{title}</span>
            <svg className="hub-chevron" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
        <p className="hub-tip" id={cardId}>
          {body}
        </p>
      </div>

      <ul id={listId} className="hub-children" role="list" inert={(ready && !open) || undefined}>
        {items.map((c, j) => (
          <li
            key={c.id}
            className="hub-child"
            data-id={c.id}
            style={
              {
                "--dx": c.dx,
                "--dy": c.dy,
                "--a": `${c.angle}deg`,
                "--len": c.length,
                "--j": j,
              } as CSSProperties
            }
          >
            <span className="hub-child-line" aria-hidden="true" />
            <Link href={c.href} className="hub-child-dot" aria-describedby={`${uid}-c${j}`} data-magnetic="0.25" data-magnetic-max="8">
              <span className="hub-child-pin" aria-hidden="true" />
              <span className="hub-child-title">{c.title}</span>
            </Link>
            <p className="hub-child-tip" id={`${uid}-c${j}`}>
              {c.body}
            </p>
          </li>
        ))}
      </ul>
    </li>
  );
}
