// components/mcps/explainCopy.ts — v2.1.1. Copy of the "What is an MCP?"
// dialog on /mcps and of the compatibility levels (lib/mcps/types.ts).

import type { Lang } from "@/lib/domain";
import type { McpCompatLevel } from "@/lib/mcps/types";

type T = Record<Lang, string>;

/**
 * The explainer video (an .mp4 URL on this site, or ""). While it is empty the
 * dialog shows the animated walkthrough alone; set it and a "Video" tab appears.
 */
export const MCP_EXPLAINER_VIDEO = "";
/** Poster frame of the video, shown before it plays. */
export const MCP_EXPLAINER_POSTER = "";

export const MCP_COMPAT_LABELS: Readonly<Record<McpCompatLevel, T>> = {
  config: { es: "Config disponible", en: "Config available", pt: "Config disponível", zh: "提供配置" },
  documented: { es: "Documentado por el autor", en: "Documented by the author", pt: "Documentado pelo autor", zh: "作者已提供说明" },
  tested: { es: "Probado por Promptea", en: "Tested by Promptea", pt: "Testado pelo Promptea", zh: "Promptea已测试" },
};

export const MCP_COMPAT_HINTS: Readonly<Record<McpCompatLevel, T>> = {
  config: {
    es: "Promptea arma la config en el formato que documenta ese cliente. Nadie lo probó ahí todavía.",
    en: "Promptea writes the config in the format that client documents. Nobody has tested it there yet.",
    pt: "O Promptea monta a config no formato que esse cliente documenta. Ninguém testou lá ainda.",
    zh: "Promptea按该客户端文档的格式生成配置。尚未有人在该客户端中测试。",
  },
  documented: {
    es: "El README del servidor trae instrucciones para ese cliente.",
    en: "The server's README has instructions for that client.",
    pt: "O README do servidor traz instruções para esse cliente.",
    zh: "该服务器的README中提供了针对该客户端的说明。",
  },
  tested: {
    es: "Promptea lo conectó en ese cliente con esta misma config y el servidor respondió con sus herramientas. No es una auditoría de seguridad.",
    en: "Promptea connected it in that client with this same config and the server answered with its tools. It is not a security audit.",
    pt: "O Promptea conectou nesse cliente com esta mesma config e o servidor respondeu com suas ferramentas. Não é uma auditoria de segurança.",
    zh: "Promptea已用同一配置在该客户端中连接，服务器返回了其工具列表。这不是安全审计。",
  },
};

