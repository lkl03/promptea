// /.well-known/mcp/server-card.json — v1.9.1. The MCP Server Card at the well-known path
// scanners probe (Cloudflare's isitagentready.com, and Promptea's own Agent-Ready audit).
// The canonical SEP-2127 card stays next to the endpoint, at /api/mcp/server-card; this
// document is that card plus the fields the well-known readers look for. See
// wellKnownServerCard() in lib/agentReady/discovery.ts.

import { createHash } from "node:crypto";

import { DISCOVERY_CORS, wellKnownServerCard } from "@/lib/agentReady/discovery";
import { getSiteUrl } from "@/lib/seo/site";

export const dynamic = "force-static";

export function GET() {
  const body = JSON.stringify(wellKnownServerCard(getSiteUrl()), null, 2) + "\n";
  return new Response(body, {
    headers: { ...DISCOVERY_CORS, "Content-Type": "application/json; charset=utf-8", ETag: `"${createHash("sha256").update(body).digest("hex").slice(0, 32)}"` },
  });
}
