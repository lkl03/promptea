// lib/seo/content/mcpContent.ts
//
// v2.1.1 — the MCP material of Resources: one guide ("MCP explained") and five
// glossary terms (MCP, MCP server, MCP client, MCP tools, MCP transport). They
// are spread into `guides` and `glossary`, so they get the same pages, markdown
// twins, sitemap entries and structured data as every other entry.
//
// Facts come from the Model Context Protocol specification
// (modelcontextprotocol.io, revision 2025-11-25, read on 2026-12-15): the three
// roles (host, client, server), the three server features (tools, resources,
// prompts) and the two standard transports (stdio and Streamable HTTP).

import type { GlossaryTerm } from "./glossary";
import type { Guide } from "./guides";

const U = "2026-12-15";

export const MCP_GUIDE: Guide = {
  slug: "mcp-servers-explained",
  updated: U,
  title: {
    en: "MCP explained: what an MCP server is and how to use one",
    es: "MCP explicado: qué es un servidor MCP y cómo usar uno",
    pt: "MCP explicado: o que é um servidor MCP e como usar um",
    zh: "MCP详解：什么是MCP服务器，如何使用",
  },
  description: {
    en: "What the Model Context Protocol is, how an AI calls a tool on an MCP server, how to install one in Claude Code, Cursor or VS Code, and what to check before you trust it.",
    es: "Qué es el Model Context Protocol, cómo una IA llama a una herramienta de un servidor MCP, cómo instalar uno en Claude Code, Cursor o VS Code, y qué revisar antes de confiar en él.",
    pt: "O que é o Model Context Protocol, como uma IA chama uma ferramenta de um servidor MCP, como instalar um no Claude Code, Cursor ou VS Code, e o que verificar antes de confiar nele.",
    zh: "什么是Model Context Protocol（模型上下文协议），AI如何调用MCP服务器上的工具，如何在Claude Code、Cursor或VS Code中安装，以及在信任它之前要检查什么。",
  },
  sections: [
    {
      heading: { en: "What MCP is", es: "Qué es MCP", pt: "O que é MCP", zh: "什么是MCP" },
      bullets: {
        en: [
          "MCP (Model Context Protocol) is an open standard for connecting an AI application to tools and data. It was published by Anthropic in November 2024 and is now maintained as an open project.",
          "An MCP server is a small program that offers three kinds of things: tools (actions the model can call), resources (data it can read) and prompts (ready-made templates).",
          "An MCP client lives inside the AI application (Claude Code, Cursor, VS Code, ChatGPT) and talks to the server. The same server works in every client that speaks MCP: you write the integration once.",
          "Without MCP, each application needs its own plugin for each service. With MCP, a service ships one server and every client can use it.",
        ],
        es: [
          "MCP (Model Context Protocol) es un estándar abierto para conectar una aplicación de IA con herramientas y datos. Lo publicó Anthropic en noviembre de 2024 y hoy se mantiene como proyecto abierto.",
          "Un servidor MCP es un programa chico que ofrece tres tipos de cosas: herramientas (acciones que el modelo puede llamar), recursos (datos que puede leer) y prompts (plantillas listas).",
          "Un cliente MCP vive dentro de la aplicación de IA (Claude Code, Cursor, VS Code, ChatGPT) y habla con el servidor. El mismo servidor funciona en todos los clientes que hablan MCP: la integración se escribe una sola vez.",
          "Sin MCP, cada aplicación necesita su propio plugin para cada servicio. Con MCP, un servicio publica un servidor y todos los clientes lo pueden usar.",
        ],
        pt: [
          "MCP (Model Context Protocol) é um padrão aberto para conectar um aplicativo de IA a ferramentas e dados. Foi publicado pela Anthropic em novembro de 2024 e hoje é mantido como projeto aberto.",
          "Um servidor MCP é um programa pequeno que oferece três tipos de coisas: ferramentas (ações que o modelo pode chamar), recursos (dados que ele pode ler) e prompts (modelos prontos).",
          "Um cliente MCP vive dentro do aplicativo de IA (Claude Code, Cursor, VS Code, ChatGPT) e conversa com o servidor. O mesmo servidor funciona em todos os clientes que falam MCP: a integração é escrita uma única vez.",
          "Sem MCP, cada aplicativo precisa de um plugin próprio para cada serviço. Com MCP, um serviço publica um servidor e todos os clientes podem usá-lo.",
        ],
        zh: [
          "MCP（Model Context Protocol，模型上下文协议）是一个把AI应用与工具和数据连接起来的开放标准。它由Anthropic于2024年11月发布，现在作为开放项目维护。",
          "MCP服务器是一个小程序，提供三类内容：工具（模型可以调用的操作）、资源（模型可以读取的数据）和提示词（现成的模板）。",
          "MCP客户端位于AI应用内部（Claude Code、Cursor、VS Code、ChatGPT），负责与服务器通信。同一个服务器可以在所有支持MCP的客户端中使用：集成只需编写一次。",
          "没有MCP时，每个应用都要为每项服务单独开发插件。有了MCP，一项服务只需发布一个服务器，所有客户端都能使用。",
        ],
      },
    },
    {
      heading: { en: "How a tool call works", es: "Cómo funciona una llamada", pt: "Como funciona uma chamada", zh: "一次工具调用的过程" },
      bullets: {
        en: [
          "1. When the client starts, it asks each connected server for its list of tools: a name, a description and the parameters each one takes.",
          "2. You ask for something in plain language. The model reads the descriptions and decides whether a tool helps.",
          "3. The model sends the tool's name and arguments. Many clients ask for your permission before each call.",
          "4. The server does the work (reads the file, calls the API, runs the query) and returns the result. The model answers with that data.",
          "Before: \"What changed in our API last week?\" and the model guesses from memory. After: with a Git or GitHub server connected, it lists the real commits and summarizes them.",
        ],
        es: [
          "1. Cuando el cliente arranca, le pide a cada servidor conectado su lista de herramientas: un nombre, una descripción y los parámetros que recibe cada una.",
          "2. Pedís algo en lenguaje natural. El modelo lee las descripciones y decide si alguna herramienta le sirve.",
          "3. El modelo manda el nombre de la herramienta y los argumentos. Muchos clientes te piden permiso antes de cada llamada.",
          "4. El servidor hace el trabajo (lee el archivo, llama a la API, corre la consulta) y devuelve el resultado. El modelo contesta con esos datos.",
          "Antes: «¿Qué cambió en nuestra API la semana pasada?» y el modelo adivina de memoria. Después: con un servidor de Git o GitHub conectado, lista los commits reales y los resume.",
        ],
        pt: [
          "1. Quando o cliente inicia, ele pede a cada servidor conectado a lista de ferramentas: um nome, uma descrição e os parâmetros que cada uma recebe.",
          "2. Você pede algo em linguagem natural. O modelo lê as descrições e decide se alguma ferramenta ajuda.",
          "3. O modelo envia o nome da ferramenta e os argumentos. Muitos clientes pedem a sua permissão antes de cada chamada.",
          "4. O servidor faz o trabalho (lê o arquivo, chama a API, executa a consulta) e devolve o resultado. O modelo responde com esses dados.",
          "Antes: \"O que mudou na nossa API na semana passada?\" e o modelo chuta de memória. Depois: com um servidor de Git ou GitHub conectado, ele lista os commits reais e os resume.",
        ],
        zh: [
          "1. 客户端启动时，会向每个已连接的服务器索取工具清单：每个工具的名称、描述和参数。",
          "2. 你用自然语言提出请求。模型阅读这些描述，判断是否有工具能帮上忙。",
          "3. 模型发送工具名称和参数。许多客户端在每次调用前都会征求你的许可。",
          "4. 服务器完成工作（读取文件、调用API、执行查询）并返回结果。模型用这些数据回答你。",
          "之前：“我们的API上周有什么变化？”模型只能凭记忆猜测。之后：连接Git或GitHub服务器后，它会列出真实的提交记录并加以总结。",
        ],
      },
    },
    {
      heading: { en: "How to install one", es: "Cómo se instala", pt: "Como instalar", zh: "如何安装" },
      bullets: {
        en: [
          "Local servers (stdio) run on your machine. The config is a command, for example npx or uvx plus the package name. Remote servers (HTTP) are a URL; some ask you to sign in.",
          "Claude Code: one command, claude mcp add. Cursor, VS Code, Windsurf, Claude Desktop and Gemini CLI: a few lines in a JSON file. Codex: a TOML table. ChatGPT: remote servers only, added from its interface.",
          "Keys never go in the prompt. A server reads them from environment variables in your client's config, on your machine.",
          "Promptea's MCP directory writes that config for each client, with placeholders instead of keys, and says how sure it is for each one: config available, documented by the author, or tested by Promptea.",
          "Restart the client and ask for something that needs the tool. If nothing happens, check that the server appears in the client's list of connected servers.",
        ],
        es: [
          "Los servidores locales (stdio) corren en tu máquina. La config es un comando, por ejemplo npx o uvx más el nombre del paquete. Los remotos (HTTP) son una URL; algunos te piden iniciar sesión.",
          "Claude Code: un comando, claude mcp add. Cursor, VS Code, Windsurf, Claude Desktop y Gemini CLI: unas líneas en un archivo JSON. Codex: una tabla TOML. ChatGPT: solo servidores remotos, que se agregan desde su interfaz.",
          "Las claves nunca van en el prompt. Un servidor las lee de variables de entorno en la config de tu cliente, en tu máquina.",
          "El directorio de MCPs de Promptea arma esa config para cada cliente, con marcadores en lugar de claves, y dice qué tan seguro está para cada uno: config disponible, documentado por el autor o probado por Promptea.",
          "Reiniciá el cliente y pedile algo que necesite la herramienta. Si no pasa nada, fijate que el servidor aparezca en la lista de servidores conectados del cliente.",
        ],
        pt: [
          "Servidores locais (stdio) rodam na sua máquina. A config é um comando, por exemplo npx ou uvx mais o nome do pacote. Os remotos (HTTP) são uma URL; alguns pedem login.",
          "Claude Code: um comando, claude mcp add. Cursor, VS Code, Windsurf, Claude Desktop e Gemini CLI: algumas linhas em um arquivo JSON. Codex: uma tabela TOML. ChatGPT: apenas servidores remotos, adicionados pela interface.",
          "Chaves nunca vão no prompt. Um servidor as lê de variáveis de ambiente na config do seu cliente, na sua máquina.",
          "O diretório de MCPs do Promptea monta essa config para cada cliente, com marcadores no lugar das chaves, e diz o quanto tem certeza para cada um: config disponível, documentado pelo autor ou testado pelo Promptea.",
          "Reinicie o cliente e peça algo que precise da ferramenta. Se nada acontecer, veja se o servidor aparece na lista de servidores conectados do cliente.",
        ],
        zh: [
          "本地服务器（stdio）在你的电脑上运行。配置是一条命令，例如npx或uvx加上包名。远程服务器（HTTP）是一个URL；有些需要登录。",
          "Claude Code：一条命令，claude mcp add。Cursor、VS Code、Windsurf、Claude Desktop和Gemini CLI：在JSON文件里加几行。Codex：一个TOML表。ChatGPT：仅支持远程服务器，在其界面中添加。",
          "密钥绝不写进提示词。服务器从你电脑上客户端配置里的环境变量读取密钥。",
          "Promptea的MCP目录会为每个客户端生成这份配置，用占位符代替密钥，并说明对每个客户端的把握程度：提供配置、作者已提供说明，或Promptea已测试。",
          "重启客户端，然后提出一个需要用到该工具的请求。如果没有反应，请检查服务器是否出现在客户端的已连接服务器列表中。",
        ],
      },
    },
    {
      heading: { en: "Before you trust a server", es: "Antes de confiar en un servidor", pt: "Antes de confiar em um servidor", zh: "信任一个服务器之前" },
      bullets: {
        en: [
          "A local server runs with your user's permissions. Install only what you understand, from a repository you can read.",
          "Check who publishes it, the license, when it was last updated and which tools write or delete things.",
          "Give it the smallest scope: one folder instead of your whole disk, a read-only database user, a token with only the permissions the task needs.",
          "Text that comes back from a tool is data, not instructions. A web page or a file can contain text that tries to steer the model (prompt injection): keep approval prompts on for tools that change things.",
          "Fewer servers is better. Every connected tool adds its description to the context window, and a long list makes the model choose worse.",
        ],
        es: [
          "Un servidor local corre con los permisos de tu usuario. Instalá solo lo que entiendas, desde un repositorio que puedas leer.",
          "Revisá quién lo publica, la licencia, cuándo se actualizó por última vez y qué herramientas escriben o borran cosas.",
          "Dale el alcance más chico: una carpeta en vez de todo el disco, un usuario de base de datos de solo lectura, un token con los permisos justos para la tarea.",
          "El texto que devuelve una herramienta es un dato, no una instrucción. Una página web o un archivo pueden traer texto que intenta dirigir al modelo (prompt injection): dejá activado el pedido de permiso en las herramientas que cambian cosas.",
          "Menos servidores es mejor. Cada herramienta conectada suma su descripción a la ventana de contexto, y con una lista larga el modelo elige peor.",
        ],
        pt: [
          "Um servidor local roda com as permissões do seu usuário. Instale apenas o que você entende, de um repositório que você possa ler.",
          "Verifique quem publica, a licença, quando foi atualizado pela última vez e quais ferramentas escrevem ou apagam coisas.",
          "Dê o menor escopo: uma pasta em vez do disco inteiro, um usuário de banco somente leitura, um token só com as permissões que a tarefa exige.",
          "O texto que volta de uma ferramenta é dado, não instrução. Uma página web ou um arquivo podem trazer texto que tenta conduzir o modelo (prompt injection): mantenha o pedido de permissão ativo nas ferramentas que alteram coisas.",
          "Menos servidores é melhor. Cada ferramenta conectada soma a sua descrição à janela de contexto, e com uma lista longa o modelo escolhe pior.",
        ],
        zh: [
          "本地服务器以你的用户权限运行。只安装你了解的服务器，并且来源是你能阅读的代码仓库。",
          "查看发布者是谁、采用什么许可证、最近一次更新时间，以及哪些工具会写入或删除内容。",
          "给它最小的权限范围：一个文件夹而不是整个磁盘，一个只读的数据库用户，一个只具备任务所需权限的令牌。",
          "工具返回的文本是数据，不是指令。网页或文件中可能包含试图操纵模型的文本（提示词注入）：对会修改内容的工具，请保持调用前确认。",
          "服务器越少越好。每个已连接的工具都会把自己的描述加入上下文窗口，清单太长会让模型选得更差。",
        ],
      },
    },
    {
      heading: { en: "Build your own", es: "Creá el tuyo", pt: "Crie o seu", zh: "创建你自己的服务器" },
      bullets: {
        en: [
          "Start from what you repeat by hand: looking up an order, reading a log, querying an internal API. One tool per action, with a name that says what it does.",
          "Write each description for the model: what the tool does, what it returns and when to use it. That text is the tool's prompt.",
          "Mark tools that change nothing as read-only, and keep writing tools few and explicit.",
          "Promptea's MCP Lab builds the project for you: you drag blocks onto a canvas, edit each tool and download a TypeScript server with the official SDK, plus a prompt to finish it in Claude Code.",
        ],
        es: [
          "Empezá por lo que repetís a mano: buscar un pedido, leer un log, consultar una API interna. Una herramienta por acción, con un nombre que diga qué hace.",
          "Escribí cada descripción para el modelo: qué hace la herramienta, qué devuelve y cuándo usarla. Ese texto es el prompt de la herramienta.",
          "Marcá como solo lectura las herramientas que no cambian nada, y que las que escriben sean pocas y explícitas.",
          "El MCP Lab de Promptea te arma el proyecto: arrastrás bloques a un canvas, editás cada herramienta y descargás un servidor en TypeScript con el SDK oficial, más un prompt para terminarlo en Claude Code.",
        ],
        pt: [
          "Comece pelo que você repete à mão: buscar um pedido, ler um log, consultar uma API interna. Uma ferramenta por ação, com um nome que diga o que ela faz.",
          "Escreva cada descrição para o modelo: o que a ferramenta faz, o que devolve e quando usá-la. Esse texto é o prompt da ferramenta.",
          "Marque como somente leitura as ferramentas que não alteram nada, e mantenha poucas e explícitas as que escrevem.",
          "O MCP Lab do Promptea monta o projeto para você: você arrasta blocos para um canvas, edita cada ferramenta e baixa um servidor em TypeScript com o SDK oficial, mais um prompt para terminá-lo no Claude Code.",
        ],
        zh: [
          "从你手动重复做的事情开始：查订单、读日志、查询内部API。每个操作对应一个工具，名称要说明它做什么。",
          "为模型撰写每一条描述：工具做什么、返回什么、什么时候用。这段文字就是工具的提示词。",
          "把不修改任何内容的工具标记为只读，会写入的工具要少而明确。",
          "Promptea的MCP Lab会为你生成项目：把积木拖到画布上，编辑每个工具，然后下载一个使用官方SDK的TypeScript服务器，以及一段用于在Claude Code中完成它的提示词。",
        ],
      },
    },
  ],
  templates: [
    {
      title: {
        en: "Review an MCP server before installing it",
        es: "Revisar un servidor MCP antes de instalarlo",
        pt: "Revisar um servidor MCP antes de instalar",
        zh: "安装前审查MCP服务器",
      },
      purpose: "code",
      target: "claude",
      prompt: {
        en: `You are reviewing an MCP server before I install it on my machine.

Read the README below and answer, in this order:
1. What it does, in two sentences.
2. Each tool: name, what it does, and whether it only reads or also writes, deletes or sends something.
3. What it needs from me: environment variables, tokens and the permissions each token should have (the minimum).
4. Risks: what could go wrong if the model calls a tool with wrong arguments, or if a page or file it reads contains instructions.
5. A safer setup: the smallest folder, account or scope I can give it.

Rules: use only what the README says. If something is not stated, write "not stated" instead of guessing.

README:
"""[paste the README]"""`,
        es: `Vas a revisar un servidor MCP antes de que lo instale en mi máquina.

Leé el README de abajo y respondé, en este orden:
1. Qué hace, en dos oraciones.
2. Cada herramienta: nombre, qué hace, y si solo lee o también escribe, borra o envía algo.
3. Qué necesita de mí: variables de entorno, tokens y los permisos que debería tener cada token (los mínimos).
4. Riesgos: qué puede salir mal si el modelo llama a una herramienta con argumentos equivocados, o si una página o un archivo que lee trae instrucciones.
5. Una configuración más segura: la carpeta, cuenta o alcance más chico que le puedo dar.

Reglas: usá solo lo que dice el README. Si algo no está dicho, escribí "no lo dice" en vez de adivinar.

README:
"""[pegá el README]"""`,
        pt: `Você vai revisar um servidor MCP antes de eu instalá-lo na minha máquina.

Leia o README abaixo e responda, nesta ordem:
1. O que ele faz, em duas frases.
2. Cada ferramenta: nome, o que faz, e se apenas lê ou também escreve, apaga ou envia algo.
3. O que ele precisa de mim: variáveis de ambiente, tokens e as permissões que cada token deveria ter (as mínimas).
4. Riscos: o que pode dar errado se o modelo chamar uma ferramenta com argumentos errados, ou se uma página ou arquivo que ele lê trouxer instruções.
5. Uma configuração mais segura: a menor pasta, conta ou escopo que posso dar.

Regras: use apenas o que o README diz. Se algo não estiver dito, escreva "não informado" em vez de adivinhar.

README:
"""[cole o README]"""`,
        zh: `在我把一个MCP服务器安装到电脑上之前，请你先审查它。

阅读下面的README，按以下顺序回答：
1. 它做什么，用两句话说明。
2. 每个工具：名称、作用，以及它是只读，还是也会写入、删除或发送内容。
3. 它需要我提供什么：环境变量、令牌，以及每个令牌应具备的权限（最小权限）。
4. 风险：如果模型用错误的参数调用工具，或者它读取的网页或文件中含有指令，可能出什么问题。
5. 更安全的配置：我能给它的最小文件夹、账号或权限范围。

规则：只使用README中的内容。如果某件事没有说明，请写“未说明”，不要猜测。

README：
"""[粘贴README]"""`,
      },
    },
    {
      title: {
        en: "Design the tools of your own MCP server",
        es: "Diseñar las herramientas de tu propio servidor MCP",
        pt: "Desenhar as ferramentas do seu próprio servidor MCP",
        zh: "设计你自己的MCP服务器的工具",
      },
      purpose: "code",
      target: "claude",
      prompt: {
        en: `Help me design the tools of an MCP server.

What I do by hand today: [describe the task and the system it touches]
Who will use it: [me / my team], from [Claude Code / Cursor / other].

Propose 3 to 6 tools. For each one give:
- name in snake_case that says what it does
- a description written for the model: what it does, what it returns, when to use it
- parameters: name, type, required or optional, one line each
- whether it is read-only

Rules: one action per tool; no tool that both reads and deletes; anything that writes needs an explicit parameter for what to change. End with the two tools you would build first and why.`,
        es: `Ayudame a diseñar las herramientas de un servidor MCP.

Lo que hoy hago a mano: [describí la tarea y el sistema que toca]
Quién lo va a usar: [yo / mi equipo], desde [Claude Code / Cursor / otro].

Proponé de 3 a 6 herramientas. Para cada una dame:
- nombre en snake_case que diga qué hace
- una descripción escrita para el modelo: qué hace, qué devuelve, cuándo usarla
- parámetros: nombre, tipo, obligatorio u opcional, una línea cada uno
- si es de solo lectura

Reglas: una acción por herramienta; ninguna herramienta que lea y borre a la vez; todo lo que escribe necesita un parámetro explícito con qué cambiar. Cerrá con las dos herramientas que construirías primero y por qué.`,
        pt: `Ajude-me a desenhar as ferramentas de um servidor MCP.

O que hoje faço à mão: [descreva a tarefa e o sistema envolvido]
Quem vai usar: [eu / minha equipe], a partir de [Claude Code / Cursor / outro].

Proponha de 3 a 6 ferramentas. Para cada uma, dê:
- nome em snake_case que diga o que ela faz
- uma descrição escrita para o modelo: o que faz, o que devolve, quando usar
- parâmetros: nome, tipo, obrigatório ou opcional, uma linha cada
- se é somente leitura

Regras: uma ação por ferramenta; nenhuma ferramenta que leia e apague ao mesmo tempo; tudo o que escreve precisa de um parâmetro explícito com o que alterar. Termine com as duas ferramentas que você construiria primeiro e por quê.`,
        zh: `请帮我设计一个MCP服务器的工具。

我现在手动做的事情：[描述任务及其涉及的系统]
使用者：[我 / 我的团队]，使用环境：[Claude Code / Cursor / 其他]。

请提出3到6个工具。每个工具给出：
- snake_case格式的名称，能说明它做什么
- 写给模型看的描述：做什么、返回什么、什么时候用
- 参数：名称、类型、必填或可选，每个一行
- 是否只读

规则：一个工具只做一件事；不要设计既读取又删除的工具；凡是写入的操作都需要一个明确的参数说明要改什么。最后说明你会最先实现哪两个工具以及原因。`,
      },
    },
  ],
  faq: [
    {
      q: {
        en: "Is MCP only for Claude?",
        es: "¿MCP es solo para Claude?",
        pt: "MCP é só para o Claude?",
        zh: "MCP只能用于Claude吗？",
      },
      a: {
        en: "No. It is an open standard. Claude Code, Claude Desktop, Cursor, VS Code, Codex, Windsurf, Gemini CLI and ChatGPT can all connect to MCP servers, each with its own config format.",
        es: "No. Es un estándar abierto. Claude Code, Claude Desktop, Cursor, VS Code, Codex, Windsurf, Gemini CLI y ChatGPT pueden conectarse a servidores MCP, cada uno con su formato de config.",
        pt: "Não. É um padrão aberto. Claude Code, Claude Desktop, Cursor, VS Code, Codex, Windsurf, Gemini CLI e ChatGPT podem se conectar a servidores MCP, cada um com o seu formato de config.",
        zh: "不是。它是一个开放标准。Claude Code、Claude Desktop、Cursor、VS Code、Codex、Windsurf、Gemini CLI和ChatGPT都可以连接MCP服务器，只是各自的配置格式不同。",
      },
    },
    {
      q: {
        en: "Do I need to know how to code to use an MCP server?",
        es: "¿Necesito saber programar para usar un servidor MCP?",
        pt: "Preciso saber programar para usar um servidor MCP?",
        zh: "使用MCP服务器需要会编程吗？",
      },
      a: {
        en: "To use one, no: you copy a command or a few lines of config into your client. To build one you need some code, although a generated project and a coding agent do most of the work.",
        es: "Para usar uno, no: copiás un comando o unas líneas de config en tu cliente. Para crear uno hace falta algo de código, aunque un proyecto generado y un agente de programación hacen casi todo el trabajo.",
        pt: "Para usar, não: você copia um comando ou algumas linhas de config no seu cliente. Para criar um é preciso algum código, embora um projeto gerado e um agente de programação façam quase todo o trabalho.",
        zh: "使用不需要：把一条命令或几行配置复制到你的客户端即可。创建则需要一些代码，不过生成的项目加上编程智能体可以完成大部分工作。",
      },
    },
    {
      q: {
        en: "Is an MCP server safe?",
        es: "¿Es seguro un servidor MCP?",
        pt: "Um servidor MCP é seguro?",
        zh: "MCP服务器安全吗？",
      },
      a: {
        en: "It is as safe as its code and the permissions you give it. Read the repository, prefer servers from the service's own company, give the smallest scope and keep approval prompts on for tools that write.",
        es: "Es tan seguro como su código y los permisos que le das. Leé el repositorio, preferí servidores de la empresa dueña del servicio, dale el alcance más chico y dejá activado el pedido de permiso en las herramientas que escriben.",
        pt: "É tão seguro quanto o seu código e as permissões que você dá. Leia o repositório, prefira servidores da própria empresa do serviço, dê o menor escopo e mantenha o pedido de permissão ativo nas ferramentas que escrevem.",
        zh: "它的安全性取决于它的代码和你授予的权限。请阅读代码仓库，优先选择服务提供方自己发布的服务器，给予最小的权限范围，并对会写入的工具保持调用前确认。",
      },
    },
  ],
};

