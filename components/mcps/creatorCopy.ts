// components/mcps/creatorCopy.ts — v2.1.0. The MCP creator's (/mcps/new)
// interface strings, in the four interface languages. Spanish uses voseo.

import type { Lang } from "@/lib/domain";
import type { ParamType } from "@/lib/mcps/creator/spec";
import type { SuggestNotice } from "@/lib/mcps/creator/suggest";

type T = Record<Lang, string>;

export const PARAM_TYPE_LABELS: Record<ParamType, T> = {
  string: { es: "Texto", en: "Text", pt: "Texto", zh: "文本" },
  number: { es: "Número", en: "Number", pt: "Número", zh: "数字" },
  integer: { es: "Número entero", en: "Whole number", pt: "Número inteiro", zh: "整数" },
  boolean: { es: "Sí / no", en: "Yes / no", pt: "Sim / não", zh: "是 / 否" },
  enum: { es: "Opción de una lista", en: "One of a list", pt: "Opção de uma lista", zh: "列表中的选项" },
  "string[]": { es: "Lista de textos", en: "List of texts", pt: "Lista de textos", zh: "文本列表" },
};

export const SUGGEST_NOTICE_TEXT: Record<SuggestNotice | "rate", T> = {
  no_ai: {
    es: "Las sugerencias con IA no están disponibles ahora. Escribí las herramientas vos: arrancamos con una vacía.",
    en: "AI suggestions are not available right now. Write the tools yourself: here is an empty one to start.",
    pt: "As sugestões com IA não estão disponíveis agora. Escreva as ferramentas você mesmo: começamos com uma vazia.",
    zh: "AI建议暂时不可用。请自己填写工具：我们先给你一个空白工具。",
  },
  budget: {
    es: "Las sugerencias con IA llegaron a su límite de hoy. Escribí las herramientas vos o probá mañana.",
    en: "AI suggestions reached today's limit. Write the tools yourself or try again tomorrow.",
    pt: "As sugestões com IA chegaram ao limite de hoje. Escreva as ferramentas você mesmo ou tente amanhã.",
    zh: "今天的AI建议已达上限。请自己填写工具，或明天再试。",
  },
  quota: {
    es: "Ya usaste las sugerencias con IA de hoy. Podés seguir escribiendo las herramientas a mano.",
    en: "You have used today's AI suggestions. You can keep writing the tools by hand.",
    pt: "Você já usou as sugestões com IA de hoje. Pode continuar escrevendo as ferramentas à mão.",
    zh: "你今天的AI建议次数已用完。你仍可以手动填写工具。",
  },
  busy: {
    es: "La IA está ocupada. Probá de nuevo en un rato o escribí las herramientas vos.",
    en: "The AI is busy. Try again in a while or write the tools yourself.",
    pt: "A IA está ocupada. Tente de novo daqui a pouco ou escreva as ferramentas você mesmo.",
    zh: "AI正忙。请稍后再试，或自己填写工具。",
  },
  unusable: {
    es: "No salieron herramientas útiles para esa descripción. Probá contar con más detalle qué tiene que hacer, o escribilas vos.",
    en: "No usable tools came out of that description. Try saying in more detail what it should do, or write them yourself.",
    pt: "Não saíram ferramentas úteis para essa descrição. Tente contar com mais detalhes o que ele deve fazer, ou escreva-as você mesmo.",
    zh: "这个描述没有生成可用的工具。请更详细地说明它要做什么，或自己填写。",
  },
  error: {
    es: "Algo falló al pedir las sugerencias. Escribí las herramientas vos o probá de nuevo.",
    en: "Something failed while asking for suggestions. Write the tools yourself or try again.",
    pt: "Algo falhou ao pedir as sugestões. Escreva as ferramentas você mesmo ou tente de novo.",
    zh: "获取建议时出错。请自己填写工具，或重试。",
  },
  rate: {
    es: "Demasiados pedidos seguidos. Esperá un minuto y probá de nuevo.",
    en: "Too many requests in a row. Wait a minute and try again.",
    pt: "Pedidos demais seguidos. Espere um minuto e tente de novo.",
    zh: "请求过于频繁。请等一分钟再试。",
  },
};

