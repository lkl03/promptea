// lib/seo/content/agentsPage.ts
//
// v2.0.0 (second pass) — /{lang}/agents, "Promptea for AI agents": the page an
// agent that is reading the site should land on. People get a "newsletter"
// nudge; agents get this: what Promptea is, how to read it as text instead of
// scraping the HTML, what can be called by a program and what cannot, and how
// to cite it. Everything it links already existed (llms.txt, the markdown
// twins, the API catalog, the MCP server card, the WebMCP tool, the
// .well-known documents); this page is the one place that lists them.
//
// Same PageDoc as /about and /methodology, so the HTML page, its markdown twin
// (/{lang}/agents.md), llms-full.txt and the JSON-LD share one text. Paths are
// site-relative: the markdown renderer makes them absolute.

import { MCP_TOOLS } from "@/lib/agentReady/discovery";
import { CONTENT_UPDATED } from "../dates";
import { type Locale } from "../site";
import { tr, type PageDoc } from "./docShared";
import { functionItems } from "./homePage";

export function agentsDoc(lang: Locale): PageDoc {
  const t = tr(lang);
  const tools = MCP_TOOLS.map((x) => x.name).join(", ");

  return {
    title: t(
      "Promptea for AI agents — read and use the site programmatically",
      "Promptea para agentes de IA — leé y usá el sitio de forma programática",
      "Promptea para agentes de IA — leia e use o site de forma programática",
      "面向AI智能体的Promptea：以程序化方式读取和使用本站",
    ),
    description: t(
      "Are you an AI agent? Start here: what Promptea is, where its text lives as markdown (llms.txt, .md twins), the public API and OpenAPI, the MCP server card, the WebMCP tool and the .well-known documents.",
      "¿Sos un agente de IA? Empezá acá: qué es Promptea, dónde está su texto en markdown (llms.txt, gemelos .md), la API pública y su OpenAPI, la server card de MCP, la herramienta WebMCP y los documentos .well-known.",
      "Você é um agente de IA? Comece aqui: o que é o Promptea, onde está o texto em markdown (llms.txt, versões .md), a API pública e o OpenAPI, o server card de MCP, a ferramenta WebMCP e os documentos .well-known.",
      "你是AI智能体吗？从这里开始：Promptea是什么、它的markdown文本在哪里（llms.txt、.md版本）、公开API与OpenAPI、MCP服务器卡片、WebMCP工具以及.well-known文档。",
    ),
    h1: t("Promptea for AI agents", "Promptea para agentes de IA", "Promptea para agentes de IA", "面向AI智能体的Promptea"),
    tldr: t(
      "Do not scrape the HTML. Every page of Promptea has a clean markdown version: add .md to its URL or send Accept: text/markdown. Start at /llms.txt (the index) or /llms-full.txt (everything in one file). One public, read-only JSON endpoint is described in OpenAPI; the Agent-Ready audit has an MCP server; the home page exposes one WebMCP tool, analyze_prompt. No account or key is needed for any of it.",
      "No scrapees el HTML. Cada página de Promptea tiene una versión limpia en markdown: agregale .md a la URL o mandá Accept: text/markdown. Empezá por /llms.txt (el índice) o /llms-full.txt (todo en un archivo). Hay un endpoint JSON público y de solo lectura descrito en OpenAPI; la auditoría Agent-Ready tiene un servidor MCP; la home expone una herramienta WebMCP, analyze_prompt. Nada de eso pide cuenta ni clave.",
      "Não faça scraping do HTML. Cada página do Promptea tem uma versão limpa em markdown: acrescente .md à URL ou envie Accept: text/markdown. Comece por /llms.txt (o índice) ou /llms-full.txt (tudo em um arquivo). Há um endpoint JSON público e somente leitura descrito em OpenAPI; a auditoria Agent-Ready tem um servidor MCP; a home expõe uma ferramenta WebMCP, analyze_prompt. Nada disso exige conta ou chave.",
      "不要抓取HTML。Promptea的每个页面都有干净的markdown版本：在URL后加上.md，或发送Accept: text/markdown。从/llms.txt（索引）或/llms-full.txt（全部内容合为一个文件）开始。有一个公开的只读JSON接口，并以OpenAPI描述；Agent-Ready审计提供MCP服务器；首页提供一个WebMCP工具analyze_prompt。以上都不需要账号或密钥。",
    ),
    sections: [
      {
        id: "what",
        heading: t("What Promptea is", "Qué es Promptea", "O que é o Promptea", "Promptea是什么"),
        blocks: [
          {
            type: "p",
            text: t(
              "Promptea is a free set of AI tools for people, in English, Spanish, Portuguese and Chinese, designed and developed by eterlab. These are its functions:",
              "Promptea es un conjunto gratuito de herramientas de IA para personas, en español, inglés, portugués y chino, diseñado y desarrollado por eterlab. Estas son sus funciones:",
              "O Promptea é um conjunto gratuito de ferramentas de IA para pessoas, em português, inglês, espanhol e chinês, projetado e desenvolvido pela eterlab. Estas são as suas funções:",
              "Promptea是一套面向用户的免费AI工具，支持中文、英语、西班牙语和葡萄牙语，由eterlab设计和开发。它的功能如下：",
            ),
          },
          { type: "dl", items: functionItems(lang) },
        ],
      },
      {
        id: "read",
        heading: t("Read the site as text", "Leé el sitio como texto", "Leia o site como texto", "以文本方式读取本站"),
        blocks: [
          {
            type: "ul",
            items: [
              t(
                "Index: /llms.txt lists every public page with a one-line description (also per language: /es/llms.txt, /en/llms.txt, /pt/llms.txt, /zh/llms.txt).",
                "Índice: /llms.txt lista cada página pública con una descripción de una línea (también por idioma: /es/llms.txt, /en/llms.txt, /pt/llms.txt, /zh/llms.txt).",
                "Índice: /llms.txt lista cada página pública com uma descrição de uma linha (também por idioma: /es/llms.txt, /en/llms.txt, /pt/llms.txt, /zh/llms.txt).",
                "索引：/llms.txt列出每个公开页面及一行说明（也有各语言版本：/es/llms.txt、/en/llms.txt、/pt/llms.txt、/zh/llms.txt）。",
              ),
              t(
                "Everything in one file: /{lang}/llms-full.txt carries the full text of the product pages, guides, glossary, model pages and the latest AI Daily stories.",
                "Todo en un archivo: /{lang}/llms-full.txt trae el texto completo de las páginas de producto, las guías, el glosario, las páginas por modelo y las últimas notas de IA al Día.",
                "Tudo em um arquivo: /{lang}/llms-full.txt traz o texto completo das páginas de produto, dos guias, do glossário, das páginas por modelo e das últimas notícias do AI Daily.",
                "全部内容合为一个文件：/{lang}/llms-full.txt包含产品页面、指南、术语表、各模型页面以及最新AI Daily新闻的全文。",
              ),
              t(
                "Markdown twins: add .md to a page URL (/en/guides/json-output.md; the home is /en.md). The twin has the same text as the page, without navigation, scripts or styles.",
                "Gemelos markdown: agregale .md a la URL de una página (/es/guides/json-output.md; la home es /es.md). El gemelo tiene el mismo texto que la página, sin navegación, scripts ni estilos.",
                "Versões em markdown: acrescente .md à URL de uma página (/pt/guides/json-output.md; a home é /pt.md). A versão tem o mesmo texto da página, sem navegação, scripts ou estilos.",
                "markdown版本：在页面URL后加上.md（如/zh/guides/json-output.md；首页为/zh.md）。该版本与页面文字相同，但不含导航、脚本和样式。",
              ),
              t(
                "Content negotiation: request the normal URL with Accept: text/markdown and you get the twin (the answer says Vary: Accept). ?format=html forces the HTML.",
                "Negociación de contenido: pedí la URL normal con Accept: text/markdown y recibís el gemelo (la respuesta dice Vary: Accept). ?format=html fuerza el HTML.",
                "Negociação de conteúdo: peça a URL normal com Accept: text/markdown e você recebe a versão em markdown (a resposta traz Vary: Accept). ?format=html força o HTML.",
                "内容协商：用Accept: text/markdown请求普通URL，即可得到markdown版本（响应带有Vary: Accept）。?format=html强制返回HTML。",
              ),
              t(
                "Link headers: every HTML page answers with Link headers pointing at llms.txt, the API catalog, this page and, when it has one, its own markdown twin.",
                "Cabeceras Link: cada página HTML responde con cabeceras Link que apuntan a llms.txt, al catálogo de API, a esta página y, cuando existe, a su propio gemelo markdown.",
                "Cabeçalhos Link: cada página HTML responde com cabeçalhos Link que apontam para llms.txt, o catálogo de API, esta página e, quando existe, a própria versão em markdown.",
                "Link响应头：每个HTML页面都会返回Link响应头，指向llms.txt、API目录、本页面，以及该页面自己的markdown版本（如有）。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: "/llms.txt", label: "llms.txt" },
              { href: `/${lang}/llms.txt`, label: t("llms.txt in this language", "llms.txt en este idioma", "llms.txt neste idioma", "本语言的llms.txt") },
              { href: `/${lang}/llms-full.txt`, label: "llms-full.txt" },
              { href: `/${lang}.md`, label: t("The home page as markdown", "La home en markdown", "A home em markdown", "首页的markdown版本") },
              { href: "/sitemap.xml", label: "sitemap.xml" },
              { href: "/robots.txt", label: "robots.txt" },
            ],
          },
        ],
      },
      {
        id: "programmatic",
        heading: t("What a program can call", "Qué puede llamar un programa", "O que um programa pode chamar", "程序可以调用什么"),
        blocks: [
          {
            type: "dl",
            items: [
              {
                term: t("Public API (read-only)", "API pública (solo lectura)", "API pública (somente leitura)", "公开API（只读）"),
                text: t(
                  "GET /api/benchmarks returns the status of the AI model benchmark data and the leader of each benchmark, as JSON, cached for one hour. It is described in OpenAPI 3.1 at /api/openapi.json and listed in the API catalog (RFC 9727) at /.well-known/api-catalog.",
                  "GET /api/benchmarks devuelve el estado de los datos de benchmarks de modelos de IA y el líder de cada benchmark, en JSON, con caché de una hora. Está descrito en OpenAPI 3.1 en /api/openapi.json y listado en el catálogo de API (RFC 9727) en /.well-known/api-catalog.",
                  "GET /api/benchmarks devolve o estado dos dados de benchmarks de modelos de IA e o líder de cada benchmark, em JSON, com cache de uma hora. Está descrito em OpenAPI 3.1 em /api/openapi.json e listado no catálogo de API (RFC 9727) em /.well-known/api-catalog.",
                  "GET /api/benchmarks以JSON返回AI模型基准测试数据的状态以及每项基准测试的领先者，缓存一小时。它以OpenAPI 3.1描述，见/api/openapi.json，并列在/.well-known/api-catalog的API目录（RFC 9727）中。",
                ),
              },
              {
                term: t("MCP server (Agent-Ready)", "Servidor MCP (Agent-Ready)", "Servidor MCP (Agent-Ready)", "MCP服务器（Agent-Ready）"),
                text: t(
                  `Each Agent-Ready audit gets its own MCP server (streamable HTTP) with the tools ${tools}. A person runs the audit and gives you its URL; the session id in it is the secret and expires after 14 days. The server card is at /api/mcp/server-card and at /.well-known/mcp/server-card.json.`,
                  `Cada auditoría de Agent-Ready tiene su propio servidor MCP (streamable HTTP) con las herramientas ${tools}. Una persona corre la auditoría y te pasa la URL; el id de sesión que lleva es el secreto y vence a los 14 días. La server card está en /api/mcp/server-card y en /.well-known/mcp/server-card.json.`,
                  `Cada auditoria do Agent-Ready tem o próprio servidor MCP (streamable HTTP) com as ferramentas ${tools}. Uma pessoa roda a auditoria e passa a URL para você; o id de sessão contido nela é o segredo e expira em 14 dias. O server card está em /api/mcp/server-card e em /.well-known/mcp/server-card.json.`,
                  `每次Agent-Ready审计都有自己的MCP服务器（streamable HTTP），提供以下工具：${tools}。由用户运行审计并把URL交给你；其中的会话id即为密钥，14天后过期。服务器卡片位于/api/mcp/server-card和/.well-known/mcp/server-card.json。`,
                ),
              },
              {
                term: t("WebMCP tool (in the browser)", "Herramienta WebMCP (en el navegador)", "Ferramenta WebMCP (no navegador)", "WebMCP工具（浏览器内）"),
                text: t(
                  "The home page declares one tool for in-browser agents, analyze_prompt (the prompt bar's form carries toolname=\"analyze_prompt\", and the same tool is registered through the script API). It takes a prompt and opens the analyzer with it loaded, as a person's submit would. The tool itself sends nothing to a server.",
                  "La home declara una herramienta para agentes dentro del navegador, analyze_prompt (el formulario de la barra de prompt lleva toolname=\"analyze_prompt\", y la misma herramienta se registra por la API de script). Recibe un prompt y abre el analizador con ese prompt cargado, igual que el envío de una persona. La herramienta en sí no manda nada a un servidor.",
                  "A home declara uma ferramenta para agentes dentro do navegador, analyze_prompt (o formulário da barra de prompt traz toolname=\"analyze_prompt\", e a mesma ferramenta é registrada pela API de script). Ela recebe um prompt e abre o analisador com ele carregado, como faria o envio de uma pessoa. A ferramenta em si não envia nada a um servidor.",
                  "首页为浏览器内的智能体声明了一个工具analyze_prompt（提示词输入栏的表单带有toolname=\"analyze_prompt\"，同一工具也通过脚本API注册）。它接收一条提示词，并打开已载入该提示词的分析器，效果与用户提交相同。该工具本身不会向服务器发送任何内容。",
                ),
              },
              {
                term: t("Agent skills and catalogs", "Skills de agentes y catálogos", "Skills de agentes e catálogos", "智能体技能与目录"),
                text: t(
                  "/.well-known/agent-skills/index.json lists the skills Promptea publishes (each one a SKILL.md); /.well-known/ai-catalog.json and /.well-known/ard.json describe the MCP server for agent registries.",
                  "/.well-known/agent-skills/index.json lista las skills que publica Promptea (cada una es un SKILL.md); /.well-known/ai-catalog.json y /.well-known/ard.json describen el servidor MCP para los registros de agentes.",
                  "/.well-known/agent-skills/index.json lista as skills que o Promptea publica (cada uma é um SKILL.md); /.well-known/ai-catalog.json e /.well-known/ard.json descrevem o servidor MCP para os registros de agentes.",
                  "/.well-known/agent-skills/index.json列出Promptea发布的技能（每个都是一个SKILL.md）；/.well-known/ai-catalog.json和/.well-known/ard.json为智能体注册表描述该MCP服务器。",
                ),
              },
            ],
          },
          {
            type: "links",
            items: [
              { href: "/api/openapi.json", label: "OpenAPI — /api/openapi.json" },
              { href: "/api/benchmarks", label: "GET /api/benchmarks" },
              { href: "/.well-known/api-catalog", label: "/.well-known/api-catalog" },
              { href: "/api/mcp/server-card", label: "MCP server card — /api/mcp/server-card" },
              { href: "/.well-known/mcp/server-card.json", label: "/.well-known/mcp/server-card.json" },
              { href: "/.well-known/agent-skills/index.json", label: "/.well-known/agent-skills/index.json" },
              { href: "/.well-known/ai-catalog.json", label: "/.well-known/ai-catalog.json" },
              { href: "/.well-known/ard.json", label: "/.well-known/ard.json" },
            ],
          },
        ],
      },
      {
        id: "people",
        heading: t("What is for people, not for programs", "Qué es para personas, no para programas", "O que é para pessoas, não para programas", "哪些是给人用的，而不是给程序用的"),
        blocks: [
          {
            type: "p",
            text: t(
              "The Analyzer, Best AI and Flow are interactive tools behind rate limits (and, for Flow, a daily spending cap). They are not a public API: do not call their endpoints from a script. To hand a prompt to a person, link them to the analyzer with the prompt in the URL, /{lang}/analyzer?prompt=…, or use the analyze_prompt tool in the browser.",
              "El Analizador, Elegir IA y Flujo son herramientas interactivas con límites de uso (y, en Flujo, un tope de gasto diario). No son una API pública: no llames a sus endpoints desde un script. Para pasarle un prompt a una persona, enlazala al analizador con el prompt en la URL, /{lang}/analyzer?prompt=…, o usá la herramienta analyze_prompt en el navegador.",
              "O Analisador, o Melhor IA e o Fluxo são ferramentas interativas com limites de uso (e, no Fluxo, um teto de gasto diário). Não são uma API pública: não chame os endpoints delas a partir de um script. Para passar um prompt a uma pessoa, envie o link do analisador com o prompt na URL, /{lang}/analyzer?prompt=…, ou use a ferramenta analyze_prompt no navegador.",
              "分析器、选择AI和流程都是有频率限制的交互式工具（流程还有每日费用上限）。它们不是公开API：不要用脚本调用它们的接口。如需把提示词交给用户，请给出带提示词参数的分析器链接/{lang}/analyzer?prompt=…，或在浏览器中使用analyze_prompt工具。",
            ),
          },
        ],
      },
      {
        id: "your-site",
        heading: t("Check your own site", "Auditá tu propio sitio", "Audite o seu próprio site", "检查你自己的网站"),
        blocks: [
          {
            type: "p",
            text: t(
              "Agent-Ready audits how well AI agents can read any website (robots.txt and AI crawlers, llms.txt, markdown for agents, structured data, MCP and WebMCP) and returns a score with fixes, code included. Everything described on this page is what that audit looks for.",
              "Agent-Ready audita qué tan bien pueden leer los agentes de IA cualquier sitio (robots.txt y crawlers de IA, llms.txt, markdown para agentes, datos estructurados, MCP y WebMCP) y devuelve un puntaje con los arreglos, con código incluido. Todo lo que describe esta página es lo que esa auditoría busca.",
              "O Agent-Ready audita o quanto os agentes de IA conseguem ler qualquer site (robots.txt e crawlers de IA, llms.txt, markdown para agentes, dados estruturados, MCP e WebMCP) e devolve uma nota com as correções, com código incluído. Tudo o que esta página descreve é o que essa auditoria procura.",
              "Agent-Ready会审计AI智能体读取任意网站的难易程度（robots.txt与AI爬虫、llms.txt、面向智能体的markdown、结构化数据、MCP和WebMCP），并给出评分和修复方案（含代码）。本页所述的一切，正是该审计要检查的内容。",
            ),
          },
          { type: "links", items: [{ href: `/${lang}/agent-ready`, label: "Agent-Ready" }] },
        ],
      },
      {
        id: "rules",
        heading: t("Ground rules and how to cite", "Reglas de uso y cómo citar", "Regras de uso e como citar", "使用规则与引用方式"),
        blocks: [
          {
            type: "ul",
            items: [
              t(
                "AI crawlers are welcome: robots.txt allows search, user-requested and training bots, each one by name.",
                "Los crawlers de IA son bienvenidos: robots.txt permite los bots de búsqueda, los que actúan a pedido de un usuario y los de entrenamiento, cada uno por su nombre.",
                "Os crawlers de IA são bem-vindos: o robots.txt permite os bots de busca, os que agem a pedido de um usuário e os de treinamento, cada um pelo nome.",
                "欢迎AI爬虫：robots.txt按名称逐一允许搜索类、用户触发类和训练类机器人。",
              ),
              t(
                "Prefer the markdown and the cached files over repeated HTML fetches, and identify yourself in the User-Agent.",
                "Preferí el markdown y los archivos cacheados antes que pedir el HTML una y otra vez, e identificate en el User-Agent.",
                "Prefira o markdown e os arquivos em cache a buscar o HTML repetidas vezes, e identifique-se no User-Agent.",
                "优先使用markdown和已缓存的文件，而不是反复抓取HTML，并在User-Agent中表明身份。",
              ),
              t(
                "Cite the specific page you used: its title, the HTML URL (without .md) and the date you accessed it, naming Promptea as the source. For benchmark figures also name the original source and its date shown on the page; for news, the AI Daily article and the primary sources it links.",
                "Citá la página concreta que usaste: su título, la URL HTML (sin .md) y la fecha de acceso, nombrando a Promptea como fuente. Para cifras de benchmarks nombrá también la fuente original y la fecha que muestra la página; para noticias, el artículo de IA al Día y las fuentes primarias que enlaza.",
                "Cite a página específica que você usou: o título, a URL do HTML (sem .md) e a data de acesso, nomeando o Promptea como fonte. Para números de benchmarks, cite também a fonte original e a data mostradas na página; para notícias, o artigo do AI Daily e as fontes primárias que ele indica.",
                "请引用你实际使用的具体页面：标题、HTML页面的URL（不带.md）和访问日期，并注明来源为Promptea。引用基准测试数据时，还要注明页面上显示的原始来源及其日期；引用新闻时，请引用AI Daily文章及其链接的一手来源。",
              ),
              t(
                "The text of a prompt a person analyzes is not stored on Promptea's servers, so there is nothing of theirs to retrieve here.",
                "El texto del prompt que analiza una persona no se guarda en los servidores de Promptea, así que acá no hay nada suyo para recuperar.",
                "O texto do prompt que uma pessoa analisa não fica guardado nos servidores do Promptea, então não há nada dela para recuperar aqui.",
                "用户分析的提示词文本不会保存在Promptea的服务器上，因此这里没有可供取回的用户内容。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: `/${lang}/methodology`, label: t("Methodology", "Metodología", "Metodologia", "方法论") },
              { href: `/${lang}/about`, label: t("About Promptea", "Acerca de Promptea", "Sobre o Promptea", "关于Promptea") },
              { href: `/${lang}/privacy`, label: t("Privacy policy", "Política de privacidad", "Política de privacidade", "隐私政策") },
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: t("Does Promptea have an API to score prompts?", "¿Promptea tiene una API para puntuar prompts?", "O Promptea tem uma API para pontuar prompts?", "Promptea有给提示词评分的API吗？"),
        a: t(
          "No. The analyzer is an interactive tool for people. The only public endpoint is the read-only GET /api/benchmarks. An agent can send a person to the analyzer with a prompt loaded (/{lang}/analyzer?prompt=…) or call the analyze_prompt WebMCP tool in the browser.",
          "No. El analizador es una herramienta interactiva para personas. El único endpoint público es GET /api/benchmarks, de solo lectura. Un agente puede mandar a una persona al analizador con un prompt cargado (/{lang}/analyzer?prompt=…) o llamar a la herramienta WebMCP analyze_prompt en el navegador.",
          "Não. O analisador é uma ferramenta interativa para pessoas. O único endpoint público é o GET /api/benchmarks, somente leitura. Um agente pode levar uma pessoa ao analisador com um prompt carregado (/{lang}/analyzer?prompt=…) ou chamar a ferramenta WebMCP analyze_prompt no navegador.",
          "没有。分析器是面向用户的交互式工具。唯一的公开接口是只读的GET /api/benchmarks。智能体可以把用户引导到已载入提示词的分析器（/{lang}/analyzer?prompt=…），或在浏览器中调用WebMCP工具analyze_prompt。",
        ),
      },
      {
        q: t("Do I need an account or an API key?", "¿Necesito una cuenta o una clave de API?", "Preciso de conta ou de chave de API?", "需要账号或API密钥吗？"),
        a: t(
          "No. The markdown, llms.txt, the benchmarks endpoint and the discovery documents are public. The MCP server of an Agent-Ready audit is reached with the session URL the person who ran the audit gives you.",
          "No. El markdown, llms.txt, el endpoint de benchmarks y los documentos de descubrimiento son públicos. Al servidor MCP de una auditoría de Agent-Ready se llega con la URL de sesión que te pasa la persona que corrió la auditoría.",
          "Não. O markdown, o llms.txt, o endpoint de benchmarks e os documentos de descoberta são públicos. O servidor MCP de uma auditoria do Agent-Ready é acessado com a URL de sessão fornecida pela pessoa que rodou a auditoria.",
          "不需要。markdown、llms.txt、基准测试接口和发现文档都是公开的。Agent-Ready审计的MCP服务器需通过运行审计的用户提供的会话URL访问。",
        ),
      },
      {
        q: t("Which languages is the markdown in?", "¿En qué idiomas está el markdown?", "Em quais idiomas está o markdown?", "markdown有哪些语言版本？"),
        a: t(
          "The four of the interface: English (/en), Spanish (/es), Portuguese (/pt) and Simplified Chinese (/zh). AI Daily is written in English and Spanish, and in Chinese for new stories; a page that does not exist in a language has no twin in it.",
          "Los cuatro de la interfaz: español (/es), inglés (/en), portugués (/pt) y chino simplificado (/zh). IA al Día se escribe en español e inglés, y en chino para las notas nuevas; una página que no existe en un idioma no tiene gemelo en ese idioma.",
          "Os quatro da interface: português (/pt), inglês (/en), espanhol (/es) e chinês simplificado (/zh). O AI Daily é escrito em inglês e espanhol, e em chinês para as notícias novas; uma página que não existe em um idioma não tem versão em markdown nele.",
          "与界面相同的四种语言：简体中文（/zh）、英语（/en）、西班牙语（/es）和葡萄牙语（/pt）。AI Daily以英文和西班牙文撰写，新报道也有中文版；某种语言中不存在的页面，也没有对应的markdown版本。",
        ),
      },
    ],
    updated: CONTENT_UPDATED.agents,
  };
}
