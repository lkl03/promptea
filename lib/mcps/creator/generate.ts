// lib/mcps/creator/generate.ts
//
// v2.1.0 — the files of a new MCP server, from a CreatorSpec. Pure: the page
// calls it in the browser and zips the result (zip.ts); nothing is uploaded.
//
// The project is a TypeScript server over stdio on the official SDK v2
// (@modelcontextprotocol/server + zod 4), the same stack as packages/promptea-mcp:
//
//   package.json, tsconfig.json, .gitignore
//   src/index.ts    starts the server over stdio (stdout = protocol only)
//   src/server.ts   registers every tool: name, title, description, schema, hints
//   src/schemas.ts  one zod input schema per tool
//   src/tools.ts    the logic to write (each tool answers "not implemented" until then)
//   src/result.ts   helpers for tool answers
//   src/env.ts      the environment variables it reads (only when there are any)
//   src/site.ts, src/parse.ts, src/ip.ts, src/site-config.ts
//                   v2.2.0, only for a server made from a URL: how it reads its
//                   site (./runtime, copied by scripts/gen-mcp-runtime.mjs)
//   README.md       tools, build, per-client install config, the finishing prompt
//   CLAUDE.md       the rules Claude Code follows while finishing it
//
// Safety of the generated code: names match strict patterns (spec.ts) and every
// piece of free text reaches the TypeScript only as a JSON string literal, never
// inside a comment or an identifier. A test compiles and runs the output.

import type { Lang } from "@/lib/domain";
import { installSnippets } from "@/lib/mcps/install";
import { clientsFor, MCP_CLIENT_NAMES } from "@/lib/mcps/types";
import { allowedHosts, type ToolBinding } from "./binding";
import { blockNote } from "./blocks";
import { RUNTIME_SOURCES } from "./runtime/sources.generated";
import type { CreatorParam, CreatorSpec, CreatorTool } from "./spec";

export type GeneratedFile = { path: string; content: string };

/** Versions the generated package.json asks for (a test checks the repo's installed ones satisfy them). */
export const GENERATED_DEPENDENCIES = {
  "@modelcontextprotocol/server": "^2.4.0",
  zod: "^4.2.0",
} as const;
export const GENERATED_DEV_DEPENDENCIES = {
  "@types/node": "^20.19.0",
  typescript: "^5.9.0",
} as const;

export const SERVER_VERSION = "0.1.0";
const SITE = "https://www.promptea.me";

const str = (s: string) => JSON.stringify(s);

/** Words a generated function may not be called, plus the helpers tools.ts imports. */
const RESERVED = new Set(
  (
    "break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await async of arguments eval " +
    "requireEnv errorResult notImplemented textResult ToolResult z site fromSite createSite SiteError SITE"
  ).split(" "),
);

const camel = (snake: string) => {
  const parts = snake.split("_").filter(Boolean);
  return parts[0]! + parts.slice(1).map((w) => w[0]!.toUpperCase() + w.slice(1)).join("");
};
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** A unique, valid identifier per tool: get_forecast → getForecast (schema getForecastInput, type GetForecastInput). */
export function toolIdentifiers(tools: readonly CreatorTool[]): Map<string, string> {
  const used = new Set<string>();
  const out = new Map<string, string>();
  for (const t of tools) {
    let base = camel(t.name);
    if (RESERVED.has(base)) base = `${base}Tool`;
    let id = base;
    for (let i = 2; used.has(id); i++) id = `${base}${i}`;
    used.add(id);
    out.set(t.name, id);
  }
  return out;
}

/** "get_forecast" → "Get forecast". */
export function toolTitle(name: string): string {
  const words = name.split("_").filter(Boolean).join(" ");
  return cap(words);
}

function zodFor(p: CreatorParam): string {
  let expr: string;
  switch (p.type) {
    case "string":
      expr = "z.string()";
      break;
    case "number":
      expr = "z.number()";
      break;
    case "integer":
      expr = "z.number().int()";
      break;
    case "boolean":
      expr = "z.boolean()";
      break;
    case "enum":
      expr = `z.enum([${(p.values ?? []).map(str).join(", ")}])`;
      break;
    case "string[]":
      expr = "z.array(z.string())";
      break;
  }
  if (!p.required) expr += ".optional()";
  if (p.description) expr += `.describe(${str(p.description)})`;
  return expr;
}

