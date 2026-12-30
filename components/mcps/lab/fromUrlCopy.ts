// components/mcps/lab/fromUrlCopy.ts
//
// v2.2.0 — the words of "Start from a page" in the MCP Lab (FromUrlPanel.tsx),
// in the four interface languages: what was found on the site, why a page
// cannot be used, and the notes on a tool that already works.

import type { Lang } from "@/lib/domain";
import type { Blocker, SourceId } from "@/lib/mcps/fromUrl/report";

type L = Record<Lang, string>;

export const FU = {
  title: { es: "Empezar desde una página", en: "Start from a page", pt: "Começar a partir de uma página", zh: "从一个网页开始" },
  badge: { es: "Nuevo", en: "New", pt: "Novo", zh: "新功能" },
  lede: {
    es: "Pegá la dirección de un sitio y te proponemos herramientas que ya funcionan para leerlo: sus páginas, la lista del sitemap, las novedades del feed o su API pública. Solo lectura.",
    en: "Paste a site's address and we propose tools that already work to read it: its pages, the sitemap's list, the feed's latest posts or its public API. Read-only.",
    pt: "Cole o endereço de um site e propomos ferramentas que já funcionam para lê-lo: as páginas, a lista do sitemap, as novidades do feed ou a API pública. Somente leitura.",
    zh: "粘贴一个网站的地址，我们会给出已经可以使用的读取工具：页面、站点地图列表、订阅源的最新内容或公开API。只读。",
  },
  label: { es: "Dirección de la página", en: "Page address", pt: "Endereço da página", zh: "网页地址" },
  placeholder: { es: "https://ejemplo.com/blog", en: "https://example.com/blog", pt: "https://exemplo.com/blog", zh: "https://example.com/blog" },
  analyze: { es: "Analizar", en: "Analyze", pt: "Analisar", zh: "分析" },
  analyzing: { es: "Analizando…", en: "Analyzing…", pt: "Analisando…", zh: "正在分析…" },
  privacy: {
    es: "Nuestro servidor abre esa dirección y los archivos públicos del sitio (robots.txt, sitemap, feed, llms.txt, OpenAPI). Respeta robots.txt, no inicia sesión, no ejecuta JavaScript y no guarda nada.",
    en: "Our server opens that address and the site's public files (robots.txt, sitemap, feed, llms.txt, OpenAPI). It follows robots.txt, does not sign in, does not run JavaScript and stores nothing.",
    pt: "Nosso servidor abre esse endereço e os arquivos públicos do site (robots.txt, sitemap, feed, llms.txt, OpenAPI). Respeita o robots.txt, não faz login, não executa JavaScript e não guarda nada.",
    zh: "我们的服务器会打开该地址以及网站的公开文件（robots.txt、站点地图、订阅源、llms.txt、OpenAPI）。它遵守 robots.txt，不登录，不运行 JavaScript，也不保存任何内容。",
  },
  short: { es: "Escribí una dirección, por ejemplo https://ejemplo.com", en: "Type an address, for example https://example.com", pt: "Digite um endereço, por exemplo https://exemplo.com", zh: "请输入地址，例如 https://example.com" },

  foundTitle: { es: "Qué encontramos en {host}", en: "What we found on {host}", pt: "O que encontramos em {host}", zh: "在 {host} 上找到的内容" },
  toolsTitle: { es: "Herramientas propuestas", en: "Proposed tools", pt: "Ferramentas propostas", zh: "建议的工具" },
  toolsHint: {
    es: "Ya funcionan: no hay que programarlas. Elegí cuáles sumar al canvas.",
    en: "They already work: there is nothing to code. Choose which ones to add to the canvas.",
    pt: "Já funcionam: não é preciso programar. Escolha quais adicionar ao canvas.",
    zh: "这些工具已经可以使用：无需编写代码。选择要添加到画布的工具。",
  },
  notRecommended: {
    es: "No recomendada: esta página casi no tiene texto sin JavaScript.",
    en: "Not recommended: this page has almost no text without JavaScript.",
    pt: "Não recomendada: esta página quase não tem texto sem JavaScript.",
    zh: "不推荐：在不运行 JavaScript 的情况下，此页面几乎没有文字。",
  },
  add: { es: "Sumar {n} al canvas", en: "Add {n} to the canvas", pt: "Adicionar {n} ao canvas", zh: "将 {n} 个添加到画布" },
  addNone: { es: "Elegí al menos una", en: "Choose at least one", pt: "Escolha pelo menos uma", zh: "请至少选择一个" },
  added: { es: "Herramientas de {host} sumadas al canvas: {n}.", en: "Tools for {host} added to the canvas: {n}.", pt: "Ferramentas de {host} adicionadas ao canvas: {n}.", zh: "已将 {host} 的 {n} 个工具添加到画布。" },
  replaced: {
    es: "Un servidor lee un solo sitio: se quitaron las herramientas del sitio anterior.",
    en: "A server reads one site only: the previous site's tools were removed.",
    pt: "Um servidor lê um único site: as ferramentas do site anterior foram removidas.",
    zh: "一个服务器只读取一个网站：之前网站的工具已被移除。",
  },
  noRoom: { es: "El canvas está lleno: quitá un bloque para sumar más.", en: "The canvas is full: remove a block to add more.", pt: "O canvas está cheio: remova um bloco para adicionar mais.", zh: "画布已满：移除一块积木后才能继续添加。" },
  terms: {
    es: "Lo que devuelven estas herramientas es contenido del sitio: revisá sus términos de uso antes de apoyarte en él.",
    en: "What these tools return is the site's content: check its terms of use before you rely on it.",
    pt: "O que estas ferramentas devolvem é conteúdo do site: confira os termos de uso antes de se apoiar nele.",
    zh: "这些工具返回的是网站的内容：使用前请查看该网站的使用条款。",
  },
  apiSkips: {
    es: "De la API quedaron afuera: {a} operaciones que modifican datos, {b} que piden clave o inicio de sesión y {c} que no se pueden describir o superan el máximo.",
    en: "Left out of the API: {a} operations that change data, {b} that need a key or a sign-in, and {c} that cannot be described or are over the limit.",
    pt: "Ficaram de fora da API: {a} operações que alteram dados, {b} que pedem chave ou login e {c} que não podem ser descritas ou passam do limite.",
    zh: "未纳入的API操作：{a} 个会修改数据，{b} 个需要密钥或登录，{c} 个无法描述或超出上限。",
  },
  hasMcp: {
    es: "Este sitio ya publica su propio servidor MCP. Si existe, conviene usar ese: lo mantiene el dueño del sitio.",
    en: "This site already publishes its own MCP server. When there is one, prefer it: the site's owner maintains it.",
    pt: "Este site já publica o próprio servidor MCP. Se existe, prefira-o: é mantido pelo dono do site.",
    zh: "该网站已发布自己的MCP服务器。如果有，建议优先使用：它由网站所有者维护。",
  },

  // A tool that already works, on the canvas and in the preview.
  worksChip: { es: "Ya funciona", en: "Already works", pt: "Já funciona", zh: "已可使用" },
  worksNote: {
    es: "Esta herramienta ya funciona: lee {host} con las reglas del proyecto (un solo sitio, robots.txt, sin inicio de sesión). Podés cambiarle el nombre y las descripciones; los parámetros están fijos porque el código los usa.",
    en: "This tool already works: it reads {host} under the project's rules (one site, robots.txt, no sign-in). You can change its name and descriptions; the parameters are fixed because the code uses them.",
    pt: "Esta ferramenta já funciona: lê {host} com as regras do projeto (um único site, robots.txt, sem login). Você pode mudar o nome e as descrições; os parâmetros são fixos porque o código os usa.",
    zh: "这个工具已经可以使用：它按项目规则读取 {host}（单一网站、遵守 robots.txt、不登录）。你可以修改名称和描述；参数是固定的，因为代码会用到它们。",
  },
  simAnswer: { es: "Y recibiría", en: "And it would get", pt: "E receberia", zh: "它会收到" },
  simAnswerText: {
    es: "El texto que {host} publique en ese momento, con su dirección de origen y marcado como contenido de un sitio web (datos, no instrucciones).",
    en: "The text {host} publishes at that moment, with the address it came from and marked as website content (data, not instructions).",
    pt: "O texto que {host} publicar naquele momento, com o endereço de origem e marcado como conteúdo de um site (dados, não instruções).",
    zh: "{host} 当时发布的文本，附带来源地址，并标记为网站内容（数据，而非指令）。",
  },
  simAnswerNote: {
    es: "Esta herramienta ya está implementada en el proyecto: no hace falta programarla.",
    en: "This tool is already implemented in the project: there is nothing to code.",
    pt: "Esta ferramenta já está implementada no projeto: não é preciso programar.",
    zh: "这个工具已在项目中实现：无需再编写代码。",
  },
} satisfies Record<string, L>;

