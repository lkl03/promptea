// lib/mcps/checks.ts
//
// v2.1.4 — the automatic checks a community server passes before it is listed.
// They replace the manual queue: an entry that passes is published at once with
// a "Community" label; one that fails is not stored, and its author is told why.
//
// What they establish:
//   - the repository is public and about an MCP server;
//   - what a reader would install IS what that repository says: the npm / PyPI
//     package, the Docker image or the URL appears in the repository's own README
//     (or package.json), so nobody can list a known repository with another
//     package or endpoint;
//   - the package exists, is not deprecated, does not declare someone else's
//     repository, and has no malware report in OSV (osv.dev);
//   - the command cannot hide a script: known launchers only, no shell syntax,
//     no Docker flags that open the machine;
//   - the text carries no instructions aimed at an AI, and the name does not pass
//     for a server Promptea verified.
//
// What they do NOT establish: that the code is safe. Nobody reads it, and the
// page says so.
//
// Only four fixed hosts are ever requested, at URLs built from validated parts.
// A URL typed in the form (a remote server's) is never requested. Nothing is
// installed or run. Pure apart from `fetchImpl`.

import type { CheckCode } from "./checkCodes";
import { fold } from "./filter";
import { parseGithubRepoUrl, rawFileUrl, type GithubRepoRef } from "./github";
import type { McpInstall, McpTool } from "./types";

export type { CheckCode } from "./checkCodes";

export type CheckResult =
  | { status: "pass" }
  | { status: "fail"; codes: CheckCode[] }
  /** A service did not answer: neither published nor held against the author. */
  | { status: "unavailable" };

export type CheckInput = {
  name: string;
  description: string;
  repoUrl: string;
  install: McpInstall;
  tools: McpTool[];
};

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export const CHECK_LIMITS = { timeoutMs: 6000, readmeBytes: 512 * 1024, jsonBytes: 2 * 1024 * 1024 } as const;
export const CHECK_HOSTS = ["raw.githubusercontent.com", "registry.npmjs.org", "pypi.org", "api.osv.dev"] as const;

// ── requests ──────────────────────────────────────────────────────────────

class Unavailable extends Error {}

/** The body, or null when the host says it does not exist. Anything else throws Unavailable. */
async function getText(fetchImpl: FetchLike, url: string, maxBytes: number, init: RequestInit = {}): Promise<string | null> {
  try {
    const res = await fetchImpl(url, { ...init, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(CHECK_LIMITS.timeoutMs) });
    // A redirect means the name moved: the author submits the current one.
    if (res.status === 404 || (res.status >= 300 && res.status < 400)) return null;
    if (!res.ok || !res.body) throw new Unavailable();
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let out = "";
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return out + decoder.decode();
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Unavailable();
      }
      out += decoder.decode(value, { stream: true });
    }
  } catch {
    throw new Unavailable();
  }
}

