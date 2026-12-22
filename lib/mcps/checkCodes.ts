// lib/mcps/checkCodes.ts — v2.1.4. Why a submission may not be listed. Apart
// from lib/mcps/checks.ts so the form can name them without loading the checks.

export const CHECK_CODES = [
  "repo_unreadable",
  "not_mcp",
  "command_not_allowed",
  "unsafe_args",
  "package_unknown",
  "package_not_in_repo",
  "package_other_repo",
  "package_deprecated",
  "malware",
  "url_not_in_repo",
  "url_not_allowed",
  "suspicious_text",
  "name_taken",
] as const;
export type CheckCode = (typeof CHECK_CODES)[number];

export const isCheckCode = (v: unknown): v is CheckCode => typeof v === "string" && (CHECK_CODES as readonly string[]).includes(v);