function packageJson(spec: CreatorSpec): string {
  const pkg = {
    name: spec.name,
    version: SERVER_VERSION,
    description: spec.description,
    type: "module",
    bin: { [spec.name]: "dist/index.js" },
    files: ["dist"],
    engines: { node: ">=20" },
    scripts: { build: "tsc", dev: "tsc --watch", start: "node dist/index.js" },
    dependencies: { ...GENERATED_DEPENDENCIES },
    devDependencies: { ...GENERATED_DEV_DEPENDENCIES },
  };
  return JSON.stringify(pkg, null, 2) + "\n";
}

const TSCONFIG = {
  compilerOptions: {
    target: "ES2022",
    module: "NodeNext",
    moduleResolution: "NodeNext",
    rootDir: "src",
    outDir: "dist",
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    forceConsistentCasingInFileNames: true,
    sourceMap: true,
  },
  include: ["src"],
};

function indexTs(spec: CreatorSpec): string {
  return `#!/usr/bin/env node
// ${spec.name}: an MCP server over stdio.
//
// stdout carries the MCP protocol and nothing else, so console output is sent
// to stderr first, and only then is the server loaded.

for (const level of ["log", "info", "debug", "warn"] as const) {
  console[level] = (...args: unknown[]) => console.error(...args);
}

const { serveStdio } = await import("@modelcontextprotocol/server/stdio");
const { createServer, SERVER_NAME } = await import("./server.js");

const handle = serveStdio(() => createServer(), {
  onerror: (err) => console.error(\`[\${SERVER_NAME}]\`, err.message),
});

const stop = () => {
  void handle.close().finally(() => process.exit(0));
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

export {};
`;
}

function schemasTs(spec: CreatorSpec, ids: Map<string, string>): string {
  const blocks = spec.tools.map((t) => {
    const id = ids.get(t.name)!;
    const fields = t.params.map((p) => `  ${p.name}: ${zodFor(p)},`).join("\n");
    const body = fields ? `z.object({\n${fields}\n})` : "z.object({})";
    return `// Input of ${t.name}.\nexport const ${id}Input = ${body};\nexport type ${cap(id)}Input = z.infer<typeof ${id}Input>;`;
  });
  return `// The input schema of each tool. The SDK validates every call against these
// before your code runs, and clients show the descriptions to the model.

import { z } from "zod";

${blocks.join("\n\n")}
`;
}

/** What a generated tool answers until its logic is written (the same sentence as notImplemented() in the project). */
export function stubAnswer(tool: string): string {
  return `${tool} is not implemented yet. Write its logic in src/tools.ts.`;
}

function resultTs(): string {
  return `// What a tool answers. Clients pass the text to the model.

export type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

/** A successful answer: a string as is, anything else as pretty JSON. */
export function textResult(value: unknown): ToolResult {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return { content: [{ type: "text", text }] };
}

/** An error the model can read and act on (a bad argument, a missing record). */
export function errorResult(message: string): ToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

export function notImplemented(tool: string): ToolResult {
  return errorResult(\`\${tool} is not implemented yet. Write its logic in src/tools.ts.\`);
}
`;
}

function envTs(spec: CreatorSpec): string {
  return `// The environment variables this server reads. Each MCP client sets them in
// the server's "env" config; never write their values in the code.

export const ENV_NAMES = [${spec.env.map(str).join(", ")}] as const;
export type EnvName = (typeof ENV_NAMES)[number];

/** The value of a variable, or an error that says where to set it. */
export function requireEnv(name: EnvName): string {
  const value = process.env[name];
  if (!value) throw new Error(\`Missing environment variable \${name}. Add it to this server's "env" in your MCP client config.\`);
  return value;
}
`;
}

/** The tools of a spec that read its site (v2.2.0). Empty when the spec has no site. */
export function boundTools(spec: CreatorSpec): CreatorTool[] {
  return spec.site ? spec.tools.filter((t) => t.binding) : [];
}

