// components/mcps/copy.ts — v2.1.0. The MCP directory's interface strings, in
// the four interface languages (like components/prompts/copy.ts: the pages own
// their copy instead of a dictionary namespace). Spanish uses Argentine voseo.

import type { Lang } from "@/lib/domain";
import type { McpCategory, McpTransport } from "@/lib/mcps/types";

type T = Record<Lang, string>;

export const MCP_CATEGORY_LABELS: Record<McpCategory, T> = {
  "dev-tools": { es: "Desarrollo", en: "Dev tools", pt: "Desenvolvimento", zh: "开发工具" },
  browser: { es: "Navegador", en: "Browser", pt: "Navegador", zh: "浏览器" },
  files: { es: "Archivos", en: "Files", pt: "Arquivos", zh: "文件" },
  data: { es: "Datos y bases", en: "Data & databases", pt: "Dados e bancos", zh: "数据与数据库" },
  web: { es: "Web y búsqueda", en: "Web & search", pt: "Web e busca", zh: "网页与搜索" },
  docs: { es: "Documentación", en: "Documentation", pt: "Documentação", zh: "文档" },
  memory: { es: "Memoria", en: "Memory", pt: "Memória", zh: "记忆" },
  productivity: { es: "Productividad", en: "Productivity", pt: "Produtividade", zh: "效率工具" },
  ai: { es: "IA y prompts", en: "AI & prompts", pt: "IA e prompts", zh: "AI与提示词" },
  other: { es: "Otros", en: "Other", pt: "Outros", zh: "其他" },
};

export const MCP_TRANSPORT_LABELS: Record<McpTransport, T> = {
  stdio: { es: "Local (stdio)", en: "Local (stdio)", pt: "Local (stdio)", zh: "本地（stdio）" },
  http: { es: "Remoto (HTTP)", en: "Remote (HTTP)", pt: "Remoto (HTTP)", zh: "远程（HTTP）" },
};

