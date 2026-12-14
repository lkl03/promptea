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

import { MCP_CLIENTS, type McpEntry } from "./types";

const CHECKED = "2026-12-14";

/**
 * promptea-mcp (packages/promptea-mcp) is not on npm yet: until the owner
 * publishes it, the detail page says to install it from the repository.
 * Flip this to true in the same change that publishes the package.
 */
export const PROMPTEA_MCP_ON_NPM = false;
const ALL_CLIENTS = [...MCP_CLIENTS];

type Seed = Omit<McpEntry, "id" | "status" | "source" | "verified" | "checkedAt" | "clients"> & { clients?: McpEntry["clients"] };

const seed = (s: Seed): McpEntry => ({
  ...s,
  id: s.slug,
  clients: s.clients ?? ALL_CLIENTS,
  status: "approved",
  verified: true,
  source: "seed",
  checkedAt: CHECKED,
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
    repoUrl: "https://github.com/lkl03/promptea/tree/main/packages/promptea-mcp",
    license: "MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "npx", args: ["-y", "promptea-mcp"] },
    // Same names as TOOL_NAMES in packages/promptea-mcp/src/server.ts (test-enforced).
    tools: [
      { name: "analyze_prompt", description: "Score a prompt from 0 to 100 for a target AI and get findings, recommendations and an optimized prompt." },
      { name: "list_templates", description: "Promptea's ready-made prompts, six per pack (study, code, marketing, image, text, data)." },
      { name: "get_template", description: "One template's full prompt, ready to fill in." },
      { name: "audit_site", description: "Scan a public web page for how ready it is for AI agents: score, checks and fixes." },
      { name: "get_audit", description: "An audit's score, level, score per category and open fixes." },
      { name: "list_fixes", description: "The open fixes of an audit, in the order to work on them." },
      { name: "get_fix", description: "Everything needed to implement one fix, with code and an acceptance command." },
      { name: "mark_fix_done", description: "Record that a fix is implemented, or reopen it." },
      { name: "recheck", description: "Scan the audited page again and see which checks changed." },
    ],
    category: "ai",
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
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem",
    // The repository is moving from MIT to Apache-2.0; older contributions stay MIT (its LICENSE file).
    license: "Apache-2.0 / MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/dir"] },
    tools: [
      { name: "read_text_file", description: "Read complete contents of a file as text." },
      { name: "read_media_file", description: "Read a file and return it as a base64-encoded content block with its MIME type." },
      { name: "read_multiple_files", description: "Read multiple files simultaneously." },
      { name: "write_file", description: "Create a new file or overwrite an existing one." },
      { name: "edit_file", description: "Make selective edits using advanced pattern matching and formatting." },
      { name: "create_directory", description: "Create a new directory or ensure it exists." },
      { name: "list_directory", description: "List the entries directly inside a directory." },
      { name: "move_file", description: "Move or rename files and directories." },
      { name: "search_files", description: "Recursively find files and directories by name." },
      { name: "directory_tree", description: "Get a recursive JSON tree of a directory's contents." },
      { name: "get_file_info", description: "Get detailed file or directory metadata." },
      { name: "list_allowed_directories", description: "List all directories the server is allowed to access." },
    ],
    toolCount: 15,
    category: "files",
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
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/fetch",
    license: "MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "uvx", args: ["mcp-server-fetch"] },
    tools: [{ name: "fetch", description: "Fetches a URL from the internet and extracts its contents as markdown." }],
    category: "web",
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
    repoUrl: "https://github.com/modelcontextprotocol/servers/tree/main/src/memory",
    license: "Apache-2.0 / MIT",
    transport: "stdio",
    install: { transport: "stdio", command: "npx", args: ["-y", "@modelcontextprotocol/server-memory"] },
    tools: [
      { name: "create_entities", description: "Create multiple new entities in the knowledge graph." },
      { name: "create_relations", description: "Create multiple new relations between entities." },
      { name: "add_observations", description: "Add new observations to existing entities." },
      { name: "delete_entities", description: "Remove whole entities, with all their observations." },
      { name: "delete_observations", description: "Remove specific observations from entities." },
      { name: "delete_relations", description: "Remove specific relations from the graph." },
      { name: "read_graph", description: "Read the entire knowledge graph." },
      { name: "search_nodes", description: "Search for nodes based on a query." },
      { name: "open_nodes", description: "Retrieve specific nodes by name." },
    ],
    category: "memory",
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
    install: { transport: "stdio", command: "npx", args: ["@playwright/mcp@latest"] },
    tools: [
      { name: "browser_navigate", description: "Navigate to a URL." },
      { name: "browser_snapshot", description: "Capture an accessibility snapshot of the current page." },
      { name: "browser_click", description: "Perform a click on a web page." },
      { name: "browser_type", description: "Type text into an editable element." },
      { name: "browser_fill_form", description: "Fill multiple form fields." },
      { name: "browser_take_screenshot", description: "Take a screenshot of the current page." },
      { name: "browser_wait_for", description: "Wait for text to appear or disappear, or for a time to pass." },
      { name: "browser_tabs", description: "List, create, close or select a browser tab." },
    ],
    // Tools on by default; more (vision, PDF, testing…) are opt-in with --caps.
    toolCount: 25,
    category: "browser",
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
      args: ["run", "-i", "--rm", "-e", "GITHUB_PERSONAL_ACCESS_TOKEN", "ghcr.io/github/github-mcp-server"],
      env: ["GITHUB_PERSONAL_ACCESS_TOKEN"],
    },
    tools: [
      { name: "get_me", description: "Get my user profile." },
      { name: "search_repositories", description: "Search repositories." },
      { name: "get_file_contents", description: "Get file or directory contents." },
      { name: "list_issues", description: "List issues." },
      { name: "issue_read", description: "Get issue details." },
      { name: "issue_write", description: "Create or update an issue." },
      { name: "add_issue_comment", description: "Add a comment to an issue or pull request." },
      { name: "list_pull_requests", description: "List pull requests." },
      { name: "pull_request_read", description: "Get details for a single pull request." },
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
      { name: "resolve-library-id", description: "Resolves a general library name into a Context7-compatible library ID." },
      { name: "query-docs", description: "Retrieves documentation for a library using a Context7-compatible library ID." },
    ],
    category: "docs",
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
    install: { transport: "stdio", command: "npx", args: ["-y", "chrome-devtools-mcp@latest"] },
    tools: [
      { name: "navigate_page", description: "Go to a URL, or back, forward, or reload." },
      { name: "take_snapshot", description: "Take a text snapshot of the page based on the accessibility tree." },
      { name: "take_screenshot", description: "Take a screenshot of the page or an element." },
      { name: "click", description: "Click on the provided element." },
      { name: "fill", description: "Type text into an input or text area, or select an option." },
      { name: "evaluate_script", description: "Evaluate JavaScript inside the page and return the result as JSON." },
      { name: "list_console_messages", description: "List the page's console messages since the last navigation." },
      { name: "list_network_requests", description: "List the page's most recent requests since the last navigation." },
      { name: "performance_start_trace", description: "Start a performance trace to find Core Web Vitals and load issues." },
      { name: "lighthouse_audit", description: "Get Lighthouse scores and failing audits (accessibility, SEO, best practices)." },
    ],
    toolCount: 68,
    category: "browser",
  }),
];

export const SEED_SLUGS: ReadonlySet<string> = new Set(SEED_MCPS.map((s) => s.slug));