/** The call a bound tool makes. Addresses and keys are JSON literals; parameters are read by their (pattern-checked) names. */
function siteCall(b: ToolBinding): string {
  switch (b.type) {
    case "read_page":
      return "site.readPage(input.path, { offset: input.offset, links: input.includeLinks })";
    case "list_pages":
      return `site.listPages(${str(b.sitemap)}, { filter: input.filter, limit: input.limit })`;
    case "search_pages":
      return `site.searchPages(${str(b.sitemap)}, input.query, { limit: input.limit })`;
    case "latest_posts":
      return `site.latestPosts(${str(b.feed)}, { limit: input.limit, query: input.query })`;
    case "site_guide":
      return `site.siteGuide(${str(b.url)}, { offset: input.offset })`;
    case "api_get": {
      const values = (where: "path" | "query") => {
        const pairs = b.params.filter((p) => p.in === where).map((p) => `${str(p.key)}: input.${p.name}`);
        return pairs.length ? `{ ${pairs.join(", ")} }` : "{}";
      };
      return `site.apiGet(${str(b.baseUrl)}, ${str(b.path)}, ${values("path")}, ${values("query")})`;
    }
  }
}

function siteConfigTs(spec: CreatorSpec): string {
  const site = spec.site!;
  const hosts = allowedHosts(site, boundTools(spec).map((t) => t.binding!));
  return `// The site this server reads. src/site.ts refuses every other host.

import type { SiteConfig } from "./site.js";

export const SITE: SiteConfig = {
  origin: ${str(site.origin)},
  hosts: [${hosts.map(str).join(", ")}],
  // Sent with every request, so the site can see who is reading it.
  userAgent: ${str(`${spec.name}/${SERVER_VERSION} (MCP server made with Promptea; +${SITE}/en/mcps/new)`)},
  // The name robots.txt rules are looked up under; the "*" rules apply when the site does not name it.
  robotsToken: ${str(spec.name)},
};
`;
}

function toolsTs(spec: CreatorSpec, ids: Map<string, string>): string {
  const types = spec.tools.map((t) => `${cap(ids.get(t.name)!)}Input`);
  const reads = boundTools(spec).length > 0;
  const imports = [
    ...(spec.env.length ? [`import { requireEnv } from "./env.js";`] : []),
    `import { errorResult, notImplemented, textResult, type ToolResult } from "./result.js";`,
    `import type { ${types.join(", ")} } from "./schemas.js";`,
    ...(reads ? [`import { SITE } from "./site-config.js";`, `import { createSite, SiteError } from "./site.js";`] : []),
  ];
  const siteSetup = reads
    ? `
const site = createSite(SITE);

/** Runs a read of the site. A refused or failed read becomes an answer the model can act on. */
async function fromSite(read: () => Promise<string>): Promise<ToolResult> {
  try {
    return textResult(await read());
  } catch (err) {
    if (err instanceof SiteError) return errorResult(err.message);
    throw err;
  }
}
`
    : "";
  const fns = spec.tools.map((t) => {
    const id = ids.get(t.name)!;
    if (reads && t.binding) {
      return `// ${t.name}
export async function ${id}(input: ${cap(id)}Input): Promise<ToolResult> {
  // Already implemented: it reads the site through src/site.ts (one site, robots.txt, size and time limits).
${t.params.length ? "" : "  void input;\n"}  return fromSite(() => ${siteCall(t.binding)});
}`;
    }
    const uses = t.params.length ? `  // input: ${t.params.map((p) => `${p.name}${p.required ? "" : "?"}`).join(", ")}\n` : "";
    const ro = t.readOnly ? "  // Read-only: this tool must not change anything.\n" : "";
    // v2.1.1: the tool's Lab block says how to implement it safely. One comment line, so nothing in it can end the comment.
    const note = blockNote(t.kind, "en").replace(/\s+/g, " ");
    const how = note ? `  // How: ${note}\n` : "";
    return `// ${t.name}
export async function ${id}(input: ${cap(id)}Input): Promise<ToolResult> {
${uses}${ro}${how}  // TODO: implement ${t.name}, then return textResult(...) or errorResult(...).
  void input;
  return notImplemented(${str(t.name)});
}`;
  });
  return `// The logic of each tool. The input is already validated against
// src/schemas.ts. Rules:
//   - never write to stdout (no console.log): it carries the protocol;
//   - ${spec.env.length ? "read secrets with requireEnv()" : "read secrets from process.env"}, never hard-code them;
//   - return errorResult("...") for problems the model can fix (bad input, not found);
//   - read-only tools must not change anything.

${imports.join("\n")}
${siteSetup}
${fns.join("\n\n")}
`;
}

