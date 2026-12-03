// lib/flow/copy.ts
//
// v2.0.0 (Flujo v2) — the new UI copy of /flow and of the Library's Flows tab,
// in the four languages (es with voseo, en, pt-BR, zh-CN with full-width
// punctuation). The v1.8.9 strings stay in the dictionaries (`flow`
// namespace); everything Flujo v2 added lives here, typed, so the server page
// picks ONE language and hands it to the client components (the other three
// never reach the bundle). lib/__tests__/flow.copy.test.ts keeps the four in
// step (same keys, same {placeholders}, nothing empty).

import type { Lang } from "@/lib/domain";

export type FlowUiCopy = {
  // Root card
  sourceExample: string;
  exampleNotice: string;
  exampleLoading: string;
  exampleError: string;
  gatesCount: string;
  saveToLibrary: string;
  saved: string;
  openLibrary: string;
  saveFailed: string;
  saveTooLarge: string;
  editSteps: string;
  doneEditing: string;
  briefTitle: string;
  briefHint: string;
  copyBrief: string;
  // Step card
  gateLabel: string;
  gateHint: string;
  showCriteria: string;
  copyCheck: string;
  moreActions: string;
  regenerate: string;
  split: string;
  regenerating: string;
  splitting: string;
  regenerateUnavailable: string;
  splitAtCap: string;
  stepError: string;
  stepQuota: string;
  stepBasicSplit: string;
  remove: string;
  removeBlocked: string;
  removeRewire: string;
  removeAtMin: string;
  cancel: string;
  originEdited: string;
  originRegenerated: string;
  originSplit: string;
  dragHandle: string;
  moveEarlier: string;
  moveLater: string;
  staleMention: string;
  missingMention: string;
  noteLabel: string;
  notePlaceholder: string;
  // Editor
  editorTitle: string;
  editorHint: string;
  rowLabel: string;
  fieldTitle: string;
  fieldGoal: string;
  fieldPrompt: string;
  fieldOutput: string;
  fieldChecks: string;
  fieldChecksHint: string;
  dependsOn: string;
  dependsNone: string;
  dependsBlocked: string;
  addStep: string;
  addFirst: string;
  addAtCap: string;
  newStepTitle: string;
  newStepGoal: string;
  newStepOutput: string;
  newStepPrompt: string;
  routing: string;
  // Announcements (drag and drop)
  announcePicked: string;
  announceMoved: string;
  announceDropped: string;
  announceNeeds: string;
  announceNeededBy: string;
  announceRow: string;
  announceCancelled: string;
  /** Status line after a step is removed from the edit list. */
  announceRemoved: string;
  keyboardHint: string;
  // Export
  exportTitle: string;
  exportLead: string;
  formatsAria: string;
  experimental: string;
  formatMarkdown: string;
  formatClaudeCode: string;
  formatCodex: string;
  formatOrca: string;
  descMarkdown: string;
  descClaudeCode: string;
  descCodex: string;
  descOrca: string;
  whatYouGet: string;
  download: string;
  copySetup: string;
  copyMarkdown: string;
  copied: string;
  setupHint: string;
  codexWarning: string;
  orcaWarning: string;
  promise: string;
};

