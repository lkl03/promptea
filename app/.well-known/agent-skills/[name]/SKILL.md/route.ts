// /.well-known/agent-skills/{name}/SKILL.md — v1.9.1. One Agent Skill, as markdown with YAML
// frontmatter. The bytes served here are the ones the index's digest is computed from.

import { DISCOVERY_CORS } from "@/lib/agentReady/discovery";
import { SKILL_CONTENT_TYPE, skillMarkdown, skillNames } from "@/lib/agentReady/skills";
import { getSiteUrl } from "@/lib/seo/site";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return skillNames().map((name) => ({ name }));
}

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const body = skillMarkdown(name, getSiteUrl());
  if (body === null) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(body, { headers: { ...DISCOVERY_CORS, "Content-Type": SKILL_CONTENT_TYPE } });
}