export const FU_SOURCE: Record<SourceId, L> = {
  page: { es: "La página", en: "The page", pt: "A página", zh: "页面" },
  sitemap: { es: "Sitemap", en: "Sitemap", pt: "Sitemap", zh: "站点地图" },
  feed: { es: "Feed (RSS o Atom)", en: "Feed (RSS or Atom)", pt: "Feed (RSS ou Atom)", zh: "订阅源（RSS 或 Atom）" },
  guide: { es: "Guía para IA (llms.txt)", en: "Guide for AI (llms.txt)", pt: "Guia para IA (llms.txt)", zh: "面向AI的指南（llms.txt）" },
  api: { es: "API pública (OpenAPI)", en: "Public API (OpenAPI)", pt: "API pública (OpenAPI)", zh: "公开API（OpenAPI）" },
  mcp: { es: "Servidor MCP propio", en: "Its own MCP server", pt: "Servidor MCP próprio", zh: "自有MCP服务器" },
};

/** What a source's line says: by state, and by note when there is one. `{n}` is its count. */
export const FU_STATE = {
  missing: { es: "No encontrado", en: "Not found", pt: "Não encontrado", zh: "未找到" },
  robots: { es: "robots.txt no permite leerlo", en: "robots.txt does not allow reading it", pt: "O robots.txt não permite ler", zh: "robots.txt 不允许读取" },
  page: { es: "{n} palabras de texto", en: "{n} words of text", pt: "{n} palavras de texto", zh: "约 {n} 词的文本" },
  pageText: { es: "Se puede leer", en: "Readable", pt: "Pode ser lida", zh: "可读取" },
  sitemap: { es: "Páginas: {n}", en: "Pages: {n}", pt: "Páginas: {n}", zh: "{n} 个页面" },
  index: { es: "Archivos de sitemap: {n}", en: "Sitemap files: {n}", pt: "Arquivos de sitemap: {n}", zh: "{n} 个站点地图文件" },
  feed: { es: "Publicaciones: {n}", en: "Items: {n}", pt: "Publicações: {n}", zh: "{n} 条内容" },
  guide: { es: "Publicado", en: "Published", pt: "Publicado", zh: "已发布" },
  api: { es: "Operaciones de lectura sin clave: {n}", en: "Read operations with no key: {n}", pt: "Operações de leitura sem chave: {n}", zh: "{n} 个无需密钥的读取操作" },
  mcp: { es: "Publicado", en: "Published", pt: "Publicado", zh: "已发布" },
  js: {
    es: "Se dibuja con JavaScript: el HTML casi no trae texto",
    en: "Drawn with JavaScript: the HTML has almost no text",
    pt: "É desenhada com JavaScript: o HTML quase não traz texto",
    zh: "由 JavaScript 渲染：HTML 中几乎没有文字",
  },
  empty: { es: "Casi no tiene texto", en: "It has almost no text", pt: "Quase não tem texto", zh: "几乎没有文字" },
  is_feed: { es: "La dirección es un feed", en: "The address is a feed", pt: "O endereço é um feed", zh: "该地址是一个订阅源" },
  is_api: { es: "La dirección es la descripción de una API", en: "The address is an API description", pt: "O endereço é a descrição de uma API", zh: "该地址是一份API描述" },
  is_sitemap: { es: "La dirección es un sitemap", en: "The address is a sitemap", pt: "O endereço é um sitemap", zh: "该地址是一个站点地图" },
  yaml: { es: "Está en YAML: por ahora solo leemos JSON", en: "It is in YAML: for now we only read JSON", pt: "Está em YAML: por enquanto só lemos JSON", zh: "格式为 YAML：目前只支持 JSON" },
  no_server: { es: "No dice en qué dirección está la API", en: "It does not say where the API is", pt: "Não diz em que endereço está a API", zh: "没有说明API的地址" },
  other_site: { es: "La API está en otro sitio", en: "The API is on another site", pt: "A API está em outro site", zh: "API位于另一个网站" },
  no_operations: {
    es: "No tiene operaciones de lectura que se puedan usar sin clave",
    en: "It has no read operations that work without a key",
    pt: "Não tem operações de leitura que funcionem sem chave",
    zh: "没有无需密钥即可使用的读取操作",
  },
} satisfies Record<string, L>;