const es: FlowUiCopy = {
  sourceExample: "Ejemplo listo para usar",
  exampleNotice: "Es un ejemplo armado de antemano: no se usó IA. Editalo, exportalo o escribí tu propia tarea.",
  exampleLoading: "Abriendo el ejemplo…",
  exampleError: "No pudimos abrir el ejemplo. Probá de nuevo.",
  gatesCount: "{n} validaciones",
  saveToLibrary: "Guardar en la biblioteca",
  saved: "Guardado",
  openLibrary: "Abrir la biblioteca",
  saveFailed: "No se pudo guardar: el navegador bloqueó el almacenamiento.",
  saveTooLarge: "Este flujo es demasiado grande para guardarlo en el navegador.",
  editSteps: "Editar pasos",
  doneEditing: "Listo",
  briefTitle: "Brief del coordinador",
  briefHint: "El plan escrito para quien coordina: qué corre en paralelo, qué espera a qué y dónde se valida.",
  copyBrief: "Copiar el brief",
  gateLabel: "Validar antes de pasarlo",
  gateHint: "Este paso cierra una rama: revisá su resultado con estos criterios antes de que lo usen los siguientes.",
  showCriteria: "Ver los criterios",
  copyCheck: "Copiar el prompt de validación",
  moreActions: "Más acciones del paso {n}",
  regenerate: "Regenerar",
  split: "Dividir en dos",
  regenerating: "Reescribiendo…",
  splitting: "Dividiendo…",
  regenerateUnavailable: "Regenerar necesita IA y ahora no está disponible.",
  splitAtCap: "Un flujo puede tener hasta 8 pasos.",
  stepError: "No pudimos reescribir este paso. Probá de nuevo en unos segundos.",
  stepQuota: "Ya usaste las reescrituras de pasos de hoy. Vuelven mañana.",
  stepBasicSplit: "La IA no está disponible, así que el paso se dividió en una primera versión y una revisión.",
  remove: "Quitar",
  removeBlocked: "Lo usa {steps}.",
  removeRewire: "Quitar y reconectar",
  removeAtMin: "Un flujo necesita al menos 2 pasos.",
  cancel: "Cancelar",
  originEdited: "Editado",
  originRegenerated: "Reescrito",
  originSplit: "Dividido",
  dragHandle: "Mover el paso {n}",
  moveEarlier: "Mover antes",
  moveLater: "Mover después",
  staleMention: "El prompt todavía menciona {steps}",
  missingMention: "El prompt no dice dónde pegar {steps}",
  noteLabel: "Indicación (opcional)",
  notePlaceholder: "Ej.: más corto, con ejemplos…",
  editorTitle: "Editar pasos",
  editorHint: "Arrastrá un paso para cambiar su orden dentro de la fila; para pasarlo a otra fila, cambiá qué usa. Cada cambio renumera los pasos y sus marcadores.",
  rowLabel: "Fila {n}",
  fieldTitle: "Título",
  fieldGoal: "Objetivo",
  fieldPrompt: "Prompt",
  fieldOutput: "Qué entrega",
  fieldChecks: "Criterios de validación",
  fieldChecksHint: "Uno por línea, hasta 4.",
  dependsOn: "Usa el resultado de",
  dependsNone: "Arranca desde la tarea principal",
  dependsBlocked: "usa este paso",
  addStep: "Agregar un paso después",
  addFirst: "Agregar un paso",
  addAtCap: "Hasta 8 pasos.",
  newStepTitle: "Paso nuevo",
  newStepGoal: "Qué logra este paso.",
  newStepOutput: "Su resultado.",
  newStepPrompt: "Contá qué tiene que hacer este paso, con el formato de respuesta que necesitás.",
  routing: "Eligiendo la mejor IA…",
  announcePicked: "Tomaste el paso {n}, {title}.",
  announceMoved: "{title}: posición {n} de {total} en su fila.",
  announceDropped: "{title} quedó en la posición {n}.",
  announceNeeds: "El paso {n} necesita antes el paso {m}.",
  announceNeededBy: "El paso {m} usa el paso {n}: no puede ir después.",
  announceRow: "Un paso cambia de fila cuando cambia lo que usa.",
  announceCancelled: "Movimiento cancelado.",
  announceRemoved: "Paso quitado: {title}.",
  keyboardHint: "Para mover un paso, enfocá su asa y apretá Espacio; movelo con las flechas y apretá Espacio para soltarlo o Escape para cancelar.",
  exportTitle: "Llevalo a tus herramientas",
  exportLead: "Promptea escribe los prompts y los archivos; no corre ningún agente.",
  formatsAria: "Formato de exportación",
  experimental: "Experimental",
  formatMarkdown: "Markdown",
  formatClaudeCode: "Claude Code",
  formatCodex: "Codex",
  formatOrca: "Orca",
  descMarkdown: "Todo el flujo en un documento, con las validaciones y el brief del coordinador.",
  descClaudeCode: "Un subagente por paso, un validador para las ramas y un comando con el nombre del flujo que los coordina.",
  descCodex: "Una sección para tu AGENTS.md, un archivo de prompt por paso y un script que los corre fila por fila (bash y PowerShell).",
  descOrca: "Un brief para el agente coordinador de Orca y un archivo de tarea por paso y por validación.",
  whatYouGet: "Qué recibís",
  download: "Descargar .zip",
  copySetup: "Copiar prompt de instalación",
  copyMarkdown: "Copiar",
  copied: "Copiado",
  setupHint: "Sin descargar nada: pegá el prompt de instalación en {tool}, dentro de tu repositorio, y crea los archivos solo.",
  codexWarning: "run.sh usa --full-auto, que deja que Codex modifique tu árbol de trabajo. Corrélo con --read-only para que solo lea.",
  orcaWarning: "La orquestación de Orca es experimental y sus opciones cambian: el brief le pide al coordinador que lea la ayuda actual antes de empezar.",
  promise: "Promptea escribe los prompts y los archivos; no corre ningún agente.",
};

