// components/motion/Magnetic.tsx — v2.0.0. Marks its child area as magnetic.
//
// No JavaScript of its own (a server component is fine): MagneticField, mounted
// once in the root layout, moves every [data-magnetic] element toward the
// pointer. Wrapping keeps the magnet's `translate` off the child, so the child
// can use translate utilities or its own transforms freely.
//
//   <Magnetic strength={0.35} max={14}><a className="hub-dot" …>…</a></Magnetic>

import type { ElementType, ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Fraction of the pointer's distance from the centre (default 0.25). */
  strength?: number;
  /** Maximum travel in px (default 10). */
  max?: number;
  /** Wrapper element (default span, rendered inline-flex). */
  as?: ElementType;
  className?: string;
};

export default function Magnetic({ children, strength = 0.25, max = 10, as: Tag = "span", className }: Props) {
  return (
    <Tag data-magnetic={String(strength)} data-magnetic-max={String(max)} className={className ?? "inline-flex"}>
      {children}
    </Tag>
  );
}
