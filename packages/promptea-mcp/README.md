# promptea-mcp

[Promptea](https://www.promptea.me)'s prompt analyzer, prompt templates and Agent-Ready website audit as a local [MCP](https://modelcontextprotocol.io) server, for Claude Code, Claude Desktop, Cursor, Codex and any other MCP client.

- **No API keys, no account, no telemetry.** The analyzer is Promptea's deterministic rule engine and runs on your machine. No prompt is sent to Promptea or to any AI provider.
- **The same engine as the site.** The package is built from the Promptea repository, so a prompt gets the same score here as on promptea.me.
- **Stdio transport**, Node.js 20 or later.

## Tools

| Tool | What it does |
| --- | --- |
| `analyze_prompt` | Scores a prompt from 0 to 100 for a target AI (`claude`, `gpt`, `gemini`, `grok`, `deepseek`…). Returns findings, recommendations and an optimized prompt with its own score. |
| `list_templates` | Lists 36 ready-made prompts in six packs: study, code, marketing, image, text and data. |
| `get_template` | Returns one template's full prompt, ready to fill in. |
| `audit_site` | Scans a public web page and returns how ready it is for AI agents (Agent-Ready score, level, checks, detected stack) and a session id. |
| `get_audit` | Shows an audit made with `audit_site`. |
| `list_fixes` | Lists the open fixes, in the order to work on them. |
| `get_fix` | Returns one fix: why it matters, the steps, the files to change and an acceptance command. |
| `mark_fix_done` | Marks a fix as done, or reopens it. |
| `recheck` | Scans the live site again and reports which checks changed. |

Templates and analysis are available in English, Spanish, Portuguese and Chinese (`lang`: `en`, `es`, `pt`, `zh`).

## Install

### Claude Code

```sh
claude mcp add promptea -- npx -y promptea-mcp
```

### Claude Desktop

Open **Settings → Developer → Edit Config** and add the server to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "promptea": {
      "command": "npx",
      "args": ["-y", "promptea-mcp"]
    }
  }
}
```

Restart Claude Desktop.

### Cursor

Add the server to `.cursor/mcp.json` in your project, or to `~/.cursor/mcp.json` for every project:

```json
{
  "mcpServers": {
    "promptea": {
      "command": "npx",
      "args": ["-y", "promptea-mcp"]
    }
  }
}
```

### Codex

Add the server to `~/.codex/config.toml`:

```toml
[mcp_servers.promptea]
command = "npx"
args = ["-y", "promptea-mcp"]
```

### Windows

If your client cannot start `npx` directly, run it through `cmd`: use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "promptea-mcp"]` (in Codex, `command = "cmd"` and `args = ["/c", "npx", "-y", "promptea-mcp"]`).

### From source

```sh
git clone https://github.com/lkl03/promptea.git
cd promptea
npm ci
npm run mcp:build
```

Then point your client to `node /absolute/path/to/promptea/packages/promptea-mcp/dist/cli.js`. For example, in Claude Code:

```sh
claude mcp add promptea -- node /absolute/path/to/promptea/packages/promptea-mcp/dist/cli.js
```

## Examples

Ask your agent:

- "Analyze this prompt for Claude and give me the optimized version: …"
- "List Promptea's code templates in Spanish and show me the code review one."
- "Audit https://example.com with Promptea, then implement the first fix in this repository."

## How the website audit works

`audit_site` and `recheck` fetch the page you give them from **your machine**, with the user agent `PrompteaAgentReady/1.0`. The fetcher only accepts public `http` and `https` URLs. It refuses `localhost`, private and link-local addresses, custom ports and URLs with credentials, follows at most 4 redirects, reads at most 1.5 MB per response and gives up after 8 seconds per request.

Audits are kept in memory, at most 50 at a time, and are lost when the server stops. `recheck` scans the live site, so it only sees deployed changes: verify local changes with each fix's acceptance command. A session can be rechecked at most once every 20 seconds and 30 times in total.

To keep an audit across machines and show its progress on promptea.me, run it on [promptea.me/en/agent-ready](https://www.promptea.me/en/agent-ready) instead. Each audit there comes with its own remote MCP URL.

## Limits

- Prompts: up to 20,000 characters.
- Every tool has a deadline: 20 seconds for the fast tools, and 50 seconds for `audit_site` and `recheck` (40 of them for the scan itself). A tool that runs out of time returns an error. It never hangs.

## Programmatic use

```js
import { createPrompteaServer } from "promptea-mcp";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

serveStdio(() => createPrompteaServer());
```

`createPrompteaServer()` returns an `McpServer` from the official MCP TypeScript SDK, which you can connect to any transport.

## Development

The package reuses the site's own modules (`lib/engine`, `lib/prompts/packs`, `lib/agentReady`), so it is built from inside the Promptea repository. `npm run mcp:build` at the repository root bundles them with esbuild into `dist/`. The MCP SDK and zod stay as dependencies.

The build fails if third-party code ends up in the bundle, or if the output reads environment variables. Tests live in `packages/promptea-mcp/test` and run with the repository's `npm test`.

## License

MIT. See [LICENSE](./LICENSE).
