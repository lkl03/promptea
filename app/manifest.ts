// app/manifest.ts — v1.8.0. Web app manifest (installable / "add to home screen").
// Icons are derived from the mascot by scripts/brand/build-brand-assets.mjs.

import type { MetadataRoute } from "next";

import { MANIFEST_DESCRIPTION } from "@/lib/brand/slogan";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Promptea",
    short_name: "Promptea",
    description: MANIFEST_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    // v2.0.0: the Pure Glass canvas (same as viewport.themeColor in app/[lang]/layout.tsx).
    background_color: "#0e0e10",
    theme_color: "#0e0e10",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
