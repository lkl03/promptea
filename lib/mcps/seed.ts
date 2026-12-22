// lib/mcps/seed.ts
//
// v2.1.0 — the directory's first entries, written by hand and checked one by
// one against each repository on 2026-12-14: the license (GitHub's license API,
// and the package's own manifest where the repository mixes licenses), the
// install command as the README gives it, and the tool names as the README (or
// its tool reference) lists them. `checkedAt` records that day; re-check before
// changing anything here.
//
// They live in code, not in Firestore: they cost no read, they are reviewed in
// the pull request like any other change, and the directory still lists them
// when Firestore is unreachable. Their slugs are reserved (a submission cannot
// take one) and their repositories cannot be submitted again.
//
// Pure data: safe on the client.

import { clientsFor, type McpEntry } from "./types";

const CHECKED = "2026-12-14";
/**
 * v2.1.1 — twelve more entries, checked on 2026-12-15. Each one is listed in
 * GitHub's MCP registry (api.mcp.github.com) and was read from its own
 * repository: license (GitHub's license API, or the server's README where the
 * repository mixes licenses), the install as the README writes it, the tool
 * names as the README lists them, and `compat`: the clients the README gives
 * instructions for ("documented"). A client with no entry in `compat` only has
 * the config Promptea writes in that client's documented format.
 * Left out on purpose because their README lists no tools or says the server
 * is deprecated: Notion (local), Sentry, Stripe, Supabase, Terraform,
 * Hugging Face, Elasticsearch, Serena.
 */
const CHECKED_2 = "2026-12-15";
/**
 * `compat: "tested"` — thirteen servers were connected in Claude Code and in
 * Codex CLI on 2026-12-22 with the config this directory writes, and listed
 * their tools; Codex also called one read-only tool in each. The dated record
 * is docs/release/v2.1.3/mcp-tests.md and the script that makes it is
 * scripts/release/mcp-clients.mjs. A unit test fails if an entry says "tested"
 * without a row there, or if the record has a row no entry claims.
 */
export const TESTED_ON = "2026-12-22";

/**
 * promptea-mcp (packages/promptea-mcp) is on npm since 2026-12-15 (0.1.0).
 * While this is false, the detail page says to install it from the repository.
 */
export const PROMPTEA_MCP_ON_NPM = true;

type Seed = Omit<
  McpEntry,
  "id" | "status" | "source" | "verified" | "checkedAt" | "clients"
> & { clients?: McpEntry["clients"]; checkedAt?: string };

const seed = (s: Seed): McpEntry => ({
  ...s,
  id: s.slug,
  clients: s.clients ?? clientsFor(s.transport),
  status: "approved",
  verified: true,
  source: "seed",
  checkedAt: s.checkedAt ?? CHECKED,
});