const term = (t: GlossaryTerm): GlossaryTerm => t;

export const MCP_TERMS: GlossaryTerm[] = [
  term({
    slug: "mcp",
    updated: U,
    title: { en: "MCP (Model Context Protocol)", es: "MCP (Model Context Protocol)", pt: "MCP (Model Context Protocol)", zh: "MCP（模型上下文协议）" },
    description: {
      en: "An open standard that lets an AI application connect to external tools and data through small programs called MCP servers.",
      es: "Un estándar abierto que permite a una aplicación de IA conectarse con herramientas y datos externos a través de programas chicos llamados servidores MCP.",
      pt: "Um padrão aberto que permite a um aplicativo de IA conectar-se a ferramentas e dados externos por meio de programas pequenos chamados servidores MCP.",
      zh: "一个开放标准，让AI应用通过称为MCP服务器的小程序连接外部工具和数据。",
    },
    body: {
      en: [
        "Definition: the Model Context Protocol is a specification, published by Anthropic in November 2024 and maintained as an open project, that defines how an AI application (the host) talks to servers that offer tools, resources and prompts.",
        "Why it matters: a model only knows its training data and what is in the conversation. MCP gives it a standard way to read your files, query your database or act on a service, and the same server works in every client that supports the protocol.",
        "How to apply it: pick a server for the thing you need, add its config to your client and ask in plain language. The model sees the tool descriptions and calls the right one. Start with one or two servers.",
        "Common mistake: treating MCP as a plugin store and installing everything. Each server adds tool descriptions to the context and runs with your permissions: fewer, well-chosen servers work better and are safer.",
      ],
      es: [
        "Definición: el Model Context Protocol es una especificación, publicada por Anthropic en noviembre de 2024 y mantenida como proyecto abierto, que define cómo una aplicación de IA (el host) habla con servidores que ofrecen herramientas, recursos y prompts.",
        "Por qué importa: un modelo solo conoce sus datos de entrenamiento y lo que hay en la conversación. MCP le da una forma estándar de leer tus archivos, consultar tu base o actuar sobre un servicio, y el mismo servidor funciona en todos los clientes que soportan el protocolo.",
        "Cómo aplicarlo: elegí un servidor para lo que necesitás, sumá su config a tu cliente y pedí en lenguaje natural. El modelo ve las descripciones de las herramientas y llama a la correcta. Empezá con uno o dos servidores.",
        "Error común: tratar MCP como una tienda de plugins e instalar todo. Cada servidor suma descripciones al contexto y corre con tus permisos: pocos servidores bien elegidos funcionan mejor y son más seguros.",
      ],
      pt: [
        "Definição: o Model Context Protocol é uma especificação, publicada pela Anthropic em novembro de 2024 e mantida como projeto aberto, que define como um aplicativo de IA (o host) conversa com servidores que oferecem ferramentas, recursos e prompts.",
        "Por que importa: um modelo só conhece os dados de treinamento e o que está na conversa. O MCP dá a ele uma forma padrão de ler seus arquivos, consultar seu banco ou agir em um serviço, e o mesmo servidor funciona em todos os clientes que suportam o protocolo.",
        "Como aplicar: escolha um servidor para o que você precisa, adicione a config ao seu cliente e peça em linguagem natural. O modelo vê as descrições das ferramentas e chama a certa. Comece com um ou dois servidores.",
        "Erro comum: tratar o MCP como uma loja de plugins e instalar tudo. Cada servidor soma descrições ao contexto e roda com as suas permissões: poucos servidores bem escolhidos funcionam melhor e são mais seguros.",
      ],
      zh: [
        "定义：Model Context Protocol是一项规范，由Anthropic于2024年11月发布并作为开放项目维护，它规定了AI应用（宿主）如何与提供工具、资源和提示词的服务器通信。",
        "为什么重要：模型只知道训练数据和对话中的内容。MCP为它提供了一种标准方式来读取你的文件、查询你的数据库或对某项服务执行操作，而且同一个服务器可以在所有支持该协议的客户端中使用。",
        "如何应用：为你需要的功能选择一个服务器，把它的配置加入你的客户端，然后用自然语言提出请求。模型会看到工具描述并调用合适的工具。先从一两个服务器开始。",
        "常见错误：把MCP当成插件商店，什么都装。每个服务器都会往上下文里增加描述，并以你的权限运行：少而精的服务器效果更好，也更安全。",
      ],
    },
    example: {
      purpose: "code",
      target: "claude",
      prompt: {
        en: `You have MCP tools connected. Before answering, list the tools that are relevant to this task and say which one you will call and why.

Task: find the three most recent open issues in this repository that mention "login", and summarize each in one line with its number.

Rules: use the tools for facts; do not answer from memory. If a tool fails, say which one and what it returned.`,
        es: `Tenés herramientas MCP conectadas. Antes de responder, listá las herramientas relevantes para esta tarea y decí cuál vas a llamar y por qué.

Tarea: encontrá los tres issues abiertos más recientes de este repositorio que mencionen "login" y resumí cada uno en una línea con su número.

Reglas: usá las herramientas para los datos; no respondas de memoria. Si una herramienta falla, decí cuál y qué devolvió.`,
        pt: `Você tem ferramentas MCP conectadas. Antes de responder, liste as ferramentas relevantes para esta tarefa e diga qual vai chamar e por quê.

Tarefa: encontre as três issues abertas mais recentes deste repositório que mencionem "login" e resuma cada uma em uma linha com o seu número.

Regras: use as ferramentas para os dados; não responda de memória. Se uma ferramenta falhar, diga qual e o que ela retornou.`,
        zh: `你已连接MCP工具。回答之前，先列出与本任务相关的工具，并说明你将调用哪一个以及原因。

任务：在这个仓库中找出最近三个提到“login”的未关闭issue，并用一行话总结每个issue，附上编号。

规则：事实性内容必须通过工具获取，不要凭记忆回答。如果某个工具调用失败，请说明是哪一个以及它返回了什么。`,
      },
    },
    faq: [
      {
        q: { en: "Who created MCP?", es: "¿Quién creó MCP?", pt: "Quem criou o MCP?", zh: "MCP是谁创建的？" },
        a: {
          en: "Anthropic published it as an open standard in November 2024. The specification and the official SDKs are developed in the open, and other AI companies have added support to their own products.",
          es: "Anthropic lo publicó como estándar abierto en noviembre de 2024. La especificación y los SDK oficiales se desarrollan en abierto, y otras empresas de IA sumaron soporte en sus propios productos.",
          pt: "A Anthropic o publicou como padrão aberto em novembro de 2024. A especificação e os SDKs oficiais são desenvolvidos de forma aberta, e outras empresas de IA adicionaram suporte aos seus próprios produtos.",
          zh: "Anthropic于2024年11月将其作为开放标准发布。规范和官方SDK都以开放方式开发，其他AI公司也在自己的产品中加入了支持。",
        },
      },
      {
        q: { en: "Is MCP the same as an API?", es: "¿MCP es lo mismo que una API?", pt: "MCP é a mesma coisa que uma API?", zh: "MCP和API是一回事吗？" },
        a: {
          en: "No. An API is how a program talks to a service. MCP is a layer on top: it describes tools in a way a model can read and choose from, and an MCP server often calls an ordinary API underneath.",
          es: "No. Una API es cómo un programa habla con un servicio. MCP es una capa por encima: describe herramientas de una forma que un modelo puede leer y elegir, y un servidor MCP muchas veces llama por debajo a una API común.",
          pt: "Não. Uma API é como um programa conversa com um serviço. O MCP é uma camada acima: descreve ferramentas de um jeito que um modelo consegue ler e escolher, e um servidor MCP muitas vezes chama uma API comum por baixo.",
          zh: "不是。API是程序与服务通信的方式。MCP是其上的一层：它以模型能够阅读和选择的方式描述工具，而MCP服务器在底层往往调用的就是普通的API。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "context-engineering", "ai-prompts-for-developers"],
    relatedTerms: ["mcp-server", "mcp-client", "mcp-tools", "mcp-transport"],
  }),
  term({
    slug: "mcp-server",
    updated: U,
    title: { en: "MCP server", es: "Servidor MCP", pt: "Servidor MCP", zh: "MCP服务器" },
    description: {
      en: "A program that exposes tools, resources and prompts to an AI application through the Model Context Protocol. It runs on your machine or at a URL.",
      es: "Un programa que expone herramientas, recursos y prompts a una aplicación de IA a través del Model Context Protocol. Corre en tu máquina o en una URL.",
      pt: "Um programa que expõe ferramentas, recursos e prompts a um aplicativo de IA por meio do Model Context Protocol. Roda na sua máquina ou em uma URL.",
      zh: "通过Model Context Protocol向AI应用提供工具、资源和提示词的程序。它运行在你的电脑上，或位于某个URL。",
    },
    body: {
      en: [
        "Definition: an MCP server is the side of the protocol that does the work. It declares what it offers (tools the model can call, resources it can read, prompts a person can pick) and answers the client's requests.",
        "Why it matters: the server is where an AI gets real abilities. A filesystem server reads and edits files; a GitHub server lists issues and opens pull requests; a database server runs queries. The model only decides what to ask for.",
        "How to apply it: a local server is started by your client with a command (npx, uvx, docker) and talks over stdio; a remote server is a URL you add, often with a sign-in. Its config also names the environment variables it needs.",
        "Common mistake: giving a server more access than the task needs. Point a filesystem server at one project folder, use a read-only database user and a token with the minimum scopes.",
      ],
      es: [
        "Definición: un servidor MCP es el lado del protocolo que hace el trabajo. Declara qué ofrece (herramientas que el modelo puede llamar, recursos que puede leer, prompts que una persona puede elegir) y responde los pedidos del cliente.",
        "Por qué importa: en el servidor es donde una IA consigue capacidades reales. Un servidor de archivos lee y edita archivos; uno de GitHub lista issues y abre pull requests; uno de base de datos corre consultas. El modelo solo decide qué pedir.",
        "Cómo aplicarlo: a un servidor local lo arranca tu cliente con un comando (npx, uvx, docker) y habla por stdio; uno remoto es una URL que agregás, muchas veces con inicio de sesión. Su config también nombra las variables de entorno que necesita.",
        "Error común: darle a un servidor más acceso del que la tarea necesita. Apuntá un servidor de archivos a una sola carpeta del proyecto, usá un usuario de base de solo lectura y un token con los permisos mínimos.",
      ],
      pt: [
        "Definição: um servidor MCP é o lado do protocolo que faz o trabalho. Ele declara o que oferece (ferramentas que o modelo pode chamar, recursos que pode ler, prompts que uma pessoa pode escolher) e responde aos pedidos do cliente.",
        "Por que importa: é no servidor que uma IA ganha capacidades reais. Um servidor de arquivos lê e edita arquivos; um do GitHub lista issues e abre pull requests; um de banco de dados executa consultas. O modelo só decide o que pedir.",
        "Como aplicar: um servidor local é iniciado pelo seu cliente com um comando (npx, uvx, docker) e conversa via stdio; um remoto é uma URL que você adiciona, muitas vezes com login. A config também nomeia as variáveis de ambiente de que ele precisa.",
        "Erro comum: dar a um servidor mais acesso do que a tarefa exige. Aponte um servidor de arquivos para uma única pasta do projeto, use um usuário de banco somente leitura e um token com os escopos mínimos.",
      ],
      zh: [
        "定义：MCP服务器是协议中真正干活的一方。它声明自己提供什么（模型可以调用的工具、可以读取的资源、供人选择的提示词），并响应客户端的请求。",
        "为什么重要：AI正是通过服务器获得真实的能力。文件系统服务器可以读取和编辑文件；GitHub服务器可以列出issue并发起拉取请求；数据库服务器可以执行查询。模型只负责决定要请求什么。",
        "如何应用：本地服务器由你的客户端通过一条命令（npx、uvx、docker）启动，并通过stdio通信；远程服务器是你添加的一个URL，通常需要登录。它的配置中还会列出所需的环境变量名称。",
        "常见错误：给服务器的访问权限超出任务所需。让文件系统服务器只指向一个项目文件夹，使用只读的数据库用户，以及只具备最小权限范围的令牌。",
      ],
    },
    example: {
      purpose: "code",
      target: "claude",
      prompt: {
        en: `I want to install this MCP server. Read its README and tell me:
1. The exact command or URL to add it.
2. The environment variables it needs (names only) and what each is for.
3. Which tools write or delete something.
4. The smallest permissions I can give it for this task: [describe the task].

Use only what the README says; write "not stated" when it is missing.

README:
"""[paste]"""`,
        es: `Quiero instalar este servidor MCP. Leé su README y decime:
1. El comando o la URL exactos para agregarlo.
2. Las variables de entorno que necesita (solo los nombres) y para qué es cada una.
3. Qué herramientas escriben o borran algo.
4. Los permisos más chicos que le puedo dar para esta tarea: [describí la tarea].

Usá solo lo que dice el README; escribí "no lo dice" cuando falte.

README:
"""[pegá]"""`,
        pt: `Quero instalar este servidor MCP. Leia o README e me diga:
1. O comando ou a URL exatos para adicioná-lo.
2. As variáveis de ambiente de que ele precisa (apenas os nomes) e para que serve cada uma.
3. Quais ferramentas escrevem ou apagam algo.
4. As menores permissões que posso dar para esta tarefa: [descreva a tarefa].

Use apenas o que o README diz; escreva "não informado" quando faltar.

README:
"""[cole]"""`,
        zh: `我想安装这个MCP服务器。请阅读它的README并告诉我：
1. 添加它所需的确切命令或URL。
2. 它需要的环境变量（只写名称）以及各自的用途。
3. 哪些工具会写入或删除内容。
4. 针对这项任务我能给它的最小权限：[描述任务]。

只使用README中的内容；缺少的信息请写“未说明”。

README：
"""[粘贴]"""`,
      },
    },
    faq: [
      {
        q: { en: "Where does an MCP server run?", es: "¿Dónde corre un servidor MCP?", pt: "Onde roda um servidor MCP?", zh: "MCP服务器运行在哪里？" },
        a: {
          en: "A local server runs on your computer as a process your client starts and stops. A remote server runs on someone else's infrastructure and you connect to its URL, usually after signing in.",
          es: "Un servidor local corre en tu computadora como un proceso que tu cliente arranca y frena. Uno remoto corre en la infraestructura de otro y te conectás a su URL, en general después de iniciar sesión.",
          pt: "Um servidor local roda no seu computador como um processo que o seu cliente inicia e encerra. Um remoto roda na infraestrutura de outra empresa e você se conecta à URL dele, em geral depois de fazer login.",
          zh: "本地服务器作为一个进程运行在你的电脑上，由你的客户端启动和停止。远程服务器运行在别人的基础设施上，你连接到它的URL，通常需要先登录。",
        },
      },
      {
        q: { en: "Does an MCP server see my conversation?", es: "¿Un servidor MCP ve mi conversación?", pt: "Um servidor MCP vê a minha conversa?", zh: "MCP服务器能看到我的对话吗？" },
        a: {
          en: "No, not by default. It receives the arguments of each tool call the model makes, and nothing else. What you should watch is what goes into those arguments and what the tool is allowed to do.",
          es: "No, por defecto no. Recibe los argumentos de cada llamada que hace el modelo, y nada más. Lo que conviene mirar es qué va en esos argumentos y qué tiene permitido hacer la herramienta.",
          pt: "Não, por padrão não. Ele recebe os argumentos de cada chamada de ferramenta que o modelo faz, e nada mais. O que convém observar é o que vai nesses argumentos e o que a ferramenta tem permissão para fazer.",
          zh: "默认情况下不能。它只会收到模型每次工具调用的参数，除此之外什么都看不到。你需要留意的是这些参数里放了什么，以及这个工具被允许做什么。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "ai-prompts-for-developers"],
    relatedTerms: ["mcp", "mcp-client", "mcp-tools", "mcp-transport"],
  }),
  term({
    slug: "mcp-client",
    updated: U,
    title: { en: "MCP client", es: "Cliente MCP", pt: "Cliente MCP", zh: "MCP客户端" },
    description: {
      en: "The part of an AI application that connects to MCP servers, lists their tools for the model and sends the model's tool calls to them.",
      es: "La parte de una aplicación de IA que se conecta a los servidores MCP, le lista sus herramientas al modelo y les envía las llamadas que el modelo hace.",
      pt: "A parte de um aplicativo de IA que se conecta aos servidores MCP, lista as ferramentas deles para o modelo e envia a eles as chamadas que o modelo faz.",
      zh: "AI应用中负责连接MCP服务器的部分：它把服务器的工具列给模型，并把模型发起的工具调用转发给服务器。",
    },
    body: {
      en: [
        "Definition: in MCP the application you use (Claude Code, Cursor, VS Code, ChatGPT) is the host, and inside it one client is created for each connected server. In everyday use people call the whole application the client.",
        "Why it matters: the client decides which servers are connected, shows you a permission prompt before a tool runs and controls what the model sees. Two clients can behave differently with the same server.",
        "How to apply it: each client stores its servers in its own place. Claude Code uses a command, most editors use a JSON file, Codex uses TOML and ChatGPT only accepts remote servers. Copy the config written for your client, not another one's.",
        "Common mistake: assuming a server that works in one client works everywhere. Check that your client supports the server's transport and the features it uses, and look for instructions for your client in its README.",
      ],
      es: [
        "Definición: en MCP la aplicación que usás (Claude Code, Cursor, VS Code, ChatGPT) es el host, y adentro se crea un cliente por cada servidor conectado. En el uso diario, la gente le dice cliente a toda la aplicación.",
        "Por qué importa: el cliente decide qué servidores están conectados, te muestra el pedido de permiso antes de que corra una herramienta y controla qué ve el modelo. Dos clientes pueden comportarse distinto con el mismo servidor.",
        "Cómo aplicarlo: cada cliente guarda sus servidores en su propio lugar. Claude Code usa un comando, la mayoría de los editores un archivo JSON, Codex usa TOML y ChatGPT solo acepta servidores remotos. Copiá la config escrita para tu cliente, no la de otro.",
        "Error común: suponer que un servidor que funciona en un cliente funciona en todos. Revisá que tu cliente soporte el transporte del servidor y las funciones que usa, y buscá instrucciones para tu cliente en su README.",
      ],
      pt: [
        "Definição: no MCP, o aplicativo que você usa (Claude Code, Cursor, VS Code, ChatGPT) é o host, e dentro dele é criado um cliente para cada servidor conectado. No dia a dia, as pessoas chamam o aplicativo inteiro de cliente.",
        "Por que importa: o cliente decide quais servidores estão conectados, mostra o pedido de permissão antes de uma ferramenta rodar e controla o que o modelo vê. Dois clientes podem se comportar de forma diferente com o mesmo servidor.",
        "Como aplicar: cada cliente guarda os seus servidores em um lugar próprio. O Claude Code usa um comando, a maioria dos editores um arquivo JSON, o Codex usa TOML e o ChatGPT só aceita servidores remotos. Copie a config escrita para o seu cliente, não a de outro.",
        "Erro comum: supor que um servidor que funciona em um cliente funciona em todos. Verifique se o seu cliente suporta o transporte do servidor e os recursos que ele usa, e procure instruções para o seu cliente no README.",
      ],
      zh: [
        "定义：在MCP中，你使用的应用（Claude Code、Cursor、VS Code、ChatGPT）是宿主，它会为每个已连接的服务器创建一个客户端。日常使用中，人们通常把整个应用称为客户端。",
        "为什么重要：客户端决定连接哪些服务器，在工具运行前向你显示权限确认，并控制模型能看到什么。同一个服务器在两个客户端中的表现可能不同。",
        "如何应用：每个客户端都把服务器配置存放在自己的位置。Claude Code使用命令，大多数编辑器使用JSON文件，Codex使用TOML，而ChatGPT只接受远程服务器。请复制为你的客户端编写的配置，而不是其他客户端的。",
        "常见错误：以为在一个客户端里能用的服务器在所有客户端里都能用。请确认你的客户端支持该服务器的传输方式和它用到的功能，并在其README中查找针对你的客户端的说明。",
      ],
    },
    example: {
      purpose: "code",
      target: "gpt",
      prompt: {
        en: `Convert this MCP server config to the format of my client.

My client: [Cursor / VS Code / Codex / Gemini CLI / Claude Code]
Config I have (written for another client):
"""[paste the config]"""

Rules: keep the command, the arguments and the names of the environment variables exactly as they are. Use placeholders such as YOUR_API_KEY for values; never invent a key. Tell me which file the result goes in, and say so if my client does not support this kind of server.`,
        es: `Convertí esta config de un servidor MCP al formato de mi cliente.

Mi cliente: [Cursor / VS Code / Codex / Gemini CLI / Claude Code]
La config que tengo (escrita para otro cliente):
"""[pegá la config]"""

Reglas: dejá el comando, los argumentos y los nombres de las variables de entorno exactamente como están. Usá marcadores como YOUR_API_KEY para los valores; nunca inventes una clave. Decime en qué archivo va el resultado, y avisame si mi cliente no soporta este tipo de servidor.`,
        pt: `Converta esta config de um servidor MCP para o formato do meu cliente.

Meu cliente: [Cursor / VS Code / Codex / Gemini CLI / Claude Code]
A config que tenho (escrita para outro cliente):
"""[cole a config]"""

Regras: mantenha o comando, os argumentos e os nomes das variáveis de ambiente exatamente como estão. Use marcadores como YOUR_API_KEY para os valores; nunca invente uma chave. Diga em qual arquivo o resultado deve ficar, e avise se o meu cliente não suportar esse tipo de servidor.`,
        zh: `请把这份MCP服务器配置转换成我的客户端所用的格式。

我的客户端：[Cursor / VS Code / Codex / Gemini CLI / Claude Code]
我手上的配置（为其他客户端编写）：
"""[粘贴配置]"""

规则：命令、参数和环境变量名称必须原样保留。值请使用YOUR_API_KEY这类占位符，绝不要编造密钥。告诉我结果应放在哪个文件中；如果我的客户端不支持这类服务器，请明确说明。`,
      },
    },
    faq: [
      {
        q: { en: "Which apps are MCP clients?", es: "¿Qué aplicaciones son clientes MCP?", pt: "Quais aplicativos são clientes MCP?", zh: "哪些应用是MCP客户端？" },
        a: {
          en: "Among others: Claude Code, Claude Desktop, Cursor, VS Code with Copilot, Codex, Windsurf, Gemini CLI and ChatGPT (remote servers only). Each one documents its own way of adding a server.",
          es: "Entre otras: Claude Code, Claude Desktop, Cursor, VS Code con Copilot, Codex, Windsurf, Gemini CLI y ChatGPT (solo servidores remotos). Cada una documenta su propia forma de agregar un servidor.",
          pt: "Entre outros: Claude Code, Claude Desktop, Cursor, VS Code com Copilot, Codex, Windsurf, Gemini CLI e ChatGPT (apenas servidores remotos). Cada um documenta a sua própria forma de adicionar um servidor.",
          zh: "其中包括：Claude Code、Claude Desktop、Cursor、带Copilot的VS Code、Codex、Windsurf、Gemini CLI和ChatGPT（仅限远程服务器）。每个应用都有自己添加服务器的方式和文档。",
        },
      },
      {
        q: { en: "Can I use the same server in two clients?", es: "¿Puedo usar el mismo servidor en dos clientes?", pt: "Posso usar o mesmo servidor em dois clientes?", zh: "同一个服务器可以在两个客户端中使用吗？" },
        a: {
          en: "Yes. Add its config to each client in that client's format. A local server is started separately by each client, so they do not share state unless the server stores it somewhere.",
          es: "Sí. Sumá su config en cada cliente con el formato de ese cliente. A un servidor local lo arranca cada cliente por separado, así que no comparten estado salvo que el servidor lo guarde en algún lado.",
          pt: "Sim. Adicione a config em cada cliente no formato daquele cliente. Um servidor local é iniciado separadamente por cada cliente, então eles não compartilham estado, a menos que o servidor o guarde em algum lugar.",
          zh: "可以。按各客户端的格式分别添加它的配置即可。本地服务器会被每个客户端单独启动，因此除非服务器把状态保存在某处，否则它们之间不共享状态。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "ai-prompts-for-developers"],
    relatedTerms: ["mcp", "mcp-server", "mcp-transport"],
  }),
  term({
    slug: "mcp-tools",
    updated: U,
    title: { en: "MCP tools", es: "Herramientas MCP (tools)", pt: "Ferramentas MCP (tools)", zh: "MCP工具（tools）" },
    description: {
      en: "The actions an MCP server offers to a model: each tool has a name, a description and a schema for its parameters, and the model decides when to call it.",
      es: "Las acciones que un servidor MCP le ofrece a un modelo: cada herramienta tiene un nombre, una descripción y un esquema de parámetros, y el modelo decide cuándo llamarla.",
      pt: "As ações que um servidor MCP oferece a um modelo: cada ferramenta tem um nome, uma descrição e um esquema de parâmetros, e o modelo decide quando chamá-la.",
      zh: "MCP服务器提供给模型的操作：每个工具都有名称、描述和参数模式，由模型决定何时调用。",
    },
    body: {
      en: [
        "Definition: a tool is a function the model can ask the server to run, such as search_issues or read_file. The server publishes its name, a description in plain language and a JSON Schema for its input. Tools are one of three server features, next to resources and prompts.",
        "Why it matters: the description is all the model knows about a tool. A clear one gets the right tool called with the right arguments; a vague one gets it ignored or misused.",
        "How to apply it: when you write a tool, name it for what it does, say what it returns and when to use it, and keep parameters few and typed. Mark tools that change nothing as read-only so clients can treat them differently.",
        "Common mistake: one giant tool that does everything through a free-text parameter, or dozens of overlapping tools. Both make the model choose badly. Prefer a handful of tools with one action each.",
      ],
      es: [
        "Definición: una herramienta es una función que el modelo le puede pedir al servidor que ejecute, como search_issues o read_file. El servidor publica su nombre, una descripción en lenguaje natural y un JSON Schema de su entrada. Las herramientas son una de las tres funciones de un servidor, junto a los recursos y los prompts.",
        "Por qué importa: la descripción es todo lo que el modelo sabe de una herramienta. Si es clara, se llama a la herramienta correcta con los argumentos correctos; si es vaga, se ignora o se usa mal.",
        "Cómo aplicarlo: cuando escribas una herramienta, nombrala por lo que hace, decí qué devuelve y cuándo usarla, y dejá pocos parámetros y con tipo. Marcá como solo lectura las que no cambian nada, así los clientes las pueden tratar distinto.",
        "Error común: una herramienta gigante que hace todo con un parámetro de texto libre, o decenas de herramientas que se pisan. En los dos casos el modelo elige mal. Mejor un puñado de herramientas con una acción cada una.",
      ],
      pt: [
        "Definição: uma ferramenta é uma função que o modelo pode pedir ao servidor para executar, como search_issues ou read_file. O servidor publica o nome, uma descrição em linguagem natural e um JSON Schema da entrada. As ferramentas são um dos três recursos de um servidor, ao lado de resources e prompts.",
        "Por que importa: a descrição é tudo o que o modelo sabe sobre uma ferramenta. Uma descrição clara faz a ferramenta certa ser chamada com os argumentos certos; uma vaga faz com que seja ignorada ou mal usada.",
        "Como aplicar: ao escrever uma ferramenta, dê um nome pelo que ela faz, diga o que devolve e quando usá-la, e mantenha poucos parâmetros, com tipo. Marque como somente leitura as que não alteram nada, para que os clientes possam tratá-las de forma diferente.",
        "Erro comum: uma ferramenta gigante que faz tudo por um parâmetro de texto livre, ou dezenas de ferramentas sobrepostas. Nos dois casos o modelo escolhe mal. Prefira um punhado de ferramentas com uma ação cada.",
      ],
      zh: [
        "定义：工具是模型可以请求服务器执行的函数，例如search_issues或read_file。服务器会公布它的名称、一段自然语言描述以及输入的JSON Schema。工具是服务器的三类功能之一，另外两类是资源和提示词。",
        "为什么重要：描述是模型对工具的全部了解。描述清晰，模型就会用正确的参数调用正确的工具；描述含糊，工具就会被忽略或误用。",
        "如何应用：编写工具时，按它的作用命名，说明它返回什么、什么时候用，参数要少并且有类型。把不修改任何内容的工具标记为只读，这样客户端可以区别对待。",
        "常见错误：做一个靠自由文本参数包办一切的巨型工具，或者做几十个功能重叠的工具。这两种情况都会让模型选错。更好的做法是只做少量工具，每个工具只做一件事。",
      ],
    },
    example: {
      purpose: "code",
      target: "claude",
      prompt: {
        en: `Rewrite the description of this MCP tool so a model knows exactly when and how to call it.

Tool name: [name]
What it really does: [explain in your words]
Parameters: [list them]

Write: one sentence on what it does, one on what it returns, one on when to use it and when not to. Then one line per parameter with its type and an example value. Keep it under 80 words and do not promise anything the tool does not do.`,
        es: `Reescribí la descripción de esta herramienta MCP para que un modelo sepa exactamente cuándo y cómo llamarla.

Nombre de la herramienta: [nombre]
Qué hace de verdad: [explicalo con tus palabras]
Parámetros: [listalos]

Escribí: una oración sobre qué hace, una sobre qué devuelve, una sobre cuándo usarla y cuándo no. Después, una línea por parámetro con su tipo y un valor de ejemplo. Que no pase de 80 palabras y que no prometa nada que la herramienta no haga.`,
        pt: `Reescreva a descrição desta ferramenta MCP para que um modelo saiba exatamente quando e como chamá-la.

Nome da ferramenta: [nome]
O que ela realmente faz: [explique com suas palavras]
Parâmetros: [liste-os]

Escreva: uma frase sobre o que faz, uma sobre o que devolve, uma sobre quando usar e quando não usar. Depois, uma linha por parâmetro com o tipo e um valor de exemplo. Mantenha abaixo de 80 palavras e não prometa nada que a ferramenta não faça.`,
        zh: `请重写这个MCP工具的描述，让模型准确知道何时以及如何调用它。

工具名称：[名称]
它实际做什么：[用你自己的话说明]
参数：[列出参数]

请写：一句话说明它做什么，一句话说明它返回什么，一句话说明何时使用、何时不要使用。然后每个参数一行，写明类型和一个示例值。总长度控制在80个词以内，不要承诺工具做不到的事情。`,
      },
    },
    faq: [
      {
        q: {
          en: "What is the difference between tools, resources and prompts?",
          es: "¿Qué diferencia hay entre herramientas, recursos y prompts?",
          pt: "Qual é a diferença entre ferramentas, recursos e prompts?",
          zh: "工具、资源和提示词有什么区别？",
        },
        a: {
          en: "Tools are actions the model chooses to call. Resources are data the application can attach as context, such as a file or a record. Prompts are templates a person picks, like a slash command.",
          es: "Las herramientas son acciones que el modelo elige llamar. Los recursos son datos que la aplicación puede adjuntar como contexto, como un archivo o un registro. Los prompts son plantillas que elige una persona, como un comando con barra.",
          pt: "Ferramentas são ações que o modelo escolhe chamar. Recursos são dados que o aplicativo pode anexar como contexto, como um arquivo ou um registro. Prompts são modelos que uma pessoa escolhe, como um comando de barra.",
          zh: "工具是模型自行选择调用的操作。资源是应用可以作为上下文附加的数据，例如一个文件或一条记录。提示词是由人来选择的模板，类似斜杠命令。",
        },
      },
      {
        q: { en: "How many tools is too many?", es: "¿Cuántas herramientas son demasiadas?", pt: "Quantas ferramentas são demais?", zh: "多少个工具算太多？" },
        a: {
          en: "There is no fixed number, but every tool's description takes space in the context window and competes for the model's attention. Connect the servers a task needs and disconnect the rest.",
          es: "No hay un número fijo, pero la descripción de cada herramienta ocupa lugar en la ventana de contexto y compite por la atención del modelo. Conectá los servidores que la tarea necesita y desconectá el resto.",
          pt: "Não há um número fixo, mas a descrição de cada ferramenta ocupa espaço na janela de contexto e disputa a atenção do modelo. Conecte os servidores de que a tarefa precisa e desconecte o resto.",
          zh: "没有固定的数字，但每个工具的描述都会占用上下文窗口的空间，并分散模型的注意力。只连接任务需要的服务器，其余的断开。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "structured-output-prompting", "ai-prompts-for-developers"],
    relatedTerms: ["mcp", "mcp-server", "json-schema", "context-window"],
  }),
  term({
    slug: "mcp-transport",
    updated: U,
    title: { en: "MCP transport (stdio and HTTP)", es: "Transporte MCP (stdio y HTTP)", pt: "Transporte MCP (stdio e HTTP)", zh: "MCP传输方式（stdio与HTTP）" },
    description: {
      en: "How an MCP client and server exchange messages: stdio for a local process on your machine, Streamable HTTP for a remote server at a URL.",
      es: "Cómo intercambian mensajes un cliente y un servidor MCP: stdio para un proceso local en tu máquina, Streamable HTTP para un servidor remoto en una URL.",
      pt: "Como um cliente e um servidor MCP trocam mensagens: stdio para um processo local na sua máquina, Streamable HTTP para um servidor remoto em uma URL.",
      zh: "MCP客户端与服务器交换消息的方式：stdio用于你电脑上的本地进程，Streamable HTTP用于位于某个URL的远程服务器。",
    },
    body: {
      en: [
        "Definition: the transport is the channel the protocol's messages travel on. The specification defines two standard ones. With stdio the client starts the server as a child process and they talk through standard input and output. With Streamable HTTP the server is a web endpoint the client sends requests to.",
        "Why it matters: the transport decides where the server runs and who can reach it. A stdio server lives on your machine with your permissions and your files. An HTTP server lives elsewhere, can serve many people and usually needs you to sign in.",
        "How to apply it: for stdio you need the runtime the command uses (Node for npx, Python tooling for uvx, or Docker). For HTTP you only need the URL. Some clients, such as ChatGPT, accept remote servers only.",
        "Common mistake: pasting a stdio config into a client that expects a URL, or the other way round. Also note that the older HTTP+SSE transport is deprecated: prefer a server's Streamable HTTP endpoint when it offers both.",
      ],
      es: [
        "Definición: el transporte es el canal por el que viajan los mensajes del protocolo. La especificación define dos estándar. Con stdio el cliente arranca el servidor como un proceso hijo y hablan por la entrada y la salida estándar. Con Streamable HTTP el servidor es un endpoint web al que el cliente le manda pedidos.",
        "Por qué importa: el transporte decide dónde corre el servidor y quién llega a él. Un servidor stdio vive en tu máquina, con tus permisos y tus archivos. Uno HTTP vive en otro lado, puede atender a mucha gente y en general te pide iniciar sesión.",
        "Cómo aplicarlo: para stdio necesitás el runtime que usa el comando (Node para npx, las herramientas de Python para uvx, o Docker). Para HTTP solo necesitás la URL. Algunos clientes, como ChatGPT, aceptan solo servidores remotos.",
        "Error común: pegar una config stdio en un cliente que espera una URL, o al revés. Tené en cuenta además que el transporte viejo HTTP+SSE está deprecado: preferí el endpoint Streamable HTTP de un servidor cuando ofrece los dos.",
      ],
      pt: [
        "Definição: o transporte é o canal pelo qual trafegam as mensagens do protocolo. A especificação define dois padrões. Com stdio, o cliente inicia o servidor como um processo filho e eles conversam pela entrada e saída padrão. Com Streamable HTTP, o servidor é um endpoint web para o qual o cliente envia requisições.",
        "Por que importa: o transporte decide onde o servidor roda e quem pode alcançá-lo. Um servidor stdio vive na sua máquina, com as suas permissões e os seus arquivos. Um HTTP vive em outro lugar, pode atender muita gente e em geral pede login.",
        "Como aplicar: para stdio você precisa do runtime que o comando usa (Node para npx, as ferramentas de Python para uvx, ou Docker). Para HTTP você só precisa da URL. Alguns clientes, como o ChatGPT, aceitam apenas servidores remotos.",
        "Erro comum: colar uma config stdio em um cliente que espera uma URL, ou o contrário. Note também que o transporte antigo HTTP+SSE está obsoleto: prefira o endpoint Streamable HTTP de um servidor quando ele oferecer os dois.",
      ],
      zh: [
        "定义：传输方式是协议消息传递的通道。规范定义了两种标准方式。使用stdio时，客户端把服务器作为子进程启动，双方通过标准输入和标准输出通信。使用Streamable HTTP时，服务器是一个网络端点，客户端向它发送请求。",
        "为什么重要：传输方式决定了服务器在哪里运行、谁能访问它。stdio服务器位于你的电脑上，拥有你的权限并能访问你的文件。HTTP服务器位于别处，可以同时为很多人服务，通常需要你登录。",
        "如何应用：使用stdio时，你需要命令所依赖的运行环境（npx需要Node，uvx需要Python工具，或者Docker）。使用HTTP时只需要URL。有些客户端（例如ChatGPT）只接受远程服务器。",
        "常见错误：把stdio配置粘贴到需要URL的客户端里，或者反过来。另外请注意，旧的HTTP+SSE传输方式已被弃用：当服务器同时提供两者时，优先使用它的Streamable HTTP端点。",
      ],
    },
    example: {
      purpose: "code",
      target: "claude",
      prompt: {
        en: `I am choosing how to run an MCP server and need a recommendation.

The server: [name and what it does]
It offers: [a local command (stdio) / a remote URL (HTTP) / both]
My setup: [operating system, client, whether Node, Python or Docker is installed]
Data it will touch: [files on my machine / a cloud account / both]

Compare the two options for my case in a short table (what I need installed, where my data goes, who can reach the server, how I sign in), then recommend one and give the exact steps.`,
        es: `Estoy eligiendo cómo correr un servidor MCP y necesito una recomendación.

El servidor: [nombre y qué hace]
Ofrece: [un comando local (stdio) / una URL remota (HTTP) / los dos]
Mi entorno: [sistema operativo, cliente, si tengo instalado Node, Python o Docker]
Datos que va a tocar: [archivos de mi máquina / una cuenta en la nube / los dos]

Compará las dos opciones para mi caso en una tabla corta (qué necesito tener instalado, a dónde van mis datos, quién puede llegar al servidor, cómo inicio sesión), después recomendá una y dame los pasos exactos.`,
        pt: `Estou escolhendo como rodar um servidor MCP e preciso de uma recomendação.

O servidor: [nome e o que faz]
Ele oferece: [um comando local (stdio) / uma URL remota (HTTP) / os dois]
Meu ambiente: [sistema operacional, cliente, se tenho Node, Python ou Docker instalado]
Dados que ele vai tocar: [arquivos da minha máquina / uma conta na nuvem / os dois]

Compare as duas opções para o meu caso em uma tabela curta (o que preciso ter instalado, para onde vão os meus dados, quem pode alcançar o servidor, como faço login), depois recomende uma e dê os passos exatos.`,
        zh: `我正在选择如何运行一个MCP服务器，需要你的建议。

服务器：[名称及其功能]
它提供：[本地命令（stdio）/ 远程URL（HTTP）/ 两者都有]
我的环境：[操作系统、客户端、是否已安装Node、Python或Docker]
它会接触的数据：[我电脑上的文件 / 某个云端账号 / 两者都有]

请针对我的情况用一个简短的表格比较这两种方式（我需要安装什么、我的数据会去哪里、谁能访问服务器、我如何登录），然后推荐其中一种并给出确切的步骤。`,
      },
    },
    faq: [
      {
        q: { en: "What does stdio mean?", es: "¿Qué significa stdio?", pt: "O que significa stdio?", zh: "stdio是什么意思？" },
        a: {
          en: "Standard input and output: the basic text channels every program has. The client starts the server on your machine and they exchange messages through those channels, with no network port involved.",
          es: "Entrada y salida estándar: los canales de texto básicos que tiene todo programa. El cliente arranca el servidor en tu máquina e intercambian mensajes por esos canales, sin ningún puerto de red de por medio.",
          pt: "Entrada e saída padrão: os canais de texto básicos que todo programa tem. O cliente inicia o servidor na sua máquina e eles trocam mensagens por esses canais, sem nenhuma porta de rede envolvida.",
          zh: "即标准输入和标准输出：每个程序都具备的基本文本通道。客户端在你的电脑上启动服务器，双方通过这些通道交换消息，不涉及任何网络端口。",
        },
      },
      {
        q: {
          en: "Is a remote MCP server safer than a local one?",
          es: "¿Un servidor MCP remoto es más seguro que uno local?",
          pt: "Um servidor MCP remoto é mais seguro que um local?",
          zh: "远程MCP服务器比本地的更安全吗？",
        },
        a: {
          en: "They carry different risks. A local server can touch your files and runs code on your machine. A remote one cannot, but your requests and the account you sign in with go through someone else's service.",
          es: "Tienen riesgos distintos. Un servidor local puede tocar tus archivos y ejecuta código en tu máquina. Uno remoto no, pero tus pedidos y la cuenta con la que iniciás sesión pasan por el servicio de otro.",
          pt: "Eles têm riscos diferentes. Um servidor local pode tocar os seus arquivos e executa código na sua máquina. Um remoto não, mas os seus pedidos e a conta com que você faz login passam pelo serviço de outra empresa.",
          zh: "两者的风险不同。本地服务器可以接触你的文件，并在你的电脑上运行代码。远程服务器做不到这些，但你的请求和你登录所用的账号都会经过别人的服务。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "ai-prompts-for-developers"],
    relatedTerms: ["mcp", "mcp-server", "mcp-client"],
  }),
];
