# MCP servers tested by Promptea (v2.1.3)

A server is marked "Tested by Promptea" for a client only if it has a row here.
"Tested" means: Promptea connected the server in that client with the config the directory shows, and the server answered with its tools. It is not a security audit.

This record replaces [the v2.1.1 one](../v2.1.1/mcp-tests.md) (nine servers, Claude Code only).

## How

On 2026-12-22, Windows 11, Node 22.23.1, with `scripts/release/mcp-clients.mjs`:

1. A new empty folder per server, an empty config for the client and an empty npm cache.
2. The config `lib/mcps/install.ts` writes for that client. Only folder placeholders were replaced.
3. **Codex CLI 0.179.0:** its app server reported each server's tools and called one read-only tool. No account and no model.
4. **Claude Code 2.1.352:** it reported the server as `connected` and listed its tools. The CLI was signed out, so no tool was called there.

| Server | Client | Date | Version | Tools listed | Tool called |
| --- | --- | --- | --- | --- | --- |
| promptea | claude-code | 2026-12-22 | 0.1.0 | 9 | — |
| promptea | codex | 2026-12-22 | 0.1.0 | 9 | `list_templates` |
| filesystem | claude-code | 2026-12-22 | 1.0.0 (*) | 14 | — |
| filesystem | codex | 2026-12-22 | 1.0.0 (*) | 14 | `list_allowed_directories` |
| fetch | claude-code | 2026-12-22 | 2026.12.18 | 1 | — |
| fetch | codex | 2026-12-22 | 2026.12.18 | 1 | `fetch` |
| memory | claude-code | 2026-12-22 | 1.0.0 (*) | 9 | — |
| memory | codex | 2026-12-22 | 1.0.0 (*) | 9 | `read_graph` |
| playwright | claude-code | 2026-12-22 | 0.0.88 | 25 | — |
| playwright | codex | 2026-12-22 | 0.0.88 | 25 | `browser_navigate` |
| context7 | claude-code | 2026-12-22 | remote | 2 | — |
| context7 | codex | 2026-12-22 | remote | 2 | `resolve-library-id` |
| chrome-devtools | claude-code | 2026-12-22 | 1.17.0 | 38 | — |
| chrome-devtools | codex | 2026-12-22 | 1.17.0 | 38 | `list_pages` |
| git | claude-code | 2026-12-22 | 2026.12.18 | 15 | — |
| git | codex | 2026-12-22 | 2026.12.18 | 15 | `git_status` |
| sequential-thinking | claude-code | 2026-12-22 | 1.0.0 (*) | 1 | — |
| sequential-thinking | codex | 2026-12-22 | 1.0.0 (*) | 1 | `sequentialthinking` |
| time | claude-code | 2026-12-22 | 2026.12.18 | 3 | — |
| time | codex | 2026-12-22 | 2026.12.18 | 3 | `get_current_time` |
| microsoft-learn | claude-code | 2026-12-22 | remote | 3 | — |
| microsoft-learn | codex | 2026-12-22 | remote | 3 | `microsoft_docs_search` |
| exa | claude-code | 2026-12-22 | remote, no key | 2 | — |
| exa | codex | 2026-12-22 | remote, no key | 2 | `web_search_exa` |
| markitdown | claude-code | 2026-12-22 | 0.0.1a9 | 1 | — |
| markitdown | codex | 2026-12-22 | 0.0.1a9 | 1 | `convert_to_markdown` |

(*) The current releases of these three need Node 24. On Node 22, `npx` installs the newest one that fits, 1.0.0, which lists every tool in the directory. The v2.1.1 record gave the latest npm version, not the installed one.

## What the test corrected

- `git`: a new tool, `git_diff_summary` (15 in all).
- `chrome-devtools`: 38 tools on by default, not 37.
- `time`, `git` and `fetch`, which did not install on 2026-12-15, now do.

## Connected, not marked

- `brave-search`: lists its 9 tools in both clients with the placeholder key. Without a real key no search was tried.
- `firecrawl`: lists 3 of its 34 tools in both clients with the placeholder key.

## Not tested

- They need an account or a key: `neon`, `tavily`, `mongodb` (a connection string) and `github` (also Docker, not installed here).
- `desktop-commander`: 0.3.9 did not start on this PC. It can run commands and edit files on the whole computer, so it was only going to be listed, never called.
- Clients: Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI and ChatGPT. Gemini CLI reports the connection but not the tools without an account.