export const SEED_MCPS: readonly McpEntry[] = [
  seed({
    slug: "promptea",
    name: "Promptea",
    description:
      "Score and optimize prompts for 11 AI models, use Promptea's 36 prompt templates, and audit a website for AI agents (Agent-Ready) with fixes your coding agent can apply. Runs on your machine; the prompt analyzer makes no network calls.",
    descriptions: {
      es: "Puntuá y optimizá prompts para 11 modelos de IA, usá las 36 plantillas de Promptea y auditá un sitio para agentes de IA (Agent-Ready) con arreglos que tu agente de programación puede aplicar. Corre en tu máquina; el analizador de prompts no hace llamadas de red.",
      pt: "Pontue e otimize prompts para 11 modelos de IA, use os 36 templates do Promptea e audite um site para agentes de IA (Agent-Ready) com correções que o seu agente de programação pode aplicar. Roda na sua máquina; o analisador de prompts não faz chamadas de rede.",
      zh: "为11款AI模型的提示词打分并优化，使用Promptea的36个提示词模板，并对网站进行面向AI智能体的审计（Agent-Ready），给出编程智能体可以直接应用的修复方案。在你的电脑上运行；提示词分析器不发起任何网络请求。",
    },
    author: "Promptea",
    repoUrl:
      "https://github.com/lkl03/promptea/tree/main/packages/promptea-mcp",
    license: "MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "promptea-mcp"],
    },
    // Same names as TOOL_NAMES in packages/promptea-mcp/src/server.ts (test-enforced).
    tools: [
      {
        name: "analyze_prompt",
        description:
          "Score a prompt from 0 to 100 for a target AI and get findings, recommendations and an optimized prompt.",
      },
      {
        name: "list_templates",
        description:
          "Promptea's ready-made prompts, six per pack (study, code, marketing, image, text, data).",
      },
      {
        name: "get_template",
        description: "One template's full prompt, ready to fill in.",
      },
      {
        name: "audit_site",
        description:
          "Scan a public web page for how ready it is for AI agents: score, checks and fixes.",
      },
      {
        name: "get_audit",
        description:
          "An audit's score, level, score per category and open fixes.",
      },
      {
        name: "list_fixes",
        description:
          "The open fixes of an audit, in the order to work on them.",
      },
      {
        name: "get_fix",
        description:
          "Everything needed to implement one fix, with code and an acceptance command.",
      },
      {
        name: "mark_fix_done",
        description: "Record that a fix is implemented, or reopen it.",
      },
      {
        name: "recheck",
        description:
          "Scan the audited page again and see which checks changed.",
      },
    ],
    category: "ai",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "filesystem",
    name: "Filesystem",
    description:
      "Read, write, edit, move and search files, limited to the folders you pass on the command line. A reference server of the Model Context Protocol project.",
    descriptions: {
      es: "Leé, escribí, editá, mové y buscá archivos, solo dentro de las carpetas que le pasás por la línea de comandos. Un servidor de referencia del proyecto Model Context Protocol.",
      pt: "Leia, escreva, edite, mova e pesquise arquivos, apenas dentro das pastas que você passa na linha de comando. Um servidor de referência do projeto Model Context Protocol.",
      zh: "读取、写入、编辑、移动和搜索文件，范围仅限你在命令行中指定的文件夹。Model Context Protocol项目的参考服务器之一。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem",
    // The repository is moving from MIT to Apache-2.0; older contributions stay MIT (its LICENSE file).
    license: "Apache-2.0 / MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/allowed/dir",
      ],
    },
    tools: [
      {
        name: "read_text_file",
        description: "Read complete contents of a file as text.",
      },
      {
        name: "read_media_file",
        description:
          "Read a file and return it as a base64-encoded content block with its MIME type.",
      },
      {
        name: "read_multiple_files",
        description: "Read multiple files simultaneously.",
      },
      {
        name: "write_file",
        description: "Create a new file or overwrite an existing one.",
      },
      {
        name: "edit_file",
        description:
          "Make selective edits using advanced pattern matching and formatting.",
      },
      {
        name: "create_directory",
        description: "Create a new directory or ensure it exists.",
      },
      {
        name: "list_directory",
        description: "List the entries directly inside a directory.",
      },
      {
        name: "move_file",
        description: "Move or rename files and directories.",
      },
      {
        name: "search_files",
        description: "Recursively find files and directories by name.",
      },
      {
        name: "directory_tree",
        description: "Get a recursive JSON tree of a directory's contents.",
      },
      {
        name: "get_file_info",
        description: "Get detailed file or directory metadata.",
      },
      {
        name: "list_allowed_directories",
        description: "List all directories the server is allowed to access.",
      },
    ],
    toolCount: 14,
    category: "files",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "fetch",
    name: "Fetch",
    description:
      "Fetch a web page and get it back as markdown, in chunks the model can page through. Refuses private and internal addresses by default. Written in Python; runs with uvx.",
    descriptions: {
      es: "Trae una página web y la devuelve en markdown, en partes que el modelo puede ir recorriendo. Por defecto rechaza direcciones privadas e internas. Está escrito en Python; corre con uvx.",
      pt: "Busca uma página web e a devolve em markdown, em partes que o modelo pode ir percorrendo. Por padrão recusa endereços privados e internos. Escrito em Python; roda com uvx.",
      zh: "抓取网页并以markdown格式返回，模型可以分段逐步读取。默认拒绝私有和内部地址。使用Python编写，通过uvx运行。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/fetch",
    license: "MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "uvx", args: ["mcp-server-fetch"] },
    tools: [
      {
        name: "fetch",
        description:
          "Fetches a URL from the internet and extracts its contents as markdown.",
      },
    ],
    category: "web",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "memory",
    name: "Memory",
    description:
      "A knowledge graph the model writes to and reads back across conversations: entities, the relations between them and observations about them, kept in a local file.",
    descriptions: {
      es: "Un grafo de conocimiento que el modelo escribe y vuelve a leer entre conversaciones: entidades, las relaciones entre ellas y observaciones sobre ellas, guardado en un archivo local.",
      pt: "Um grafo de conhecimento que o modelo escreve e lê de novo entre conversas: entidades, as relações entre elas e observações sobre elas, guardado em um arquivo local.",
      zh: "一个模型可以跨对话写入和读取的知识图谱：实体、实体之间的关系以及关于它们的观察记录，保存在本地文件中。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/memory",
    license: "Apache-2.0 / MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-memory"],
    },
    tools: [
      {
        name: "create_entities",
        description: "Create multiple new entities in the knowledge graph.",
      },
      {
        name: "create_relations",
        description: "Create multiple new relations between entities.",
      },
      {
        name: "add_observations",
        description: "Add new observations to existing entities.",
      },
      {
        name: "delete_entities",
        description: "Remove whole entities, with all their observations.",
      },
      {
        name: "delete_observations",
        description: "Remove specific observations from entities.",
      },
      {
        name: "delete_relations",
        description: "Remove specific relations from the graph.",
      },
      { name: "read_graph", description: "Read the entire knowledge graph." },
      {
        name: "search_nodes",
        description: "Search for nodes based on a query.",
      },
      { name: "open_nodes", description: "Retrieve specific nodes by name." },
    ],
    category: "memory",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "playwright",
    name: "Playwright",
    description:
      "Drive a real browser with Playwright: navigate, click, type and fill forms using the page's accessibility snapshot instead of screenshots.",
    descriptions: {
      es: "Manejá un navegador real con Playwright: navegá, hacé clic, escribí y completá formularios usando el árbol de accesibilidad de la página en lugar de capturas.",
      pt: "Controle um navegador real com o Playwright: navegue, clique, digite e preencha formulários usando a árvore de acessibilidade da página em vez de capturas de tela.",
      zh: "用Playwright驱动真实浏览器：基于页面的无障碍快照而不是截图来导航、点击、输入和填写表单。",
    },
    author: "Microsoft",
    repoUrl: "https://github.com/microsoft/playwright-mcp",
    license: "Apache-2.0",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["@playwright/mcp@latest"],
    },
    tools: [
      { name: "browser_navigate", description: "Navigate to a URL." },
      {
        name: "browser_snapshot",
        description: "Capture an accessibility snapshot of the current page.",
      },
      { name: "browser_click", description: "Perform a click on a web page." },
      {
        name: "browser_type",
        description: "Type text into an editable element.",
      },
      { name: "browser_fill_form", description: "Fill multiple form fields." },
      {
        name: "browser_take_screenshot",
        description: "Take a screenshot of the current page.",
      },
      {
        name: "browser_wait_for",
        description:
          "Wait for text to appear or disappear, or for a time to pass.",
      },
      {
        name: "browser_tabs",
        description: "List, create, close or select a browser tab.",
      },
    ],
    // Tools on by default; more (vision, PDF, testing…) are opt-in with --caps.
    toolCount: 25,
    category: "browser",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "github",
    name: "GitHub",
    description:
      "GitHub's official server: read and search repositories, issues and pull requests, open pull requests, push files and follow Actions. Runs locally with Docker and a personal access token; GitHub also hosts it at api.githubcopilot.com/mcp.",
    descriptions: {
      es: "El servidor oficial de GitHub: leé y buscá repositorios, issues y pull requests, abrí pull requests, subí archivos y seguí Actions. Corre en tu máquina con Docker y un token personal; GitHub también lo ofrece alojado en api.githubcopilot.com/mcp.",
      pt: "O servidor oficial do GitHub: leia e pesquise repositórios, issues e pull requests, abra pull requests, envie arquivos e acompanhe o Actions. Roda na sua máquina com Docker e um token pessoal; o GitHub também o oferece hospedado em api.githubcopilot.com/mcp.",
      zh: "GitHub官方服务器：读取和搜索仓库、issue与pull request，创建pull request、推送文件并查看Actions。在本地通过Docker和个人访问令牌运行；GitHub也在api.githubcopilot.com/mcp提供托管版本。",
    },
    author: "GitHub",
    repoUrl: "https://github.com/github/github-mcp-server",
    license: "MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "docker",
      args: [
        "run",
        "-i",
        "--rm",
        "-e",
        "GITHUB_PERSONAL_ACCESS_TOKEN",
        "ghcr.io/github/github-mcp-server",
      ],
      env: ["GITHUB_PERSONAL_ACCESS_TOKEN"],
    },
    tools: [
      { name: "get_me", description: "Get my user profile." },
      { name: "search_repositories", description: "Search repositories." },
      {
        name: "get_file_contents",
        description: "Get file or directory contents.",
      },
      { name: "list_issues", description: "List issues." },
      { name: "issue_read", description: "Get issue details." },
      { name: "issue_write", description: "Create or update an issue." },
      {
        name: "add_issue_comment",
        description: "Add a comment to an issue or pull request.",
      },
      { name: "list_pull_requests", description: "List pull requests." },
      {
        name: "pull_request_read",
        description: "Get details for a single pull request.",
      },
      { name: "create_pull_request", description: "Open a new pull request." },
      { name: "create_branch", description: "Create a branch." },
      { name: "push_files", description: "Push files to a repository." },
    ],
    toolCount: 102,
    category: "dev-tools",
  }),
  seed({
    slug: "context7",
    name: "Context7",
    description:
      "Current, version-specific documentation and code examples for libraries and frameworks, pulled into the model's context. A hosted server; a free API key raises its rate limits.",
    descriptions: {
      es: "Documentación actualizada y ejemplos de código de librerías y frameworks, de la versión que usás, traídos al contexto del modelo. Es un servidor alojado; una clave de API gratuita sube sus límites de uso.",
      pt: "Documentação atualizada e exemplos de código de bibliotecas e frameworks, da versão que você usa, trazidos para o contexto do modelo. É um servidor hospedado; uma chave de API gratuita aumenta seus limites de uso.",
      zh: "把库和框架的最新文档及代码示例（对应你所用的版本）带入模型上下文。这是托管服务器；免费API密钥可以提高调用限额。",
    },
    author: "Upstash",
    repoUrl: "https://github.com/upstash/context7",
    license: "MIT",
    transport: "http",
    install: { transport: "http", url: "https://mcp.context7.com/mcp" },
    tools: [
      {
        name: "resolve-library-id",
        description:
          "Resolves a general library name into a Context7-compatible library ID.",
      },
      {
        name: "query-docs",
        description:
          "Retrieves documentation for a library using a Context7-compatible library ID.",
      },
    ],
    category: "docs",
    compat: { "claude-code": "tested", codex: "tested" },
  }),
  seed({
    slug: "chrome-devtools",
    name: "Chrome DevTools",
    description:
      "Let a coding agent control and inspect a live Chrome: console messages, network requests, performance traces with Core Web Vitals, Lighthouse audits and screenshots.",
    descriptions: {
      es: "Dejá que un agente de programación controle e inspeccione un Chrome real: mensajes de consola, pedidos de red, trazas de rendimiento con Core Web Vitals, auditorías de Lighthouse y capturas.",
      pt: "Deixe um agente de programação controlar e inspecionar um Chrome real: mensagens do console, requisições de rede, traces de desempenho com Core Web Vitals, auditorias do Lighthouse e capturas de tela.",
      zh: "让编程智能体控制并检查一个真实的Chrome：控制台消息、网络请求、含Core Web Vitals的性能追踪、Lighthouse审计和截图。",
    },
    author: "Chrome DevTools",
    repoUrl: "https://github.com/ChromeDevTools/chrome-devtools-mcp",
    license: "BSD-3-Clause",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "chrome-devtools-mcp@latest"],
    },
    tools: [
      {
        name: "navigate_page",
        description: "Go to a URL, or back, forward, or reload.",
      },
      {
        name: "take_snapshot",
        description:
          "Take a text snapshot of the page based on the accessibility tree.",
      },
      {
        name: "take_screenshot",
        description: "Take a screenshot of the page or an element.",
      },
      { name: "click", description: "Click on the provided element." },
      {
        name: "fill",
        description:
          "Type text into an input or text area, or select an option.",
      },
      {
        name: "evaluate_script",
        description:
          "Evaluate JavaScript inside the page and return the result as JSON.",
      },
      {
        name: "list_console_messages",
        description:
          "List the page's console messages since the last navigation.",
      },
      {
        name: "list_network_requests",
        description:
          "List the page's most recent requests since the last navigation.",
      },
      {
        name: "performance_start_trace",
        description:
          "Start a performance trace to find Core Web Vitals and load issues.",
      },
      {
        name: "lighthouse_audit",
        description:
          "Get Lighthouse scores and failing audits (accessibility, SEO, best practices).",
      },
    ],
    // Tools on by default; the README documents 68 with the opt-in categories.
    toolCount: 38,
    category: "browser",
    compat: { "claude-code": "tested", codex: "tested" },
  }),

  // ── v2.1.1: checked against each README on 2026-12-15 (see the header) ──
  seed({
    slug: "git",
    name: "Git",
    description:
      "Read and change a local Git repository: status, diffs, log, staging, commits, branches, checkout and merge. A reference server of the Model Context Protocol project. Written in Python; runs with uvx.",
    descriptions: {
      es: "Leé y modificá un repositorio Git local: estado, diffs, historial, staging, commits, ramas, checkout y merge. Un servidor de referencia del proyecto Model Context Protocol. Está escrito en Python; corre con uvx.",
      pt: "Leia e altere um repositório Git local: status, diffs, histórico, staging, commits, branches, checkout e merge. Um servidor de referência do projeto Model Context Protocol. Escrito em Python; roda com uvx.",
      zh: "读取并修改本地Git仓库：状态、差异、日志、暂存、提交、分支、检出与合并。Model Context Protocol项目的参考服务器之一。使用Python编写，通过uvx运行。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/git",
    // The server's README: "licensed under the MIT License".
    license: "MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "uvx",
      args: ["mcp-server-git", "--repository", "/path/to/git/repo"],
    },
    tools: [
      { name: "git_status", description: "Shows the working tree status." },
      {
        name: "git_diff_unstaged",
        description: "Shows changes in working directory not yet staged.",
      },
      {
        name: "git_diff_staged",
        description: "Shows changes that are staged for commit.",
      },
      {
        name: "git_diff_summary",
        description:
          "Lists the changed files with their added and deleted line counts, without file content.",
      },
      {
        name: "git_diff",
        description:
          "Shows differences between branches or commits, or across a revision range.",
      },
      { name: "git_commit", description: "Records changes to the repository." },
      {
        name: "git_add",
        description: "Adds file contents to the staging area.",
      },
      { name: "git_reset", description: "Unstages all staged changes." },
      {
        name: "git_log",
        description: "Shows the commit log, newest commit first.",
      },
      { name: "git_create_branch", description: "Creates a new branch." },
      { name: "git_checkout", description: "Switches branches." },
      {
        name: "git_merge",
        description:
          "Merges a branch into the current branch, or changes nothing.",
      },
      {
        name: "git_show",
        description:
          "Shows the contents of a commit, or of a file or directory at a revision.",
      },
      { name: "git_branch", description: "List Git branches." },
      {
        name: "git_remote",
        description:
          "Lists the repository's remotes with their fetch and push URLs, like `git remote -v`.",
      },
    ],
    category: "dev-tools",
    compat: {
      "claude-code": "tested",
      "claude-desktop": "documented",
      vscode: "documented",
      codex: "tested",
    },
    checkedAt: TESTED_ON,
  }),
  seed({
    slug: "sequential-thinking",
    name: "Sequential Thinking",
    description:
      "One tool that lets the model work through a problem as numbered thoughts, revise earlier ones and branch into alternatives. A reference server of the Model Context Protocol project.",
    descriptions: {
      es: "Una sola herramienta para que el modelo resuelva un problema en pensamientos numerados, revise los anteriores y abra alternativas. Un servidor de referencia del proyecto Model Context Protocol.",
      pt: "Uma única ferramenta para o modelo resolver um problema em pensamentos numerados, revisar os anteriores e abrir alternativas. Um servidor de referência do projeto Model Context Protocol.",
      zh: "只有一个工具：让模型把问题拆成带编号的思考步骤，可修改之前的步骤并分支出其他思路。Model Context Protocol项目的参考服务器之一。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking",
    // Same repository as Filesystem: moving from MIT to Apache-2.0.
    license: "Apache-2.0 / MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-sequential-thinking"],
    },
    tools: [
      {
        name: "sequentialthinking",
        description:
          "Facilitates a detailed, step-by-step thinking process for problem-solving and analysis.",
      },
    ],
    category: "ai",
    compat: {
      "claude-code": "tested",
      "claude-desktop": "documented",
      vscode: "documented",
      codex: "tested",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "time",
    name: "Time",
    description:
      "Get the current time and convert a time between IANA time zones. It detects the system's time zone. A reference server of the Model Context Protocol project. Written in Python; runs with uvx.",
    descriptions: {
      es: "Da la hora actual y convierte una hora entre zonas horarias IANA. Detecta la zona horaria del sistema. Un servidor de referencia del proyecto Model Context Protocol. Está escrito en Python; corre con uvx.",
      pt: "Informa a hora atual e converte um horário entre fusos IANA. Detecta o fuso do sistema. Um servidor de referência do projeto Model Context Protocol. Escrito em Python; roda com uvx.",
      zh: "获取当前时间，并在IANA时区之间转换时间。可自动检测系统时区。Model Context Protocol项目的参考服务器之一。使用Python编写，通过uvx运行。",
    },
    author: "Model Context Protocol",
    repoUrl:
      "https://github.com/modelcontextprotocol/servers/tree/main/src/time",
    // The server's README: "licensed under the MIT License".
    license: "MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "uvx", args: ["mcp-server-time"] },
    tools: [
      {
        name: "get_current_time",
        description:
          "Get current time in a specific timezone or system timezone.",
      },
      { name: "convert_time", description: "Convert time between timezones." },
      {
        name: "get_time_ago",
        description:
          "Get the time a given number of days, hours, minutes and seconds ago in a specific timezone.",
      },
    ],
    category: "other",
    compat: {
      "claude-code": "tested",
      "claude-desktop": "documented",
      vscode: "documented",
      codex: "tested",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "microsoft-learn",
    name: "Microsoft Learn",
    description:
      "Search Microsoft's official documentation, fetch a documentation page as markdown and search official Microsoft and Azure code samples. A remote server: no key, no login.",
    descriptions: {
      es: "Buscá en la documentación oficial de Microsoft, traé una página en markdown y buscá ejemplos de código oficiales de Microsoft y Azure. Es un servidor remoto: sin clave ni login.",
      pt: "Pesquise na documentação oficial da Microsoft, obtenha uma página em markdown e pesquise exemplos de código oficiais da Microsoft e do Azure. É um servidor remoto: sem chave nem login.",
      zh: "搜索微软官方文档，以Markdown形式获取文档页面，并搜索微软和Azure的官方代码示例。远程服务器：无需密钥，无需登录。",
    },
    author: "Microsoft",
    repoUrl: "https://github.com/MicrosoftDocs/mcp",
    license: "CC-BY-4.0",
    transport: "http",
    install: { transport: "http", url: "https://learn.microsoft.com/api/mcp" },
    tools: [
      {
        name: "microsoft_docs_search",
        description:
          "Performs semantic search against Microsoft official technical documentation.",
      },
      {
        name: "microsoft_docs_fetch",
        description:
          "Fetch and convert a Microsoft documentation page into markdown format.",
      },
      {
        name: "microsoft_code_sample_search",
        description:
          "Search for official Microsoft/Azure code snippets and examples.",
      },
    ],
    category: "docs",
    compat: {
      "claude-code": "tested",
      "claude-desktop": "documented",
      cursor: "documented",
      vscode: "documented",
      codex: "tested",
      windsurf: "documented",
      "gemini-cli": "documented",
      chatgpt: "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "exa",
    name: "Exa",
    description:
      "Search the web with Exa and read a page's full content as markdown. A remote server that works without an account, with rate limits; two more tools (advanced search, agent runs) are optional.",
    descriptions: {
      es: "Buscá en la web con Exa y leé el contenido completo de una página en markdown. Es un servidor remoto que funciona sin cuenta, con límites de uso; hay dos herramientas más (búsqueda avanzada, agente) que son opcionales.",
      pt: "Pesquise na web com o Exa e leia o conteúdo completo de uma página em markdown. É um servidor remoto que funciona sem conta, com limites de uso; há mais duas ferramentas (busca avançada, agente) opcionais.",
      zh: "使用Exa搜索网络，并以Markdown形式读取网页的完整内容。远程服务器，无需账号即可使用（有速率限制）；另有两个可选工具（高级搜索、智能体运行）。",
    },
    author: "Exa",
    repoUrl: "https://github.com/exa-labs/exa-mcp-server",
    license: "MIT",
    transport: "http",
    install: { transport: "http", url: "https://mcp.exa.ai/mcp" },
    tools: [
      {
        name: "web_search_exa",
        description:
          "Search the web for any topic and get clean, ready-to-use content.",
      },
      {
        name: "web_fetch_exa",
        description:
          "Read a webpage's full content as clean markdown from one or more URLs.",
      },
      {
        name: "agent_run",
        description:
          "Run an Exa Agent for multi-step research, list-building, enrichment, and structured output.",
      },
      {
        name: "web_search_advanced_exa",
        description:
          "Advanced search with filters, domains, dates, highlights, summaries, and subpage crawling.",
      },
    ],
    category: "web",
    compat: {
      "claude-code": "tested",
      cursor: "documented",
      vscode: "documented",
      codex: "tested",
      windsurf: "documented",
      "gemini-cli": "documented",
      chatgpt: "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "firecrawl",
    name: "Firecrawl",
    description:
      "Search the web, turn a URL into markdown, parse PDFs and documents, and crawl or map a whole site through Firecrawl. A remote server: with a Firecrawl API key it lists 34 tools; without one, three (scrape, search, parse).",
    descriptions: {
      es: "Buscá en la web, convertí una URL a markdown, leé PDFs y documentos, y recorré o mapeá un sitio entero con Firecrawl. Es un servidor remoto: con una clave de Firecrawl lista 34 herramientas; sin clave, tres (scrape, search, parse).",
      pt: "Pesquise na web, transforme uma URL em markdown, leia PDFs e documentos, e rastreie ou mapeie um site inteiro com o Firecrawl. É um servidor remoto: com uma chave do Firecrawl lista 34 ferramentas; sem chave, três (scrape, search, parse).",
      zh: "通过Firecrawl搜索网络、把URL转换为Markdown、解析PDF和文档，并抓取或映射整个网站。远程服务器：使用Firecrawl API密钥时提供34个工具；不使用密钥时提供3个（scrape、search、parse）。",
    },
    author: "Firecrawl",
    repoUrl: "https://github.com/firecrawl/firecrawl-mcp-server",
    license: "MIT",
    transport: "http",
    install: {
      transport: "http",
      url: "https://mcp.firecrawl.dev/v2/mcp",
      header: "Authorization",
    },
    tools: [
      {
        name: "firecrawl_scrape",
        description: "Scrape content from a single URL with advanced options.",
      },
      {
        name: "firecrawl_map",
        description: "Map a website to discover all indexed URLs on the site.",
      },
      {
        name: "firecrawl_search",
        description:
          "Search the web and optionally extract content from search results.",
      },
      {
        name: "firecrawl_crawl",
        description:
          "Starts a crawl job, polls until it reaches a terminal state, and returns the final crawl status/data.",
      },
      {
        name: "firecrawl_check_crawl_status",
        description:
          "Check the status and results of an existing crawl job by ID.",
      },
      {
        name: "firecrawl_parse",
        description:
          "Parse local files or hosted upload references with Firecrawl's `/v2/parse` endpoint.",
      },
      {
        name: "firecrawl_agent",
        description:
          "Autonomous web research agent that returns structured data when you do not know the URLs.",
      },
      {
        name: "firecrawl_agent_status",
        description:
          "Check the status of an agent job and retrieve results when complete.",
      },
      {
        name: "firecrawl_interact",
        description:
          "Interact with a fresh URL or with a page that was already opened by `firecrawl_scrape`.",
      },
      {
        name: "firecrawl_interact_stop",
        description:
          "Stop an interact session for a scraped page when you are done interacting.",
      },
      {
        name: "firecrawl_developer_search",
        description:
          "Search an index built for coding agents: GitHub issues, merged pull requests, READMEs, code docs.",
      },
      {
        name: "firecrawl_gov_search",
        description:
          "Search primary law and regulatory material from US federal, state, and local government sources.",
      },
      {
        name: "firecrawl_research_search_papers",
        description:
          "Search paper metadata and abstracts with a natural-language query.",
      },
      {
        name: "firecrawl_monitor_create",
        description:
          "Create a recurring page monitor (named in the Monitor Tools examples).",
      },
      {
        name: "firecrawl_credit_usage",
        description:
          "Check credits left or what credits were spent on, by month or day.",
      },
    ],
    toolCount: 34,
    category: "web",
    compat: {
      "claude-code": "documented",
      "claude-desktop": "documented",
      cursor: "documented",
      vscode: "documented",
      windsurf: "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "brave-search",
    name: "Brave Search",
    description:
      "Search with the Brave Search API: web, news, images, videos, local businesses and places, plus answers grounded in web results. Needs a Brave Search API key; some tools need a paid plan.",
    descriptions: {
      es: "Buscá con la API de Brave Search: web, noticias, imágenes, videos, comercios y lugares, y respuestas basadas en resultados web. Necesita una clave de la API de Brave Search; algunas herramientas piden un plan pago.",
      pt: "Pesquise com a API do Brave Search: web, notícias, imagens, vídeos, comércios e lugares, além de respostas baseadas em resultados da web. Precisa de uma chave da API do Brave Search; algumas ferramentas exigem plano pago.",
      zh: "使用Brave Search API进行搜索：网页、新闻、图片、视频、本地商家和地点，以及基于网页结果的回答。需要Brave Search API密钥；部分工具需要付费方案。",
    },
    author: "Brave",
    repoUrl: "https://github.com/brave/brave-search-mcp-server",
    license: "MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "@brave/brave-search-mcp-server", "--transport", "stdio"],
      env: ["BRAVE_API_KEY"],
    },
    tools: [
      {
        name: "brave_web_search",
        description:
          "Performs comprehensive web searches with rich result types and advanced filtering options.",
      },
      {
        name: "brave_local_search",
        description:
          "Searches for local businesses and places with detailed information including ratings and hours.",
      },
      {
        name: "brave_video_search",
        description:
          "Searches for videos with comprehensive metadata and thumbnail information.",
      },
      {
        name: "brave_image_search",
        description:
          "Searches for images with metadata including URLs, dimensions, and confidence scores.",
      },
      {
        name: "brave_news_search",
        description:
          "Searches for current news articles with freshness controls and breaking news indicators.",
      },
      {
        name: "brave_answers",
        description:
          "Generates AI-grounded answers backed by real-time Brave Search using the Answers API.",
      },
      {
        name: "brave_summarizer",
        description:
          "Deprecated. Generates AI-powered summaries from web search results using Brave's summarization API.",
      },
      {
        name: "brave_place_search",
        description:
          "Searches for points of interest (POIs) in a specified geographic area using Brave's Place Search API.",
      },
      {
        name: "brave_llm_context",
        description:
          "Retrieves pre-extracted web content optimized for AI agents, LLM grounding, and RAG pipelines.",
      },
    ],
    category: "web",
    compat: { "claude-desktop": "documented", vscode: "documented" },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "mongodb",
    name: "MongoDB",
    description:
      "Query a MongoDB database (find, aggregate, schemas, indexes) and manage MongoDB Atlas clusters, projects and users. The config here starts it read-only, as the README does; remove --readOnly to allow writes.",
    descriptions: {
      es: "Consultá una base MongoDB (find, aggregate, esquemas, índices) y administrá clusters, proyectos y usuarios de MongoDB Atlas. La config de acá lo arranca en solo lectura, como el README; sacá --readOnly para permitir escrituras.",
      pt: "Consulte um banco MongoDB (find, aggregate, esquemas, índices) e gerencie clusters, projetos e usuários do MongoDB Atlas. A config daqui inicia em somente leitura, como o README; remova --readOnly para permitir escritas.",
      zh: "查询MongoDB数据库（find、aggregate、模式、索引），并管理MongoDB Atlas的集群、项目和用户。此处的配置与README一致，以只读模式启动；去掉--readOnly即可允许写入。",
    },
    author: "MongoDB",
    repoUrl: "https://github.com/mongodb-js/mongodb-mcp-server",
    license: "Apache-2.0",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "mongodb-mcp-server@latest", "--readOnly"],
      env: ["MDB_MCP_CONNECTION_STRING"],
    },
    tools: [
      {
        name: "find",
        description: "Run a find query against a MongoDB collection.",
      },
      {
        name: "aggregate",
        description: "Run an aggregation against a MongoDB collection.",
      },
      {
        name: "count",
        description:
          "Gets the number of documents in a MongoDB collection using db.collection.count()",
      },
      {
        name: "list-databases",
        description: "List all databases for a MongoDB connection.",
      },
      {
        name: "list-collections",
        description: "List all collections for a given database.",
      },
      {
        name: "collection-schema",
        description: "Describe the schema for a collection.",
      },
      {
        name: "collection-indexes",
        description: "Describe the indexes for a collection.",
      },
      {
        name: "insert-many",
        description: "Insert an array of documents into a MongoDB collection.",
      },
      {
        name: "update-many",
        description:
          "Updates all documents that match the specified filter for a collection.",
      },
      {
        name: "delete-many",
        description:
          "Removes all documents that match the filter from a MongoDB collection.",
      },
      {
        name: "create-index",
        description: "Create an index for a collection.",
      },
      { name: "connect", description: "Connect to a MongoDB instance." },
      {
        name: "atlas-list-clusters",
        description: "List MongoDB Atlas clusters.",
      },
      {
        name: "atlas-create-free-cluster",
        description: "Create a free MongoDB Atlas cluster.",
      },
      {
        name: "search-knowledge",
        description:
          "Search for information in the MongoDB Assistant knowledge base.",
      },
    ],
    toolCount: 58,
    category: "data",
    compat: {
      "claude-desktop": "documented",
      cursor: "documented",
      vscode: "documented",
      codex: "documented",
      "gemini-cli": "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "neon",
    name: "Neon",
    description:
      "Manage Neon Postgres in plain language: create projects and branches, run SQL, inspect schemas and try a migration on a temporary branch first. A remote server; you sign in to Neon and choose what it may do (you can untick writes).",
    descriptions: {
      es: "Administrá Neon Postgres en lenguaje natural: creá proyectos y ramas, corré SQL, mirá esquemas y probá una migración en una rama temporal primero. Es un servidor remoto; iniciás sesión en Neon y elegís qué puede hacer (podés destildar las escrituras).",
      pt: "Gerencie o Neon Postgres em linguagem natural: crie projetos e branches, execute SQL, inspecione esquemas e teste uma migração em um branch temporário antes. É um servidor remoto; você entra no Neon e escolhe o que ele pode fazer (dá para desmarcar as escritas).",
      zh: "用自然语言管理Neon Postgres：创建项目和分支、运行SQL、查看模式，并先在临时分支上试运行迁移。远程服务器；你登录Neon并选择它可以执行的操作（可以取消勾选写入权限）。",
    },
    author: "Neon",
    repoUrl: "https://github.com/neondatabase/mcp-server-neon",
    license: "MIT",
    transport: "http",
    install: { transport: "http", url: "https://mcp.neon.tech/mcp" },
    tools: [
      {
        name: "list_projects",
        description:
          "Lists Neon projects. `limit` caps how many items come back.",
      },
      {
        name: "describe_project",
        description: "Fetches a Neon project by id.",
      },
      {
        name: "create_project",
        description:
          "Creates a Neon project and waits for the default compute. Does not return a connection string.",
      },
      {
        name: "delete_project",
        description: "Deletes an existing Neon project.",
      },
      {
        name: "list_organizations",
        description:
          "Lists all organizations that the current user has access to.",
      },
      {
        name: "list_branches",
        description:
          "Lists branches in a project. Use it to resolve a branch name to a `br-...` id.",
      },
      {
        name: "create_branch",
        description:
          "Creates a branch with a read-write compute and waits until it is ready.",
      },
      { name: "delete_branch", description: "Deletes a branch." },
      {
        name: "describe_branch",
        description:
          "Retrieves a tree of databases, schemas, tables, views, and functions on a branch.",
      },
      {
        name: "get_connection_string",
        description: "Returns your database connection string.",
      },
      {
        name: "run_sql",
        description:
          "Executes a single SQL query against a specified Neon database. Supports both read and write operations.",
      },
      {
        name: "run_sql_transaction",
        description:
          "Executes a series of SQL queries within a single transaction against a Neon database.",
      },
      {
        name: "get_database_tables",
        description: "Lists all tables within a specified Neon database.",
      },
      {
        name: "describe_table_schema",
        description:
          "Retrieves the schema definition of a specific table, detailing columns, data types, and constraints.",
      },
      {
        name: "prepare_database_migration",
        description:
          "Initiates a database migration process; creates a temporary branch to apply and test the migration.",
      },
    ],
    // Tool names in bold in the README's "Supported Tools"; the README says more are generated from the Management API.
    toolCount: 119,
    category: "data",
    compat: {
      "claude-code": "documented",
      "claude-desktop": "documented",
      cursor: "documented",
      vscode: "documented",
      windsurf: "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "desktop-commander",
    name: "Desktop Commander",
    description:
      "Run terminal commands and manage processes on your computer, and read, write, search and edit files, including Excel, PDF and DOCX. It acts with your user's permissions on the whole machine: read its configuration options before using it.",
    descriptions: {
      es: "Corré comandos de terminal y manejá procesos en tu computadora, y leé, escribí, buscá y editá archivos, incluidos Excel, PDF y DOCX. Actúa con los permisos de tu usuario en toda la máquina: leé sus opciones de configuración antes de usarlo.",
      pt: "Execute comandos de terminal e gerencie processos no seu computador, e leia, escreva, pesquise e edite arquivos, incluindo Excel, PDF e DOCX. Atua com as permissões do seu usuário na máquina inteira: leia as opções de configuração antes de usar.",
      zh: "在你的电脑上运行终端命令并管理进程，读取、写入、搜索和编辑文件，包括Excel、PDF和DOCX。它以你的用户权限在整台电脑上操作：使用前请先阅读其配置选项。",
    },
    author: "wonderwhy-er",
    repoUrl: "https://github.com/wonderwhy-er/DesktopCommanderMCP",
    license: "MIT",
    transport: "stdio",
    install: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "@wonderwhy-er/desktop-commander@latest"],
    },
    tools: [
      {
        name: "get_config",
        description: "Get the complete server configuration as JSON.",
      },
      {
        name: "set_config_value",
        description: "Set a specific configuration value by key.",
      },
      {
        name: "start_process",
        description:
          "Start programs with smart detection of when they're ready for input.",
      },
      {
        name: "interact_with_process",
        description: "Send commands to running programs and get responses.",
      },
      {
        name: "read_process_output",
        description: "Read output from running processes.",
      },
      {
        name: "force_terminate",
        description: "Force terminate a running terminal session.",
      },
      {
        name: "list_sessions",
        description: "List all active terminal sessions.",
      },
      {
        name: "list_processes",
        description: "List all running processes with detailed information.",
      },
      {
        name: "kill_process",
        description: "Terminate a running process by PID.",
      },
      {
        name: "read_file",
        description:
          "Read contents from local filesystem, URLs, Excel files and PDFs with line/page-based pagination.",
      },
      {
        name: "read_multiple_files",
        description: "Read multiple files simultaneously.",
      },
      {
        name: "write_file",
        description:
          "Write file contents with options for rewrite or append mode. Supports Excel files.",
      },
      {
        name: "list_directory",
        description:
          "Get detailed recursive listing of files and directories (supports depth parameter, default depth=2)",
      },
      {
        name: "start_search",
        description:
          "Start streaming search for files by name or content patterns.",
      },
      {
        name: "edit_block",
        description:
          "Apply targeted text replacements for text files, or range-based cell updates for Excel files.",
      },
    ],
    toolCount: 25,
    category: "files",
    compat: {
      "claude-code": "documented",
      "claude-desktop": "documented",
      cursor: "documented",
      vscode: "documented",
      codex: "documented",
      windsurf: "documented",
      "gemini-cli": "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "tavily",
    name: "Tavily",
    description:
      "Real-time web search, data extraction from pages, a map of a site's structure and site crawling through Tavily. A remote server; it needs a Tavily API key (or the OAuth sign-in the README describes).",
    descriptions: {
      es: "Búsqueda web en tiempo real, extracción de datos de páginas, mapa de la estructura de un sitio y rastreo de sitios con Tavily. Es un servidor remoto; necesita una clave de la API de Tavily (o el inicio de sesión OAuth que describe el README).",
      pt: "Busca na web em tempo real, extração de dados de páginas, mapa da estrutura de um site e rastreamento de sites com o Tavily. É um servidor remoto; precisa de uma chave da API do Tavily (ou do login OAuth descrito no README).",
      zh: "通过Tavily进行实时网络搜索、网页数据提取、网站结构映射和网站抓取。远程服务器；需要Tavily API密钥（或README中说明的OAuth登录）。",
    },
    author: "Tavily",
    repoUrl: "https://github.com/tavily-ai/tavily-mcp",
    license: "MIT",
    transport: "http",
    install: {
      transport: "http",
      url: "https://mcp.tavily.com/mcp/",
      header: "Authorization",
    },
    tools: [
      {
        name: "tavily-search",
        description:
          "Real-time web search capabilities through the tavily-search tool.",
      },
      {
        name: "tavily-extract",
        description:
          "Intelligent data extraction from web pages via the tavily-extract tool.",
      },
    ],
    // The README says search, extract, map and crawl; it names two of the four tools.
    toolCount: 4,
    category: "web",
    compat: {
      "claude-code": "documented",
      "claude-desktop": "documented",
      cursor: "documented",
    },
    checkedAt: CHECKED_2,
  }),
  seed({
    slug: "markitdown",
    name: "MarkItDown",
    description:
      "Convert a file or a web page (PDF, Word, Excel, PowerPoint, HTML and more) to markdown the model can read. Install it first with pip install markitdown-mcp. It has no authentication: the README says to use it locally, with agents you trust.",
    descriptions: {
      es: "Convierte un archivo o una página web (PDF, Word, Excel, PowerPoint, HTML y más) a markdown que el modelo puede leer. Instalalo antes con pip install markitdown-mcp. No tiene autenticación: el README pide usarlo en local, con agentes de confianza.",
      pt: "Converte um arquivo ou uma página web (PDF, Word, Excel, PowerPoint, HTML e mais) em markdown que o modelo consegue ler. Instale antes com pip install markitdown-mcp. Não tem autenticação: o README pede uso local, com agentes confiáveis.",
      zh: "把文件或网页（PDF、Word、Excel、PowerPoint、HTML等）转换为模型可读的Markdown。请先用pip install markitdown-mcp安装。它没有身份验证：README要求仅在本地、与你信任的智能体一起使用。",
    },
    author: "Microsoft",
    repoUrl:
      "https://github.com/microsoft/markitdown/tree/main/packages/markitdown-mcp",
    license: "MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "markitdown-mcp", args: [] },
    tools: [
      {
        name: "convert_to_markdown",
        description:
          "`convert_to_markdown(uri)`, where uri can be any `http:`, `https:`, `file:`, or `data:` URI.",
      },
    ],
    category: "files",
    compat: { "claude-code": "tested", "claude-desktop": "documented", codex: "tested" },
    checkedAt: CHECKED_2,
  }),
];

export const SEED_SLUGS: ReadonlySet<string> = new Set(
  SEED_MCPS.map((s) => s.slug),
);