const en: FlowUiCopy = {
  sourceExample: "Ready-made example",
  exampleNotice: "This is a prearmed example: no AI was used. Edit it, export it or write your own task.",
  exampleLoading: "Opening the example…",
  exampleError: "We couldn't open the example. Try again.",
  gatesCount: "{n} checks",
  saveToLibrary: "Save to Library",
  saved: "Saved",
  openLibrary: "Open the library",
  saveFailed: "Could not save: the browser blocked storage.",
  saveTooLarge: "This flow is too large to save in the browser.",
  editSteps: "Edit steps",
  doneEditing: "Done",
  briefTitle: "Coordinator brief",
  briefHint: "The plan written for whoever coordinates: what runs in parallel, what waits for what and where results are checked.",
  copyBrief: "Copy the brief",
  gateLabel: "Check before passing it on",
  gateHint: "This step ends a branch: check its output against these criteria before the next steps use it.",
  showCriteria: "Show the criteria",
  copyCheck: "Copy the check prompt",
  moreActions: "More actions for step {n}",
  regenerate: "Regenerate",
  split: "Split in two",
  regenerating: "Rewriting…",
  splitting: "Splitting…",
  regenerateUnavailable: "Regenerating needs AI, which isn't available right now.",
  splitAtCap: "A flow can have up to 8 steps.",
  stepError: "We couldn't rewrite this step. Try again in a few seconds.",
  stepQuota: "You've used today's step rewrites. They're back tomorrow.",
  stepBasicSplit: "AI isn't available, so the step was split into a first pass and a review.",
  remove: "Remove",
  removeBlocked: "{steps} uses it.",
  removeRewire: "Remove and reconnect",
  removeAtMin: "A flow needs at least 2 steps.",
  cancel: "Cancel",
  originEdited: "Edited",
  originRegenerated: "Rewritten",
  originSplit: "Split",
  dragHandle: "Move step {n}",
  moveEarlier: "Move earlier",
  moveLater: "Move later",
  staleMention: "The prompt still mentions {steps}",
  missingMention: "The prompt doesn't say where to paste {steps}",
  noteLabel: "Note (optional)",
  notePlaceholder: "E.g.: shorter, with examples…",
  editorTitle: "Edit steps",
  editorHint: "Drag a step to reorder it within its row; to move it to another row, change what it uses. Every change renumbers the steps and their placeholders.",
  rowLabel: "Row {n}",
  fieldTitle: "Title",
  fieldGoal: "Goal",
  fieldPrompt: "Prompt",
  fieldOutput: "Hands over",
  fieldChecks: "Check criteria",
  fieldChecksHint: "One per line, up to 4.",
  dependsOn: "Uses the output of",
  dependsNone: "Starts from the main task",
  dependsBlocked: "uses this step",
  addStep: "Add a step after it",
  addFirst: "Add a step",
  addAtCap: "Up to 8 steps.",
  newStepTitle: "New step",
  newStepGoal: "What this step achieves.",
  newStepOutput: "Its result.",
  newStepPrompt: "Say what this step should do, and the answer format you need.",
  routing: "Picking the best AI…",
  announcePicked: "Picked up step {n}, {title}.",
  announceMoved: "{title}: position {n} of {total} in its row.",
  announceDropped: "{title} dropped at position {n}.",
  announceNeeds: "Step {n} needs step {m} first.",
  announceNeededBy: "Step {m} uses step {n}: it can't go after it.",
  announceRow: "A step changes row when what it uses changes.",
  announceCancelled: "Move cancelled.",
  announceRemoved: "Step removed: {title}.",
  keyboardHint: "To move a step, focus its handle and press Space; move it with the arrow keys and press Space to drop it or Escape to cancel.",
  exportTitle: "Take it to your tools",
  exportLead: "Promptea writes the prompts and the files; it doesn't run any agent.",
  formatsAria: "Export format",
  experimental: "Experimental",
  formatMarkdown: "Markdown",
  formatClaudeCode: "Claude Code",
  formatCodex: "Codex",
  formatOrca: "Orca",
  descMarkdown: "The whole flow as one document, with the checks and the coordinator brief.",
  descClaudeCode: "One subagent per step, a checker for the branches and a command named after the flow that coordinates them.",
  descCodex: "A section for your AGENTS.md, one prompt file per step and a script that runs them row by row (bash and PowerShell).",
  descOrca: "A brief for Orca's coordinator agent and one task file per step and per check.",
  whatYouGet: "What you get",
  download: "Download .zip",
  copySetup: "Copy setup prompt",
  copyMarkdown: "Copy",
  copied: "Copied",
  setupHint: "No download needed: paste the setup prompt into {tool} inside your repository and it creates the files itself.",
  codexWarning: "run.sh uses --full-auto, which lets Codex edit your working tree. Run it with --read-only to only read.",
  orcaWarning: "Orca's orchestration is experimental and its flags change: the brief tells the coordinator to read the current help before it starts.",
  promise: "Promptea writes the prompts and the files; it doesn't run any agent.",
};

