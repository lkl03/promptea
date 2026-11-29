// /.well-known/agent-skills/index.json — v1.9.1. The index of Promptea's Agent Skills
// (Agent Skills Discovery RFC v0.2.0). See lib/agentReady/skills.ts.

import { DISCOVERY_CORS } from "@/lib/agentReady/discovery";
import { skillsIndex } from "@/lib/agentReady/skills";
import { getSiteUrl } from "@/lib/seo/site";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(skillsIndex(getSiteUrl()), null, 2) + "\n", { headers: { ...DISCOVERY_CORS, "Content-Type": "application/json; charset=utf-8" } });
}