export const MCC = {
  title: { es: "Creá tu servidor MCP", en: "Create your MCP server", pt: "Crie seu servidor MCP", zh: "创建你的MCP服务器" },
  short: { es: "Crear un MCP", en: "Create an MCP", pt: "Criar um MCP", zh: "创建MCP" },
  lede: {
    es: "Contá qué tiene que hacer, definí sus herramientas y descargá un servidor MCP en TypeScript con el SDK oficial, listo para compilar, más un prompt para terminarlo en Claude Code.",
    en: "Say what it should do, define its tools and download a TypeScript MCP server on the official SDK, ready to build, plus a prompt to finish it in Claude Code.",
    pt: "Conte o que ele deve fazer, defina as ferramentas e baixe um servidor MCP em TypeScript com o SDK oficial, pronto para compilar, mais um prompt para terminá-lo no Claude Code.",
    zh: "说明它要做什么、定义它的工具，然后下载一个基于官方SDK的TypeScript MCP服务器，可直接编译，并附带一个在Claude Code中完成它的提示词。",
  },
  metaDescription: {
    es: "Generá el esqueleto de un servidor MCP en TypeScript con el SDK oficial: describilo, definí herramientas y parámetros, y descargalo en zip con un prompt para Claude Code.",
    en: "Generate a TypeScript MCP server skeleton on the official SDK: describe it, define tools and parameters, and download a zip with a prompt for Claude Code.",
    pt: "Gere o esqueleto de um servidor MCP em TypeScript com o SDK oficial: descreva, defina ferramentas e parâmetros e baixe em zip com um prompt para o Claude Code.",
    zh: "用官方SDK生成TypeScript MCP服务器骨架：描述它，定义工具和参数，下载zip并附带Claude Code提示词。",
  },
  steps: { es: "Pasos", en: "Steps", pt: "Etapas", zh: "步骤" },
  step1: { es: "Describilo", en: "Describe it", pt: "Descreva", zh: "描述" },
  step2: { es: "Herramientas", en: "Tools", pt: "Ferramentas", zh: "工具" },
  step3: { es: "Descargá", en: "Download", pt: "Baixe", zh: "下载" },
  stepOf: { es: "Paso {n} de 3", en: "Step {n} of 3", pt: "Etapa {n} de 3", zh: "第{n}步，共3步" },

  ideaLabel: { es: "¿Qué tiene que hacer tu servidor?", en: "What should your server do?", pt: "O que seu servidor deve fazer?", zh: "你的服务器要做什么？" },
  ideaHint: {
    es: "Contá qué servicio o datos usa y qué acciones necesitás. Por ejemplo: «Leer y crear issues en mis repositorios de GitHub».",
    en: "Say which service or data it uses and which actions you need. For example: \"Read and create issues in my GitHub repositories\".",
    pt: "Conte qual serviço ou dados ele usa e quais ações você precisa. Por exemplo: \"Ler e criar issues nos meus repositórios do GitHub\".",
    zh: "说明它使用哪个服务或数据，以及你需要哪些操作。例如：「读取并创建我的GitHub仓库中的issue」。",
  },
  ideaPlaceholder: {
    es: "Consultar el stock y los pedidos de mi tienda, y avisarme de los que vienen demorados.",
    en: "Check my store's stock and orders, and flag the ones running late.",
    pt: "Consultar o estoque e os pedidos da minha loja e avisar os que estão atrasados.",
    zh: "查询我店铺的库存和订单，并标出延误的订单。",
  },
  ideaShort: {
    es: "Escribí al menos {n} caracteres.",
    en: "Write at least {n} characters.",
    pt: "Escreva pelo menos {n} caracteres.",
    zh: "至少写{n}个字符。",
  },
  suggest: { es: "Sugerir herramientas con IA", en: "Suggest tools with AI", pt: "Sugerir ferramentas com IA", zh: "用AI建议工具" },
  suggesting: { es: "Pensando las herramientas…", en: "Thinking up the tools…", pt: "Pensando nas ferramentas…", zh: "正在构思工具…" },
  manual: { es: "Las escribo yo", en: "I'll write them", pt: "Eu escrevo", zh: "我自己写" },
  example: { es: "Ver un ejemplo", en: "See an example", pt: "Ver um exemplo", zh: "看一个示例" },
  aiPrivacy: {
    es: "Si pedís sugerencias, tu descripción va a Claude para armarlas y no se guarda. Todo lo demás pasa en tu navegador.",
    en: "If you ask for suggestions, your description goes to Claude to draft them and is not stored. Everything else happens in your browser.",
    pt: "Se você pedir sugestões, sua descrição vai para o Claude montá-las e não é guardada. Todo o resto acontece no seu navegador.",
    zh: "如果你请求建议，你的描述会发送给Claude来生成，不会被保存。其他一切都在你的浏览器中完成。",
  },
  suggested: {
    es: "{n} herramientas sugeridas. Revisalas y cambiá lo que haga falta.",
    en: "{n} tools suggested. Check them and change whatever you need.",
    pt: "{n} ferramentas sugeridas. Revise e mude o que for preciso.",
    zh: "已建议{n}个工具。请检查并按需修改。",
  },

  serverTitle: { es: "Servidor", en: "Server", pt: "Servidor", zh: "服务器" },
  name: { es: "Nombre del paquete", en: "Package name", pt: "Nome do pacote", zh: "包名" },
  nameHint: {
    es: "Minúsculas, números y guiones (clima-mcp). También es su nombre en la config de cada cliente.",
    en: "Lowercase letters, digits and hyphens (weather-mcp). Also its name in each client's config.",
    pt: "Minúsculas, números e hifens (clima-mcp). Também é o nome na configuração de cada cliente.",
    zh: "小写字母、数字和连字符（weather-mcp）。也是它在每个客户端配置中的名称。",
  },
  description: { es: "Descripción", en: "Description", pt: "Descrição", zh: "描述" },
  descriptionHint: {
    es: "Una oración sobre qué le permite hacer al asistente. Va como instrucciones del servidor.",
    en: "One sentence on what it lets the assistant do. Sent as the server's instructions.",
    pt: "Uma frase sobre o que ele permite ao assistente fazer. Vai como instruções do servidor.",
    zh: "用一句话说明它让助手能做什么。会作为服务器的说明发送。",
  },
  env: { es: "Variables de entorno", en: "Environment variables", pt: "Variáveis de ambiente", zh: "环境变量" },
  envHint: {
    es: "Solo los nombres, separados por coma (WEATHER_API_KEY). Nunca pongas valores acá.",
    en: "Names only, separated by commas (WEATHER_API_KEY). Never put values here.",
    pt: "Só os nomes, separados por vírgula (WEATHER_API_KEY). Nunca coloque valores aqui.",
    zh: "只写名称，用逗号分隔（WEATHER_API_KEY）。不要在这里填写值。",
  },
  toolsTitle: { es: "Herramientas", en: "Tools", pt: "Ferramentas", zh: "工具" },
  toolsHint: {
    es: "Cada herramienta es una acción que el asistente puede llamar. Nombres en snake_case (get_forecast); parámetros en camelCase (startDate).",
    en: "Each tool is an action the assistant can call. Names in snake_case (get_forecast); parameters in camelCase (startDate).",
    pt: "Cada ferramenta é uma ação que o assistente pode chamar. Nomes em snake_case (get_forecast); parâmetros em camelCase (startDate).",
    zh: "每个工具都是助手可以调用的一个操作。工具名用snake_case（get_forecast）；参数名用camelCase（startDate）。",
  },
  toolN: { es: "Herramienta {n}", en: "Tool {n}", pt: "Ferramenta {n}", zh: "工具{n}" },
  toolName: { es: "Nombre", en: "Name", pt: "Nome", zh: "名称" },
  toolDescription: { es: "Qué hace y qué devuelve", en: "What it does and returns", pt: "O que faz e devolve", zh: "作用和返回内容" },
  readOnly: { es: "Solo lectura: no cambia nada", en: "Read-only: changes nothing", pt: "Somente leitura: não muda nada", zh: "只读：不做任何修改" },
  params: { es: "Parámetros", en: "Parameters", pt: "Parâmetros", zh: "参数" },
  noParams: { es: "Sin parámetros.", en: "No parameters.", pt: "Sem parâmetros.", zh: "无参数。" },
  paramN: { es: "Parámetro {n}", en: "Parameter {n}", pt: "Parâmetro {n}", zh: "参数{n}" },
  paramName: { es: "Nombre", en: "Name", pt: "Nome", zh: "名称" },
  paramType: { es: "Tipo", en: "Type", pt: "Tipo", zh: "类型" },
  paramRequired: { es: "Obligatorio", en: "Required", pt: "Obrigatório", zh: "必填" },
  paramDescription: { es: "Descripción", en: "Description", pt: "Descrição", zh: "描述" },
  enumValues: { es: "Valores, separados por coma", en: "Values, separated by commas", pt: "Valores, separados por vírgula", zh: "可选值，用逗号分隔" },
  addParam: { es: "Agregar parámetro", en: "Add parameter", pt: "Adicionar parâmetro", zh: "添加参数" },
  removeParam: { es: "Quitar", en: "Remove", pt: "Remover", zh: "移除" },
  addTool: { es: "Agregar herramienta", en: "Add tool", pt: "Adicionar ferramenta", zh: "添加工具" },
  removeTool: { es: "Quitar herramienta", en: "Remove tool", pt: "Remover ferramenta", zh: "移除工具" },
  back: { es: "Atrás", en: "Back", pt: "Voltar", zh: "返回" },
  generate: { es: "Generar el proyecto", en: "Generate the project", pt: "Gerar o projeto", zh: "生成项目" },
  errSpec: {
    es: "Revisá los campos marcados: {n} para corregir.",
    en: "Check the highlighted fields: {n} to fix.",
    pt: "Revise os campos marcados: {n} para corrigir.",
    zh: "请检查标出的字段：有{n}处需要修改。",
  },
  errDuplicate: {
    es: "Hay nombres repetidos: cada herramienta, parámetro y variable tiene que tener el suyo.",
    en: "Some names repeat: every tool, parameter and variable needs its own.",
    pt: "Há nomes repetidos: cada ferramenta, parâmetro e variável precisa do seu.",
    zh: "有重复的名称：每个工具、参数和变量都需要唯一的名称。",
  },

  readyTitle: { es: "Tu servidor está listo", en: "Your server is ready", pt: "Seu servidor está pronto", zh: "你的服务器已就绪" },
  readyLede: {
    es: "{files} archivos y {tools} herramientas. Cada herramienta responde «not implemented» hasta que escribas su lógica.",
    en: "{files} files and {tools} tools. Each tool answers \"not implemented\" until you write its logic.",
    pt: "{files} arquivos e {tools} ferramentas. Cada ferramenta responde \"not implemented\" até você escrever a lógica.",
    zh: "{files}个文件，{tools}个工具。在你写好逻辑之前，每个工具都会返回“not implemented”。",
  },
  download: { es: "Descargar .zip", en: "Download .zip", pt: "Baixar .zip", zh: "下载 .zip" },
  downloaded: { es: "Descargado", en: "Downloaded", pt: "Baixado", zh: "已下载" },
  localNote: {
    es: "El zip se arma en tu navegador: nada se sube a Promptea.",
    en: "The zip is built in your browser: nothing is uploaded to Promptea.",
    pt: "O zip é montado no seu navegador: nada é enviado ao Promptea.",
    zh: "zip在你的浏览器中生成：不会上传任何内容到Promptea。",
  },
  filesTitle: { es: "Archivos", en: "Files", pt: "Arquivos", zh: "文件" },
  promptTitle: { es: "Prompt para Claude Code", en: "Prompt for Claude Code", pt: "Prompt para o Claude Code", zh: "Claude Code提示词" },
  promptHint: {
    es: "Abrí la carpeta en Claude Code y pegalo: implementa las herramientas, compila y te cuenta qué falta.",
    en: "Open the folder in Claude Code and paste it: it implements the tools, builds and tells you what is left.",
    pt: "Abra a pasta no Claude Code e cole: ele implementa as ferramentas, compila e conta o que falta.",
    zh: "在Claude Code中打开该文件夹并粘贴：它会实现工具、编译，并告诉你还剩什么。",
  },
  copyPrompt: { es: "Copiar prompt", en: "Copy prompt", pt: "Copiar prompt", zh: "复制提示词" },
  copied: { es: "Copiado", en: "Copied", pt: "Copiado", zh: "已复制" },
  nextTitle: { es: "Próximos pasos", en: "Next steps", pt: "Próximos passos", zh: "后续步骤" },
  next1: { es: "Descomprimí el zip donde guardás tus proyectos.", en: "Unzip it where you keep your projects.", pt: "Descompacte o zip onde você guarda seus projetos.", zh: "把zip解压到你存放项目的位置。" },
  next2: { es: "Instalá y compilá:", en: "Install and build:", pt: "Instale e compile:", zh: "安装并编译：" },
  next3: {
    es: "Abrí la carpeta en Claude Code y pegá el prompt.",
    en: "Open the folder in Claude Code and paste the prompt.",
    pt: "Abra a pasta no Claude Code e cole o prompt.",
    zh: "在Claude Code中打开该文件夹并粘贴提示词。",
  },
  next4: {
    es: "Sumalo a tu cliente con la config del README (Claude Code, Cursor, VS Code y más).",
    en: "Add it to your client with the config in the README (Claude Code, Cursor, VS Code and more).",
    pt: "Adicione ao seu cliente com a configuração do README (Claude Code, Cursor, VS Code e mais).",
    zh: "用README中的配置把它添加到你的客户端（Claude Code、Cursor、VS Code等）。",
  },
  edit: { es: "Volver a editar", en: "Back to editing", pt: "Voltar a editar", zh: "返回编辑" },
  startOver: { es: "Empezar de nuevo", en: "Start over", pt: "Começar de novo", zh: "重新开始" },

  asideTitle: { es: "Qué genera", en: "What you get", pt: "O que é gerado", zh: "生成内容" },
  asideBody: {
    es: "Un proyecto en TypeScript con el SDK oficial de MCP (@modelcontextprotocol/server) y zod: corre local por stdio, valida cada llamada con el esquema de cada herramienta y marca las de solo lectura. Trae README con la config para cada cliente y un CLAUDE.md con las reglas para terminarlo.",
    en: "A TypeScript project on the official MCP SDK (@modelcontextprotocol/server) and zod: it runs locally over stdio, validates every call against each tool's schema and marks the read-only ones. It comes with a README with the config for each client and a CLAUDE.md with the rules for finishing it.",
    pt: "Um projeto em TypeScript com o SDK oficial de MCP (@modelcontextprotocol/server) e zod: roda localmente via stdio, valida cada chamada com o esquema de cada ferramenta e marca as somente leitura. Vem com README com a configuração para cada cliente e um CLAUDE.md com as regras para terminá-lo.",
    zh: "一个基于官方MCP SDK（@modelcontextprotocol/server）和zod的TypeScript项目：通过stdio在本地运行，按每个工具的模式校验每次调用，并标记只读工具。附带含各客户端配置的README，以及写有完成规则的CLAUDE.md。",
  },
  asideSafetyTitle: { es: "Tus claves, en tu máquina", en: "Your keys stay on your machine", pt: "Suas chaves, na sua máquina", zh: "密钥留在你的电脑上" },
  asideSafety: {
    es: "El servidor lee las claves de variables de entorno que configurás en tu cliente. No escribas valores en el código ni en esta página.",
    en: "The server reads keys from environment variables you set in your client. Never write values in the code or on this page.",
    pt: "O servidor lê as chaves de variáveis de ambiente que você configura no cliente. Não escreva valores no código nem nesta página.",
    zh: "服务器从你在客户端中设置的环境变量读取密钥。不要在代码或本页面中填写值。",
  },

  // On the directory
  ctaTitle: { es: "¿No está el que necesitás?", en: "Can't find the one you need?", pt: "Não encontrou o que precisa?", zh: "找不到你需要的？" },
  ctaBody: {
    es: "Armá el tuyo: describí qué tiene que hacer, definí las herramientas y descargá un servidor en TypeScript listo para terminar en Claude Code.",
    en: "Build your own: describe what it should do, define the tools and download a TypeScript server ready to finish in Claude Code.",
    pt: "Monte o seu: descreva o que ele deve fazer, defina as ferramentas e baixe um servidor em TypeScript pronto para terminar no Claude Code.",
    zh: "自己动手：描述它要做什么、定义工具，下载一个可在Claude Code中完成的TypeScript服务器。",
  },
} satisfies Record<string, T>;