const pt: FlowUiCopy = {
  sourceExample: "Exemplo pronto para usar",
  exampleNotice: "Este é um exemplo montado de antemão: nenhuma IA foi usada. Edite, exporte ou escreva sua própria tarefa.",
  exampleLoading: "Abrindo o exemplo…",
  exampleError: "Não conseguimos abrir o exemplo. Tente de novo.",
  gatesCount: "{n} validações",
  saveToLibrary: "Salvar na biblioteca",
  saved: "Salvo",
  openLibrary: "Abrir a biblioteca",
  saveFailed: "Não foi possível salvar: o navegador bloqueou o armazenamento.",
  saveTooLarge: "Este fluxo é grande demais para salvar no navegador.",
  editSteps: "Editar etapas",
  doneEditing: "Pronto",
  briefTitle: "Briefing do coordenador",
  briefHint: "O plano escrito para quem coordena: o que roda em paralelo, o que espera o quê e onde os resultados são validados.",
  copyBrief: "Copiar o briefing",
  gateLabel: "Validar antes de passar",
  gateHint: "Esta etapa fecha um ramo: confira o resultado com estes critérios antes que as próximas etapas o usem.",
  showCriteria: "Ver os critérios",
  copyCheck: "Copiar o prompt de validação",
  moreActions: "Mais ações da etapa {n}",
  regenerate: "Regenerar",
  split: "Dividir em duas",
  regenerating: "Reescrevendo…",
  splitting: "Dividindo…",
  regenerateUnavailable: "Regenerar precisa de IA, que não está disponível agora.",
  splitAtCap: "Um fluxo pode ter até 8 etapas.",
  stepError: "Não conseguimos reescrever esta etapa. Tente de novo em alguns segundos.",
  stepQuota: "Você já usou as reescritas de etapas de hoje. Elas voltam amanhã.",
  stepBasicSplit: "A IA não está disponível, então a etapa foi dividida em uma primeira versão e uma revisão.",
  remove: "Remover",
  removeBlocked: "{steps} usa esta etapa.",
  removeRewire: "Remover e reconectar",
  removeAtMin: "Um fluxo precisa de pelo menos 2 etapas.",
  cancel: "Cancelar",
  originEdited: "Editada",
  originRegenerated: "Reescrita",
  originSplit: "Dividida",
  dragHandle: "Mover a etapa {n}",
  moveEarlier: "Mover para antes",
  moveLater: "Mover para depois",
  staleMention: "O prompt ainda menciona {steps}",
  missingMention: "O prompt não diz onde colar {steps}",
  noteLabel: "Indicação (opcional)",
  notePlaceholder: "Ex.: mais curto, com exemplos…",
  editorTitle: "Editar etapas",
  editorHint: "Arraste uma etapa para mudar a ordem dentro da linha; para levá-la a outra linha, mude o que ela usa. Cada mudança renumera as etapas e seus marcadores.",
  rowLabel: "Linha {n}",
  fieldTitle: "Título",
  fieldGoal: "Objetivo",
  fieldPrompt: "Prompt",
  fieldOutput: "O que entrega",
  fieldChecks: "Critérios de validação",
  fieldChecksHint: "Um por linha, até 4.",
  dependsOn: "Usa o resultado de",
  dependsNone: "Começa pela tarefa principal",
  dependsBlocked: "usa esta etapa",
  addStep: "Adicionar uma etapa depois",
  addFirst: "Adicionar uma etapa",
  addAtCap: "Até 8 etapas.",
  newStepTitle: "Nova etapa",
  newStepGoal: "O que esta etapa alcança.",
  newStepOutput: "O resultado dela.",
  newStepPrompt: "Diga o que esta etapa deve fazer e o formato de resposta de que você precisa.",
  routing: "Escolhendo a melhor IA…",
  announcePicked: "Você pegou a etapa {n}, {title}.",
  announceMoved: "{title}: posição {n} de {total} na linha.",
  announceDropped: "{title} ficou na posição {n}.",
  announceNeeds: "A etapa {n} precisa antes da etapa {m}.",
  announceNeededBy: "A etapa {m} usa a etapa {n}: ela não pode ir depois.",
  announceRow: "Uma etapa muda de linha quando muda o que ela usa.",
  announceCancelled: "Movimento cancelado.",
  announceRemoved: "Etapa removida: {title}.",
  keyboardHint: "Para mover uma etapa, foque a alça e pressione Espaço; mova com as setas e pressione Espaço para soltar ou Esc para cancelar.",
  exportTitle: "Leve para as suas ferramentas",
  exportLead: "O Promptea escreve os prompts e os arquivos; ele não roda nenhum agente.",
  formatsAria: "Formato de exportação",
  experimental: "Experimental",
  formatMarkdown: "Markdown",
  formatClaudeCode: "Claude Code",
  formatCodex: "Codex",
  formatOrca: "Orca",
  descMarkdown: "Todo o fluxo em um documento, com as validações e o briefing do coordenador.",
  descClaudeCode: "Um subagente por etapa, um validador para os ramos e um comando com o nome do fluxo que coordena tudo.",
  descCodex: "Uma seção para o seu AGENTS.md, um arquivo de prompt por etapa e um script que roda linha por linha (bash e PowerShell).",
  descOrca: "Um briefing para o agente coordenador do Orca e um arquivo de tarefa por etapa e por validação.",
  whatYouGet: "O que você recebe",
  download: "Baixar .zip",
  copySetup: "Copiar prompt de instalação",
  copyMarkdown: "Copiar",
  copied: "Copiado",
  setupHint: "Sem baixar nada: cole o prompt de instalação no {tool}, dentro do seu repositório, e ele cria os arquivos sozinho.",
  codexWarning: "O run.sh usa --full-auto, que deixa o Codex modificar sua árvore de trabalho. Rode com --read-only para ele só ler.",
  orcaWarning: "A orquestração do Orca é experimental e as opções mudam: o briefing pede ao coordenador que leia a ajuda atual antes de começar.",
  promise: "O Promptea escreve os prompts e os arquivos; ele não roda nenhum agente.",
};