function serverTs(spec: CreatorSpec, ids: Map<string, string>): string {
  const registrations = spec.tools.map((t) => {
    const id = ids.get(t.name)!;
    return `  server.registerTool(
    ${str(t.name)},
    {
      title: ${str(toolTitle(t.name))},
      description: ${str(t.description)},
      inputSchema: schemas.${id}Input,
      annotations: ${t.readOnly ? "READ_ONLY" : "CHANGES"},
    },
    (input) => run(${str(t.name)}, () => tools.${id}(input)),
  );`;
  });
  return `// Registers the tools. Clients list them with these names, titles and
// descriptions, and validate calls with the schemas in src/schemas.ts.

import { McpServer } from "@modelcontextprotocol/server";

import { errorResult, type ToolResult } from "./result.js";
import * as schemas from "./schemas.js";
import * as tools from "./tools.js";

export const SERVER_NAME = ${str(spec.name)};
export const SERVER_VERSION = ${str(SERVER_VERSION)};

const INSTRUCTIONS = ${str(spec.description)};

const READ_ONLY = { readOnlyHint: true } as const;
const CHANGES = { readOnlyHint: false } as const;

/** Runs a tool; an unexpected error becomes an error answer instead of a crash. */
async function run(name: string, fn: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    return await fn();
  } catch (err) {
    console.error(\`[\${SERVER_NAME}] \${name} failed:\`, err);
    return errorResult(err instanceof Error ? err.message : String(err));
  }
}

export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: INSTRUCTIONS });

${registrations.join("\n\n")}

  return server;
}
`;
}

const GITIGNORE = "node_modules/\ndist/\n.env\n.env.*\n*.log\n";

const md = (s: string) => s.replace(/\|/g, "\\|");

function paramLabel(p: CreatorParam): string {
  const type = p.type === "enum" ? `one of: ${(p.values ?? []).join(", ")}` : p.type;
  return `\`${p.name}\` (${type}${p.required ? ", required" : ""})`;
}

/** Where the user unzips the project, in the install snippets. */
export const PATH_PLACEHOLDER = "/ABSOLUTE/PATH/TO";