export const MCX = {
  open: { es: "¿Qué es un MCP?", en: "What is an MCP?", pt: "O que é um MCP?", zh: "什么是MCP？" },
  title: { es: "¿Qué es un MCP?", en: "What is an MCP?", pt: "O que é um MCP?", zh: "什么是MCP？" },
  close: { es: "Cerrar", en: "Close", pt: "Fechar", zh: "关闭" },
  lede: {
    es: "MCP (Model Context Protocol) es un estándar abierto para conectar una IA con herramientas y datos. Un servidor MCP es un programa chico que le dice a tu IA «estas son las cosas que puedo hacer por vos» y las hace cuando la IA se lo pide.",
    en: "MCP (Model Context Protocol) is an open standard for connecting an AI to tools and data. An MCP server is a small program that tells your AI \"these are the things I can do for you\" and does them when the AI asks.",
    pt: "MCP (Model Context Protocol) é um padrão aberto para conectar uma IA a ferramentas e dados. Um servidor MCP é um programa pequeno que diz à sua IA \"estas são as coisas que posso fazer por você\" e as faz quando a IA pede.",
    zh: "MCP（Model Context Protocol，模型上下文协议）是一个把AI与工具和数据连接起来的开放标准。MCP服务器是一个小程序，它告诉你的AI“这些是我能为你做的事”，并在AI请求时执行。",
  },

  // ── Walkthrough ───────────────────────────────────────────────────────────
  walkTitle: { es: "Cómo funciona, paso a paso", en: "How it works, step by step", pt: "Como funciona, passo a passo", zh: "工作原理，分步说明" },
  tabWalk: { es: "Animación", en: "Animation", pt: "Animação", zh: "动画" },
  tabVideo: { es: "Video", en: "Video", pt: "Vídeo", zh: "视频" },
  you: { es: "Vos", en: "You", pt: "Você", zh: "你" },
  ai: { es: "Tu IA", en: "Your AI", pt: "Sua IA", zh: "你的AI" },
  server: { es: "Servidor MCP", en: "MCP server", pt: "Servidor MCP", zh: "MCP服务器" },
  service: { es: "Tus datos", en: "Your data", pt: "Seus dados", zh: "你的数据" },
  stepOf: { es: "Paso {n} de {total}", en: "Step {n} of {total}", pt: "Passo {n} de {total}", zh: "第{n}步，共{total}步" },
  prev: { es: "Anterior", en: "Previous", pt: "Anterior", zh: "上一步" },
  next: { es: "Siguiente", en: "Next", pt: "Próximo", zh: "下一步" },
  play: { es: "Reproducir", en: "Play", pt: "Reproduzir", zh: "播放" },
  pause: { es: "Pausar", en: "Pause", pt: "Pausar", zh: "暂停" },
  s1Title: { es: "Le pedís algo a tu IA", en: "You ask your AI for something", pt: "Você pede algo à sua IA", zh: "你向AI提出请求" },
  s1Body: {
    es: "En lenguaje natural, como siempre. Por ejemplo: «¿Qué tareas tengo abiertas en el proyecto?».",
    en: "In plain language, as always. For example: \"Which tasks are open in the project?\".",
    pt: "Em linguagem natural, como sempre. Por exemplo: \"Quais tarefas estão abertas no projeto?\".",
    zh: "像平常一样用自然语言。例如：“项目里有哪些未完成的任务？”",
  },
  s1Bubble: { es: "¿Qué tareas tengo abiertas?", en: "Which tasks are open?", pt: "Quais tarefas estão abertas?", zh: "有哪些未完成的任务？" },
  s2Title: { es: "La IA mira qué herramientas tiene", en: "The AI looks at the tools it has", pt: "A IA vê quais ferramentas tem", zh: "AI查看自己有哪些工具" },
  s2Body: {
    es: "Cada servidor MCP conectado le pasa una lista: el nombre de cada herramienta, para qué sirve y qué datos necesita. La IA elige la que resuelve tu pedido.",
    en: "Each connected MCP server hands over a list: each tool's name, what it is for and what data it needs. The AI picks the one that solves your request.",
    pt: "Cada servidor MCP conectado entrega uma lista: o nome de cada ferramenta, para que serve e que dados precisa. A IA escolhe a que resolve o seu pedido.",
    zh: "每个已连接的MCP服务器都会提供一份清单：每个工具的名称、用途和所需数据。AI从中选出能解决你请求的那个。",
  },
  s3Title: { es: "Llama a la herramienta", en: "It calls the tool", pt: "Ela chama a ferramenta", zh: "调用工具" },
  s3Body: {
    es: "La IA le manda al servidor el nombre de la herramienta y los datos. Muchos clientes te piden permiso antes de cada llamada.",
    en: "The AI sends the server the tool's name and the data. Many clients ask your permission before each call.",
    pt: "A IA envia ao servidor o nome da ferramenta e os dados. Muitos clientes pedem sua permissão antes de cada chamada.",
    zh: "AI把工具名称和数据发给服务器。许多客户端在每次调用前都会征求你的许可。",
  },
  s4Title: { es: "El servidor hace el trabajo y responde", en: "The server does the work and answers", pt: "O servidor faz o trabalho e responde", zh: "服务器完成工作并返回结果" },
  s4Body: {
    es: "Lee el archivo, consulta la API o busca en la base, y devuelve el resultado. La IA te contesta con datos reales, no de memoria.",
    en: "It reads the file, calls the API or queries the database, and returns the result. The AI answers you with real data, not from memory.",
    pt: "Lê o arquivo, consulta a API ou busca no banco, e devolve o resultado. A IA responde com dados reais, não de memória.",
    zh: "它读取文件、调用API或查询数据库，然后返回结果。AI用真实数据回答你，而不是凭记忆。",
  },
  s4Bubble: { es: "Tenés 3 tareas abiertas. La más vieja es…", en: "You have 3 open tasks. The oldest is…", pt: "Você tem 3 tarefas abertas. A mais antiga é…", zh: "你有3个未完成的任务。最早的是……" },

  // ── What for ──────────────────────────────────────────────────────────────
  usesTitle: { es: "Para qué se usa", en: "What it is used for", pt: "Para que serve", zh: "用途" },
  use1: {
    es: "Que la IA lea y edite archivos de una carpeta que vos elegís.",
    en: "Let the AI read and edit files in a folder you choose.",
    pt: "Deixar a IA ler e editar arquivos de uma pasta que você escolhe.",
    zh: "让AI读取和编辑你指定文件夹中的文件。",
  },
  use2: {
    es: "Que consulte servicios que ya usás: repositorios, documentación, bases de datos, tu gestor de tareas.",
    en: "Let it query services you already use: repositories, documentation, databases, your task tracker.",
    pt: "Deixar que consulte serviços que você já usa: repositórios, documentação, bancos de dados, seu gestor de tarefas.",
    zh: "让它查询你已在使用的服务：代码仓库、文档、数据库、任务管理工具。",
  },
  use3: {
    es: "Que haga cosas por vos: abrir un navegador, crear un issue, mandar un aviso.",
    en: "Let it do things for you: open a browser, create an issue, send a notification.",
    pt: "Deixar que faça coisas por você: abrir um navegador, criar uma issue, enviar um aviso.",
    zh: "让它替你做事：打开浏览器、创建issue、发送通知。",
  },

  // ── Install ───────────────────────────────────────────────────────────────
  installTitle: { es: "Cómo se instala", en: "How to install one", pt: "Como instalar", zh: "如何安装" },
  i1: {
    es: "Elegí un servidor del directorio y fijate qué herramientas trae.",
    en: "Pick a server in the directory and check which tools it has.",
    pt: "Escolha um servidor no diretório e veja quais ferramentas ele traz.",
    zh: "在目录中选择一个服务器，看看它有哪些工具。",
  },
  i2: {
    es: "En su ficha, copiá la config de tu cliente (Claude Code, Cursor, VS Code…): es un comando o unas líneas en un archivo.",
    en: "On its page, copy the config for your client (Claude Code, Cursor, VS Code…): it is one command or a few lines in a file.",
    pt: "Na página dele, copie a config do seu cliente (Claude Code, Cursor, VS Code…): é um comando ou algumas linhas em um arquivo.",
    zh: "在它的页面上复制适用于你的客户端（Claude Code、Cursor、VS Code……）的配置：一条命令或文件中的几行内容。",
  },
  i3: {
    es: "Reiniciá el cliente y pedile algo. Si necesita una clave, va en tu máquina, nunca en Promptea.",
    en: "Restart the client and ask it for something. If it needs a key, the key stays on your machine, never on Promptea.",
    pt: "Reinicie o cliente e peça algo. Se precisar de uma chave, ela fica na sua máquina, nunca no Promptea.",
    zh: "重启客户端并向它提出请求。如果需要密钥，密钥保存在你的电脑上，绝不会经过Promptea。",
  },
  safety: {
    es: "Un servidor MCP corre con tus permisos: instalá solo los que entiendas y revisá su repositorio antes.",
    en: "An MCP server runs with your permissions: install only the ones you understand and check their repository first.",
    pt: "Um servidor MCP roda com as suas permissões: instale só os que você entende e confira o repositório antes.",
    zh: "MCP服务器以你的权限运行：只安装你了解的服务器，并事先查看其代码仓库。",
  },
  ctaBrowse: { es: "Ver el directorio", en: "Browse the directory", pt: "Ver o diretório", zh: "浏览目录" },
  ctaLab: { es: "Crear el mío en el Lab", en: "Build mine in the Lab", pt: "Criar o meu no Lab", zh: "在Lab中创建我的" },

  // ── Compatibility ─────────────────────────────────────────────────────────
  compatTitle: { es: "Qué significa cada nivel", en: "What each level means", pt: "O que significa cada nível", zh: "各级别的含义" },
  compatFor: { es: "Compatibilidad con {client}", en: "Compatibility with {client}", pt: "Compatibilidade com {client}", zh: "与{client}的兼容性" },
  chatgptRemote: {
    es: "En ChatGPT (web; planes Business, Enterprise y Edu): Plugins → + → «Add custom MCP server», y pegá esta URL. Revisado el 15/12/2026.",
    en: "In ChatGPT (web; Business, Enterprise and Edu plans): Plugins → + → \"Add custom MCP server\", and paste this URL. Checked on 2026-12-15.",
    pt: "No ChatGPT (web; planos Business, Enterprise e Edu): Plugins → + → \"Add custom MCP server\", e cole esta URL. Verificado em 15/12/2026.",
    zh: "在ChatGPT（网页版；Business、Enterprise和Edu方案）中：Plugins → + → “Add custom MCP server”，然后粘贴此URL。核对日期：2026-12-15。",
  },
} as const satisfies Record<string, T>;
