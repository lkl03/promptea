// lib/mcps/creator/blocks.ts
//
// v2.1.1 — the MCP Lab's blocks: the predefined kinds of tool a visitor drags
// onto the canvas (read a file, call an API, search…). A block is only a
// starting definition: a tool name, a description, its parameters, whether it
// is read-only, the environment variables it usually needs, and a short note
// on how to implement it safely. Dropping one adds that tool to the spec, and
// everything in it can then be edited.
//
// The note travels with the tool (CreatorTool.kind): it becomes a comment over
// the tool's function in the generated src/tools.ts and a line of the prompt
// that finishes the project. The generated function is still a stub: a block
// does not write the tool's logic.
//
// Pure data: safe on the client. No network, no AI.

import type { Lang } from "@/lib/domain";
import { BLOCK_KINDS, CREATOR_TOOL_RE, type BlockKind, type CreatorParam, type CreatorTool } from "./spec";

export { BLOCK_KINDS, type BlockKind };

export const isBlockKind = (v: unknown): v is BlockKind => typeof v === "string" && (BLOCK_KINDS as readonly string[]).includes(v);

type T = Record<Lang, string>;

type BlockParam = Omit<CreatorParam, "description"> & { description: T };

export type BlockDef = {
  kind: BlockKind;
  label: T;
  /** One line under the label, in the palette. */
  blurb: T;
  tool: { name: string; description: T; readOnly: boolean; params: BlockParam[] };
  /** Environment variables this kind of tool usually reads (names only). */
  env: string[];
  /** How to implement it safely: a comment in the generated code and a line of the finish prompt. */
  note: T;
};