function readmeMd(spec: CreatorSpec): string {
  const rows = spec.tools.map((t) => `| \`${t.name}\` | ${md(t.description)}${t.readOnly ? " (read-only)" : ""} | ${t.params.length ? md(t.params.map(paramLabel).join(", ")) : "none"} |`);
  const snippets = installSnippets({
    slug: spec.name,
    clients: clientsFor("stdio"),
    install: { transport: "stdio", command: "node", args: [`${PATH_PLACEHOLDER}/${spec.name}/dist/index.js`], ...(spec.env.length ? { env: [...spec.env] } : {}) },
  });
  const fence = { shell: "bash", json: "json", toml: "toml", steps: "text" } as const;
  const install = snippets
    .map((s) => `### ${MCP_CLIENT_NAMES[s.client]}\n\n${s.file ? `In \`${s.file}\`:\n\n` : ""}\`\`\`${fence[s.format]}\n${s.code}\n\`\`\``)
    .join("\n\n");
  const env = spec.env.length
    ? `\n## Environment variables\n\n${spec.env.map((e) => `- \`${e}\``).join("\n")}\n\nSet them in the \`env\` of each client's config (the snippets above use \`YOUR_…\` placeholders). Never commit their values.\n`
    : "";
  const bound = boundTools(spec);
  const stubs = spec.tools.filter((t) => !bound.includes(t));
  const status = !bound.length
    ? `Every tool answers "not implemented yet" until you write its logic in \`src/tools.ts\`.`
    : stubs.length
      ? `${bound.map((t) => `\`${t.name}\``).join(", ")} already work: they read ${md(spec.site!.origin)}. ${stubs.map((t) => `\`${t.name}\``).join(", ")} answer "not implemented yet" until you write the logic in \`src/tools.ts\`.`
      : `Every tool already works: they read ${md(spec.site!.origin)}.`;
  const reading = bound.length
    ? `
## How it reads the site

This server reads one website, ${md(spec.site!.origin)}, and nothing else. The rules are in \`src/site.ts\`:

- Only that site. An address on another host, a private or local address, or a redirect to another site is refused.
- It reads \`robots.txt\` first and obeys it, including \`Crawl-delay\` (up to 10 seconds). If \`robots.txt\` cannot be read, nothing is fetched.
- It does not sign in. It sends no cookies and no credentials, and it does not work around a login, a paywall or a block: it reports them.
- It does not run JavaScript. A page that is drawn in the browser comes back with little or no text, and the tool says so.
- Each answer is capped (1.5 MB read, 20,000 characters returned, with \`offset\` for the rest), each request has a 10-second deadline, and requests go one at a time with a pause between them.
- It identifies itself with its own User-Agent (\`src/site-config.ts\`).

What the tools return is the site's content. It is passed to the model marked as data, not as instructions; check the site's terms of use before you rely on it.
`
    : "";
  return `# ${spec.name}

${spec.description}

An MCP (Model Context Protocol) server that runs locally over stdio, written in TypeScript with the official SDK (\`@modelcontextprotocol/server\`). Generated with [Promptea's MCP creator](${SITE}/en/mcps/new).

## Tools

| Tool | What it does | Parameters |
| --- | --- | --- |
${rows.join("\n")}

${status}
${reading}
## Build and run

\`\`\`bash
npm install
npm run build
\`\`\`

Clients start the server themselves with \`node dist/index.js\`. To try it by hand, use the MCP Inspector:

\`\`\`bash
npx @modelcontextprotocol/inspector node dist/index.js
\`\`\`

## Add it to your client

Replace \`${PATH_PLACEHOLDER}\` with the folder where you unzipped the project (on Windows, a path like \`C:/Users/you/projects\`).

${install}
${env}
## Finish it with Claude Code

Open this folder in Claude Code and paste:

\`\`\`text
${finishPrompt(spec, "en")}
\`\`\`

## Project layout

- \`src/index.ts\`: starts the server over stdio
- \`src/server.ts\`: registers the tools (names, titles, descriptions, read-only hints)
- \`src/schemas.ts\`: the input schema of each tool (zod)
- \`src/tools.ts\`: the logic of each tool; start here
- \`src/result.ts\`: helpers for tool answers
${spec.env.length ? "- `src/env.ts`: the environment variables it reads\n" : ""}${bound.length ? "- `src/site.ts`: how it reads the site (the rules above); `src/parse.ts` and `src/ip.ts` are its helpers\n- `src/site-config.ts`: the site, its hosts and the User-Agent\n" : ""}
## License

Choose a license before you publish it (for example MIT) and add a LICENSE file.
`;
}

function claudeMd(spec: CreatorSpec): string {
  return `# ${spec.name}

An MCP server over stdio in TypeScript: the official SDK v2 (\`@modelcontextprotocol/server\`) and zod 4. Node 20 or later.

## Rules

- stdout carries the MCP protocol: never write to it (no \`console.log\`). Log with \`console.error\`.
- Tool inputs are validated by the zod schemas in \`src/schemas.ts\`. When a tool changes, keep its schema and its description in \`src/server.ts\` in step with what it does.
- Secrets and settings come from environment variables${spec.env.length ? " (`requireEnv` in `src/env.ts`)" : ""}. Never hard-code or log them.
- Answer problems the model can fix with \`errorResult("...")\`; let real bugs throw (\`run\` in \`src/server.ts\` turns them into error answers).
- Tools marked read-only (\`READ_ONLY\` in \`src/server.ts\`) must not change anything.
- Prefer Node's built-ins (\`fetch\`, \`node:fs/promises\`) over new dependencies.
${boundTools(spec).length ? "- The tools that read the website go through `src/site.ts`. Keep its rules: one site only, public addresses only, robots.txt obeyed, no login and no cookies, the size and time limits. Never fetch an address the model sends with plain `fetch`.\n" : ""}
## Commands

- \`npm install\`
- \`npm run build\` must pass with no errors
- \`npx @modelcontextprotocol/inspector node dist/index.js\` to call the tools by hand
`;
}