const zh: FlowUiCopy = {
  sourceExample: "现成示例",
  exampleNotice: "这是一个预先编排好的示例，没有使用AI。你可以编辑、导出，或者写下自己的任务。",
  exampleLoading: "正在打开示例…",
  exampleError: "无法打开示例，请重试。",
  gatesCount: "{n}个验证点",
  saveToLibrary: "保存到提示词库",
  saved: "已保存",
  openLibrary: "打开提示词库",
  saveFailed: "无法保存：浏览器阻止了本地存储。",
  saveTooLarge: "这个流程太大，无法保存在浏览器中。",
  editSteps: "编辑步骤",
  doneEditing: "完成",
  briefTitle: "协调者简报",
  briefHint: "写给协调者的计划：哪些步骤并行、谁等待谁、在哪里验证结果。",
  copyBrief: "复制简报",
  gateLabel: "交出前先验证",
  gateHint: "这一步是一个分支的终点：在后续步骤使用之前，先用这些标准检查它的结果。",
  showCriteria: "查看标准",
  copyCheck: "复制验证提示词",
  moreActions: "第{n}步的更多操作",
  regenerate: "重新生成",
  split: "拆成两步",
  regenerating: "正在重写…",
  splitting: "正在拆分…",
  regenerateUnavailable: "重新生成需要AI，目前不可用。",
  splitAtCap: "一个流程最多8步。",
  stepError: "无法重写这一步，请几秒后再试。",
  stepQuota: "今天的步骤重写次数已用完，明天恢复。",
  stepBasicSplit: "AI不可用，因此把这一步拆成了初版和复查两步。",
  remove: "删除",
  removeBlocked: "{steps}使用了这一步。",
  removeRewire: "删除并重新连接",
  removeAtMin: "一个流程至少需要2步。",
  cancel: "取消",
  originEdited: "已编辑",
  originRegenerated: "已重写",
  originSplit: "已拆分",
  dragHandle: "移动第{n}步",
  moveEarlier: "前移",
  moveLater: "后移",
  staleMention: "提示词中仍提到{steps}",
  missingMention: "提示词没有说明在哪里粘贴{steps}",
  noteLabel: "说明（可选）",
  notePlaceholder: "例如：更简短、附示例…",
  editorTitle: "编辑步骤",
  editorHint: "拖动步骤可以调整它在同一行中的顺序；要移到另一行，请修改它使用的内容。每次修改都会重新编号步骤及其占位符。",
  rowLabel: "第{n}行",
  fieldTitle: "标题",
  fieldGoal: "目标",
  fieldPrompt: "提示词",
  fieldOutput: "交付内容",
  fieldChecks: "验证标准",
  fieldChecksHint: "每行一条，最多4条。",
  dependsOn: "使用以下步骤的结果",
  dependsNone: "从主任务开始",
  dependsBlocked: "使用了这一步",
  addStep: "在后面添加一步",
  addFirst: "添加一步",
  addAtCap: "最多8步。",
  newStepTitle: "新步骤",
  newStepGoal: "这一步要达成的目标。",
  newStepOutput: "它的结果。",
  newStepPrompt: "说明这一步要做什么，以及你需要的回答格式。",
  routing: "正在挑选最合适的AI…",
  announcePicked: "已拿起第{n}步：{title}。",
  announceMoved: "{title}：在本行第{n}个，共{total}个。",
  announceDropped: "{title}已放在第{n}个位置。",
  announceNeeds: "第{n}步需要先完成第{m}步。",
  announceNeededBy: "第{m}步使用了第{n}步：不能放在它后面。",
  announceRow: "步骤使用的内容改变时，它才会换到另一行。",
  announceCancelled: "已取消移动。",
  announceRemoved: "已删除步骤：{title}。",
  keyboardHint: "要移动步骤，请聚焦其拖动柄并按空格键，用方向键移动，再按空格键放下，或按Esc取消。",
  exportTitle: "带到你的工具里",
  exportLead: "Promptea负责写提示词和文件，不会运行任何代理。",
  formatsAria: "导出格式",
  experimental: "实验性",
  formatMarkdown: "Markdown",
  formatClaudeCode: "Claude Code",
  formatCodex: "Codex",
  formatOrca: "Orca",
  descMarkdown: "整个流程汇成一份文档，包含验证标准和协调者简报。",
  descClaudeCode: "每一步一个子代理，一个负责分支验证的检查代理，以及一个以流程命名、负责协调它们的命令。",
  descCodex: "一段添加到AGENTS.md的内容、每步一个提示词文件，以及逐行运行它们的脚本（bash和PowerShell）。",
  descOrca: "一份给Orca协调者代理的简报，以及每一步、每个验证点各一个任务文件。",
  whatYouGet: "你会得到",
  download: "下载 .zip",
  copySetup: "复制安装提示词",
  copyMarkdown: "复制",
  copied: "已复制",
  setupHint: "无需下载：在你的代码仓库中把安装提示词粘贴给{tool}，它会自己创建这些文件。",
  codexWarning: "run.sh使用--full-auto，会允许Codex修改你的工作区。加上--read-only运行则只读。",
  orcaWarning: "Orca的编排功能仍是实验性的，参数会变化：简报会要求协调者先阅读当前的帮助。",
  promise: "Promptea负责写提示词和文件，不会运行任何代理。",
};

