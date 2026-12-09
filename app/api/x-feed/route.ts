// app/api/x-feed/route.ts
//
// v2.0.0 (pre-release cost review) — Promptea's latest posts on X, for the
// sidebar (components/SideNav.tsx fetches this once, after the page is idle).
//
// Why a route and not a prop of the layout: read in the layout, the cached feed
// made every page of the site inherit its two-hour revalidation (pages that
// were fully static began to regenerate on traffic) and let a build with ~450
// prerendered pages ask the provider many times at once. Here it is one static
// document: built once per deploy, regenerated at most every two hours, and
// served from the CDN whatever the traffic. No input reaches it (no params, no
// query is read), so there is nothing a caller can vary to force a new upstream
// call. getXFeed() never throws; an outage is an empty list.

import { NextResponse } from "next/server";
import { getXFeed } from "@/lib/social/server";

export const runtime = "nodejs";
export const dynamic = "force-static";
// Must be a literal: lib/social/feed.ts FEED_REVALIDATE_SECONDS (test-enforced).
export const revalidate = 7200;

export const SIDEBAR_POSTS = 5;

export async function GET() {
  const feed = await getXFeed();
  const posts = feed.posts.slice(0, SIDEBAR_POSTS).map((p) => ({ id: p.id, url: p.url, text: p.text, createdAt: p.createdAt, dateOnly: Boolean(p.dateOnly) }));
  return NextResponse.json({ posts }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=7200, stale-while-revalidate=86400" } });
}
