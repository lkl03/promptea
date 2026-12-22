"use client";

// components/mcps/SubmitForm.tsx — v2.1.0. The MCP directory's public form.
//
// 1. The visitor pastes a GitHub URL; it is parsed and rebuilt here
//    (lib/mcps/github.ts) before anything else happens.
// 2. "Read the repository" fetches README.md, package.json and LICENSE from
//    raw.githubusercontent.com IN THIS BROWSER (lib/mcps/fetchRepo.ts) and
//    fills the form from them (lib/mcps/autofill.ts: parsing only, nothing
//    from the repository runs).
// 3. The visitor checks and edits every field, then sends it; the server
//    validates it again, runs the automatic checks and publishes it, or answers
//    which checks failed (app/api/mcps/submit).

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

import { pick, type Lang } from "@/lib/domain";
import { autofill } from "@/lib/mcps/autofill";
import { fetchRepoFiles } from "@/lib/mcps/fetchRepo";
import { GithubUrlParseError, parseGithubRepoUrl } from "@/lib/mcps/github";
import { SUBMISSION_LIMITS, SubmissionSchema } from "@/lib/mcps/schema";
import { clientFits, MCP_CATEGORIES, MCP_CLIENTS, MCP_CLIENT_NAMES, type McpCategory, type McpClient, type McpTransport } from "@/lib/mcps/types";
import { trackProductEvent } from "@/lib/analytics/productEvents";
import { isCheckCode, type CheckCode } from "@/lib/mcps/checkCodes";
import { CHECK_REASONS, MCM } from "./communityCopy";
import { fill, MC, MCP_CATEGORY_LABELS } from "./copy";

type ToolRow = { key: number; name: string; description: string };

type FormState = {
  repoUrl: string;
  name: string;
  description: string;
  license: string;
  category: McpCategory | "";
  transport: McpTransport;
  command: string;
  args: string;
  env: string;
  url: string;
  header: string;
  clients: McpClient[];
  tools: ToolRow[];
  website: string;
};

const EMPTY: FormState = {
  repoUrl: "",
  name: "",
  description: "",
  license: "",
  category: "",
  transport: "stdio",
  command: "",
  args: "",
  env: "",
  url: "",
  header: "",
  clients: [...MCP_CLIENTS],
  tools: [],
  website: "",
};

type FieldKey = "repoUrl" | "name" | "description" | "license" | "category" | "clients" | "command" | "args" | "env" | "url" | "header" | "tools";

const L = SUBMISSION_LIMITS;
let toolKey = 0;

/** The payload the API takes, from the form's state. */
function toPayload(f: FormState, lang: Lang) {
  const install =
    f.transport === "stdio"
      ? {
          transport: "stdio" as const,
          command: f.command.trim(),
          args: f.args
            .split(/\r?\n/)
            .map((a) => a.trim())
            .filter(Boolean),
          env: f.env
            .split(/[\s,]+/)
            .map((e) => e.trim())
            .filter(Boolean),
        }
      : { transport: "http" as const, url: f.url.trim(), ...(f.header.trim() ? { header: f.header.trim() } : {}) };
  return {
    repoUrl: f.repoUrl,
    name: f.name,
    description: f.description,
    license: f.license,
    category: f.category,
    clients: f.clients,
    transport: f.transport,
    install,
    tools: f.tools.filter((t) => t.name.trim()).map((t) => ({ name: t.name.trim(), description: t.description })),
    lang,
    website: f.website,
  };
}

/** zod issue paths → the form's fields. */
function fieldOf(path: PropertyKey[]): FieldKey | null {
  const [head, sub] = path;
  if (head === "install") return sub === "url" ? "url" : sub === "args" ? "args" : sub === "env" ? "env" : sub === "header" ? "header" : "command";
  if (head === "transport") return "command";
  const known: FieldKey[] = ["repoUrl", "name", "description", "license", "category", "clients", "tools"];
  return known.includes(head as FieldKey) ? (head as FieldKey) : null;
}

