// lib/mcps/github.ts
//
// v2.1.0 — the only URLs the MCP form accepts: a public GitHub repository, or
// a folder of one (a monorepo such as modelcontextprotocol/servers). The URL is
// parsed and rebuilt from validated parts; nothing the visitor typed is used
// as-is to make a request. Files are then read from raw.githubusercontent.com
// (lib/mcps/inspect.ts), never cloned, installed or run.
//
// Pure: safe on the client (the form validates as you type) and the server.

export type GithubRepoRef = {
  owner: string;
  repo: string;
  /** Branch or tag from a /tree/{ref}/… URL; undefined = the default branch. */
  ref?: string;
  /** Folder inside the repository, without leading or trailing slashes. */
  path?: string;
};

export type GithubUrlError = "invalid_url" | "not_github" | "not_repo";

export class GithubUrlParseError extends Error {
  code: GithubUrlError;
  constructor(code: GithubUrlError) {
    super(code);
    this.name = "GithubUrlParseError";
    this.code = code;
  }
}

/** GitHub's own rules for user and organization names. */
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const NAME = /^[A-Za-z0-9._-]{1,100}$/;
const MAX_URL = 300;
const MAX_FOLDER_DEPTH = 6;
/** github.com paths that are not repositories. */
const RESERVED_OWNERS = new Set(["about", "apps", "collections", "enterprise", "explore", "features", "issues", "login", "marketplace", "new", "notifications", "orgs", "organizations", "pricing", "pulls", "search", "settings", "sponsors", "topics", "trending", "users"]);

const safeSegment = (s: string) => NAME.test(s) && s !== "." && s !== "..";

/**
 * Parses `https://github.com/{owner}/{repo}` (optionally `/tree/{ref}/{folder}`).
 * Accepts a missing scheme and `www.`; drops `.git`, the query and the fragment.
 * Throws GithubUrlParseError.
 */
export function parseGithubRepoUrl(input: string): GithubRepoRef {
  const raw = (input ?? "").trim();
  if (!raw || raw.length > MAX_URL || /[\s\u0000-\u001f\\]/.test(raw)) throw new GithubUrlParseError("invalid_url");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new GithubUrlParseError("invalid_url");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new GithubUrlParseError("not_github");
  if (url.username || url.password || url.port) throw new GithubUrlParseError("not_github");
  const host = url.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") throw new GithubUrlParseError("not_github");

  const parts = url.pathname.split("/").filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      throw new GithubUrlParseError("invalid_url");
    }
  });
  if (parts.length < 2) throw new GithubUrlParseError("not_repo");
  const [owner, rawRepo, kind, ref, ...folder] = parts;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (!OWNER.test(owner) || RESERVED_OWNERS.has(owner.toLowerCase())) throw new GithubUrlParseError("not_repo");
  if (!safeSegment(repo)) throw new GithubUrlParseError("not_repo");

  if (kind === undefined) return { owner, repo };
  // Only a folder view (/tree/…) points at a server; a file (/blob/…), an issue or a PR does not.
  if (kind !== "tree" || !ref || !safeSegment(ref)) throw new GithubUrlParseError("not_repo");
  if (folder.length > MAX_FOLDER_DEPTH || !folder.every(safeSegment)) throw new GithubUrlParseError("not_repo");
  return folder.length ? { owner, repo, ref, path: folder.join("/") } : { owner, repo, ref };
}

/** The canonical URL of a parsed reference (what is stored and shown). */
export function githubRepoUrl(r: GithubRepoRef): string {
  const base = `https://github.com/${r.owner}/${r.repo}`;
  if (!r.ref) return base;
  return r.path ? `${base}/tree/${r.ref}/${r.path}` : `${base}/tree/${r.ref}`;
}

/** Normalizes any accepted spelling to the canonical URL; throws like parseGithubRepoUrl. */
export function normalizeGithubRepoUrl(input: string): string {
  return githubRepoUrl(parseGithubRepoUrl(input));
}

/**
 * v2.1.4: the URL a community entry links to. A folder is shown on the default
 * branch, whatever branch or commit was typed (a fork's commit also opens under
 * the original repository's address).
 */
export function publicRepoUrl(r: GithubRepoRef): string {
  return githubRepoUrl({ owner: r.owner, repo: r.repo, ...(r.path ? { ref: "HEAD", path: r.path } : {}) });
}

/**
 * One key per server, whatever the branch and letter case: GitHub names are
 * case-insensitive, folders are not. Used to refuse a second submission of
 * the same server and to match the seeds.
 */
export function repoKey(r: GithubRepoRef): string {
  return `${r.owner.toLowerCase()}/${r.repo.toLowerCase()}${r.path ? `/${r.path}` : ""}`;
}

/** The raw file URL of `file` in the reference's folder (default branch: HEAD). */
export function rawFileUrl(r: GithubRepoRef, file: string): string {
  const seg = (s: string) => encodeURIComponent(s);
  const folder = r.path ? `${r.path.split("/").map(seg).join("/")}/` : "";
  return `https://raw.githubusercontent.com/${seg(r.owner)}/${seg(r.repo)}/${seg(r.ref ?? "HEAD")}/${folder}${seg(file)}`;
}