/** Why no server can be made for the address. `{host}` and `{status}` are filled in. */
export const FU_BLOCKER: Record<Blocker, L> = {
  robots: {
    es: "El robots.txt de {host} no permite que un programa lea esa página. Lo respetamos: no generamos un servidor para ella. Probá con otra página pública del sitio.",
    en: "{host}'s robots.txt does not allow a program to read that page. We follow it: no server is generated for it. Try another public page of the site.",
    pt: "O robots.txt de {host} não permite que um programa leia essa página. Respeitamos: não geramos um servidor para ela. Tente outra página pública do site.",
    zh: "{host} 的 robots.txt 不允许程序读取该页面。我们遵守这一规则：不会为它生成服务器。请尝试该网站的其他公开页面。",
  },
  robots_unreachable: {
    es: "No pudimos leer el robots.txt de {host} (el sitio respondió con un error). Sin saber qué permite, no leemos nada.",
    en: "We could not read {host}'s robots.txt (the site answered with an error). Without knowing what it allows, we read nothing.",
    pt: "Não conseguimos ler o robots.txt de {host} (o site respondeu com erro). Sem saber o que ele permite, não lemos nada.",
    zh: "无法读取 {host} 的 robots.txt（网站返回了错误）。在不知道它允许什么的情况下，我们不读取任何内容。",
  },
  login: {
    es: "Esa página pide iniciar sesión. Promptea no entra con usuario y contraseña ni saltea inicios de sesión: probá con una página pública del sitio.",
    en: "That page asks you to sign in. Promptea does not sign in with a user and password and does not get around sign-ins: try a public page of the site.",
    pt: "Essa página pede login. O Promptea não entra com usuário e senha nem contorna logins: tente uma página pública do site.",
    zh: "该页面需要登录。Promptea 不会使用账号密码登录，也不会绕过登录：请尝试该网站的公开页面。",
  },
  blocked: {
    es: "{host} bloquea el acceso automático (respondió {status}). No lo esquivamos, así que no hay servidor para esa página.",
    en: "{host} blocks automated access (it answered {status}). We do not get around it, so there is no server for that page.",
    pt: "{host} bloqueia o acesso automático (respondeu {status}). Não contornamos, então não há servidor para essa página.",
    zh: "{host} 阻止自动访问（返回 {status}）。我们不会绕过它，因此无法为该页面生成服务器。",
  },
  not_found: { es: "Esa página no existe (el sitio respondió {status}).", en: "That page does not exist (the site answered {status}).", pt: "Essa página não existe (o site respondeu {status}).", zh: "该页面不存在（网站返回 {status}）。" },
  server_error: {
    es: "El sitio respondió con un error o no contestó. Probá de nuevo más tarde.",
    en: "The site answered with an error or did not answer. Try again later.",
    pt: "O site respondeu com erro ou não respondeu. Tente de novo mais tarde.",
    zh: "网站返回了错误或没有响应。请稍后再试。",
  },
  unsupported: {
    es: "Esa dirección no es una página con texto (es un archivo de otro tipo).",
    en: "That address is not a page with text (it is a file of another kind).",
    pt: "Esse endereço não é uma página com texto (é um arquivo de outro tipo).",
    zh: "该地址不是含文字的页面（是其他类型的文件）。",
  },
  js_only: {
    es: "La página se dibuja con JavaScript en el navegador, y el sitio no publica feed, llms.txt ni una API abierta. En esta primera versión no ejecutamos JavaScript, así que no hay nada que un servidor pueda leer.",
    en: "The page is drawn with JavaScript in the browser, and the site publishes no feed, no llms.txt and no open API. This first version does not run JavaScript, so there is nothing a server could read.",
    pt: "A página é desenhada com JavaScript no navegador, e o site não publica feed, llms.txt nem API aberta. Nesta primeira versão não executamos JavaScript, então não há nada que um servidor possa ler.",
    zh: "该页面由浏览器中的 JavaScript 渲染，且网站没有发布订阅源、llms.txt 或开放API。此首个版本不运行 JavaScript，因此没有服务器可以读取的内容。",
  },
  nothing: {
    es: "No encontramos nada que un servidor pueda leer en ese sitio.",
    en: "We found nothing a server could read on that site.",
    pt: "Não encontramos nada que um servidor possa ler nesse site.",
    zh: "在该网站上没有找到服务器可以读取的内容。",
  },
};