function Field({ id, label, required, hint, error, children }: { id: string; label: string; required?: boolean; hint?: string; error?: boolean; children: ReactNode }) {
  return (
    <div className="mcp-field" data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="mcp-label">
        {label}
        {required ? <span className="mcp-req" aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mcp-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default function SubmitForm({ lang }: { lang: Lang }) {
  const [f, setF] = useState<FormState>(EMPTY);
  const [read, setRead] = useState<{ state: "idle" | "reading" | "ok" | "none"; files?: string }>({ state: "idle" });
  const [urlError, setUrlError] = useState(false);
  const [invalid, setInvalid] = useState<Set<FieldKey>>(new Set());
  const [send, setSend] = useState<{ state: "idle" | "sending" | "sent" | "error"; message?: string; checks?: CheckCode[]; slug?: string }>({ state: "idle" });
  const summary = useRef<HTMLDivElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // The form is replaced by the confirmation: move focus there once it is on screen.
  useEffect(() => {
    if (send.state === "sent") sentRef.current?.focus();
  }, [send.state]);
  const fid = (k: string) => `${id}-${k}`;

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const bad = (k: FieldKey) => invalid.has(k);
  const aria = (k: FieldKey, hint = false) => ({
    "aria-invalid": bad(k) || undefined,
    "aria-describedby": hint ? `${fid(k)}-hint` : undefined,
  });

  async function readRepo() {
    let ref;
    try {
      ref = parseGithubRepoUrl(f.repoUrl);
    } catch (err) {
      if (err instanceof GithubUrlParseError) setUrlError(true);
      return;
    }
    setUrlError(false);
    setRead({ state: "reading" });
    const files = await fetchRepoFiles(ref);
    if (!files.reachable) {
      setRead({ state: "none" });
      return;
    }
    const a = autofill(files, ref.repo);
    const found = [files.readme && "README", files.packageJson && "package.json", files.license && "LICENSE"].filter(Boolean).join(", ");
    setF((s) => ({
      ...s,
      name: a.name ?? s.name,
      description: a.description ?? s.description,
      license: a.license ?? s.license,
      category: a.category ?? (s.category || "other"),
      transport: a.transport ?? s.transport,
      command: a.install?.transport === "stdio" ? a.install.command : s.command,
      args: a.install?.transport === "stdio" ? a.install.args.join("\n") : s.args,
      env: a.install?.transport === "stdio" ? (a.install.env ?? []).join(", ") : s.env,
      url: a.install?.transport === "http" ? a.install.url : s.url,
      header: a.install?.transport === "http" ? (a.install.header ?? "") : s.header,
      tools: a.tools.length ? a.tools.map((t) => ({ key: ++toolKey, ...t })) : s.tools,
    }));
    setRead({ state: "ok", files: found });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (send.state === "sending") return;
    const payload = toPayload(f, lang);
    const parsed = SubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const fields = new Set<FieldKey>();
      for (const issue of parsed.error.issues) {
        const k = fieldOf(issue.path);
        if (k) fields.add(k);
      }
      setInvalid(fields);
      setSend({ state: "error", message: pick(lang, MC.errValidation) });
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setInvalid(new Set());
    setSend({ state: "sending" });
    let message = pick(lang, MC.errGeneric);
    try {
      const res = await fetch("/api/mcps/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: string[]; checks?: unknown[]; slug?: string };
      if (res.ok && body.ok) {
        trackProductEvent({ name: "MCP Submitted", lang });
        setSend({ state: "sent", slug: body.slug });
        return;
      }
      if (body.error === "checks_failed") {
        setSend({ state: "error", message: pick(lang, MCM.failedTitle), checks: (body.checks ?? []).filter(isCheckCode) });
        requestAnimationFrame(() => summary.current?.focus());
        return;
      }
      if (body.error === "checks_unavailable") message = pick(lang, MCM.unavailable);
      else if (body.error === "duplicate" || body.error === "already_listed") message = pick(lang, MC.errDuplicate);
      else if (body.error === "daily_cap") message = pick(lang, MC.errDaily);
      else if (res.status === 429) message = pick(lang, MC.errRate);
      else if (body.error === "validation") {
        message = pick(lang, MC.errValidation);
        setInvalid(new Set((body.fields ?? []).map((p) => fieldOf([p])).filter((k): k is FieldKey => k !== null)));
      }
    } catch {
      // network error: the generic message
    }
    setSend({ state: "error", message });
    requestAnimationFrame(() => summary.current?.focus());
  }

  if (send.state === "sent") {
    return (
      <div className="surface mcp-sent" ref={sentRef} tabIndex={-1} role="status">
        <p className="mcp-empty-title">{pick(lang, MC.sentTitle)}</p>
        <p className="mcp-empty-body">{pick(lang, MC.sentBody)}</p>
        <div className="rs-actions">
          {send.slug ? (
            <Link href={`/${lang}/mcps/${send.slug}`} className="btn btn-primary h-10 px-4">
              {pick(lang, MCM.viewYours)}
            </Link>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary h-10 px-4"
            onClick={() => {
              setF(EMPTY);
              setRead({ state: "idle" });
              setSend({ state: "idle" });
            }}
          >
            {pick(lang, MC.sendAnother)}
          </button>
          <Link href={`/${lang}/mcps`} className="btn btn-ghost h-10 px-4">
            {pick(lang, MC.allMcps)}
          </Link>
        </div>
      </div>
    );
  }

  const busy = send.state === "sending";

  return (
    <form className="mcp-form" onSubmit={onSubmit} noValidate aria-busy={busy || read.state === "reading"}>
      <div className="surface mcp-form-block">
        <Field id={fid("repoUrl")} label={pick(lang, MC.repoUrl)} required hint={urlError ? pick(lang, MC.badUrl) : pick(lang, MC.repoUrlHint)} error={urlError || bad("repoUrl")}>
          <div className="mcp-url-row">
            <input
              id={fid("repoUrl")}
              type="url"
              inputMode="url"
              className="field mcp-input"
              value={f.repoUrl}
              placeholder="https://github.com/owner/repo"
              maxLength={L.url}
              autoComplete="off"
              spellCheck={false}
              required
              {...aria("repoUrl", true)}
              aria-invalid={urlError || bad("repoUrl") || undefined}
              onChange={(e) => {
                set("repoUrl", e.target.value);
                setUrlError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void readRepo();
                }
              }}
            />
            <button type="button" className="btn btn-secondary h-11 px-4" onClick={() => void readRepo()} disabled={read.state === "reading" || !f.repoUrl.trim()}>
              {pick(lang, read.state === "reading" ? MC.reading : MC.readRepo)}
            </button>
          </div>
        </Field>
        <p className="mcp-note" role="status" aria-live="polite">
          {read.state === "ok" ? fill(pick(lang, MC.readOk), { files: read.files ?? "" }) : read.state === "none" ? pick(lang, MC.readNothing) : pick(lang, MC.readPrivacy)}
        </p>
      </div>

      <div className="surface mcp-form-block mcp-form-grid">
        <div className="mcp-span">
          <Field id={fid("name")} label={pick(lang, MC.name)} required error={bad("name")}>
            <input id={fid("name")} className="field mcp-input" value={f.name} maxLength={L.name} required {...aria("name")} onChange={(e) => set("name", e.target.value)} />
          </Field>
        </div>
        <div className="mcp-span">
          <Field id={fid("description")} label={pick(lang, MC.description)} required hint={pick(lang, MC.descriptionHint)} error={bad("description")}>
            <textarea
              id={fid("description")}
              className="field mcp-input mcp-textarea"
              value={f.description}
              maxLength={L.description}
              rows={3}
              required
              {...aria("description", true)}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
        </div>
        <Field id={fid("license")} label={pick(lang, MC.license)} required error={bad("license")}>
          <input id={fid("license")} className="field mcp-input" value={f.license} maxLength={L.license} placeholder="MIT" required {...aria("license")} onChange={(e) => set("license", e.target.value)} />
        </Field>
        <Field id={fid("category")} label={pick(lang, MC.category)} required error={bad("category")}>
          <select id={fid("category")} className="field mcp-input mcp-select" value={f.category} required {...aria("category")} onChange={(e) => set("category", e.target.value as McpCategory | "")}>
            <option value="" disabled>
              —
            </option>
            {MCP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {pick(lang, MCP_CATEGORY_LABELS[c])}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="surface mcp-form-block">
        <legend className="mcp-legend">{pick(lang, MC.transport)}</legend>
        <div className="mcp-radios">
          {(["stdio", "http"] as const).map((t) => (
            <label key={t} className="mcp-radio">
              <input type="radio" name={fid("transport")} value={t} checked={f.transport === t} onChange={() => set("transport", t)} />
              <span>{pick(lang, t === "stdio" ? MC.transportStdio : MC.transportHttp)}</span>
            </label>
          ))}
        </div>
        {f.transport === "stdio" ? (
          <div className="mcp-form-grid">
            <Field id={fid("command")} label={pick(lang, MC.command)} required error={bad("command")}>
              <input id={fid("command")} className="field mcp-input mcp-mono" value={f.command} maxLength={L.command} placeholder="npx" spellCheck={false} required {...aria("command")} onChange={(e) => set("command", e.target.value)} />
            </Field>
            <Field id={fid("env")} label={pick(lang, MC.envVars)} hint={pick(lang, MC.envVarsHint)} error={bad("env")}>
              <input id={fid("env")} className="field mcp-input mcp-mono" value={f.env} placeholder="API_KEY" spellCheck={false} {...aria("env", true)} onChange={(e) => set("env", e.target.value)} />
            </Field>
            <div className="mcp-span">
              <Field id={fid("args")} label={pick(lang, MC.args)} error={bad("args")}>
                <textarea id={fid("args")} className="field mcp-input mcp-textarea mcp-mono" value={f.args} rows={3} placeholder={"-y\nyour-mcp-package"} spellCheck={false} {...aria("args")} onChange={(e) => set("args", e.target.value)} />
              </Field>
            </div>
          </div>
        ) : (
          <div className="mcp-form-grid">
            <Field id={fid("url")} label={pick(lang, MC.serverUrl)} required error={bad("url")}>
              <input id={fid("url")} type="url" className="field mcp-input mcp-mono" value={f.url} maxLength={L.url} placeholder="https://example.com/mcp" spellCheck={false} required {...aria("url")} onChange={(e) => set("url", e.target.value)} />
            </Field>
            <Field id={fid("header")} label={pick(lang, MC.authHeader)} error={bad("header")}>
              <input id={fid("header")} className="field mcp-input mcp-mono" value={f.header} maxLength={64} placeholder="Authorization" spellCheck={false} {...aria("header")} onChange={(e) => set("header", e.target.value)} />
            </Field>
          </div>
        )}
      </fieldset>

      <fieldset className="surface mcp-form-block" aria-invalid={bad("clients") || undefined}>
        <legend className="mcp-legend">{pick(lang, MC.supportedClients)}</legend>
        <div className="mcp-checks">
          {MCP_CLIENTS.filter((c) => clientFits(c, f.transport)).map((c) => (
            <label key={c} className="mcp-check">
              <input
                type="checkbox"
                checked={f.clients.includes(c)}
                onChange={(e) => set("clients", e.target.checked ? MCP_CLIENTS.filter((x) => x === c || f.clients.includes(x)) : f.clients.filter((x) => x !== c))}
              />
              <span>{MCP_CLIENT_NAMES[c]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="surface mcp-form-block" aria-describedby={`${fid("tools")}-hint`}>
        <legend className="mcp-legend">{pick(lang, MC.toolsTitle)}</legend>
        <p id={`${fid("tools")}-hint`} className="mcp-hint">
          {pick(lang, MC.toolsHint)}
        </p>
        {f.tools.length ? (
          <ol className="mcp-tool-rows">
            {f.tools.map((t, i) => (
              <li key={t.key} className="mcp-tool-row" data-invalid={bad("tools") && !/^[A-Za-z0-9_.-]{1,64}$/.test(t.name.trim()) ? "" : undefined}>
                <label className="sr-only" htmlFor={fid(`tool-${t.key}-name`)}>
                  {`${pick(lang, MC.toolName)} ${i + 1}`}
                </label>
                <input
                  id={fid(`tool-${t.key}-name`)}
                  className="field mcp-input mcp-mono"
                  value={t.name}
                  maxLength={L.toolName}
                  placeholder="tool_name"
                  spellCheck={false}
                  onChange={(e) => set("tools", f.tools.map((x) => (x.key === t.key ? { ...x, name: e.target.value } : x)))}
                />
                <label className="sr-only" htmlFor={fid(`tool-${t.key}-desc`)}>
                  {`${pick(lang, MC.toolDescription)} ${i + 1}`}
                </label>
                <input
                  id={fid(`tool-${t.key}-desc`)}
                  className="field mcp-input"
                  value={t.description}
                  maxLength={L.toolDescription}
                  placeholder={pick(lang, MC.toolDescription)}
                  onChange={(e) => set("tools", f.tools.map((x) => (x.key === t.key ? { ...x, description: e.target.value } : x)))}
                />
                <button
                  type="button"
                  className="btn btn-ghost h-11 px-3"
                  aria-label={`${pick(lang, MC.removeTool)}: ${t.name || `${pick(lang, MC.toolName)} ${i + 1}`}`}
                  onClick={() => set("tools", f.tools.filter((x) => x.key !== t.key))}
                >
                  {pick(lang, MC.removeTool)}
                </button>
              </li>
            ))}
          </ol>
        ) : null}
        <button
          type="button"
          className="btn btn-ghost h-10 px-4"
          disabled={f.tools.length >= L.tools}
          onClick={() => set("tools", [...f.tools, { key: ++toolKey, name: "", description: "" }])}
        >
          {pick(lang, MC.addTool)}
        </button>
      </fieldset>

      {/* Honeypot: hidden from people and assistive tech; scripts fill it. */}
      <div className="mcp-hp" aria-hidden="true">
        <label htmlFor={fid("website")}>Website</label>
        <input id={fid("website")} name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set("website", e.target.value)} />
      </div>

      <div className="mcp-submit-row">
        <div ref={summary} tabIndex={-1} className="mcp-error" role={send.state === "error" ? "alert" : undefined}>
          {send.state === "error" ? send.message : ""}
          {send.state === "error" && send.checks?.length ? (
            <>
              <span className="mcp-error-lede">{pick(lang, MCM.failedBody)}</span>
              <ul className="mcp-check-list">
                {send.checks.map((c) => (
                  <li key={c}>{pick(lang, CHECK_REASONS[c])}</li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <button type="submit" className="btn btn-primary h-11 px-5" disabled={busy}>
          {pick(lang, busy ? MC.sending : MC.send)}
        </button>
      </div>
    </form>
  );
}