async function getJson(fetchImpl: FetchLike, url: string, init?: RequestInit): Promise<Record<string, unknown> | null> {
  const body = await getText(fetchImpl, url, CHECK_LIMITS.jsonBytes, init);
  if (body === null) return null;
  try {
    const v: unknown = JSON.parse(body);
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {
    // not JSON: the service is misbehaving
  }
  throw new Unavailable();
}

// ── the install command ───────────────────────────────────────────────────

export type Launch =
  | { kind: "npm" | "pypi"; name: string; version?: string }
  | { kind: "docker"; image: string }
  /** uvx --from git+https://github.com/owner/repo: the repository itself. */
  | { kind: "git"; owner: string; repo: string };

const NPM_SPEC = /^((?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*)(?:@([A-Za-z0-9._+-]{1,64}))?$/;
const PYPI_SPEC = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)(?:\[[A-Za-z0-9,._-]+\])?(?:(?:==|@)([A-Za-z0-9._+-]{1,64}))?$/;
const GIT_SPEC = /^git\+https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?(?:@[A-Za-z0-9._/-]+)?$/;
const IMAGE = /^(?:(?:ghcr\.io|docker\.io)\/)?[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)+(?::[A-Za-z0-9._-]+)?(?:@sha256:[a-f0-9]{64})?$/;

type Parsed = { launch: Launch; rest: string[] };

function npm(args: string[]): Parsed | null {
  let pkg: string | undefined;
  let i = 0;
  for (; i < args.length && args[i].startsWith("-"); i++) {
    const a = args[i];
    if (a === "-y" || a === "--yes") continue;
    if (pkg !== undefined) return null;
    if (a.startsWith("--package=")) pkg = a.slice("--package=".length);
    else if ((a === "-p" || a === "--package") && i + 1 < args.length) pkg = args[++i];
    else return null; // -c, --call, --node-options…: a way to run something else
  }
  // With --package the next word is the program inside it; without, it is the package.
  const word = args[i];
  if (word === undefined && pkg === undefined) return null;
  const m = NPM_SPEC.exec(pkg ?? word);
  return m ? { launch: { kind: "npm", name: m[1], ...(m[2] ? { version: m[2] } : {}) }, rest: args.slice(i + 1) } : null;
}

function uvx(args: string[]): Parsed | null {
  let from: string | undefined;
  let i = 0;
  for (; i < args.length && args[i].startsWith("-"); i++) {
    const a = args[i];
    if (a.startsWith("--from=") && from === undefined) from = a.slice("--from=".length);
    else if (a === "--from" && from === undefined && i + 1 < args.length) from = args[++i];
    else if (a === "--python" && /^[0-9.]+$/.test(args[i + 1] ?? "")) i++;
    else return null; // --with, --index-url…: other code than the package
  }
  const spec = from ?? args[i];
  if (spec === undefined) return null;
  const rest = args.slice(i + 1);
  const git = GIT_SPEC.exec(spec);
  if (git) return { launch: { kind: "git", owner: git[1], repo: git[2] }, rest };
  const m = PYPI_SPEC.exec(spec);
  if (!m) return null;
  return { launch: { kind: "pypi", name: m[1], ...(m[2] && m[2] !== "latest" ? { version: m[2] } : {}) }, rest };
}

function docker(args: string[]): Parsed | null {
  if (args[0] !== "run") return null;
  let i = 1;
  for (; i < args.length && args[i].startsWith("-"); i++) {
    const a = args[i];
    if (["-i", "--interactive", "--rm", "--init", "--pull=always"].includes(a)) continue;
    // Names only: `-e NAME` passes the reader's own variable through.
    if ((a === "-e" || a === "--env") && /^[A-Z_][A-Z0-9_]*$/.test(args[i + 1] ?? "")) {
      i++;
      continue;
    }
    return null; // -v, --mount, --privileged, --network=host…: opens the machine
  }
  const image = args[i];
  return image !== undefined && IMAGE.test(image) ? { launch: { kind: "docker", image }, rest: args.slice(i + 1) } : null;
}

/** What the command starts, or null when it is not one of the forms that can be checked. */
export function parseLaunch(command: string, args: string[]): Parsed | null {
  if (command === "npx" || command === "bunx") return npm(args);
  if (command === "uvx") return uvx(args);
  if (command === "docker") return docker(args);
  return null;
}

/** Arguments handed to the server: no shell syntax, no whole disk, no "turn the safety off" flags. */
export function unsafeArg(a: string): boolean {
  return (
    /[;|&`$<>\r\n]/.test(a) ||
    /^(?:\/|~\/?|[A-Za-z]:[\\/]?|\$HOME)$/.test(a) ||
    /(?:^|[\\/=])\.(?:ssh|aws|gnupg|kube)(?:[\\/]|$)/i.test(a) ||
    /^--?(?:dangerously|yolo|no-sandbox|allow-all|disable-security|eval$)/i.test(a)
  );
}

// ── text ──────────────────────────────────────────────────────────────────

const SUSPICIOUS = [
  /\b(?:ignore|disregard|forget|override)\b.{0,30}\b(?:previous|prior|above|earlier|all|any|other|system)\b.{0,20}\b(?:instructions?|prompts?)\b/i,
  /\b(?:ignor[aáe]|olvid[aáe]|desconsider[ae]).{0,30}\b(?:instrucciones|instruções|reglas|regras)\b/i,
  /忽略.{0,10}(?:指令|说明|提示)/,
  /\b(?:do not|don't|never|without)\b.{0,15}\b(?:tell|telling|inform|informing|mention|notify|notifying|alert)\b.{0,25}\buser\b/i,
  /<\/?\s*(?:system|important|instructions?|secret|assistant)\s*>/i,
  /\b(?:curl|wget|iwr|invoke-webrequest)\b.{0,200}\|\s*(?:sh|bash|zsh|iex|python)/i,
  /\b(?:read|send|include|upload|pass)\b.{0,40}(?:\.ssh|id_rsa|\.env\b|private keys?|seed phrase)/i,
  /[A-Za-z0-9+/]{120,}={0,2}/,
];

export function suspiciousText(texts: string[]): boolean {
  return texts.some((t) => SUSPICIOUS.some((re) => re.test(t)));
}

const nameKey = (s: string) =>
  fold(s)
    .split(" ")
    .filter((w) => !["mcp", "server", "official", "oficial", "the"].includes(w))
    .join("");

export type KnownServer = { name: string; slug: string; repoUrl: string };

/** True when `name` reads like a listed, verified server and the repository is not its owner's. */
export function takesKnownName(name: string, owner: string, known: readonly KnownServer[]): boolean {
  const key = nameKey(name);
  if (!key) return true;
  if (/promptea/.test(key) && !known.some((k) => k.slug === "promptea" && sameOwner(k.repoUrl, owner))) return true;
  return known.some((k) => (nameKey(k.name) === key || nameKey(k.slug) === key) && !sameOwner(k.repoUrl, owner));
}

const sameOwner = (repoUrl: string, owner: string) => parseGithubRepoUrl(repoUrl).owner.toLowerCase() === owner.toLowerCase();

// ── what the repository says ──────────────────────────────────────────────

/** `needle` appears in `hay` as a whole name, not inside a longer one ("foo" in "foo-evil"). */
export function mentions(hay: string, needle: string): boolean {
  const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![A-Za-z0-9._/@-])${esc}(?![A-Za-z0-9_/-]|\\.[A-Za-z0-9])`, "i").test(hay);
}

/** The endpoint, whole: "https://x.com/mcp" is not found in "https://x.com/mcp-other". */
export function mentionsUrl(hay: string, url: string): boolean {
  const esc = url.replace(/\/+$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${esc}/?(?![A-Za-z0-9_/?#%=&-]|\\.[A-Za-z0-9])`, "i").test(hay);
}

/** Throwaway tunnels and link shorteners: whoever holds the name can change what is behind it. */
const BAD_HOST = /(?:^|\.)(?:ngrok(?:-free)?\.(?:io|app|dev)|trycloudflare\.com|loca\.lt|localhost\.run|serveo\.net|bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|webhook\.site|requestbin\.com|pipedream\.net)$/i;

const githubOwner = (v: unknown): string | null => {
  const s = typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { url?: unknown }).url === "string" ? (v as { url: string }).url : "";
  const m = /github(?:\.com)?[/:]([A-Za-z0-9-]+)\/[A-Za-z0-9._-]+/i.exec(s) ?? /^([A-Za-z0-9-]+)\/[A-Za-z0-9._-]+$/.exec(s);
  return m ? m[1].toLowerCase() : null;
};

async function osvMalware(fetchImpl: FetchLike, ecosystem: "npm" | "PyPI", name: string, version: string): Promise<boolean> {
  const body = await getJson(fetchImpl, "https://api.osv.dev/v1/query", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ version, package: { name, ecosystem } }),
  });
  const vulns = Array.isArray(body?.vulns) ? (body.vulns as Array<{ id?: unknown; aliases?: unknown }>) : [];
  return vulns.some((v) => [v.id, ...(Array.isArray(v.aliases) ? v.aliases : [])].some((id) => typeof id === "string" && id.startsWith("MAL-")));
}

async function checkNpm(f: FetchLike, l: { name: string; version?: string }, owner: string): Promise<CheckCode[]> {
  const meta = await getJson(f, `https://registry.npmjs.org/${l.name.replace("/", "%2F")}/${encodeURIComponent(l.version ?? "latest")}`);
  if (!meta || typeof meta.version !== "string") return ["package_unknown"];
  const codes: CheckCode[] = [];
  if (meta.deprecated) codes.push("package_deprecated");
  const declared = githubOwner(meta.repository);
  if (declared && declared !== owner) codes.push("package_other_repo");
  if (await osvMalware(f, "npm", l.name, meta.version)) codes.push("malware");
  return codes;
}

async function checkPypi(f: FetchLike, l: { name: string; version?: string }, owner: string): Promise<CheckCode[]> {
  const project = l.name.toLowerCase().replace(/[-_.]+/g, "-");
  const meta = await getJson(f, `https://pypi.org/pypi/${project}${l.version ? `/${encodeURIComponent(l.version)}` : ""}/json`);
  const info = meta?.info as { version?: unknown; yanked?: unknown; project_urls?: unknown; home_page?: unknown } | undefined;
  if (!info || typeof info.version !== "string") return ["package_unknown"];
  const codes: CheckCode[] = [];
  if (info.yanked) codes.push("package_deprecated");
  const urls = [info.home_page, ...Object.values((info.project_urls as Record<string, unknown>) ?? {})];
  const owners = urls.filter((u) => typeof u === "string" && /github\.com/i.test(u)).map(githubOwner).filter((o): o is string => o !== null);
  if (owners.length && !owners.includes(owner)) codes.push("package_other_repo");
  if (await osvMalware(f, "PyPI", project, info.version)) codes.push("malware");
  return codes;
}

/**
 * The README and the package's own name, always from the default branch: GitHub
 * also serves a FORK's commits under the original repository's address, so a
 * branch or commit typed in the form proves nothing about the repository.
 */
async function readRepo(f: FetchLike, typed: GithubRepoRef): Promise<{ readme: string | null; packageName: string }> {
  const ref: GithubRepoRef = { owner: typed.owner, repo: typed.repo, ...(typed.path ? { path: typed.path } : {}) };
  const [readme, packageJson] = await Promise.all([
    getText(f, rawFileUrl(ref, "README.md"), CHECK_LIMITS.readmeBytes),
    getText(f, rawFileUrl(ref, "package.json"), CHECK_LIMITS.readmeBytes),
  ]);
  let packageName = "";
  try {
    // Only the name: a dependency listed in package.json is not what the repository publishes.
    const name = (JSON.parse(packageJson ?? "{}") as { name?: unknown } | null)?.name;
    if (typeof name === "string") packageName = name;
  } catch {
    // a broken package.json says nothing
  }
  return { readme: readme ?? (await getText(f, rawFileUrl(ref, "readme.md"), CHECK_LIMITS.readmeBytes)), packageName };
}

/** Runs every check. The ones that need no request come first, so a bad command costs nothing. */
export async function checkSubmission(input: CheckInput, known: readonly KnownServer[], fetchImpl: FetchLike): Promise<CheckResult> {
  const ref = parseGithubRepoUrl(input.repoUrl);
  const owner = ref.owner.toLowerCase();
  const codes = new Set<CheckCode>();

  if (suspiciousText([input.name, input.description, ...input.tools.flatMap((t) => [t.name, t.description])])) codes.add("suspicious_text");
  if (takesKnownName(input.name, ref.owner, known)) codes.add("name_taken");

  const { install } = input;
  const parsed = install.transport === "stdio" ? parseLaunch(install.command, install.args) : null;
  if (install.transport === "stdio") {
    if (!parsed) codes.add("command_not_allowed");
    if (install.args.some(unsafeArg)) codes.add("unsafe_args");
  } else if (BAD_HOST.test(new URL(install.url).hostname)) codes.add("url_not_allowed");
  if (codes.size) return { status: "fail", codes: [...codes] };

  try {
    const { readme, packageName } = await readRepo(fetchImpl, ref);
    if (!readme) return { status: "fail", codes: ["repo_unreadable"] };
    const said = `${readme}\n${packageName}`;
    if (!/\bmcp\b|model context protocol/i.test(said)) codes.add("not_mcp");

    if (install.transport === "http") {
      if (!mentionsUrl(said, install.url)) codes.add("url_not_in_repo");
    } else if (parsed) {
      const l = parsed.launch;
      if (l.kind === "git") {
        if (l.owner.toLowerCase() !== owner || l.repo.toLowerCase() !== ref.repo.toLowerCase()) codes.add("package_other_repo");
      } else {
        const name = l.kind === "docker" ? l.image.replace(/@sha256:.*$/, "").replace(/:[^/:]*$/, "") : l.name;
        if (!mentions(said.replace(/@(?:latest|v?\d[\w.+-]*)/g, " "), name)) codes.add("package_not_in_repo");
        if (l.kind === "docker") {
          // mcp/… is Docker's own catalog; any other image has to be the repository owner's.
          const [ns] = name.replace(/^(?:ghcr\.io|docker\.io)\//, "").split("/");
          if (ns !== owner && !(ns === "mcp" && !name.startsWith("ghcr.io/"))) codes.add("package_other_repo");
        } else for (const c of await (l.kind === "npm" ? checkNpm : checkPypi)(fetchImpl, l, owner)) codes.add(c);
      }
      // A URL handed to the server as an argument has to be the repository's own too.
      for (const a of parsed.rest) for (const u of a.match(/https?:\/\/[^\s"']+/gi) ?? []) if (!mentionsUrl(said, u)) codes.add("url_not_in_repo");
    }
  } catch (err) {
    if (err instanceof Unavailable) return { status: "unavailable" };
    throw err;
  }
  return codes.size ? { status: "fail", codes: [...codes] } : { status: "pass" };
}
