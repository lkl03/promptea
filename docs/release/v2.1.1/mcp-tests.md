# MCP servers tested by Promptea (v2.1.1)

A server is marked "Tested by Promptea" for a client only if it has a row here.
"Tested" means: Promptea connected the server in that client and listed its tools.

How it was done, on 2026-12-15, Windows 10, Claude Code 2.1.346, Node through `npx`:

1. A new empty folder per server.
2. The `claude mcp add` command that the directory writes for Claude Code. `-s project` was added so the config stays in that folder, and the placeholder folder of `filesystem` was replaced with the test folder.
3. One `claude -p` run with only that server loaded (`--strict-mcp-config`, no built-in tools). Claude Code reported the server as `connected` and listed its tools.
4. One read-only tool call, with no error.

| Server | Client | Date | Version | Tools listed | Tool called |
| --- | --- | --- | --- | --- | --- |
| promptea | claude-code | 2026-12-15 | promptea-mcp 0.1.0 | 9 | `list_templates` |
| filesystem | claude-code | 2026-12-15 | 2.4.3 | 14 | `list_allowed_directories` |
| memory | claude-code | 2026-12-15 | 2.2.3 | 9 | `read_graph` |
| playwright | claude-code | 2026-12-15 | 0.0.87 | 25 | `browser_navigate` |
| context7 | claude-code | 2026-12-15 | remote | 2 | `resolve-library-id` |
| chrome-devtools | claude-code | 2026-12-15 | 1.16.0 | 37 | `list_pages` |
| sequential-thinking | claude-code | 2026-12-15 | 2.2.1 | 1 | `sequentialthinking` |
| microsoft-learn | claude-code | 2026-12-15 | remote | 3 | `microsoft_docs_search` |
| exa | claude-code | 2026-12-15 | remote, no key | 2 | `web_search_exa` |

npm versions are the latest published that day, which is what `npx` installs.

## What the test corrected

- `filesystem`: the directory said 15 tools; the server lists 14.
- `chrome-devtools`: the directory said 68 tools, the README's total with the opt-in categories; 37 are on by default.
- `exa`: 2 tools are on by default. `web_search_advanced_exa` and `agent_run`, also listed in the directory, did not appear without extra setup.

## Tried, not marked

- `time`: Claude Code reported `failed`. `uvx` could not install the `pywin32` dependency on this PC ("The process cannot access the file because it is being used by another process"). The server never started, so this says nothing about the server itself.
- `git` and `fetch`: `uvx` stops at the same `pywin32` install, so they were not connected.

## Not tried

- They need an account, a key or a connection string: `github` (also needs Docker, not installed here), `firecrawl`, `brave-search`, `mongodb`, `neon`, `tavily`.
- `markitdown`: needs a separate Python install.
- `desktop-commander`: it can run commands and edit files on the whole PC, so it was left for a disposable machine.
- No client other than Claude Code was tested.