export const BLOCKS: Readonly<Record<BlockKind, BlockDef>> = {
  read_file: {
    kind: "read_file",
    label: { es: "Leer archivo", en: "Read a file", pt: "Ler arquivo", zh: "读取文件" },
    blurb: { es: "Devuelve el contenido de un archivo.", en: "Returns the contents of a file.", pt: "Devolve o conteúdo de um arquivo.", zh: "返回文件内容。" },
    tool: {
      name: "read_file",
      description: {
        es: "Lee un archivo de texto de la carpeta permitida y devuelve su contenido.",
        en: "Reads a text file from the allowed folder and returns its contents.",
        pt: "Lê um arquivo de texto da pasta permitida e devolve o conteúdo.",
        zh: "读取允许文件夹中的文本文件并返回其内容。",
      },
      readOnly: true,
      params: [
        { name: "path", type: "string", required: true, description: { es: "Ruta del archivo, relativa a la carpeta permitida", en: "File path, relative to the allowed folder", pt: "Caminho do arquivo, relativo à pasta permitida", zh: "文件路径，相对于允许的文件夹" } },
      ],
    },
    env: ["ROOT_DIR"],
    note: {
      es: "Resolvé la ruta dentro de ROOT_DIR y rechazá cualquiera que salga de esa carpeta (.., rutas absolutas, enlaces simbólicos). Poné un tope al tamaño que devolvés.",
      en: "Resolve the path inside ROOT_DIR and refuse any that leaves that folder (.., absolute paths, symlinks). Cap the size you return.",
      pt: "Resolva o caminho dentro de ROOT_DIR e recuse qualquer um que saia dessa pasta (.., caminhos absolutos, links simbólicos). Limite o tamanho devolvido.",
      zh: "在 ROOT_DIR 内解析路径，拒绝任何超出该文件夹的路径（..、绝对路径、符号链接）。限制返回内容的大小。",
    },
  },
  write_file: {
    kind: "write_file",
    label: { es: "Escribir archivo", en: "Write a file", pt: "Escrever arquivo", zh: "写入文件" },
    blurb: { es: "Crea o reemplaza un archivo.", en: "Creates or replaces a file.", pt: "Cria ou substitui um arquivo.", zh: "创建或替换文件。" },
    tool: {
      name: "write_file",
      description: {
        es: "Crea un archivo de texto en la carpeta permitida, o reemplaza su contenido.",
        en: "Creates a text file in the allowed folder, or replaces its contents.",
        pt: "Cria um arquivo de texto na pasta permitida, ou substitui o conteúdo.",
        zh: "在允许的文件夹中创建文本文件，或替换其内容。",
      },
      readOnly: false,
      params: [
        { name: "path", type: "string", required: true, description: { es: "Ruta del archivo, relativa a la carpeta permitida", en: "File path, relative to the allowed folder", pt: "Caminho do arquivo, relativo à pasta permitida", zh: "文件路径，相对于允许的文件夹" } },
        { name: "content", type: "string", required: true, description: { es: "Texto a guardar", en: "Text to save", pt: "Texto a salvar", zh: "要保存的文本" } },
      ],
    },
    env: ["ROOT_DIR"],
    note: {
      es: "Escribí solo dentro de ROOT_DIR, con la misma validación de ruta que para leer. Decí en la respuesta qué archivo se creó o se reemplazó.",
      en: "Write only inside ROOT_DIR, with the same path check as for reading. Say in the answer which file was created or replaced.",
      pt: "Escreva apenas dentro de ROOT_DIR, com a mesma validação de caminho da leitura. Diga na resposta qual arquivo foi criado ou substituído.",
      zh: "只在 ROOT_DIR 内写入，路径校验与读取相同。在返回结果中说明创建或替换了哪个文件。",
    },
  },
  call_api: {
    kind: "call_api",
    label: { es: "Llamar API", en: "Call an API", pt: "Chamar API", zh: "调用API" },
    blurb: { es: "Pide datos a un servicio web.", en: "Asks a web service for data.", pt: "Pede dados a um serviço web.", zh: "向网络服务请求数据。" },
    tool: {
      name: "call_api",
      description: {
        es: "Consulta la API y devuelve el resultado resumido en JSON.",
        en: "Queries the API and returns the result as trimmed JSON.",
        pt: "Consulta a API e devolve o resultado resumido em JSON.",
        zh: "查询API并以精简的JSON返回结果。",
      },
      readOnly: true,
      params: [
        { name: "resource", type: "string", required: true, description: { es: "Qué pedir, por ejemplo el id o el nombre del recurso", en: "What to ask for, for example the resource id or name", pt: "O que pedir, por exemplo o id ou o nome do recurso", zh: "要请求的内容，例如资源的id或名称" } },
        { name: "limit", type: "integer", required: false, description: { es: "Cuántos resultados, como mucho", en: "How many results at most", pt: "Quantos resultados, no máximo", zh: "最多返回多少条结果" } },
      ],
    },
    env: ["API_KEY"],
    note: {
      es: "Usá fetch contra una URL base fija (no una URL que mande el modelo), con la clave de requireEnv(\"API_KEY\") en un header, un timeout y un tope al tamaño de la respuesta. Devolvé solo los campos útiles.",
      en: "Use fetch against a fixed base URL (not a URL sent by the model), with the key from requireEnv(\"API_KEY\") in a header, a timeout and a cap on the response size. Return only the useful fields.",
      pt: "Use fetch contra uma URL base fixa (não uma URL enviada pelo modelo), com a chave de requireEnv(\"API_KEY\") em um header, um timeout e um limite para o tamanho da resposta. Devolva apenas os campos úteis.",
      zh: "用 fetch 请求固定的基础URL（不要使用模型传入的URL），把 requireEnv(\"API_KEY\") 取得的密钥放在请求头中，设置超时并限制响应大小。只返回有用的字段。",
    },
  },
  search: {
    kind: "search",
    label: { es: "Buscar", en: "Search", pt: "Buscar", zh: "搜索" },
    blurb: { es: "Encuentra elementos por texto.", en: "Finds items by text.", pt: "Encontra itens por texto.", zh: "按文本查找条目。" },
    tool: {
      name: "search",
      description: {
        es: "Busca por texto y devuelve los resultados más relevantes, con su id y un resumen.",
        en: "Searches by text and returns the most relevant results, each with its id and a summary.",
        pt: "Busca por texto e devolve os resultados mais relevantes, com id e um resumo.",
        zh: "按文本搜索并返回最相关的结果，每条附带id和摘要。",
      },
      readOnly: true,
      params: [
        { name: "query", type: "string", required: true, description: { es: "Qué buscar", en: "What to search for", pt: "O que buscar", zh: "搜索内容" } },
        { name: "limit", type: "integer", required: false, description: { es: "Cuántos resultados, de 1 a 20", en: "How many results, 1 to 20", pt: "Quantos resultados, de 1 a 20", zh: "返回多少条结果，1到20" } },
      ],
    },
    env: [],
    note: {
      es: "Devolvé pocos resultados (un tope fijo aunque pidan más), cada uno con un id estable que otra herramienta pueda usar para traer el detalle.",
      en: "Return few results (a fixed cap even when more are asked for), each with a stable id another tool can use to fetch the detail.",
      pt: "Devolva poucos resultados (um limite fixo mesmo que peçam mais), cada um com um id estável que outra ferramenta possa usar para trazer o detalhe.",
      zh: "只返回少量结果（即使请求更多也设固定上限），每条带有稳定的id，供其他工具获取详情。",
    },
  },
  fetch_page: {
    kind: "fetch_page",
    label: { es: "Traer página web", en: "Fetch a web page", pt: "Buscar página web", zh: "抓取网页" },
    blurb: { es: "Lee una URL pública como texto.", en: "Reads a public URL as text.", pt: "Lê uma URL pública como texto.", zh: "把公开URL读取为文本。" },
    tool: {
      name: "fetch_page",
      description: {
        es: "Trae una página web pública y devuelve su texto principal.",
        en: "Fetches a public web page and returns its main text.",
        pt: "Busca uma página web pública e devolve o texto principal.",
        zh: "抓取公开网页并返回其正文文本。",
      },
      readOnly: true,
      params: [{ name: "url", type: "string", required: true, description: { es: "Dirección http(s) de la página", en: "The page's http(s) address", pt: "Endereço http(s) da página", zh: "网页的 http(s) 地址" } }],
    },
    env: [],
    note: {
      es: "Aceptá solo http y https. Rechazá localhost y direcciones privadas o internas (también después de cada redirección), poné timeout y un tope de tamaño.",
      en: "Accept only http and https. Refuse localhost and private or internal addresses (after every redirect too), set a timeout and a size cap.",
      pt: "Aceite apenas http e https. Recuse localhost e endereços privados ou internos (também depois de cada redirecionamento), defina timeout e um limite de tamanho.",
      zh: "只接受 http 和 https。拒绝 localhost 以及私有或内部地址（每次重定向后也要检查），设置超时和大小上限。",
    },
  },
  transform: {
    kind: "transform",
    label: { es: "Transformar", en: "Transform", pt: "Transformar", zh: "转换" },
    blurb: { es: "Convierte datos de un formato a otro.", en: "Converts data from one format to another.", pt: "Converte dados de um formato para outro.", zh: "把数据从一种格式转换为另一种。" },
    tool: {
      name: "transform_text",
      description: {
        es: "Convierte el texto recibido al formato pedido y lo devuelve.",
        en: "Converts the given text to the requested format and returns it.",
        pt: "Converte o texto recebido para o formato pedido e o devolve.",
        zh: "把收到的文本转换为指定格式并返回。",
      },
      readOnly: true,
      params: [
        { name: "text", type: "string", required: true, description: { es: "Texto de entrada", en: "Input text", pt: "Texto de entrada", zh: "输入文本" } },
        { name: "format", type: "enum", required: true, values: ["json", "markdown", "plain"], description: { es: "Formato de salida", en: "Output format", pt: "Formato de saída", zh: "输出格式" } },
      ],
    },
    env: [],
    note: {
      es: "Es una función pura: sin red y sin disco. Si la entrada no se puede convertir, devolvé errorResult con el motivo.",
      en: "A pure function: no network and no disk. When the input cannot be converted, return errorResult with the reason.",
      pt: "É uma função pura: sem rede e sem disco. Se a entrada não puder ser convertida, devolva errorResult com o motivo.",
      zh: "这是纯函数：不访问网络，也不读写磁盘。输入无法转换时，返回带原因的 errorResult。",
    },
  },
  database: {
    kind: "database",
    label: { es: "Base de datos", en: "Database", pt: "Banco de dados", zh: "数据库" },
    blurb: { es: "Consulta registros de una base.", en: "Queries records from a database.", pt: "Consulta registros de um banco.", zh: "查询数据库中的记录。" },
    tool: {
      name: "query_records",
      description: {
        es: "Consulta registros de la base de datos con un filtro y devuelve las filas encontradas.",
        en: "Queries database records with a filter and returns the matching rows.",
        pt: "Consulta registros do banco de dados com um filtro e devolve as linhas encontradas.",
        zh: "按筛选条件查询数据库记录并返回匹配的行。",
      },
      readOnly: true,
      params: [
        { name: "table", type: "string", required: true, description: { es: "Tabla o colección", en: "Table or collection", pt: "Tabela ou coleção", zh: "表或集合" } },
        { name: "filter", type: "string", required: false, description: { es: "Texto a buscar en los registros", en: "Text to look for in the records", pt: "Texto a procurar nos registros", zh: "在记录中查找的文本" } },
        { name: "limit", type: "integer", required: false, description: { es: "Cuántas filas, como mucho", en: "How many rows at most", pt: "Quantas linhas, no máximo", zh: "最多返回多少行" } },
      ],
    },
    env: ["DATABASE_URL"],
    note: {
      es: "Conectá con un usuario de solo lectura y DATABASE_URL. Permití solo una lista fija de tablas, usá consultas parametrizadas (nunca armes SQL con el texto del modelo) y poné un tope de filas.",
      en: "Connect with a read-only user and DATABASE_URL. Allow only a fixed list of tables, use parameterized queries (never build SQL from the model's text) and cap the rows.",
      pt: "Conecte com um usuário somente leitura e DATABASE_URL. Permita apenas uma lista fixa de tabelas, use consultas parametrizadas (nunca monte SQL com o texto do modelo) e limite as linhas.",
      zh: "使用只读用户和 DATABASE_URL 连接。只允许固定的表清单，使用参数化查询（绝不要用模型给的文本拼接SQL），并限制返回行数。",
    },
  },
  notify: {
    kind: "notify",
    label: { es: "Enviar mensaje", en: "Send a message", pt: "Enviar mensagem", zh: "发送消息" },
    blurb: { es: "Avisa por un canal (webhook, chat, mail).", en: "Notifies through a channel (webhook, chat, email).", pt: "Avisa por um canal (webhook, chat, e-mail).", zh: "通过渠道发送通知（webhook、聊天、邮件）。" },
    tool: {
      name: "send_message",
      description: {
        es: "Envía un mensaje al canal configurado y confirma si se entregó.",
        en: "Sends a message to the configured channel and confirms whether it was delivered.",
        pt: "Envia uma mensagem ao canal configurado e confirma se foi entregue.",
        zh: "向已配置的渠道发送消息，并确认是否送达。",
      },
      readOnly: false,
      params: [{ name: "message", type: "string", required: true, description: { es: "Texto del mensaje", en: "Message text", pt: "Texto da mensagem", zh: "消息文本" } }],
    },
    env: ["WEBHOOK_URL"],
    note: {
      es: "Mandá siempre al destino de WEBHOOK_URL: que el modelo no pueda elegir a quién le escribe. Poné un tope al largo del mensaje y devolvé el estado de la entrega.",
      en: "Always send to the destination in WEBHOOK_URL: the model must not choose who it writes to. Cap the message length and return the delivery status.",
      pt: "Envie sempre ao destino de WEBHOOK_URL: o modelo não pode escolher para quem escreve. Limite o tamanho da mensagem e devolva o status da entrega.",
      zh: "始终发送到 WEBHOOK_URL 指定的目标：不能让模型选择收件方。限制消息长度，并返回送达状态。",
    },
  },
  custom: {
    kind: "custom",
    label: { es: "Bloque en blanco", en: "Blank block", pt: "Bloco em branco", zh: "空白积木" },
    blurb: { es: "Definí la herramienta desde cero.", en: "Define the tool from scratch.", pt: "Defina a ferramenta do zero.", zh: "从零定义工具。" },
    tool: {
      name: "my_tool",
      description: { es: "", en: "", pt: "", zh: "" },
      readOnly: true,
      params: [],
    },
    env: [],
    note: { es: "", en: "", pt: "", zh: "" },
  },
};