export const MC = {
  // Listing
  title: { es: "Directorio de MCPs", en: "MCP directory", pt: "Diretório de MCPs", zh: "MCP目录" },
  navLabel: { es: "MCPs", en: "MCPs", pt: "MCPs", zh: "MCP" },
  lede: {
    es: "Servidores MCP para darle herramientas a Claude, Cursor, Codex y otros clientes: qué hacen, qué herramientas exponen y la configuración lista para copiar en tu cliente.",
    en: "MCP servers that give Claude, Cursor, Codex and other clients new tools: what each one does, the tools it exposes and a config ready to copy into your client.",
    pt: "Servidores MCP que dão novas ferramentas ao Claude, Cursor, Codex e outros clientes: o que cada um faz, as ferramentas que expõe e a configuração pronta para copiar no seu cliente.",
    zh: "为Claude、Cursor、Codex等客户端提供新工具的MCP服务器：每个服务器能做什么、暴露哪些工具，以及可直接复制到客户端的配置。",
  },
  serversCount: { es: "servidores", en: "servers", pt: "servidores", zh: "个服务器" },
  verifiedCount: { es: "verificados", en: "verified", pt: "verificados", zh: "个已验证" },
  submit: { es: "Sumar un MCP", en: "Submit an MCP", pt: "Enviar um MCP", zh: "提交MCP" },
  search: { es: "Buscar", en: "Search", pt: "Buscar", zh: "搜索" },
  searchPlaceholder: {
    es: "Nombre, herramienta o autor",
    en: "Name, tool or author",
    pt: "Nome, ferramenta ou autor",
    zh: "名称、工具或作者",
  },
  filters: { es: "Filtros", en: "Filters", pt: "Filtros", zh: "筛选" },
  category: { es: "Categoría", en: "Category", pt: "Categoria", zh: "类别" },
  transport: { es: "Transporte", en: "Transport", pt: "Transporte", zh: "传输方式" },
  client: { es: "Cliente", en: "Client", pt: "Cliente", zh: "客户端" },
  any: { es: "Todas", en: "All", pt: "Todas", zh: "全部" },
  anyClient: { es: "Todos", en: "All", pt: "Todos", zh: "全部" },
  clear: { es: "Limpiar filtros", en: "Clear filters", pt: "Limpar filtros", zh: "清除筛选" },
  results: { es: "resultados", en: "results", pt: "resultados", zh: "个结果" },
  result: { es: "resultado", en: "result", pt: "resultado", zh: "个结果" },
  emptyTitle: { es: "Ningún MCP coincide", en: "No MCP matches", pt: "Nenhum MCP corresponde", zh: "没有匹配的MCP" },
  emptyBody: {
    es: "Probá con otra palabra o sacá algún filtro. Si conocés uno que falta, sumalo.",
    en: "Try another word or remove a filter. If you know one that is missing, submit it.",
    pt: "Tente outra palavra ou remova um filtro. Se você conhece um que falta, envie.",
    zh: "换个关键词或去掉某个筛选条件。如果你知道缺少的服务器，欢迎提交。",
  },
  pagination: { es: "Páginas", en: "Pages", pt: "Páginas", zh: "分页" },
  prev: { es: "Anterior", en: "Previous", pt: "Anterior", zh: "上一页" },
  next: { es: "Siguiente", en: "Next", pt: "Próxima", zh: "下一页" },
  pageOf: { es: "Página {p} de {n}", en: "Page {p} of {n}", pt: "Página {p} de {n}", zh: "第{p}页，共{n}页" },
  tools: { es: "herramientas", en: "tools", pt: "ferramentas", zh: "个工具" },
  tool: { es: "herramienta", en: "tool", pt: "ferramenta", zh: "个工具" },
  verified: { es: "Verificado", en: "Verified", pt: "Verificado", zh: "已验证" },
  verifiedHint: {
    es: "Promptea revisó la licencia, el comando de instalación y las herramientas contra el repositorio.",
    en: "Promptea checked the license, the install command and the tools against the repository.",
    pt: "O Promptea conferiu a licença, o comando de instalação e as ferramentas no repositório.",
    zh: "Promptea已对照代码仓库核对了许可证、安装命令和工具。",
  },
  community: { es: "Comunidad", en: "Community", pt: "Comunidade", zh: "社区" },
  by: { es: "por", en: "by", pt: "por", zh: "作者" },
  viewServer: { es: "Ver servidor", en: "View server", pt: "Ver servidor", zh: "查看服务器" },
  whatIsTitle: { es: "Qué es un MCP", en: "What is an MCP", pt: "O que é um MCP", zh: "什么是MCP" },
  whatIsBody: {
    es: "El Model Context Protocol es un estándar abierto para conectar un asistente de IA con herramientas y datos. Un servidor MCP expone herramientas (leer un archivo, abrir una página, consultar una base) que el modelo puede usar cuando las necesita. Lo instalás una vez en tu cliente y queda disponible en todas tus conversaciones.",
    en: "The Model Context Protocol is an open standard for connecting an AI assistant to tools and data. An MCP server exposes tools (read a file, open a page, query a database) that the model can use when it needs them. You install it once in your client and it is there in every conversation.",
    pt: "O Model Context Protocol é um padrão aberto para conectar um assistente de IA a ferramentas e dados. Um servidor MCP expõe ferramentas (ler um arquivo, abrir uma página, consultar um banco) que o modelo pode usar quando precisar. Você instala uma vez no seu cliente e ele fica disponível em todas as conversas.",
    zh: "Model Context Protocol是把AI助手连接到工具和数据的开放标准。MCP服务器会暴露各种工具（读取文件、打开网页、查询数据库等），模型在需要时即可调用。只需在客户端安装一次，之后每次对话都能使用。",
  },
  safetyTitle: { es: "Antes de instalar", en: "Before you install", pt: "Antes de instalar", zh: "安装之前" },
  safetyBody: {
    es: "Un servidor MCP corre con tus permisos: puede leer y escribir lo que vos podés. Instalá solo los que entiendas, revisá su código y sus permisos, y dale a cada uno lo mínimo (carpetas puntuales, tokens con alcance limitado). Promptea no ejecuta ni aloja estos servidores.",
    en: "An MCP server runs with your permissions: it can read and write what you can. Install only the ones you understand, check their code and permissions, and give each the least it needs (specific folders, tokens with a narrow scope). Promptea does not run or host these servers.",
    pt: "Um servidor MCP roda com as suas permissões: pode ler e escrever o que você pode. Instale só os que você entende, revise o código e as permissões e dê a cada um o mínimo necessário (pastas específicas, tokens com escopo limitado). O Promptea não executa nem hospeda esses servidores.",
    zh: "MCP服务器以你的权限运行：你能读写的内容它也能读写。只安装你了解的服务器，检查它的代码和权限，并只给它最少的必要权限（指定文件夹、范围受限的令牌）。Promptea不运行也不托管这些服务器。",
  },

  // Detail
  install: { es: "Instalación", en: "Install", pt: "Instalação", zh: "安装" },
  installLede: {
    es: "Elegí tu cliente y copiá la configuración.",
    en: "Pick your client and copy the config.",
    pt: "Escolha seu cliente e copie a configuração.",
    zh: "选择你的客户端并复制配置。",
  },
  clientsTabs: { es: "Clientes", en: "Clients", pt: "Clientes", zh: "客户端" },
  runInTerminal: { es: "Corrélo en tu terminal.", en: "Run it in your terminal.", pt: "Rode no seu terminal.", zh: "在终端中运行。" },
  addToFile: { es: "Agregalo a", en: "Add it to", pt: "Adicione em", zh: "添加到" },
  desktopRemote: {
    es: "En Claude Desktop: Configuración → Conectores → Agregar conector personalizado, y pegá esta URL.",
    en: "In Claude Desktop: Settings → Connectors → Add custom connector, and paste this URL.",
    pt: "No Claude Desktop: Configurações → Conectores → Adicionar conector personalizado, e cole esta URL.",
    zh: "在Claude Desktop中：设置 → 连接器 → 添加自定义连接器，然后粘贴此URL。",
  },
  envNote: {
    es: "Reemplazá {vars} por tu valor. Nunca pegues claves en un chat ni en un repositorio.",
    en: "Replace {vars} with your own value. Never paste keys into a chat or a repository.",
    pt: "Substitua {vars} pelo seu valor. Nunca cole chaves em um chat ou repositório.",
    zh: "将{vars}替换为你自己的值。切勿把密钥粘贴到聊天或代码仓库中。",
  },
  windowsNote: {
    es: "En Windows, si el cliente no encuentra npx, usá \"command\": \"cmd\" con \"args\": [\"/c\", \"npx\", …].",
    en: "On Windows, if the client cannot find npx, use \"command\": \"cmd\" with \"args\": [\"/c\", \"npx\", …].",
    pt: "No Windows, se o cliente não encontrar o npx, use \"command\": \"cmd\" com \"args\": [\"/c\", \"npx\", …].",
    zh: "在Windows上，如果客户端找不到npx，请使用 \"command\": \"cmd\" 和 \"args\": [\"/c\", \"npx\", …]。",
  },
  copy: { es: "Copiar", en: "Copy", pt: "Copiar", zh: "复制" },
  copied: { es: "Copiado", en: "Copied", pt: "Copiado", zh: "已复制" },
  copyFailed: { es: "No se pudo copiar", en: "Couldn't copy", pt: "Não deu para copiar", zh: "复制失败" },
  toolsTitle: { es: "Herramientas", en: "Tools", pt: "Ferramentas", zh: "工具" },
  toolsMore: {
    es: "Muestra las {shown} principales de {total}. La lista completa está en el repositorio.",
    en: "Showing the main {shown} of {total}. The full list is in the repository.",
    pt: "Mostra as {shown} principais de {total}. A lista completa está no repositório.",
    zh: "显示{total}个中的{shown}个主要工具。完整列表见代码仓库。",
  },
  noTools: {
    es: "El autor no listó las herramientas. Mirá el README del repositorio.",
    en: "The author did not list the tools. See the repository's README.",
    pt: "O autor não listou as ferramentas. Veja o README do repositório.",
    zh: "作者未列出工具。请查看代码仓库的README。",
  },
  details: { es: "Detalles", en: "Details", pt: "Detalhes", zh: "详情" },
  author: { es: "Autor", en: "Author", pt: "Autor", zh: "作者" },
  license: { es: "Licencia", en: "License", pt: "Licença", zh: "许可证" },
  repository: { es: "Repositorio", en: "Repository", pt: "Repositório", zh: "代码仓库" },
  supportedClients: { es: "Clientes", en: "Clients", pt: "Clientes", zh: "客户端" },
  checkedOn: { es: "Revisado el", en: "Checked on", pt: "Revisado em", zh: "核对日期" },
  communityNote: {
    es: "Entrada enviada por la comunidad y aprobada a mano. Promptea no revisó su código: leelo antes de instalarlo.",
    en: "Submitted by the community and approved by hand. Promptea has not reviewed its code: read it before installing.",
    pt: "Enviado pela comunidade e aprovado manualmente. O Promptea não revisou o código: leia antes de instalar.",
    zh: "由社区提交并经人工批准。Promptea未审查其代码：安装前请先阅读。",
  },
  allMcps: { es: "Todos los MCPs", en: "All MCPs", pt: "Todos os MCPs", zh: "全部MCP" },
  notOnNpmYet: {
    es: "Todavía no está publicado en npm: mientras tanto, instalalo desde el repositorio (README).",
    en: "Not on npm yet: until it is, install it from the repository (README).",
    pt: "Ainda não está publicado no npm: enquanto isso, instale pelo repositório (README).",
    zh: "尚未发布到npm：在此之前，请按代码仓库中的README安装。",
  },

  // Submit
  submitTitle: { es: "Sumá un servidor MCP", en: "Submit an MCP server", pt: "Envie um servidor MCP", zh: "提交MCP服务器" },
  submitLede: {
    es: "Pegá la URL de un repositorio público de GitHub. Leemos su README y su package.json para completar el formulario; vos revisás y corregís. Cada envío lo aprueba una persona antes de publicarse.",
    en: "Paste the URL of a public GitHub repository. We read its README and package.json to fill in the form; you check and fix it. A person approves every submission before it is published.",
    pt: "Cole a URL de um repositório público do GitHub. Lemos o README e o package.json para preencher o formulário; você revisa e corrige. Uma pessoa aprova cada envio antes de publicar.",
    zh: "粘贴一个公开GitHub代码仓库的URL。我们会读取它的README和package.json来填写表单，由你检查并修正。每次提交都会在发布前经过人工审核。",
  },
  repoUrl: { es: "URL del repositorio", en: "Repository URL", pt: "URL do repositório", zh: "代码仓库URL" },
  repoUrlHint: {
    es: "github.com/dueño/repo, o una carpeta: github.com/dueño/repo/tree/main/carpeta",
    en: "github.com/owner/repo, or a folder: github.com/owner/repo/tree/main/folder",
    pt: "github.com/dono/repo, ou uma pasta: github.com/dono/repo/tree/main/pasta",
    zh: "github.com/所有者/仓库，或某个文件夹：github.com/所有者/仓库/tree/main/文件夹",
  },
  readRepo: { es: "Leer el repositorio", en: "Read the repository", pt: "Ler o repositório", zh: "读取代码仓库" },
  reading: { es: "Leyendo…", en: "Reading…", pt: "Lendo…", zh: "读取中…" },
  readOk: {
    es: "Listo: completamos lo que encontramos en {files}. Revisá cada campo.",
    en: "Done: we filled in what we found in {files}. Check every field.",
    pt: "Pronto: preenchemos o que encontramos em {files}. Revise cada campo.",
    zh: "完成：已根据{files}中的信息填写。请检查每个字段。",
  },
  readNothing: {
    es: "No pudimos leer el repositorio (¿es público? ¿la URL es correcta?). Podés completar el formulario a mano.",
    en: "We could not read the repository (is it public? is the URL right?). You can fill in the form by hand.",
    pt: "Não conseguimos ler o repositório (é público? a URL está certa?). Você pode preencher o formulário manualmente.",
    zh: "无法读取该代码仓库（是否公开？URL是否正确？）。你可以手动填写表单。",
  },
  readPrivacy: {
    es: "Tu navegador lee los archivos directo de GitHub. Promptea no descarga, instala ni ejecuta nada del repositorio.",
    en: "Your browser reads the files straight from GitHub. Promptea does not download, install or run anything from the repository.",
    pt: "Seu navegador lê os arquivos direto do GitHub. O Promptea não baixa, instala nem executa nada do repositório.",
    zh: "文件由你的浏览器直接从GitHub读取。Promptea不会下载、安装或运行该仓库中的任何内容。",
  },
  badUrl: {
    es: "Tiene que ser la URL de un repositorio de GitHub: https://github.com/dueño/repo",
    en: "It has to be a GitHub repository URL: https://github.com/owner/repo",
    pt: "Precisa ser a URL de um repositório do GitHub: https://github.com/dono/repo",
    zh: "必须是GitHub代码仓库的URL：https://github.com/所有者/仓库",
  },
  name: { es: "Nombre", en: "Name", pt: "Nome", zh: "名称" },
  description: { es: "Descripción", en: "Description", pt: "Descrição", zh: "描述" },
  descriptionHint: {
    es: "Qué hace y para quién, en una o dos frases.",
    en: "What it does and for whom, in one or two sentences.",
    pt: "O que faz e para quem, em uma ou duas frases.",
    zh: "用一两句话说明它做什么、适合谁。",
  },
  transportStdio: {
    es: "Local: el cliente inicia un proceso (npx, uvx, docker…)",
    en: "Local: the client starts a process (npx, uvx, docker…)",
    pt: "Local: o cliente inicia um processo (npx, uvx, docker…)",
    zh: "本地：由客户端启动一个进程（npx、uvx、docker…）",
  },
  transportHttp: {
    es: "Remoto: el cliente se conecta a una URL",
    en: "Remote: the client connects to a URL",
    pt: "Remoto: o cliente se conecta a uma URL",
    zh: "远程：客户端连接到一个URL",
  },
  command: { es: "Comando", en: "Command", pt: "Comando", zh: "命令" },
  args: { es: "Argumentos (uno por línea)", en: "Arguments (one per line)", pt: "Argumentos (um por linha)", zh: "参数（每行一个）" },
  envVars: { es: "Variables de entorno (solo nombres, separados por coma)", en: "Environment variables (names only, comma-separated)", pt: "Variáveis de ambiente (só os nomes, separados por vírgula)", zh: "环境变量（仅名称，用逗号分隔）" },
  envVarsHint: {
    es: "Nunca pongas un valor: el directorio muestra un marcador para que cada uno use el suyo.",
    en: "Never put a value: the directory shows a placeholder so everyone uses their own.",
    pt: "Nunca coloque um valor: o diretório mostra um marcador para cada um usar o seu.",
    zh: "切勿填写值：目录会显示占位符，让每个人使用自己的值。",
  },
  serverUrl: { es: "URL del servidor", en: "Server URL", pt: "URL do servidor", zh: "服务器URL" },
  authHeader: { es: "Encabezado de autenticación (opcional)", en: "Auth header (optional)", pt: "Cabeçalho de autenticação (opcional)", zh: "认证请求头（可选）" },
  toolsHint: {
    es: "Las herramientas que expone el servidor. Leímos las que lista el README; sumá o borrá las que haga falta.",
    en: "The tools the server exposes. We read the ones the README lists; add or remove as needed.",
    pt: "As ferramentas que o servidor expõe. Lemos as que o README lista; adicione ou remova o que for preciso.",
    zh: "服务器暴露的工具。我们已读取README中列出的工具；可按需添加或删除。",
  },
  toolName: { es: "Nombre de la herramienta", en: "Tool name", pt: "Nome da ferramenta", zh: "工具名称" },
  toolDescription: { es: "Qué hace", en: "What it does", pt: "O que faz", zh: "用途" },
  addTool: { es: "Agregar herramienta", en: "Add tool", pt: "Adicionar ferramenta", zh: "添加工具" },
  removeTool: { es: "Quitar", en: "Remove", pt: "Remover", zh: "删除" },
  send: { es: "Enviar para revisión", en: "Send for review", pt: "Enviar para revisão", zh: "提交审核" },
  sending: { es: "Enviando…", en: "Sending…", pt: "Enviando…", zh: "提交中…" },
  sentTitle: { es: "¡Gracias! Lo recibimos", en: "Thanks! We got it", pt: "Obrigado! Recebemos", zh: "谢谢！已收到" },
  sentBody: {
    es: "Queda pendiente de revisión. Si lo aprobamos, aparece en el directorio; no hace falta que hagas nada más.",
    en: "It is now pending review. If we approve it, it shows up in the directory; there is nothing else you need to do.",
    pt: "Agora está pendente de revisão. Se aprovarmos, ele aparece no diretório; você não precisa fazer mais nada.",
    zh: "它现在处于待审核状态。如果获得批准，它会出现在目录中；你无需再做任何操作。",
  },
  sendAnother: { es: "Enviar otro", en: "Submit another", pt: "Enviar outro", zh: "再提交一个" },
  errValidation: {
    es: "Revisá los campos marcados.",
    en: "Check the highlighted fields.",
    pt: "Revise os campos marcados.",
    zh: "请检查标出的字段。",
  },
  errDuplicate: {
    es: "Ese repositorio ya fue enviado o ya está en el directorio.",
    en: "That repository was already submitted or is already listed.",
    pt: "Esse repositório já foi enviado ou já está no diretório.",
    zh: "该代码仓库已经提交过，或已在目录中。",
  },
  errRate: {
    es: "Llegaste al límite de envíos por ahora. Probá más tarde.",
    en: "You reached the submission limit for now. Try again later.",
    pt: "Você atingiu o limite de envios por enquanto. Tente mais tarde.",
    zh: "你目前已达到提交上限，请稍后再试。",
  },
  errDaily: {
    es: "Hoy ya recibimos muchos envíos. Probá mañana.",
    en: "We have received many submissions today. Try again tomorrow.",
    pt: "Hoje já recebemos muitos envios. Tente amanhã.",
    zh: "今天收到的提交已经很多了，请明天再试。",
  },
  errGeneric: {
    es: "No pudimos enviarlo. Probá de nuevo en un rato.",
    en: "We could not send it. Try again in a while.",
    pt: "Não conseguimos enviar. Tente de novo daqui a pouco.",
    zh: "提交失败，请稍后再试。",
  },
  required: { es: "obligatorio", en: "required", pt: "obrigatório", zh: "必填" },
  reviewNoteTitle: { es: "Cómo revisamos", en: "How we review", pt: "Como revisamos", zh: "我们如何审核" },
  reviewNote: {
    es: "Una persona abre el repositorio, compara la descripción, el comando de instalación y las herramientas con su README, y aprueba o rechaza. Nada se publica sin esa revisión, y Promptea nunca ejecuta el código enviado.",
    en: "A person opens the repository, compares the description, the install command and the tools with its README, and approves or rejects it. Nothing is published without that review, and Promptea never runs the submitted code.",
    pt: "Uma pessoa abre o repositório, compara a descrição, o comando de instalação e as ferramentas com o README e aprova ou rejeita. Nada é publicado sem essa revisão, e o Promptea nunca executa o código enviado.",
    zh: "会有专人打开代码仓库，将描述、安装命令和工具与其README进行比对，然后批准或拒绝。未经审核的内容不会发布，Promptea也从不运行提交的代码。",
  },
} satisfies Record<string, T>;

/** "{p}"-style placeholders. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