const FLOW_UI: Record<Lang, FlowUiCopy> = { es, en, pt, zh };

export function flowUiCopy(lang: Lang): FlowUiCopy {
  return FLOW_UI[lang];
}

/** For tests: all four. */
export const FLOW_UI_COPY = FLOW_UI;

// ── Library: the Flows tab ─────────────────────────────────────────────────

export type LibraryFlowsCopy = {
  tablistAria: string;
  tabPrompts: string;
  tabFlows: string;
  subtitleFlows: string;
  count: string;
  /** The count when there is exactly one flow. */
  countOne: string;
  searchPlaceholder: string;
  emptyTitle: string;
  empty: string;
  goFlow: string;
  open: string;
  steps: string;
  progress: string;
  checks: string;
  showSteps: string;
  exampleBadge: string;
  aiBadge: string;
  basicBadge: string;
  favorite: string;
  unfavorite: string;
  delete: string;
  deleteAll: string;
  deleteAllConfirm: string;
  deleteAllYes: string;
  cancel: string;
  updated: string;
};

const LIB: Record<Lang, LibraryFlowsCopy> = {
  es: {
    tablistAria: "Qué mostrar",
    tabPrompts: "Prompts",
    tabFlows: "Flujos",
    subtitleFlows: "Los flujos que guardaste, con sus pasos, validaciones y avance.",
    count: "{n} flujos guardados",
    countOne: "1 flujo guardado",
    searchPlaceholder: "Buscá en tus flujos…",
    emptyTitle: "Todavía no guardaste flujos",
    empty: "Armá un flujo y tocá «Guardar en la biblioteca»: va a aparecer acá, con sus pasos y tu avance.",
    goFlow: "Ir a Flujo",
    open: "Abrir",
    steps: "{n} pasos",
    progress: "{done} de {total} hechos",
    checks: "{n} validaciones",
    showSteps: "Ver los pasos",
    exampleBadge: "Ejemplo",
    aiBadge: "Con IA",
    basicBadge: "Plan básico",
    favorite: "Marcar como favorito",
    unfavorite: "Quitar de favoritos",
    delete: "Borrar",
    deleteAll: "Borrar todos",
    deleteAllConfirm: "¿Borrar los {n} flujos guardados? No se puede deshacer.",
    deleteAllYes: "Sí, borrar todo",
    cancel: "Cancelar",
    updated: "Guardado",
  },
  en: {
    tablistAria: "What to show",
    tabPrompts: "Prompts",
    tabFlows: "Flows",
    subtitleFlows: "The flows you saved, with their steps, checks and progress.",
    count: "{n} flows saved",
    countOne: "1 flow saved",
    searchPlaceholder: "Search your flows…",
    emptyTitle: "No saved flows yet",
    empty: "Build a flow and press \"Save to Library\": it will show up here, with its steps and your progress.",
    goFlow: "Go to Flow",
    open: "Open",
    steps: "{n} steps",
    progress: "{done} of {total} done",
    checks: "{n} checks",
    showSteps: "Show the steps",
    exampleBadge: "Example",
    aiBadge: "With AI",
    basicBadge: "Basic plan",
    favorite: "Mark as favorite",
    unfavorite: "Remove from favorites",
    delete: "Delete",
    deleteAll: "Delete all",
    deleteAllConfirm: "Delete all {n} saved flows? This cannot be undone.",
    deleteAllYes: "Yes, delete everything",
    cancel: "Cancel",
    updated: "Saved",
  },
  pt: {
    tablistAria: "O que mostrar",
    tabPrompts: "Prompts",
    tabFlows: "Fluxos",
    subtitleFlows: "Os fluxos que você salvou, com etapas, validações e progresso.",
    count: "{n} fluxos salvos",
    countOne: "1 fluxo salvo",
    searchPlaceholder: "Busque nos seus fluxos…",
    emptyTitle: "Você ainda não salvou fluxos",
    empty: "Monte um fluxo e toque em \"Salvar na biblioteca\": ele vai aparecer aqui, com as etapas e o seu progresso.",
    goFlow: "Ir para Fluxo",
    open: "Abrir",
    steps: "{n} etapas",
    progress: "{done} de {total} feitas",
    checks: "{n} validações",
    showSteps: "Ver as etapas",
    exampleBadge: "Exemplo",
    aiBadge: "Com IA",
    basicBadge: "Plano básico",
    favorite: "Marcar como favorito",
    unfavorite: "Remover dos favoritos",
    delete: "Apagar",
    deleteAll: "Apagar todos",
    deleteAllConfirm: "Apagar os {n} fluxos salvos? Não dá para desfazer.",
    deleteAllYes: "Sim, apagar tudo",
    cancel: "Cancelar",
    updated: "Salvo",
  },
  zh: {
    tablistAria: "显示内容",
    tabPrompts: "提示词",
    tabFlows: "流程",
    subtitleFlows: "你保存的流程，包含步骤、验证点和进度。",
    count: "已保存{n}个流程",
    countOne: "已保存1个流程",
    searchPlaceholder: "搜索你的流程…",
    emptyTitle: "还没有保存的流程",
    empty: "生成一个流程后点击“保存到提示词库”，它就会出现在这里，连同步骤和你的进度。",
    goFlow: "前往流程",
    open: "打开",
    steps: "{n}步",
    progress: "已完成{done}/{total}",
    checks: "{n}个验证点",
    showSteps: "查看步骤",
    exampleBadge: "示例",
    aiBadge: "AI生成",
    basicBadge: "基础方案",
    favorite: "加入收藏",
    unfavorite: "取消收藏",
    delete: "删除",
    deleteAll: "全部删除",
    deleteAllConfirm: "要删除全部{n}个已保存的流程吗？此操作无法撤销。",
    deleteAllYes: "是的，全部删除",
    cancel: "取消",
    updated: "保存于",
  },
};

export function libraryFlowsCopy(lang: Lang): LibraryFlowsCopy {
  return LIB[lang];
}

export const LIBRARY_FLOWS_COPY = LIB;