/** `base`, or `base_2`, `base_3`… — the first name no other tool has. */
export function uniqueToolName(base: string, taken: readonly string[]): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; n < 100; n++) {
    const candidate = `${base.slice(0, 48 - String(n).length - 1)}_${n}`;
    if (!used.has(candidate) && CREATOR_TOOL_RE.test(candidate)) return candidate;
  }
  return base;
}

/** The tool a block starts as, in `lang`, with a name none of `taken` has. */
export function blockTool(kind: BlockKind, lang: Lang, taken: readonly string[] = []): CreatorTool {
  const b = BLOCKS[kind];
  return {
    name: uniqueToolName(b.tool.name, taken),
    description: b.tool.description[lang],
    readOnly: b.tool.readOnly,
    kind,
    params: b.tool.params.map((p) => ({ name: p.name, type: p.type, required: p.required, description: p.description[lang], ...(p.values ? { values: [...p.values] } : {}) })),
  };
}

/** The implementation note of a tool's block, or "" (blank block, a tool with no kind). */
export function blockNote(kind: BlockKind | undefined, lang: Lang): string {
  return kind ? BLOCKS[kind].note[lang] : "";
}

const GUESS: ReadonlyArray<readonly [BlockKind, RegExp]> = [
  ["write_file", /(^|_)(write|save|create|update|edit|delete|remove)_?(file|doc|note)/],
  ["read_file", /(^|_)(read|open|cat)_|(_|^)file(s)?($|_)/],
  ["search", /(^|_)(search|find|lookup|list)(_|$)/],
  ["fetch_page", /(^|_)(fetch|scrape|crawl|browse)(_|$)|(_|^)(url|page)($|_)/],
  ["database", /(^|_)(query|sql|db|database|record|row|table)s?(_|$)/],
  ["notify", /(^|_)(send|notify|post|email|message|alert)(_|$)/],
  ["transform", /(^|_)(convert|transform|format|parse|translate|summari[sz]e)(_|$)/],
  ["call_api", /(^|_)(get|call|api|request)(_|$)/],
];

/** The block whose icon suits a tool that has no kind (AI suggestions, the example): a guess from its name. */
export function guessKind(toolName: string): BlockKind {
  for (const [kind, re] of GUESS) if (re.test(toolName)) return kind;
  return "custom";
}