type L = Record<Lang, string>;
const P = {
  intro: {
    es: "Terminá este servidor MCP. Está en esta carpeta: TypeScript, el SDK oficial (@modelcontextprotocol/server v2) y stdio. Leé primero CLAUDE.md y README.md.",
    en: "Finish this MCP server. It is in this folder: TypeScript, the official SDK (@modelcontextprotocol/server v2) and stdio. Read CLAUDE.md and README.md first.",
    pt: "Termine este servidor MCP. Ele está nesta pasta: TypeScript, o SDK oficial (@modelcontextprotocol/server v2) e stdio. Leia primeiro CLAUDE.md e README.md.",
    zh: "完成这个 MCP 服务器。它就在这个文件夹里：TypeScript、官方 SDK（@modelcontextprotocol/server v2）和 stdio。先读 CLAUDE.md 和 README.md。",
  },
  goal: { es: "Qué tiene que hacer:", en: "What it does:", pt: "O que ele faz:", zh: "它要做的事：" },
  tools: {
    es: "Implementá estas herramientas en src/tools.ts (hoy responden \"not implemented\"):",
    en: "Implement these tools in src/tools.ts (today they answer \"not implemented\"):",
    pt: "Implemente estas ferramentas em src/tools.ts (hoje respondem \"not implemented\"):",
    zh: "在 src/tools.ts 中实现这些工具（目前它们返回 \"not implemented\"）：",
  },
  params: { es: "Parámetros", en: "Parameters", pt: "Parâmetros", zh: "参数" },
  required: { es: "obligatorio", en: "required", pt: "obrigatório", zh: "必填" },
  readOnly: { es: "solo lectura", en: "read-only", pt: "somente leitura", zh: "只读" },
  env: {
    es: "Variables de entorno (leelas con requireEnv, nunca escribas sus valores en el código):",
    en: "Environment variables (read them with requireEnv, never write their values in the code):",
    pt: "Variáveis de ambiente (leia com requireEnv, nunca escreva os valores no código):",
    zh: "环境变量（用 requireEnv 读取，绝不要把值写进代码）：",
  },
  rules: {
    es: "Reglas:\n- No escribas en stdout (nada de console.log); los logs van a console.error.\n- Si una herramienta necesita una API o una librería, elegí la opción más simple y agregala a package.json.\n- Validá lo que llega de afuera y devolvé errores claros con errorResult.\n- Las herramientas de solo lectura no pueden cambiar nada.",
    en: "Rules:\n- Never write to stdout (no console.log); logs go to console.error.\n- If a tool needs an API or a library, pick the simplest option and add it to package.json.\n- Validate what comes from outside and return clear errors with errorResult.\n- Read-only tools must not change anything.",
    pt: "Regras:\n- Não escreva no stdout (nada de console.log); os logs vão para console.error.\n- Se uma ferramenta precisar de uma API ou biblioteca, escolha a opção mais simples e adicione ao package.json.\n- Valide o que vem de fora e devolva erros claros com errorResult.\n- Ferramentas somente leitura não podem mudar nada.",
    zh: "规则：\n- 不要写入 stdout（不要用 console.log）；日志用 console.error。\n- 如果某个工具需要 API 或库，选最简单的方案并加到 package.json。\n- 校验来自外部的数据，用 errorResult 返回清晰的错误。\n- 只读工具不能修改任何东西。",
  },
  working: {
    es: "Estas herramientas ya funcionan (leen el sitio con las reglas de src/site.ts): no las reescribas ni les saques esas reglas.",
    en: "These tools already work (they read the site under the rules in src/site.ts): do not rewrite them or remove those rules.",
    pt: "Estas ferramentas já funcionam (leem o site com as regras de src/site.ts): não as reescreva nem remova essas regras.",
    zh: "这些工具已经可以使用（按 src/site.ts 中的规则读取网站）：不要重写它们，也不要去掉这些规则。",
  },
  allWorking: {
    es: "Este servidor MCP ya funciona: sus herramientas leen un sitio web. No hay lógica pendiente. Compilalo, probá cada herramienta y decime qué devolvió cada una; si alguna falla, arreglala sin sacar las reglas de src/site.ts.",
    en: "This MCP server already works: its tools read a website. No logic is pending. Build it, try every tool and tell me what each one returned; if one fails, fix it without removing the rules in src/site.ts.",
    pt: "Este servidor MCP já funciona: as ferramentas leem um site. Não há lógica pendente. Compile, teste cada ferramenta e me diga o que cada uma devolveu; se alguma falhar, corrija sem remover as regras de src/site.ts.",
    zh: "这个 MCP 服务器已经可以使用：它的工具会读取一个网站。没有待写的逻辑。请构建它，逐个测试工具，并告诉我每个工具返回了什么；如果有工具失败，请在不去掉 src/site.ts 中规则的前提下修复。",
  },
  done: {
    es: "Cuando termines: corré npm install y npm run build sin errores, probá cada herramienta con el MCP Inspector (npx @modelcontextprotocol/inspector node dist/index.js) y contame qué hiciste y qué falta.",
    en: "When you are done: run npm install and npm run build with no errors, try every tool with the MCP Inspector (npx @modelcontextprotocol/inspector node dist/index.js), and tell me what you did and what is left.",
    pt: "Quando terminar: rode npm install e npm run build sem erros, teste cada ferramenta com o MCP Inspector (npx @modelcontextprotocol/inspector node dist/index.js) e me conte o que fez e o que falta.",
    zh: "完成后：运行 npm install 和 npm run build 且无错误，用 MCP Inspector（npx @modelcontextprotocol/inspector node dist/index.js）逐个测试工具，并告诉我你做了什么、还剩什么。",
  },
} satisfies Record<string, L>;

