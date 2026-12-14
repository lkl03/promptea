// lib/mcps/fetchRepo.ts
//
// v2.1.0 — reads a repository's README, package.json and LICENSE for the MCP
// form's autofill. It runs in the VISITOR'S BROWSER: raw.githubusercontent.com
// allows any origin (Access-Control-Allow-Origin: *), so Promptea's server
// never requests a URL a visitor typed (no SSRF surface, no function time).
//
// Only raw.githubusercontent.com is ever requested, at URLs rebuilt from the
// validated owner/repo/folder (lib/mcps/github.ts); each file is capped in
// size and time, and a response that ends anywhere else is dropped. The text
// is then only parsed (lib/mcps/autofill.ts), never run.

import { rawFileUrl, type GithubRepoRef } from "./github";
import type { RepoFiles } from "./autofill";

export const REPO_FETCH_LIMITS = {
  readmeBytes: 512 * 1024,
  packageJsonBytes: 64 * 1024,
  licenseBytes: 64 * 1024,
  timeoutMs: 8000,
} as const;

const RAW_HOST = "raw.githubusercontent.com";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Reads at most `maxBytes` of a response body (the rest is cancelled). */
async function readCapped(res: Response, maxBytes: number): Promise<string | null> {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!res.body) {
    const text = await res.text();
    return text.length > maxBytes ? null : text;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(all);
}

/** One raw file, or null (missing, too big, slow, or served from another host). */
export async function fetchRawFile(ref: GithubRepoRef, file: string, maxBytes: number, fetchImpl: FetchLike = fetch): Promise<string | null> {
  const url = rawFileUrl(ref, file);
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(REPO_FETCH_LIMITS.timeoutMs),
    });
    if (!res.ok) return null;
    if (res.url && new URL(res.url).hostname !== RAW_HOST) return null;
    return await readCapped(res, maxBytes);
  } catch {
    return null;
  }
}

/** README (README.md, then readme.md), package.json and LICENSE, fetched in parallel. */
export async function fetchRepoFiles(ref: GithubRepoRef, fetchImpl: FetchLike = fetch): Promise<RepoFiles & { reachable: boolean }> {
  const [readmeUpper, packageJson, license] = await Promise.all([
    fetchRawFile(ref, "README.md", REPO_FETCH_LIMITS.readmeBytes, fetchImpl),
    fetchRawFile(ref, "package.json", REPO_FETCH_LIMITS.packageJsonBytes, fetchImpl),
    fetchRawFile(ref, "LICENSE", REPO_FETCH_LIMITS.licenseBytes, fetchImpl),
  ]);
  const readme = readmeUpper ?? (await fetchRawFile(ref, "readme.md", REPO_FETCH_LIMITS.readmeBytes, fetchImpl));
  return { readme, packageJson, license, reachable: Boolean(readme || packageJson || license) };
}