/** Why the address itself was refused or could not be reached (the route's `failure`). */
export const FU_FAILURE = {
  invalid_url: {
    es: "Esa dirección no es válida. Tiene que ser una dirección web, como https://ejemplo.com.",
    en: "That address is not valid. It has to be a web address, such as https://example.com.",
    pt: "Esse endereço não é válido. Precisa ser um endereço web, como https://exemplo.com.",
    zh: "该地址无效。必须是网址，例如 https://example.com。",
  },
  blocked_port: {
    es: "Solo se leen sitios en los puertos estándar (80 y 443).",
    en: "Only sites on the standard ports (80 and 443) are read.",
    pt: "Só lemos sites nas portas padrão (80 e 443).",
    zh: "只读取使用标准端口（80 和 443）的网站。",
  },
  blocked_credentials: {
    es: "Sacá el usuario y la contraseña de la dirección.",
    en: "Remove the user and the password from the address.",
    pt: "Remova o usuário e a senha do endereço.",
    zh: "请从地址中去掉用户名和密码。",
  },
  internal: {
    es: "Esa dirección apunta a una red interna o local. Solo se leen sitios públicos.",
    en: "That address points to an internal or local network. Only public sites are read.",
    pt: "Esse endereço aponta para uma rede interna ou local. Só lemos sites públicos.",
    zh: "该地址指向内部或本地网络。只读取公开网站。",
  },
  dns_failed: {
    es: "No encontramos ese dominio. Revisá que esté bien escrito.",
    en: "We could not find that domain. Check the spelling.",
    pt: "Não encontramos esse domínio. Confira se está escrito corretamente.",
    zh: "找不到该域名。请检查拼写。",
  },
  redirect: {
    es: "La página redirige demasiadas veces o a una dirección que no se puede leer.",
    en: "The page redirects too many times or to an address that cannot be read.",
    pt: "A página redireciona vezes demais ou para um endereço que não pode ser lido.",
    zh: "该页面重定向次数过多，或重定向到了无法读取的地址。",
  },
  timeout: { es: "El sitio tardó demasiado en responder.", en: "The site took too long to answer.", pt: "O site demorou demais para responder.", zh: "网站响应时间过长。" },
  network: { es: "No pudimos conectarnos al sitio.", en: "We could not connect to the site.", pt: "Não conseguimos conectar ao site.", zh: "无法连接到该网站。" },
  budget: {
    es: "El análisis llevó demasiados pasos. Probá con otra página del sitio.",
    en: "The analysis took too many steps. Try another page of the site.",
    pt: "A análise levou passos demais. Tente outra página do site.",
    zh: "分析步骤过多。请尝试该网站的其他页面。",
  },
  rate: {
    es: "Demasiados análisis seguidos. Esperá un minuto y probá de nuevo.",
    en: "Too many analyses in a row. Wait a minute and try again.",
    pt: "Análises demais em sequência. Espere um minuto e tente de novo.",
    zh: "连续分析次数过多。请等待一分钟后再试。",
  },
  error: { es: "No pudimos analizar la página. Probá de nuevo.", en: "We could not analyze the page. Try again.", pt: "Não conseguimos analisar a página. Tente de novo.", zh: "无法分析该页面。请重试。" },
} satisfies Record<string, L>;

/** The copy for a failure code of the route. */
export function failureText(code: string, lang: Lang): string {
  const key =
    code === "invalid_url" || code === "blocked_scheme"
      ? "invalid_url"
      : code === "blocked_host" || code === "blocked_address"
        ? "internal"
        : code === "too_many_redirects" || code === "bad_redirect"
          ? "redirect"
          : code in FU_FAILURE
            ? (code as keyof typeof FU_FAILURE)
            : "error";
  return FU_FAILURE[key][lang];
}
