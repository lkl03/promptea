// lib/agentReady/weights.ts
//
// v1.9.0 — what each check is worth. Its own module (no other imports than the
// ids) so the browser can use the weights without pulling in the checks.
// The 100 points are tilted on purpose toward what agents demonstrably use
// today; see checks.ts.

import type { CheckId, Tier } from "./types";

export const CHECK_WEIGHTS: Record<CheckId, number> = {
  "content.text": 12,
  "content.semantics": 6,
  "content.meta": 4,
  "content.weight": 3,
  "markdown.negotiation": 10,
  "markdown.twin": 7,
  "markdown.alternate": 3,
  "structured.jsonld": 8,
  "structured.types": 7,
  "structured.social": 5,
  "api.catalog": 4,
  "api.openapi": 3,
  "api.mcp": 5,
  "api.webmcp": 2,
  "api.skills": 1,
  "bots.robots": 3,
  "bots.ai-rules": 4,
  "bots.signals": 3,
  "discovery.sitemap": 4,
  "discovery.links": 3,
  "discovery.llms": 3,
};

/**
 * v1.9.3 — which half of the score each check belongs to (see Tier in types.ts).
 *
 * The line is the age and adoption of the convention, not its importance:
 *   core      published standards most well-built sites have had for years (HTML text
 *             without JavaScript, semantics, meta tags, page weight, JSON-LD and schema.org
 *             types, Open Graph, robots.txt, a sitemap);
 *   emerging  conventions written for agents since 2023 (markdown negotiation, .md twins and
 *             their announcement, llms.txt, the API catalog of RFC 9727, OpenAPI published for
 *             agents, MCP, WebMCP, Agent Skills, rules per AI bot, Content-Signal, Link headers
 *             that point agents to all of these).
 * A strong site that has not adopted the new conventions scores high on core and low on
 * emerging: what it lacks is early adoption, not quality. 52 + 48 = 100 (a test pins it).
 */
export const CHECK_TIER: Record<CheckId, Tier> = {
  "content.text": "core",
  "content.semantics": "core",
  "content.meta": "core",
  "content.weight": "core",
  "markdown.negotiation": "emerging",
  "markdown.twin": "emerging",
  "markdown.alternate": "emerging",
  "structured.jsonld": "core",
  "structured.types": "core",
  "structured.social": "core",
  "api.catalog": "emerging",
  "api.openapi": "emerging",
  "api.mcp": "emerging",
  "api.webmcp": "emerging",
  "api.skills": "emerging",
  "bots.robots": "core",
  "bots.ai-rules": "emerging",
  "bots.signals": "emerging",
  "discovery.sitemap": "core",
  "discovery.links": "emerging",
  "discovery.llms": "emerging",
};

/** Effort of each check's fix (S/M/L). Mirrors fixes.ts; a test keeps the two equal. */
export const CHECK_EFFORT: Record<CheckId, "S" | "M" | "L"> = {
  "content.text": "L",
  "content.semantics": "S",
  "content.meta": "S",
  "content.weight": "M",
  "markdown.negotiation": "M",
  "markdown.twin": "M",
  "markdown.alternate": "S",
  "structured.jsonld": "S",
  "structured.types": "M",
  "structured.social": "S",
  "api.catalog": "S",
  "api.openapi": "M",
  "api.mcp": "L",
  "api.webmcp": "S",
  "api.skills": "M",
  "bots.robots": "S",
  "bots.ai-rules": "S",
  "bots.signals": "S",
  "discovery.sitemap": "S",
  "discovery.links": "S",
  "discovery.llms": "S",
};
