// lib/mcps/runChecks.ts
//
// v2.1.4 — lib/mcps/checks.ts with the server's fetch and the verified list,
// shared by the submit route and the daily re-check.
//
// MCP_CHECKS_ORIGIN points the four hosts at a local fixture server for
// scripts/release/mcp-e2e.mjs. It only counts together with MCP_STORE=memory,
// which lib/mcps/server.ts refuses on Vercel.

import "server-only";

import { CHECK_HOSTS, checkSubmission, type CheckInput, type CheckResult, type FetchLike } from "./checks";
import { SEED_MCPS } from "./seed";

const serverFetch: FetchLike = (url, init) => {
  const u = new URL(url);
  if (u.protocol !== "https:" || !(CHECK_HOSTS as readonly string[]).includes(u.hostname)) throw new Error("host not allowed");
  const fixture = process.env.MCP_STORE === "memory" && !process.env.VERCEL ? process.env.MCP_CHECKS_ORIGIN : undefined;
  return fetch(fixture ? `${fixture}/${u.hostname}${u.pathname}` : url, init);
};

export function runChecks(input: CheckInput): Promise<CheckResult> {
  return checkSubmission(input, SEED_MCPS, serverFetch);
}