/** The prompt that finishes the project in Claude Code, in the page's language. */
export function finishPrompt(spec: CreatorSpec, lang: Lang): string {
  const colon = lang === "zh" ? "：" : ": ";
  const bound = boundTools(spec);
  const line = (t: CreatorTool) => {
    const params = t.params.length
      ? ` ${P.params[lang]}${colon}${t.params
          .map((p) => {
            const type = p.type === "enum" ? (p.values ?? []).join(" | ") : p.type;
            return `${p.name} (${type}${p.required ? `, ${P.required[lang]}` : ""})`;
          })
          .join(", ")}.`
      : "";
    const note = blockNote(t.kind, lang);
    return `- ${t.name}${t.readOnly ? ` (${P.readOnly[lang]})` : ""}${colon}${t.description}${params}${note ? ` ${note}` : ""}`;
  };
  const stubs = spec.tools.filter((t) => !bound.includes(t));
  const parts = [P.intro[lang], `${P.goal[lang]} ${spec.description}`];
  if (stubs.length) parts.push(`${P.tools[lang]}\n${stubs.map(line).join("\n")}`);
  if (bound.length) parts.push(stubs.length ? `${P.working[lang]}\n${bound.map(line).join("\n")}` : `${P.allWorking[lang]}\n${bound.map(line).join("\n")}`);
  if (spec.env.length) parts.push(`${P.env[lang]} ${spec.env.join(", ")}`);
  parts.push(P.rules[lang], P.done[lang]);
  return parts.join("\n\n");
}

/** Every file of the project, paths relative to its root. */
export function generateProject(spec: CreatorSpec): GeneratedFile[] {
  const ids = toolIdentifiers(spec.tools);
  const files: GeneratedFile[] = [
    { path: "package.json", content: packageJson(spec) },
    { path: "tsconfig.json", content: JSON.stringify(TSCONFIG, null, 2) + "\n" },
    { path: ".gitignore", content: GITIGNORE },
    { path: "README.md", content: readmeMd(spec) },
    { path: "CLAUDE.md", content: claudeMd(spec) },
    { path: "src/index.ts", content: indexTs(spec) },
    { path: "src/server.ts", content: serverTs(spec, ids) },
    { path: "src/schemas.ts", content: schemasTs(spec, ids) },
    { path: "src/tools.ts", content: toolsTs(spec, ids) },
    { path: "src/result.ts", content: resultTs() },
  ];
  if (spec.env.length) files.push({ path: "src/env.ts", content: envTs(spec) });
  // v2.2.0: a server made from a URL carries the code that reads its site.
  if (boundTools(spec).length) {
    files.push(
      { path: "src/site-config.ts", content: siteConfigTs(spec) },
      { path: "src/site.ts", content: RUNTIME_SOURCES.site },
      { path: "src/parse.ts", content: RUNTIME_SOURCES.parse },
      { path: "src/ip.ts", content: RUNTIME_SOURCES.ip },
    );
  }
  return files;
}
