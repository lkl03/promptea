// components/mcps/lab/labCopy.ts
//
// v2.1.1 — the MCP Lab's own words (/mcps/new), in the four interface
// languages. What the Lab shares with the v2.1.0 creator (field labels, the AI
// suggestion notices, the next steps) stays in ../creatorCopy.ts.

import type { Lang } from "@/lib/domain";

type L = Record<Lang, string>;

export const LAB = {
  title: { es: "MCP Lab: armá tu servidor MCP con bloques", en: "MCP Lab: build your MCP server with blocks", pt: "MCP Lab: monte seu servidor MCP com blocos", zh: "MCP Lab：用积木搭建你的MCP服务器" },
  heading: { es: "MCP Lab", en: "MCP Lab", pt: "MCP Lab", zh: "MCP Lab" },
  lede: {
    es: "Arrastrá bloques al canvas o pegá la dirección de un sitio para sumar herramientas que ya lo leen. Ajustá cada uno y mirá en vivo el código y cómo lo va a ver tu IA. Al final descargás un servidor en TypeScript listo para terminar en Claude Code.",
    en: "Drag blocks onto the canvas, or paste a site's address to add tools that already read it. Tune each one and watch the code and what your AI will see update live. At the end you download a TypeScript server ready to finish in Claude Code.",
    pt: "Arraste blocos para o canvas ou cole o endereço de um site para somar ferramentas que já o leem. Ajuste cada um e veja ao vivo o código e como a sua IA vai enxergá-lo. No final você baixa um servidor em TypeScript pronto para terminar no Claude Code.",
    zh: "把积木拖到画布上，或粘贴一个网站的地址，添加已经能读取它的工具。调整每一块，实时查看代码以及你的AI将看到的样子。最后下载一个TypeScript服务器，可在Claude Code中完成。",
  },
  metaDescription: {
    es: "MCP Lab de Promptea: armá un servidor MCP arrastrando bloques o pegando la dirección de un sitio, con vista previa en vivo del código. Gratis.",
    en: "Promptea's MCP Lab: build an MCP server by dragging blocks or by pasting a site's address, with a live preview of the code. Free.",
    pt: "MCP Lab do Promptea: monte um servidor MCP arrastando blocos ou colando o endereço de um site, com prévia ao vivo do código. Grátis.",
    zh: "Promptea的MCP Lab：拖动积木或粘贴网站地址来搭建MCP服务器，实时预览代码。免费。",
  },

  // ── Guide (the mascot) ────────────────────────────────────────────────────
  guide: { es: "Guía paso a paso", en: "Step-by-step guide", pt: "Guia passo a passo", zh: "分步指南" },
  stepOf: { es: "Paso {n} de 5", en: "Step {n} of 5", pt: "Etapa {n} de 5", zh: "第{n}步，共5步" },
  stepDone: { es: "hecho", en: "done", pt: "feito", zh: "已完成" },
  showMe: { es: "Mostrame dónde", en: "Show me where", pt: "Mostre onde", zh: "带我去" },
  g1: { es: "Nombrá tu servidor", en: "Name your server", pt: "Dê nome ao servidor", zh: "给服务器命名" },
  g1Body: {
    es: "Arrancamos por arriba del canvas: ponele un nombre corto y contá en una frase para qué sirve. Esa frase es lo primero que lee la IA.",
    en: "We start at the top of the canvas: give it a short name and say in one sentence what it is for. That sentence is the first thing the AI reads.",
    pt: "Começamos pelo topo do canvas: dê um nome curto e diga em uma frase para que serve. Essa frase é a primeira coisa que a IA lê.",
    zh: "从画布顶部开始：起一个简短的名字，用一句话说明它的用途。这句话是AI最先读到的内容。",
  },
  g2: { es: "Sumá bloques", en: "Add blocks", pt: "Adicione blocos", zh: "添加积木" },
  g2Body: {
    es: "Cada bloque es una herramienta que tu IA va a poder usar. Arrastralo al canvas o tocalo para sumarlo. Con dos o tres alcanza para empezar.",
    en: "Each block is a tool your AI will be able to use. Drag it onto the canvas or tap it to add it. Two or three are enough to start.",
    pt: "Cada bloco é uma ferramenta que a sua IA vai poder usar. Arraste para o canvas ou toque para adicionar. Dois ou três bastam para começar.",
    zh: "每块积木都是你的AI可以使用的一个工具。把它拖到画布上，或点一下直接添加。两三块就足够开始了。",
  },
  g3: { es: "Ajustá cada bloque", en: "Tune each block", pt: "Ajuste cada bloco", zh: "调整每块积木" },
  g3Body: {
    es: "Abrí un bloque con Editar: cambiale el nombre, explicá qué hace y qué devuelve, y definí los parámetros que la IA tiene que mandar. Cuanto más clara la descripción, mejor la usa.",
    en: "Open a block with Edit: change its name, explain what it does and returns, and define the parameters the AI has to send. The clearer the description, the better it gets used.",
    pt: "Abra um bloco com Editar: mude o nome, explique o que faz e o que devolve, e defina os parâmetros que a IA precisa enviar. Quanto mais clara a descrição, melhor ela usa.",
    zh: "点“编辑”打开一块积木：修改名称，说明它做什么、返回什么，并定义AI需要传入的参数。描述越清楚，AI用得越好。",
  },
  g4: { es: "Mirá el resultado", en: "Check the result", pt: "Veja o resultado", zh: "查看结果" },
  g4Body: {
    es: "En la vista previa, Resultado muestra cómo va a listar tu servidor un cliente de IA, y Código muestra los archivos que se generan. Se actualizan con cada cambio.",
    en: "In the preview, Result shows how an AI client will list your server, and Code shows the files being generated. Both update with every change.",
    pt: "Na prévia, Resultado mostra como um cliente de IA vai listar o seu servidor, e Código mostra os arquivos gerados. Ambos se atualizam a cada mudança.",
    zh: "在预览中，“结果”展示AI客户端将如何列出你的服务器，“代码”展示生成的文件。每次修改都会实时更新。",
  },
  g5: { es: "Descargá el proyecto", en: "Download the project", pt: "Baixe o projeto", zh: "下载项目" },
  g5Body: {
    es: "Bajá el .zip: se arma en tu navegador, no se sube nada. Adentro va un prompt para que Claude Code escriba la lógica de cada herramienta.",
    en: "Download the .zip: it is built in your browser, nothing is uploaded. Inside there is a prompt for Claude Code to write each tool's logic.",
    pt: "Baixe o .zip: ele é montado no seu navegador, nada é enviado. Dentro vai um prompt para o Claude Code escrever a lógica de cada ferramenta.",
    zh: "下载 .zip：它在你的浏览器中生成，不会上传任何内容。其中附带一段提示词，让Claude Code编写每个工具的逻辑。",
  },
  gDone: {
    es: "¡Listo! Descomprimí el zip, seguí los próximos pasos y pegá el prompt en Claude Code. Podés seguir cambiando bloques y volver a descargar.",
    en: "Done! Unzip it, follow the next steps and paste the prompt into Claude Code. You can keep changing blocks and download again.",
    pt: "Pronto! Descompacte o zip, siga os próximos passos e cole o prompt no Claude Code. Você pode continuar mudando blocos e baixar de novo.",
    zh: "完成！解压zip，按后续步骤操作，并把提示词粘贴到Claude Code中。你可以继续修改积木并重新下载。",
  },

  // ── Palette ───────────────────────────────────────────────────────────────
  palette: { es: "Bloques", en: "Blocks", pt: "Blocos", zh: "积木" },
  paletteHint: {
    es: "Arrastrá un bloque al canvas, o tocalo para sumarlo al final.",
    en: "Drag a block onto the canvas, or tap it to add it at the end.",
    pt: "Arraste um bloco para o canvas, ou toque para adicioná-lo ao final.",
    zh: "把积木拖到画布上，或点一下把它添加到末尾。",
  },
  addBlock: { es: "Sumar bloque: {name}", en: "Add block: {name}", pt: "Adicionar bloco: {name}", zh: "添加积木：{name}" },
  full: { es: "Llegaste al máximo de {n} bloques.", en: "You reached the maximum of {n} blocks.", pt: "Você chegou ao máximo de {n} blocos.", zh: "已达到{n}块积木的上限。" },
  ideaTitle: { es: "¿No sabés por dónde empezar?", en: "Not sure where to start?", pt: "Não sabe por onde começar?", zh: "不知道从哪里开始？" },
  ideaLabel: { es: "Contá tu idea y la IA propone los bloques", en: "Describe your idea and AI proposes the blocks", pt: "Conte sua ideia e a IA propõe os blocos", zh: "描述你的想法，由AI提出积木" },
  suggest: { es: "Sugerir bloques con IA", en: "Suggest blocks with AI", pt: "Sugerir blocos com IA", zh: "用AI推荐积木" },
  suggestedN: { es: "La IA sumó {n} bloques. Revisalos y cambiá lo que quieras.", en: "AI added {n} blocks. Review them and change anything.", pt: "A IA adicionou {n} blocos. Revise e mude o que quiser.", zh: "AI添加了{n}块积木。请检查并按需修改。" },

  // ── Canvas ────────────────────────────────────────────────────────────────
  canvas: { es: "Canvas", en: "Canvas", pt: "Canvas", zh: "画布" },
  serverNode: { es: "Tu servidor", en: "Your server", pt: "Seu servidor", zh: "你的服务器" },
  serverUnnamed: { es: "sin-nombre", en: "unnamed", pt: "sem-nome", zh: "未命名" },
  blocksOnCanvas: { es: "Bloques en el canvas", en: "Blocks on the canvas", pt: "Blocos no canvas", zh: "画布上的积木" },
  empty: {
    es: "Todavía no hay bloques. Arrastrá uno desde la lista o tocalo para sumarlo.",
    en: "No blocks yet. Drag one from the list or tap it to add it.",
    pt: "Ainda não há blocos. Arraste um da lista ou toque para adicioná-lo.",
    zh: "还没有积木。从列表中拖一块过来，或点一下添加。",
  },
  dropHere: { es: "Soltá el bloque acá", en: "Drop the block here", pt: "Solte o bloco aqui", zh: "把积木放到这里" },
  edit: { es: "Editar", en: "Edit", pt: "Editar", zh: "编辑" },
  close: { es: "Listo", en: "Done", pt: "Pronto", zh: "完成" },
  moveUp: { es: "Subir", en: "Move up", pt: "Subir", zh: "上移" },
  moveDown: { es: "Bajar", en: "Move down", pt: "Descer", zh: "下移" },
  dragHandle: { es: "Arrastrar para reordenar", en: "Drag to reorder", pt: "Arrastar para reordenar", zh: "拖动以重新排序" },
  remove: { es: "Quitar", en: "Remove", pt: "Remover", zh: "移除" },
  untitled: { es: "Bloque sin nombre", en: "Unnamed block", pt: "Bloco sem nome", zh: "未命名积木" },
  noDescription: { es: "Falta la descripción: abrilo con Editar.", en: "Description missing: open it with Edit.", pt: "Falta a descrição: abra com Editar.", zh: "缺少描述：点“编辑”补充。" },
  paramsN: { es: "{n} parámetros", en: "{n} parameters", pt: "{n} parâmetros", zh: "{n}个参数" },
  params1: { es: "1 parámetro", en: "1 parameter", pt: "1 parâmetro", zh: "1个参数" },
  readOnlyChip: { es: "Solo lectura", en: "Read-only", pt: "Somente leitura", zh: "只读" },
  changesChip: { es: "Hace cambios", en: "Makes changes", pt: "Faz alterações", zh: "会做修改" },
  howTitle: { es: "Cómo implementarlo", en: "How to implement it", pt: "Como implementar", zh: "如何实现" },
  envChips: { es: "Variables de entorno", en: "Environment variables", pt: "Variáveis de ambiente", zh: "环境变量" },
  envAddLabel: { es: "Nueva variable", en: "New variable", pt: "Nova variável", zh: "新变量" },
  envAdd: { es: "Agregar", en: "Add", pt: "Adicionar", zh: "添加" },
  envRemove: { es: "Quitar variable {name}", en: "Remove variable {name}", pt: "Remover variável {name}", zh: "移除变量{name}" },
  envNone: {
    es: "Ninguna. Los bloques que usan claves las suman solos; el valor nunca se escribe acá.",
    en: "None. Blocks that need keys add them on their own; a value is never typed here.",
    pt: "Nenhuma. Os blocos que usam chaves as adicionam sozinhos; o valor nunca é escrito aqui.",
    zh: "暂无。需要密钥的积木会自动添加；这里绝不填写变量的值。",
  },

  // ── Announcements (screen readers) ────────────────────────────────────────
  annAdded: { es: "Se sumó {name} en la posición {n} de {total}.", en: "{name} added at position {n} of {total}.", pt: "{name} adicionado na posição {n} de {total}.", zh: "已添加{name}，位于第{n}位，共{total}块。" },
  annRemoved: { es: "Se quitó {name}.", en: "{name} removed.", pt: "{name} removido.", zh: "已移除{name}。" },
  annMoved: { es: "{name} pasó a la posición {n} de {total}.", en: "{name} moved to position {n} of {total}.", pt: "{name} foi para a posição {n} de {total}.", zh: "{name}已移到第{n}位，共{total}块。" },
  annPicked: { es: "Levantaste {name}. Usá las flechas para moverlo, espacio para soltarlo y Escape para cancelar.", en: "Picked up {name}. Use the arrow keys to move it, space to drop it and Escape to cancel.", pt: "Você pegou {name}. Use as setas para mover, espaço para soltar e Escape para cancelar.", zh: "已拿起{name}。用方向键移动，空格放下，Esc取消。" },
  annCancelled: { es: "Movimiento cancelado.", en: "Move cancelled.", pt: "Movimento cancelado.", zh: "已取消移动。" },
  dndInstructions: {
    es: "Para reordenar con el teclado: espacio para levantar el bloque, flechas para moverlo, espacio para soltarlo. También podés usar los botones Subir y Bajar.",
    en: "To reorder with the keyboard: space to pick the block up, arrow keys to move it, space to drop it. You can also use the Move up and Move down buttons.",
    pt: "Para reordenar com o teclado: espaço para pegar o bloco, setas para mover, espaço para soltar. Você também pode usar os botões Subir e Descer.",
    zh: "用键盘重新排序：空格拿起积木，方向键移动，空格放下。也可以使用“上移”和“下移”按钮。",
  },

  // ── Preview ───────────────────────────────────────────────────────────────
  preview: { es: "Vista previa en vivo", en: "Live preview", pt: "Prévia ao vivo", zh: "实时预览" },
  tabResult: { es: "Resultado", en: "Result", pt: "Resultado", zh: "结果" },
  tabCode: { es: "Código", en: "Code", pt: "Código", zh: "代码" },
  tabPrompt: { es: "Prompt", en: "Prompt", pt: "Prompt", zh: "提示词" },
  simNote: {
    es: "Simulación: así va a listar tu servidor un cliente de IA.",
    en: "Simulation: this is how an AI client will list your server.",
    pt: "Simulação: é assim que um cliente de IA vai listar o seu servidor.",
    zh: "模拟：AI客户端将这样列出你的服务器。",
  },
  simTools: { es: "{n} herramientas", en: "{n} tools", pt: "{n} ferramentas", zh: "{n}个工具" },
  simTool1: { es: "1 herramienta", en: "1 tool", pt: "1 ferramenta", zh: "1个工具" },
  simPick: { es: "Elegí una herramienta para ver una llamada de ejemplo", en: "Pick a tool to see an example call", pt: "Escolha uma ferramenta para ver uma chamada de exemplo", zh: "选择一个工具查看调用示例" },
  simCall: { es: "La IA la llamaría así", en: "The AI would call it like this", pt: "A IA a chamaria assim", zh: "AI会这样调用它" },
  simAnswer: { es: "Y hoy recibiría", en: "And today it would get", pt: "E hoje receberia", zh: "目前会收到" },
  simAnswerNote: {
    es: "El proyecto trae cada herramienta registrada y validada, pero sin su lógica: responde este aviso hasta que la escribas. El prompt de la pestaña Prompt le pide a Claude Code que la complete.",
    en: "The project ships each tool registered and validated, but without its logic: it answers this notice until you write it. The prompt in the Prompt tab asks Claude Code to complete it.",
    pt: "O projeto traz cada ferramenta registrada e validada, mas sem a lógica: ela responde este aviso até você escrevê-la. O prompt da aba Prompt pede ao Claude Code que a complete.",
    zh: "项目中的每个工具都已注册并带校验，但还没有逻辑：在你编写之前，它会返回这条提示。“提示词”标签页中的提示词会让Claude Code把它补全。",
  },
  simEmpty: { es: "Sumá un bloque para ver el resultado.", en: "Add a block to see the result.", pt: "Adicione um bloco para ver o resultado.", zh: "添加一块积木即可查看结果。" },
  stale: {
    es: "Hay datos por completar: se muestra la última versión válida.",
    en: "Some fields need attention: showing the last valid version.",
    pt: "Há dados por completar: mostrando a última versão válida.",
    zh: "有内容待补全：当前显示的是上一个有效版本。",
  },
  nothingYet: {
    es: "El código aparece acá cuando el servidor tiene nombre, descripción y al menos un bloque completo.",
    en: "The code shows up here once the server has a name, a description and at least one complete block.",
    pt: "O código aparece aqui quando o servidor tem nome, descrição e pelo menos um bloco completo.",
    zh: "当服务器有了名称、描述和至少一块完整的积木后，代码会显示在这里。",
  },
  issuesTitle: { es: "Para descargar falta:", en: "Before you can download:", pt: "Para baixar falta:", zh: "下载前还需要：" },
  issName: { es: "El nombre del servidor (minúsculas, números y guiones)", en: "The server's name (lowercase letters, numbers and hyphens)", pt: "O nome do servidor (minúsculas, números e hifens)", zh: "服务器名称（小写字母、数字和连字符）" },
  issDescription: { es: "La descripción del servidor", en: "The server's description", pt: "A descrição do servidor", zh: "服务器描述" },
  issTools: { es: "Al menos un bloque", en: "At least one block", pt: "Pelo menos um bloco", zh: "至少一块积木" },
  issEnv: { es: "Una variable de entorno tiene un nombre inválido o repetido", en: "An environment variable has an invalid or repeated name", pt: "Uma variável de ambiente tem nome inválido ou repetido", zh: "某个环境变量的名称无效或重复" },
  issToolName: { es: "Bloque {n}: un nombre válido y que no se repita (minúsculas, números y guion bajo)", en: "Block {n}: a valid name that is not repeated (lowercase letters, numbers and underscores)", pt: "Bloco {n}: um nome válido e que não se repita (minúsculas, números e sublinhado)", zh: "积木{n}：有效且不重复的名称（小写字母、数字和下划线）" },
  issToolDescription: { es: "Bloque {n}: la descripción", en: "Block {n}: the description", pt: "Bloco {n}: a descrição", zh: "积木{n}：描述" },
  issParam: { es: "Bloque {n}: revisá el parámetro {m} (nombre, repetido o valores de la lista)", en: "Block {n}: check parameter {m} (name, repeated, or the list's values)", pt: "Bloco {n}: revise o parâmetro {m} (nome, repetido ou valores da lista)", zh: "积木{n}：检查参数{m}（名称、重复或列表取值）" },
  fix: { es: "Ir", en: "Go", pt: "Ir", zh: "前往" },
  ready: { es: "{files} archivos · listo para descargar", en: "{files} files · ready to download", pt: "{files} arquivos · pronto para baixar", zh: "{files}个文件 · 可以下载" },
  startOverConfirm: { es: "¿Vaciar el canvas y empezar de nuevo?", en: "Clear the canvas and start over?", pt: "Esvaziar o canvas e começar de novo?", zh: "清空画布并重新开始？" },
} satisfies Record<string, L>;
