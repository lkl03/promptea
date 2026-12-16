// lib/mcps/schema.ts
//
// v2.1.0 — what the public form may send. Every field has a length cap, every
// list a size cap, and the free-text fields lose control characters. The
// install command is checked for shape only (a program name and plain
// arguments): it is shown to readers after a person approves the entry, and
// Promptea never runs it.
//
// Pure (zod only): the route validates with it and the form reuses the limits.

import { z } from "zod";

import { LANGS } from "@/lib/domain";
import { parseGithubRepoUrl, githubRepoUrl } from "./github";
import { clientFits, MCP_CATEGORIES, MCP_CLIENTS, MCP_TRANSPORTS } from "./types";

export const SUBMISSION_LIMITS = {
  name: 80,
  description: 600,
  author: 80,
  license: 40,
  tools: 60,
  toolName: 64,
  toolDescription: 300,
  command: 64,
  args: 20,
  arg: 200,
  env: 10,
  url: 300,
} as const;

const L = SUBMISSION_LIMITS;

/** Collapses whitespace and drops control characters (incl. bidi overrides). */
export function cleanText(s: string): string {
  return s
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const text = (max: number, min = 1) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(min).max(max));

export const TOOL_NAME_RE = /^[A-Za-z0-9_.-]{1,64}$/;
export const COMMAND_RE = /^[A-Za-z0-9._@/+-]{1,64}$/;
export const ENV_NAME_RE = /^[A-Z_][A-Z0-9_]{0,63}$/;
export const HEADER_NAME_RE = /^[A-Za-z0-9-]{1,64}$/;

export const ToolSchema = z.object({
  name: z.string().trim().regex(TOOL_NAME_RE),
  description: text(L.toolDescription, 0),
});

const ArgSchema = z
  .string()
  .max(L.arg)
  .refine((a) => !/[\u0000-\u001f\u007f]/.test(a), "control characters");

/** https only, no credentials, no port, a dotted host name: the shape of a public endpoint. */
function isHttpsEndpoint(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export const InstallSchema = z.discriminatedUnion("transport", [
  z.object({
    transport: z.literal("stdio"),
    command: z.string().trim().regex(COMMAND_RE),
    args: z.array(ArgSchema).max(L.args),
    env: z.array(z.string().trim().regex(ENV_NAME_RE)).max(L.env).optional(),
  }),
  z.object({
    transport: z.literal("http"),
    url: z.string().trim().max(L.url).refine(isHttpsEndpoint, "https endpoint"),
    header: z.string().trim().regex(HEADER_NAME_RE).optional(),
  }),
]);

export const RepoUrlSchema = z
  .string()
  .max(L.url)
  .transform((s, ctx) => {
    try {
      return githubRepoUrl(parseGithubRepoUrl(s));
    } catch {
      ctx.addIssue({ code: "custom", message: "github_repo" });
      return z.NEVER;
    }
  });

export const SubmissionSchema = z
  .object({
    repoUrl: RepoUrlSchema,
    name: text(L.name),
    description: text(L.description, 10),
    author: text(L.author),
    license: text(L.license),
    category: z.enum(MCP_CATEGORIES),
    clients: z.array(z.enum(MCP_CLIENTS)).min(1).max(MCP_CLIENTS.length),
    transport: z.enum(MCP_TRANSPORTS),
    install: InstallSchema,
    tools: z.array(ToolSchema).max(L.tools),
    lang: z.enum(LANGS),
    /** Honeypot: people never see it, scripts fill it. */
    website: z.string().max(200).optional(),
  })
  .refine((s) => s.install.transport === s.transport, { path: ["install"], message: "transport mismatch" })
  .refine((s) => new Set(s.tools.map((t) => t.name)).size === s.tools.length, { path: ["tools"], message: "duplicate tool" })
  // A remote-only client (ChatGPT) cannot start a local server: it is dropped, not rejected.
  .transform((s) => ({ ...s, clients: [...new Set(s.clients)].filter((c) => clientFits(c, s.transport)) }))
  .refine((s) => s.clients.length > 0, { path: ["clients"], message: "no client fits the transport" });

export type Submission = z.infer<typeof SubmissionSchema>;
