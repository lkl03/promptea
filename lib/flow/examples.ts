// lib/flow/examples.ts
//
// v2.0.0 (Flujo v2) — prearmed example flows, one per matching guide. They
// cost nothing, use no quota and appear at once: `/flow?example=<id>` and the
// example chips of the flow page open them, and each guide links to its own
// (lib/seo/content/guides.ts `flowExample`).
//
// Hand-written in four languages (es with voseo, pt-BR, zh-CN with full-width
// punctuation). Every example has acceptance criteria per step and at least
// one parallel row, and passes cleanDrafts. Prompts use the basic templates'
// tokens: {task} is the main task, {sN} the placeholder of step N.
//
// Routing (the best AI per step) needs the matcher, which stays on the
// server: `examplePlan` is called by the page (server component) and by
// GET /api/flow/example, never from the browser bundle.

import type { Lang } from "@/lib/domain";
import { stepPlaceholder } from "./placeholder";
import { normalizePlan } from "./edit";
import { cleanDrafts } from "./layout";
import { assembleSteps } from "./route";
import type { FlowPlan, FlowStepDraft } from "./types";

type L = Record<Lang, string>;
type ExampleStep = { title: L; goal: L; prompt: L; output: L; dependsOn: number[]; checks: L[] };
type Example = { guide: string; label: L; task: L; summary: L; steps: ExampleStep[] };

export const FLOW_EXAMPLE_IDS = ["prompt-chaining", "code-feature", "research-decision", "sales-proposal", "data-analysis", "blog-post"] as const;
export type FlowExampleId = (typeof FLOW_EXAMPLE_IDS)[number];

export function isFlowExampleId(v: unknown): v is FlowExampleId {
  return typeof v === "string" && (FLOW_EXAMPLE_IDS as readonly string[]).includes(v);
}

const EXAMPLES: Record<FlowExampleId, Example> = {
  "prompt-chaining": {
    guide: "prompt-chaining",
    label: { es: "Entrevista → memo de insights", en: "Interview → insights memo", pt: "Entrevista → memo de insights", zh: "访谈 → 洞察备忘录" },
    task: {
      es: "Convertir la transcripción de una entrevista de 40 minutos con un cliente en un memo de insights de producto para el equipo.",
      en: "Turn the transcript of a 40-minute customer interview into a product insights memo for the team.",
      pt: "Transformar a transcrição de uma entrevista de 40 minutos com um cliente em um memo de insights de produto para o time.",
      zh: "把一段40分钟客户访谈的文字稿整理成一份给团队看的产品洞察备忘录。",
    },
    summary: {
      es: "Primero los hechos, después temas y citas en paralelo, y al final el memo: cada paso hace una sola cosa y le pasa su resultado al siguiente.",
      en: "Facts first, then themes and quotes in parallel, and the memo last: each step does one thing and hands its result to the next.",
      pt: "Primeiro os fatos, depois temas e citações em paralelo e, por fim, o memo: cada etapa faz uma só coisa e passa o resultado para a próxima.",
      zh: "先提取事实，再并行整理主题和引语，最后写备忘录：每一步只做一件事，并把结果交给下一步。",
    },
    steps: [
      {
        title: { es: "Extraer los hechos", en: "Extract the facts", pt: "Extrair os fatos", zh: "提取事实" },
        goal: { es: "Sacar de la transcripción todo lo que dijo el cliente, sin interpretar.", en: "Pull everything the customer said out of the transcript, without interpreting.", pt: "Tirar da transcrição tudo o que o cliente disse, sem interpretar.", zh: "从文字稿中提取客户说过的一切，不做解读。" },
        prompt: {
          es: "Leé esta transcripción y extraé, en una lista, cada problema, pedido y cita textual del cliente. Copiá las citas palabra por palabra y anotá el minuto cuando aparezca. Todavía no interpretes nada.\n\nTarea:\n{task}\n\nTranscripción:\n(pegala acá)",
          en: "Read this transcript and extract, as a list, every problem, request and verbatim quote from the customer. Copy quotes word for word and note the minute when it appears. Do not interpret anything yet.\n\nTask:\n{task}\n\nTranscript:\n(paste it here)",
          pt: "Leia esta transcrição e extraia, em uma lista, cada problema, pedido e citação literal do cliente. Copie as citações palavra por palavra e anote o minuto quando aparecer. Ainda não interprete nada.\n\nTarefa:\n{task}\n\nTranscrição:\n(cole aqui)",
          zh: "阅读这份文字稿，以列表形式提取客户提到的每个问题、需求和原话。原话要逐字照抄，有时间点的请注明分钟。暂时不要做任何解读。\n\n任务：\n{task}\n\n文字稿：\n（粘贴在这里）",
        },
        output: { es: "Lista de hallazgos con citas.", en: "A list of findings with quotes.", pt: "Lista de achados com citações.", zh: "附原话的发现清单。" },
        dependsOn: [],
        checks: [
          { es: "Cada cita está copiada textual", en: "Every quote is copied verbatim", pt: "Cada citação está copiada literalmente", zh: "每句原话都逐字照抄" },
          { es: "No hay interpretaciones ni conclusiones", en: "There are no interpretations or conclusions", pt: "Não há interpretações nem conclusões", zh: "没有解读或结论" },
          { es: "Problemas, pedidos y citas aparecen separados", en: "Problems, requests and quotes are kept apart", pt: "Problemas, pedidos e citações aparecem separados", zh: "问题、需求和原话分开列出" },
        ],
      },
      {
        title: { es: "Agrupar en temas", en: "Group into themes", pt: "Agrupar em temas", zh: "归纳主题" },
        goal: { es: "Ordenar los hallazgos en pocos temas, con su frecuencia.", en: "Sort the findings into a few themes, with how often each came up.", pt: "Organizar os achados em poucos temas, com a frequência de cada um.", zh: "把发现归纳为几个主题，并统计出现频率。" },
        prompt: {
          es: "Agrupá estos hallazgos en 3 a 6 temas. Para cada tema: un nombre corto, qué hallazgos cubre y cuántas veces apareció. Ordenalos del más al menos frecuente.\n\nHallazgos:\n{s1}",
          en: "Group these findings into 3 to 6 themes. For each theme: a short name, the findings it covers and how many times it came up. Order them from most to least frequent.\n\nFindings:\n{s1}",
          pt: "Agrupe estes achados em 3 a 6 temas. Para cada tema: um nome curto, quais achados ele cobre e quantas vezes apareceu. Ordene do mais ao menos frequente.\n\nAchados:\n{s1}",
          zh: "把这些发现归纳为3到6个主题。每个主题写出：简短的名称、涵盖哪些发现、出现了几次。按出现频率从高到低排列。\n\n发现：\n{s1}",
        },
        output: { es: "Temas con frecuencia.", en: "Themes with their frequency.", pt: "Temas com frequência.", zh: "带频率的主题。" },
        dependsOn: [1],
        checks: [
          { es: "Entre 3 y 6 temas", en: "Between 3 and 6 themes", pt: "Entre 3 e 6 temas", zh: "3到6个主题" },
          { es: "Cada hallazgo cae en un tema", en: "Every finding falls under a theme", pt: "Cada achado cai em um tema", zh: "每条发现都归入某个主题" },
        ],
      },
      {
        title: { es: "Elegir las citas", en: "Pick the quotes", pt: "Escolher as citações", zh: "挑选原话" },
        goal: { es: "Quedarse con las citas que mejor muestran los dolores del cliente.", en: "Keep the quotes that best show the customer's pains.", pt: "Ficar com as citações que melhor mostram as dores do cliente.", zh: "保留最能体现客户痛点的原话。" },
        prompt: {
          es: "De estos hallazgos, elegí las 5 citas que mejor muestran los dolores del cliente. Para cada una: la cita textual y una línea sobre por qué importa.\n\nHallazgos:\n{s1}",
          en: "From these findings, pick the 5 quotes that best show the customer's pains. For each: the verbatim quote and one line on why it matters.\n\nFindings:\n{s1}",
          pt: "Destes achados, escolha as 5 citações que melhor mostram as dores do cliente. Para cada uma: a citação literal e uma linha sobre por que ela importa.\n\nAchados:\n{s1}",
          zh: "从这些发现中挑出最能体现客户痛点的5句原话。每句写出：原话，以及一行说明它为什么重要。\n\n发现：\n{s1}",
        },
        output: { es: "Cinco citas comentadas.", en: "Five quotes with a note each.", pt: "Cinco citações comentadas.", zh: "五句附说明的原话。" },
        dependsOn: [1],
        checks: [
          { es: "Son exactamente 5 citas textuales", en: "Exactly 5 verbatim quotes", pt: "São exatamente 5 citações literais", zh: "恰好5句逐字原话" },
          { es: "Cada una explica por qué importa", en: "Each says why it matters", pt: "Cada uma explica por que importa", zh: "每句都说明了重要性" },
        ],
      },
      {
        title: { es: "Escribir el memo", en: "Write the memo", pt: "Escrever o memo", zh: "撰写备忘录" },
        goal: { es: "Juntar temas y citas en un memo de una página para el equipo.", en: "Bring themes and quotes together in a one-page memo for the team.", pt: "Juntar temas e citações em um memo de uma página para o time.", zh: "把主题和原话整合成一页给团队的备忘录。" },
        prompt: {
          es: "Escribí un memo de insights de una página para el equipo de producto: resumen en 3 líneas, temas por impacto, las citas que los respaldan y 3 próximos pasos recomendados. Usá solo lo que está abajo.\n\nTemas:\n{s2}\n\nCitas:\n{s3}",
          en: "Write a one-page insights memo for the product team: a 3-line summary, themes by impact, the quotes that back them and 3 recommended next steps. Use only what is below.\n\nThemes:\n{s2}\n\nQuotes:\n{s3}",
          pt: "Escreva um memo de insights de uma página para o time de produto: resumo em 3 linhas, temas por impacto, as citações que os sustentam e 3 próximos passos recomendados. Use só o que está abaixo.\n\nTemas:\n{s2}\n\nCitações:\n{s3}",
          zh: "为产品团队写一页洞察备忘录：3行摘要、按影响排序的主题、支撑它们的原话，以及3个建议的下一步。只使用下面提供的内容。\n\n主题：\n{s2}\n\n原话：\n{s3}",
        },
        output: { es: "Memo de insights listo para compartir.", en: "An insights memo ready to share.", pt: "Memo de insights pronto para compartilhar.", zh: "可直接分享的洞察备忘录。" },
        dependsOn: [2, 3],
        checks: [
          { es: "Entra en una página", en: "Fits on one page", pt: "Cabe em uma página", zh: "篇幅不超过一页" },
          { es: "Cada tema tiene al menos una cita", en: "Every theme has at least one quote", pt: "Cada tema tem pelo menos uma citação", zh: "每个主题至少有一句原话" },
          { es: "Cierra con 3 próximos pasos concretos", en: "Ends with 3 concrete next steps", pt: "Fecha com 3 próximos passos concretos", zh: "以3个具体的下一步结尾" },
        ],
      },
    ],
  },

  "code-feature": {
    guide: "code-prompts-that-work",
    label: { es: "Exportar a CSV en React + Node", en: "CSV export in React + Node", pt: "Exportar CSV em React + Node", zh: "React + Node 导出CSV" },
    task: {
      es: "Agregar exportación a CSV a la tabla de pedidos de nuestro panel de administración en React + Node, respetando los filtros actuales.",
      en: "Add CSV export to the orders table of our React + Node admin panel, respecting the current filters.",
      pt: "Adicionar exportação para CSV na tabela de pedidos do nosso painel administrativo em React + Node, respeitando os filtros atuais.",
      zh: "为我们React + Node管理后台的订单表添加CSV导出功能，并保留当前的筛选条件。",
    },
    summary: {
      es: "Una especificación primero; después backend, frontend y pruebas en paralelo; al final una revisión que lo integra todo.",
      en: "A spec first; then backend, frontend and tests in parallel; a review that integrates everything last.",
      pt: "Uma especificação primeiro; depois backend, frontend e testes em paralelo; por fim uma revisão que integra tudo.",
      zh: "先写规格说明；再并行完成后端、前端和测试；最后通过审查把一切整合起来。",
    },
    steps: [
      {
        title: { es: "Escribir la especificación", en: "Write the spec", pt: "Escrever a especificação", zh: "编写规格说明" },
        goal: { es: "Dejar claro qué se construye antes de escribir código.", en: "Make clear what gets built before any code.", pt: "Deixar claro o que será construído antes de escrever código.", zh: "在写代码之前明确要做什么。" },
        prompt: {
          es: "Convertí esta tarea en una especificación breve: endpoint, columnas, cómo se aplican los filtros, nombre del archivo, límites para exportaciones grandes y criterios de aceptación verificables. Si algo no está claro, listá primero las preguntas.\n\nTarea:\n{task}",
          en: "Turn this task into a short spec: endpoint, columns, how the filters apply, file name, limits for large exports and testable acceptance criteria. If anything is unclear, list your questions first.\n\nTask:\n{task}",
          pt: "Transforme esta tarefa em uma especificação curta: endpoint, colunas, como os filtros se aplicam, nome do arquivo, limites para exportações grandes e critérios de aceite verificáveis. Se algo não estiver claro, liste primeiro as perguntas.\n\nTarefa:\n{task}",
          zh: "把这项任务整理成一份简短的规格说明：接口、列、筛选条件如何生效、文件名、大批量导出的限制，以及可验证的验收标准。如有不清楚的地方，先列出问题。\n\n任务：\n{task}",
        },
        output: { es: "Especificación con criterios de aceptación.", en: "A spec with acceptance criteria.", pt: "Especificação com critérios de aceite.", zh: "带验收标准的规格说明。" },
        dependsOn: [],
        checks: [
          { es: "Cada requisito tiene un criterio verificable", en: "Every requirement has a testable criterion", pt: "Cada requisito tem um critério verificável", zh: "每条需求都有可验证的标准" },
          { es: "Dice cómo se aplican los filtros actuales", en: "Says how the current filters apply", pt: "Diz como os filtros atuais se aplicam", zh: "说明了当前筛选条件如何生效" },
        ],
      },
      {
        title: { es: "Construir el endpoint", en: "Build the endpoint", pt: "Construir o endpoint", zh: "实现后端接口" },
        goal: { es: "Generar el CSV en el servidor con los mismos filtros que la tabla.", en: "Produce the CSV on the server with the same filters as the table.", pt: "Gerar o CSV no servidor com os mesmos filtros da tabela.", zh: "在服务端用与表格相同的筛选条件生成CSV。" },
        prompt: {
          es: "Implementá el endpoint de Node descrito en esta especificación: generá el CSV en streaming, aplicá los mismos filtros que la tabla, poné los encabezados de descarga y manejá los errores. No toques el frontend.\n\nEspecificación:\n{s1}",
          en: "Implement the Node endpoint described in this spec: stream the CSV, apply the same filters as the table, set the download headers and handle errors. Do not touch the frontend.\n\nSpec:\n{s1}",
          pt: "Implemente o endpoint em Node descrito nesta especificação: gere o CSV em streaming, aplique os mesmos filtros da tabela, defina os cabeçalhos de download e trate os erros. Não mexa no frontend.\n\nEspecificação:\n{s1}",
          zh: "实现这份规格说明中描述的Node接口：以流式方式生成CSV，应用与表格相同的筛选条件，设置下载响应头并处理错误。不要改动前端。\n\n规格说明：\n{s1}",
        },
        output: { es: "Código del endpoint.", en: "The endpoint code.", pt: "Código do endpoint.", zh: "接口代码。" },
        dependsOn: [1],
        checks: [
          { es: "Aplica exactamente los filtros de la tabla", en: "Applies exactly the table's filters", pt: "Aplica exatamente os filtros da tabela", zh: "完全应用了表格的筛选条件" },
          { es: "Escapa comas, comillas y saltos de línea", en: "Escapes commas, quotes and line breaks", pt: "Escapa vírgulas, aspas e quebras de linha", zh: "正确转义逗号、引号和换行" },
          { es: "Devuelve un error claro si algo falla", en: "Returns a clear error when something fails", pt: "Devolve um erro claro se algo falhar", zh: "出错时返回清晰的错误" },
        ],
      },
      {
        title: { es: "Construir el botón", en: "Build the button", pt: "Construir o botão", zh: "实现前端按钮" },
        goal: { es: "Darle al usuario un botón de exportar que use sus filtros.", en: "Give the user an export button that uses their filters.", pt: "Dar ao usuário um botão de exportar que use os filtros dele.", zh: "给用户一个使用当前筛选条件的导出按钮。" },
        prompt: {
          es: "Implementá el lado de React descrito en esta especificación: un botón «Exportar CSV» en la tabla de pedidos que mande los filtros actuales y muestre progreso y errores. No toques el backend.\n\nEspecificación:\n{s1}",
          en: "Implement the React side described in this spec: an \"Export CSV\" button on the orders table that sends the current filters and shows progress and errors. Do not touch the backend.\n\nSpec:\n{s1}",
          pt: "Implemente o lado React descrito nesta especificação: um botão \"Exportar CSV\" na tabela de pedidos que envie os filtros atuais e mostre progresso e erros. Não mexa no backend.\n\nEspecificação:\n{s1}",
          zh: "实现这份规格说明中描述的React部分：在订单表上添加“导出CSV”按钮，发送当前筛选条件，并显示进度和错误。不要改动后端。\n\n规格说明：\n{s1}",
        },
        output: { es: "Código del componente.", en: "The component code.", pt: "Código do componente.", zh: "组件代码。" },
        dependsOn: [1],
        checks: [
          { es: "Manda los filtros activos en la petición", en: "Sends the active filters in the request", pt: "Envia os filtros ativos na requisição", zh: "请求中带上当前筛选条件" },
          { es: "Muestra progreso y errores", en: "Shows progress and errors", pt: "Mostra progresso e erros", zh: "显示进度和错误" },
        ],
      },
      {
        title: { es: "Escribir las pruebas", en: "Write the tests", pt: "Escrever os testes", zh: "编写测试" },
        goal: { es: "Cubrir cada criterio de aceptación con pruebas.", en: "Cover every acceptance criterion with tests.", pt: "Cobrir cada critério de aceite com testes.", zh: "用测试覆盖每条验收标准。" },
        prompt: {
          es: "Escribí las pruebas de esta especificación: el endpoint (filtros, escape de comas y comillas, resultado vacío) y el botón (llama al endpoint con los filtros actuales). Cada prueba ligada a un criterio. No implementes la solución.\n\nEspecificación:\n{s1}",
          en: "Write the tests for this spec: the endpoint (filters, escaping of commas and quotes, empty result) and the button (calls the endpoint with the current filters). Tie each test to a criterion. Do not implement the solution.\n\nSpec:\n{s1}",
          pt: "Escreva os testes desta especificação: o endpoint (filtros, escape de vírgulas e aspas, resultado vazio) e o botão (chama o endpoint com os filtros atuais). Ligue cada teste a um critério. Não implemente a solução.\n\nEspecificação:\n{s1}",
          zh: "为这份规格说明编写测试：接口（筛选、逗号和引号的转义、空结果）和按钮（使用当前筛选条件调用接口）。每个测试对应一条标准。不要实现方案本身。\n\n规格说明：\n{s1}",
        },
        output: { es: "Pruebas por criterio.", en: "Tests mapped to the criteria.", pt: "Testes por critério.", zh: "按标准对应的测试。" },
        dependsOn: [1],
        checks: [
          { es: "Hay al menos una prueba por criterio", en: "At least one test per criterion", pt: "Há pelo menos um teste por critério", zh: "每条标准至少一个测试" },
          { es: "Incluye el caso de resultado vacío", en: "Includes the empty-result case", pt: "Inclui o caso de resultado vazio", zh: "包含空结果的情况" },
        ],
      },
      {
        title: { es: "Revisar e integrar", en: "Review and integrate", pt: "Revisar e integrar", zh: "审查与整合" },
        goal: { es: "Cruzar código y pruebas, corregir y dejar la versión final.", en: "Check the code against the tests, fix it and produce the final version.", pt: "Cruzar código e testes, corrigir e deixar a versão final.", zh: "对照测试检查代码，修正并给出最终版本。" },
        prompt: {
          es: "Revisá el endpoint y el botón contra estas pruebas. Listá errores y huecos; después devolvé el código corregido y cómo correr las pruebas.\n\nEndpoint:\n{s2}\n\nBotón:\n{s3}\n\nPruebas:\n{s4}",
          en: "Review the endpoint and the button against these tests. List bugs and gaps; then return the corrected code and how to run the tests.\n\nEndpoint:\n{s2}\n\nButton:\n{s3}\n\nTests:\n{s4}",
          pt: "Revise o endpoint e o botão contra estes testes. Liste erros e lacunas; depois devolva o código corrigido e como rodar os testes.\n\nEndpoint:\n{s2}\n\nBotão:\n{s3}\n\nTestes:\n{s4}",
          zh: "对照这些测试审查接口和按钮。列出错误和遗漏，然后给出修正后的代码以及运行测试的方法。\n\n接口：\n{s2}\n\n按钮：\n{s3}\n\n测试：\n{s4}",
        },
        output: { es: "Versión final revisada.", en: "The reviewed final version.", pt: "Versão final revisada.", zh: "审查后的最终版本。" },
        dependsOn: [2, 3, 4],
        checks: [
          { es: "Todas las pruebas pasan", en: "Every test passes", pt: "Todos os testes passam", zh: "所有测试通过" },
          { es: "Cada problema está corregido o justificado", en: "Every issue is fixed or justified", pt: "Cada problema foi corrigido ou justificado", zh: "每个问题都已修复或说明理由" },
          { es: "Explica cómo correr las pruebas", en: "Says how to run the tests", pt: "Explica como rodar os testes", zh: "说明了如何运行测试" },
        ],
      },
    ],
  },

  "research-decision": {
    guide: "ai-prompts-for-research",
    label: { es: "Decidir con evidencia: Slack vs. Teams", en: "Decide with evidence: Slack vs. Teams", pt: "Decidir com evidências: Slack vs. Teams", zh: "用证据做决定：Slack还是Teams" },
    task: {
      es: "Decidir, con evidencia, si nuestro equipo de 12 personas debería pasar de Slack a Microsoft Teams.",
      en: "Decide, with evidence, whether our 12-person team should move from Slack to Microsoft Teams.",
      pt: "Decidir, com evidências, se nosso time de 12 pessoas deveria migrar do Slack para o Microsoft Teams.",
      zh: "用证据判断我们12人的团队是否应该从Slack迁移到Microsoft Teams。",
    },
    summary: {
      es: "Se enmarca la decisión, después se juntan evidencia y criterios en paralelo, y al final se puntúan las dos opciones.",
      en: "Frame the decision, then gather evidence and criteria in parallel, and score both options last.",
      pt: "Enquadra-se a decisão, depois evidências e critérios em paralelo e, por fim, as duas opções são pontuadas.",
      zh: "先界定决策，再并行收集证据和制定标准，最后为两个选项打分。",
    },
    steps: [
      {
        title: { es: "Enmarcar la decisión", en: "Frame the decision", pt: "Enquadrar a decisão", zh: "界定决策" },
        goal: { es: "Definir la pregunta, el alcance y qué hace falta saber.", en: "Define the question, the scope and what we need to know.", pt: "Definir a pergunta, o escopo e o que é preciso saber.", zh: "明确问题、范围以及需要了解的信息。" },
        prompt: {
          es: "Armá el marco de esta decisión: la pregunta exacta, qué entra y qué queda afuera, a quién afecta y qué necesitamos saber para decidir. No respondas todavía la pregunta.\n\nTarea:\n{task}",
          en: "Build the frame for this decision: the exact question, what is in and out of scope, who it affects and what we need to know to decide. Do not answer the question yet.\n\nTask:\n{task}",
          pt: "Monte o enquadramento desta decisão: a pergunta exata, o que entra e o que fica de fora, quem é afetado e o que precisamos saber para decidir. Ainda não responda à pergunta.\n\nTarefa:\n{task}",
          zh: "为这个决策搭建框架：确切的问题、范围内外的内容、会影响到谁，以及做决定前需要了解什么。暂时不要回答这个问题。\n\n任务：\n{task}",
        },
        output: { es: "Marco de la decisión.", en: "The decision frame.", pt: "Enquadramento da decisão.", zh: "决策框架。" },
        dependsOn: [],
        checks: [
          { es: "La pregunta se puede responder con sí o no", en: "The question can be answered yes or no", pt: "A pergunta pode ser respondida com sim ou não", zh: "问题可以用“是”或“否”回答" },
          { es: "Dice qué queda fuera del alcance", en: "Says what is out of scope", pt: "Diz o que fica fora do escopo", zh: "说明了不在范围内的内容" },
        ],
      },
      {
        title: { es: "Reunir evidencia", en: "Gather evidence", pt: "Reunir evidências", zh: "收集证据" },
        goal: { es: "Juntar datos verificables sobre cada punto del marco.", en: "Collect checkable facts on each point of the frame.", pt: "Juntar dados verificáveis sobre cada ponto do enquadramento.", zh: "就框架中的每一点收集可核实的事实。" },
        prompt: {
          es: "Reuní evidencia sobre cada punto de este marco: precios, funciones que usamos, esfuerzo de migración e integraciones. Citá una fuente por afirmación y marcá lo que no pudiste verificar.\n\nMarco:\n{s1}",
          en: "Gather evidence on each point of this frame: pricing, features we use, migration effort and integrations. Cite a source for each claim and flag what you could not verify.\n\nFrame:\n{s1}",
          pt: "Reúna evidências sobre cada ponto deste enquadramento: preços, funções que usamos, esforço de migração e integrações. Cite uma fonte por afirmação e marque o que não conseguiu verificar.\n\nEnquadramento:\n{s1}",
          zh: "就这个框架的每一点收集证据：价格、我们使用的功能、迁移工作量和集成。每个论断都注明来源，并标出无法核实的内容。\n\n框架：\n{s1}",
        },
        output: { es: "Evidencia con fuentes.", en: "Evidence with sources.", pt: "Evidências com fontes.", zh: "附来源的证据。" },
        dependsOn: [1],
        checks: [
          { es: "Cada afirmación tiene su fuente", en: "Every claim has its source", pt: "Cada afirmação tem sua fonte", zh: "每个论断都有来源" },
          { es: "Marca lo que no pudo verificar", en: "Flags what it could not verify", pt: "Marca o que não conseguiu verificar", zh: "标出了无法核实的内容" },
        ],
      },
      {
        title: { es: "Fijar los criterios", en: "Set the criteria", pt: "Definir os critérios", zh: "确定评估标准" },
        goal: { es: "Acordar cómo se va a decidir, antes de mirar los datos.", en: "Agree on how to decide, before looking at the data.", pt: "Combinar como decidir, antes de olhar os dados.", zh: "在看数据之前先约定决策方式。" },
        prompt: {
          es: "Proponé de 4 a 6 criterios con peso para decidir esta pregunta (por ejemplo costo, esfuerzo de adopción, integraciones). Explicá cada peso en una línea.\n\nMarco:\n{s1}",
          en: "Propose 4 to 6 weighted criteria to decide this question (for example cost, adoption effort, integrations). Explain each weight in one line.\n\nFrame:\n{s1}",
          pt: "Proponha de 4 a 6 critérios com peso para decidir esta pergunta (por exemplo custo, esforço de adoção, integrações). Explique cada peso em uma linha.\n\nEnquadramento:\n{s1}",
          zh: "提出4到6条带权重的标准来回答这个问题（例如成本、推广难度、集成）。每个权重用一行说明理由。\n\n框架：\n{s1}",
        },
        output: { es: "Criterios con peso.", en: "Weighted criteria.", pt: "Critérios com peso.", zh: "带权重的标准。" },
        dependsOn: [1],
        checks: [
          { es: "Entre 4 y 6 criterios", en: "Between 4 and 6 criteria", pt: "Entre 4 e 6 critérios", zh: "4到6条标准" },
          { es: "Los pesos suman 100 %", en: "The weights add up to 100%", pt: "Os pesos somam 100%", zh: "权重合计为100%" },
        ],
      },
      {
        title: { es: "Recomendar", en: "Recommend", pt: "Recomendar", zh: "给出建议" },
        goal: { es: "Puntuar las dos opciones y dar una recomendación con sus riesgos.", en: "Score both options and give a recommendation with its risks.", pt: "Pontuar as duas opções e dar uma recomendação com seus riscos.", zh: "为两个选项打分，并给出附风险说明的建议。" },
        prompt: {
          es: "Puntuá las dos opciones con estos criterios usando esta evidencia. Mostrá la tabla, la recomendación, el riesgo principal y qué haría cambiar la decisión.\n\nEvidencia:\n{s2}\n\nCriterios:\n{s3}",
          en: "Score both options against these criteria using this evidence. Show the table, the recommendation, the main risk and what would change the decision.\n\nEvidence:\n{s2}\n\nCriteria:\n{s3}",
          pt: "Pontue as duas opções com estes critérios usando estas evidências. Mostre a tabela, a recomendação, o risco principal e o que mudaria a decisão.\n\nEvidências:\n{s2}\n\nCritérios:\n{s3}",
          zh: "依据这些证据，用这些标准为两个选项打分。给出评分表、建议、主要风险，以及什么情况会改变这个决定。\n\n证据：\n{s2}\n\n标准：\n{s3}",
        },
        output: { es: "Recomendación con tabla y riesgos.", en: "A recommendation with a table and risks.", pt: "Recomendação com tabela e riscos.", zh: "附评分表和风险的建议。" },
        dependsOn: [2, 3],
        checks: [
          { es: "Cada criterio se aplica a las dos opciones", en: "Every criterion is applied to both options", pt: "Cada critério é aplicado às duas opções", zh: "每条标准都用于两个选项" },
          { es: "La recomendación sale de la tabla", en: "The recommendation follows from the table", pt: "A recomendação sai da tabela", zh: "建议由评分表得出" },
          { es: "Nombra el riesgo principal", en: "Names the main risk", pt: "Nomeia o risco principal", zh: "指出了主要风险" },
        ],
      },
    ],
  },

  "sales-proposal": {
    guide: "ai-prompts-for-proposals",
    label: { es: "Propuesta comercial: app de fidelización", en: "Sales proposal: loyalty app", pt: "Proposta comercial: app de fidelidade", zh: "销售提案：会员积分App" },
    task: {
      es: "Escribir una propuesta comercial para una cadena de panaderías que quiere una app de fidelización, con un presupuesto de unos USD 30.000.",
      en: "Write a sales proposal for a bakery chain that wants a loyalty app, with a budget of about USD 30,000.",
      pt: "Escrever uma proposta comercial para uma rede de padarias que quer um app de fidelidade, com um orçamento de cerca de USD 30.000.",
      zh: "为一家想做会员积分App的连锁面包店撰写销售提案，预算约30,000美元。",
    },
    summary: {
      es: "Las necesidades del cliente primero; alcance y precios en paralelo; al final la propuesta que ve el cliente.",
      en: "The client's needs first; scope and pricing in parallel; the client-facing proposal last.",
      pt: "As necessidades do cliente primeiro; escopo e preços em paralelo; por fim a proposta que o cliente vê.",
      zh: "先梳理客户需求；再并行确定范围和报价；最后写出给客户看的提案。",
    },
    steps: [
      {
        title: { es: "Resumir las necesidades", en: "Sum up the needs", pt: "Resumir as necessidades", zh: "梳理需求" },
        goal: { es: "Entender qué necesita el cliente y con qué límites.", en: "Understand what the client needs and within which limits.", pt: "Entender o que o cliente precisa e com quais limites.", zh: "弄清客户需要什么、有哪些限制。" },
        prompt: {
          es: "A partir de este pedido, escribí las necesidades del cliente como un brief: objetivos, usuarios, imprescindibles, restricciones (presupuesto, plazos) y preguntas abiertas.\n\nPedido:\n{task}",
          en: "From this request, write the client's needs as a brief: goals, users, must-haves, constraints (budget, timing) and open questions.\n\nRequest:\n{task}",
          pt: "A partir deste pedido, escreva as necessidades do cliente como um briefing: objetivos, usuários, itens indispensáveis, restrições (orçamento, prazos) e perguntas em aberto.\n\nPedido:\n{task}",
          zh: "根据这个需求，把客户的需要整理成一份简报：目标、用户、必备功能、限制（预算、时间）以及待确认的问题。\n\n需求：\n{task}",
        },
        output: { es: "Brief del cliente.", en: "The client brief.", pt: "Briefing do cliente.", zh: "客户简报。" },
        dependsOn: [],
        checks: [
          { es: "Respeta el presupuesto del pedido", en: "Keeps the budget from the request", pt: "Respeita o orçamento do pedido", zh: "保留了需求中的预算" },
          { es: "Separa imprescindibles de deseables", en: "Separates must-haves from nice-to-haves", pt: "Separa indispensáveis de desejáveis", zh: "区分了必备和可选功能" },
        ],
      },
      {
        title: { es: "Alcance y plan", en: "Scope and plan", pt: "Escopo e plano", zh: "范围与计划" },
        goal: { es: "Proponer qué se hace y en qué fases.", en: "Propose what gets done and in which phases.", pt: "Propor o que será feito e em quais fases.", zh: "提出要做的内容和分阶段安排。" },
        prompt: {
          es: "Proponé el alcance y un plan por fases para estas necesidades: qué entra en cada fase, entregables y plazos. Mantenete dentro del presupuesto del brief.\n\nBrief:\n{s1}",
          en: "Propose the scope and a phased plan for these needs: what goes into each phase, deliverables and timeline. Stay within the brief's budget.\n\nBrief:\n{s1}",
          pt: "Proponha o escopo e um plano por fases para estas necessidades: o que entra em cada fase, entregas e prazos. Fique dentro do orçamento do briefing.\n\nBriefing:\n{s1}",
          zh: "针对这些需求提出范围和分阶段计划：每个阶段包含什么、交付物和时间安排。不要超出简报中的预算。\n\n简报：\n{s1}",
        },
        output: { es: "Alcance por fases.", en: "A phased scope.", pt: "Escopo por fases.", zh: "分阶段的范围。" },
        dependsOn: [1],
        checks: [
          { es: "Cada fase tiene entregables y plazo", en: "Every phase has deliverables and a timeline", pt: "Cada fase tem entregas e prazo", zh: "每个阶段都有交付物和时间" },
          { es: "Cubre todos los imprescindibles", en: "Covers every must-have", pt: "Cobre todos os indispensáveis", zh: "覆盖了所有必备功能" },
        ],
      },
      {
        title: { es: "Precio y condiciones", en: "Price and terms", pt: "Preço e condições", zh: "报价与条款" },
        goal: { es: "Armar la inversión por fase sin inventar tarifas.", en: "Build the investment per phase without inventing rates.", pt: "Montar o investimento por fase sem inventar tarifas.", zh: "按阶段列出投入，不编造费率。" },
        prompt: {
          es: "Armá los precios para estas necesidades: desglose por fase, hitos de pago y qué no está incluido. Usá solo el presupuesto del brief; si falta una tarifa, dejá [tarifa] en vez de inventarla.\n\nBrief:\n{s1}",
          en: "Draft the pricing for these needs: a breakdown by phase, payment milestones and what is not included. Use only the brief's budget; if a rate is missing, leave [rate] instead of inventing it.\n\nBrief:\n{s1}",
          pt: "Monte os preços para estas necessidades: detalhamento por fase, marcos de pagamento e o que não está incluído. Use só o orçamento do briefing; se faltar uma tarifa, deixe [tarifa] em vez de inventá-la.\n\nBriefing:\n{s1}",
          zh: "为这些需求拟定报价：按阶段拆分、付款节点以及不包含的内容。只使用简报中的预算；如果缺少费率，写[费率]，不要编造。\n\n简报：\n{s1}",
        },
        output: { es: "Precios y condiciones.", en: "Pricing and terms.", pt: "Preços e condições.", zh: "报价和条款。" },
        dependsOn: [1],
        checks: [
          { es: "El total no pasa el presupuesto", en: "The total stays within the budget", pt: "O total não passa do orçamento", zh: "总价不超出预算" },
          { es: "No inventa tarifas que faltan", en: "Invents no missing rates", pt: "Não inventa tarifas que faltam", zh: "没有编造缺失的费率" },
        ],
      },
      {
        title: { es: "Escribir la propuesta", en: "Write the proposal", pt: "Escrever a proposta", zh: "撰写提案" },
        goal: { es: "Unir alcance y precios en un documento claro para el cliente.", en: "Bring scope and pricing together in a clear document for the client.", pt: "Unir escopo e preços em um documento claro para o cliente.", zh: "把范围和报价整合成一份清晰的客户文档。" },
        prompt: {
          es: "Escribí la propuesta para el cliente con este alcance y estos precios: resumen en un párrafo, enfoque, fases, inversión y próximos pasos. Tono cálido y claro, sin jerga.\n\nAlcance:\n{s2}\n\nPrecios:\n{s3}",
          en: "Write the client-facing proposal with this scope and this pricing: a one-paragraph summary, approach, phases, investment and next steps. Warm, clear tone, no jargon.\n\nScope:\n{s2}\n\nPricing:\n{s3}",
          pt: "Escreva a proposta para o cliente com este escopo e estes preços: resumo em um parágrafo, abordagem, fases, investimento e próximos passos. Tom caloroso e claro, sem jargão.\n\nEscopo:\n{s2}\n\nPreços:\n{s3}",
          zh: "用这个范围和这份报价撰写给客户的提案：一段话的摘要、做法、阶段、投入和下一步。语气亲切清晰，不用行话。\n\n范围：\n{s2}\n\n报价：\n{s3}",
        },
        output: { es: "Propuesta lista para enviar.", en: "A proposal ready to send.", pt: "Proposta pronta para enviar.", zh: "可直接发送的提案。" },
        dependsOn: [2, 3],
        checks: [
          { es: "Alcance y precios coinciden", en: "Scope and pricing match", pt: "Escopo e preços batem", zh: "范围与报价一致" },
          { es: "Termina con un próximo paso claro", en: "Ends with one clear next step", pt: "Termina com um próximo passo claro", zh: "以一个明确的下一步结尾" },
          { es: "Sin jerga técnica", en: "No technical jargon", pt: "Sem jargão técnico", zh: "没有技术行话" },
        ],
      },
    ],
  },

  "data-analysis": {
    guide: "data-analysis-prompts",
    label: { es: "Por qué cayeron las recompras", en: "Why repeat purchases dropped", pt: "Por que as recompras caíram", zh: "复购率为何下降" },
    task: {
      es: "Analizar la planilla de ventas del último trimestre para encontrar por qué bajaron las compras repetidas.",
      en: "Analyze last quarter's sales spreadsheet to find out why repeat purchases dropped.",
      pt: "Analisar a planilha de vendas do último trimestre para descobrir por que as compras repetidas caíram.",
      zh: "分析上季度的销售表格，找出复购下降的原因。",
    },
    summary: {
      es: "Primero entender los datos; después métricas e hipótesis en paralelo; al final el análisis que las pone a prueba.",
      en: "Understand the data first; then metrics and hypotheses in parallel; the analysis that tests them last.",
      pt: "Primeiro entender os dados; depois métricas e hipóteses em paralelo; por fim a análise que as testa.",
      zh: "先理解数据；再并行定义指标和提出假设；最后用分析检验假设。",
    },
    steps: [
      {
        title: { es: "Describir los datos", en: "Describe the data", pt: "Descrever os dados", zh: "描述数据" },
        goal: { es: "Saber qué hay en la planilla y qué problemas tiene.", en: "Know what is in the spreadsheet and what is wrong with it.", pt: "Saber o que há na planilha e quais problemas ela tem.", zh: "了解表格里有什么、存在哪些问题。" },
        prompt: {
          es: "Voy a pegar una planilla de ventas. Antes de analizar nada, describí sus columnas, tipos de dato, rango de fechas y problemas de calidad (vacíos, duplicados, valores raros).\n\nTarea:\n{task}\n\nDatos:\n(pegá los datos o una muestra acá)",
          en: "I will paste a sales spreadsheet. Before any analysis, describe its columns, data types, date range and quality issues (blanks, duplicates, odd values).\n\nTask:\n{task}\n\nData:\n(paste the data or a sample here)",
          pt: "Vou colar uma planilha de vendas. Antes de qualquer análise, descreva suas colunas, tipos de dado, intervalo de datas e problemas de qualidade (vazios, duplicados, valores estranhos).\n\nTarefa:\n{task}\n\nDados:\n(cole os dados ou uma amostra aqui)",
          zh: "我会粘贴一份销售表格。在做任何分析之前，先描述它的列、数据类型、日期范围和质量问题（空值、重复、异常值）。\n\n任务：\n{task}\n\n数据：\n（在这里粘贴数据或样本）",
        },
        output: { es: "Descripción de los datos.", en: "A description of the data.", pt: "Descrição dos dados.", zh: "数据说明。" },
        dependsOn: [],
        checks: [
          { es: "Lista cada columna con su tipo", en: "Lists every column with its type", pt: "Lista cada coluna com seu tipo", zh: "列出每一列及其类型" },
          { es: "Nombra los problemas de calidad", en: "Names the quality issues", pt: "Nomeia os problemas de qualidade", zh: "指出了数据质量问题" },
        ],
      },
      {
        title: { es: "Definir las métricas", en: "Define the metrics", pt: "Definir as métricas", zh: "定义指标" },
        goal: { es: "Fijar cómo se limpia y cómo se mide la recompra.", en: "Fix how to clean the data and how to measure repeat purchases.", pt: "Definir como limpar os dados e como medir a recompra.", zh: "确定如何清洗数据、如何衡量复购。" },
        prompt: {
          es: "Con esta descripción, listá los pasos de limpieza y definí las métricas: tasa de recompra por mes, por producto y por canal, con la fórmula exacta de cada una.\n\nDescripción de los datos:\n{s1}",
          en: "With this description, list the cleaning steps and define the metrics: repeat purchase rate by month, by product and by channel, with the exact formula for each.\n\nData description:\n{s1}",
          pt: "Com esta descrição, liste os passos de limpeza e defina as métricas: taxa de recompra por mês, por produto e por canal, com a fórmula exata de cada uma.\n\nDescrição dos dados:\n{s1}",
          zh: "根据这份说明，列出数据清洗步骤并定义指标：按月、按产品、按渠道的复购率，并给出每个指标的确切公式。\n\n数据说明：\n{s1}",
        },
        output: { es: "Pasos de limpieza y fórmulas.", en: "Cleaning steps and formulas.", pt: "Passos de limpeza e fórmulas.", zh: "清洗步骤和公式。" },
        dependsOn: [1],
        checks: [
          { es: "Cada métrica tiene una fórmula exacta", en: "Every metric has an exact formula", pt: "Cada métrica tem uma fórmula exata", zh: "每个指标都有确切公式" },
          { es: "Usa solo columnas que existen", en: "Uses only columns that exist", pt: "Usa só colunas que existem", zh: "只使用存在的列" },
        ],
      },
      {
        title: { es: "Plantear hipótesis", en: "Form hypotheses", pt: "Levantar hipóteses", zh: "提出假设" },
        goal: { es: "Listar causas posibles y cómo probar cada una.", en: "List possible causes and how to test each one.", pt: "Listar causas possíveis e como testar cada uma.", zh: "列出可能的原因及检验方法。" },
        prompt: {
          es: "Según esta descripción de los datos, listá 5 hipótesis que podrían explicar la caída de las compras repetidas y, para cada una, qué comparación en los datos la confirmaría o la descartaría.\n\nDescripción de los datos:\n{s1}",
          en: "Based on this data description, list 5 hypotheses that could explain the drop in repeat purchases and, for each one, which comparison in the data would confirm or reject it.\n\nData description:\n{s1}",
          pt: "Com base nesta descrição dos dados, liste 5 hipóteses que poderiam explicar a queda das compras repetidas e, para cada uma, qual comparação nos dados a confirmaria ou descartaria.\n\nDescrição dos dados:\n{s1}",
          zh: "根据这份数据说明，列出5个可能解释复购下降的假设，并为每个假设写出能证实或否定它的数据对比方法。\n\n数据说明：\n{s1}",
        },
        output: { es: "Hipótesis con su prueba.", en: "Hypotheses with their test.", pt: "Hipóteses com seu teste.", zh: "附检验方法的假设。" },
        dependsOn: [1],
        checks: [
          { es: "Son 5 hipótesis distintas", en: "5 distinct hypotheses", pt: "São 5 hipóteses distintas", zh: "5个不同的假设" },
          { es: "Cada una se puede probar con los datos", en: "Each can be tested with the data", pt: "Cada uma pode ser testada com os dados", zh: "每个假设都能用数据检验" },
        ],
      },
      {
        title: { es: "Analizar y concluir", en: "Analyze and conclude", pt: "Analisar e concluir", zh: "分析并得出结论" },
        goal: { es: "Probar las hipótesis y decir qué causó la caída.", en: "Test the hypotheses and say what caused the drop.", pt: "Testar as hipóteses e dizer o que causou a queda.", zh: "检验假设，说明下降的原因。" },
        prompt: {
          es: "Aplicá estas métricas para probar cada hipótesis. Para cada una: los números, si se sostiene y qué tan seguro estás. Después, un resumen de las causas probables y 3 acciones.\n\nMétricas:\n{s2}\n\nHipótesis:\n{s3}",
          en: "Apply these metrics to test each hypothesis. For each one: the numbers, whether it holds and how confident you are. Then a summary of the likely causes and 3 actions.\n\nMetrics:\n{s2}\n\nHypotheses:\n{s3}",
          pt: "Aplique estas métricas para testar cada hipótese. Para cada uma: os números, se ela se sustenta e quão seguro você está. Depois, um resumo das causas prováveis e 3 ações.\n\nMétricas:\n{s2}\n\nHipóteses:\n{s3}",
          zh: "用这些指标逐一检验每个假设。每个假设写出：数字、是否成立、把握有多大。然后总结可能的原因，并给出3项行动。\n\n指标：\n{s2}\n\n假设：\n{s3}",
        },
        output: { es: "Conclusiones con números y acciones.", en: "Conclusions with numbers and actions.", pt: "Conclusões com números e ações.", zh: "附数字和行动的结论。" },
        dependsOn: [2, 3],
        checks: [
          { es: "Cada hipótesis tiene un veredicto con números", en: "Every hypothesis gets a verdict with numbers", pt: "Cada hipótese tem um veredito com números", zh: "每个假设都有附数字的结论" },
          { es: "Dice el nivel de confianza", en: "States the confidence level", pt: "Diz o nível de confiança", zh: "说明了可信度" },
          { es: "Cierra con 3 acciones", en: "Ends with 3 actions", pt: "Fecha com 3 ações", zh: "以3项行动结尾" },
        ],
      },
    ],
  },

  "blog-post": {
    guide: "ai-writing-prompts",
    label: { es: "Artículo de blog de 1.200 palabras", en: "A 1,200-word blog post", pt: "Artigo de blog de 1.200 palavras", zh: "一篇1200字的博客文章" },
    task: {
      es: "Escribir un artículo de blog de 1.200 palabras sobre cómo los restaurantes chicos pueden reducir el desperdicio de comida, para dueños de restaurantes.",
      en: "Write a 1,200-word blog post on how small restaurants can cut food waste, for restaurant owners.",
      pt: "Escrever um artigo de blog de 1.200 palavras sobre como restaurantes pequenos podem reduzir o desperdício de comida, para donos de restaurantes.",
      zh: "为餐厅老板写一篇1200字的博客文章，讲小餐厅如何减少食物浪费。",
    },
    summary: {
      es: "El brief primero; estructura y títulos en paralelo; después el borrador y una edición final.",
      en: "The brief first; structure and headlines in parallel; then the draft and a final edit.",
      pt: "O briefing primeiro; estrutura e títulos em paralelo; depois o rascunho e uma edição final.",
      zh: "先写简报；再并行拟定结构和标题；然后写初稿并最终润色。",
    },
    steps: [
      {
        title: { es: "Armar el brief", en: "Write the brief", pt: "Montar o briefing", zh: "写简报" },
        goal: { es: "Fijar público, objetivo, tono y mensaje antes de escribir.", en: "Pin down audience, goal, tone and message before writing.", pt: "Definir público, objetivo, tom e mensagem antes de escrever.", zh: "动笔前确定受众、目标、语气和核心信息。" },
        prompt: {
          es: "Antes de escribir, armá un brief de este artículo: público, objetivo, tono, mensaje principal, largo y 3 ideas que no pueden faltar.\n\nPedido:\n{task}",
          en: "Before writing, put together a brief for this post: audience, goal, tone, key message, length and 3 ideas it must include.\n\nRequest:\n{task}",
          pt: "Antes de escrever, monte um briefing deste artigo: público, objetivo, tom, mensagem principal, extensão e 3 ideias que não podem faltar.\n\nPedido:\n{task}",
          zh: "动笔之前，先为这篇文章写一份简报：受众、目标、语气、核心信息、篇幅，以及必须包含的3个要点。\n\n需求：\n{task}",
        },
        output: { es: "Brief del artículo.", en: "The post brief.", pt: "Briefing do artigo.", zh: "文章简报。" },
        dependsOn: [],
        checks: [
          { es: "Respeta las 1.200 palabras del pedido", en: "Keeps the 1,200 words from the request", pt: "Respeita as 1.200 palavras do pedido", zh: "保留了需求中的1200字篇幅" },
          { es: "El mensaje principal entra en una oración", en: "The key message fits in one sentence", pt: "A mensagem principal cabe em uma frase", zh: "核心信息能用一句话说清" },
        ],
      },
      {
        title: { es: "Proponer la estructura", en: "Propose the structure", pt: "Propor a estrutura", zh: "拟定结构" },
        goal: { es: "Ordenar el artículo en secciones con su largo.", en: "Lay out the post in sections with their length.", pt: "Organizar o artigo em seções com sua extensão.", zh: "把文章分成若干部分并分配篇幅。" },
        prompt: {
          es: "Con este brief, proponé la estructura del artículo: secciones con un subtítulo, la idea de cada una y cuántas palabras lleva. Que sumen unas 1.200.\n\nBrief:\n{s1}",
          en: "With this brief, propose the post's structure: sections with a subheading, the idea of each and how many words it gets. They should add up to about 1,200.\n\nBrief:\n{s1}",
          pt: "Com este briefing, proponha a estrutura do artigo: seções com um subtítulo, a ideia de cada uma e quantas palavras leva. Que somem cerca de 1.200.\n\nBriefing:\n{s1}",
          zh: "根据这份简报拟定文章结构：每个部分的小标题、主要内容和字数，总计约1200字。\n\n简报：\n{s1}",
        },
        output: { es: "Estructura con largos.", en: "A structure with word counts.", pt: "Estrutura com extensões.", zh: "附字数的结构。" },
        dependsOn: [1],
        checks: [
          { es: "Los largos suman unas 1.200 palabras", en: "Word counts add up to about 1,200", pt: "As extensões somam cerca de 1.200 palavras", zh: "字数合计约1200字" },
          { es: "Incluye las 3 ideas del brief", en: "Includes the brief's 3 ideas", pt: "Inclui as 3 ideias do briefing", zh: "包含简报中的3个要点" },
        ],
      },
      {
        title: { es: "Títulos y aperturas", en: "Headlines and openers", pt: "Títulos e aberturas", zh: "标题与开头" },
        goal: { es: "Tener opciones de título y primer párrafo para elegir.", en: "Have headline and opening options to choose from.", pt: "Ter opções de título e primeiro parágrafo para escolher.", zh: "准备几组标题和开头段落供选择。" },
        prompt: {
          es: "Con este brief, escribí 5 títulos y 3 primeros párrafos distintos, en el tono pedido. Recomendá la mejor combinación y decí por qué.\n\nBrief:\n{s1}",
          en: "With this brief, write 5 headlines and 3 different opening paragraphs, in the requested tone. Recommend the best pair and say why.\n\nBrief:\n{s1}",
          pt: "Com este briefing, escreva 5 títulos e 3 primeiros parágrafos diferentes, no tom pedido. Recomende a melhor combinação e diga por quê.\n\nBriefing:\n{s1}",
          zh: "根据这份简报，按要求的语气写出5个标题和3个不同的开头段落。推荐最佳组合并说明理由。\n\n简报：\n{s1}",
        },
        output: { es: "Título y apertura elegidos.", en: "The chosen headline and opener.", pt: "Título e abertura escolhidos.", zh: "选定的标题和开头。" },
        dependsOn: [1],
        checks: [
          { es: "5 títulos y 3 aperturas distintas", en: "5 headlines and 3 distinct openers", pt: "5 títulos e 3 aberturas diferentes", zh: "5个标题和3个不同的开头" },
          { es: "Recomienda una combinación con el motivo", en: "Recommends one pair, with the reason", pt: "Recomenda uma combinação, com o motivo", zh: "推荐一组并说明理由" },
        ],
      },
      {
        title: { es: "Primer borrador", en: "First draft", pt: "Primeiro rascunho", zh: "初稿" },
        goal: { es: "Escribir el artículo completo siguiendo la estructura.", en: "Write the full post following the structure.", pt: "Escrever o artigo completo seguindo a estrutura.", zh: "按结构写出完整文章。" },
        prompt: {
          es: "Escribí el artículo completo con este brief y esta estructura, respetando los largos. No inventes datos ni cifras: si hace falta uno, dejá [dato].\n\nBrief:\n{s1}\n\nEstructura:\n{s2}",
          en: "Write the full post with this brief and this structure, keeping the word counts. Do not invent facts or figures: if one is needed, leave [fact].\n\nBrief:\n{s1}\n\nStructure:\n{s2}",
          pt: "Escreva o artigo completo com este briefing e esta estrutura, respeitando as extensões. Não invente dados nem números: se precisar de um, deixe [dado].\n\nBriefing:\n{s1}\n\nEstrutura:\n{s2}",
          zh: "根据这份简报和结构写出完整文章，遵守各部分字数。不要编造事实或数字：如果需要，写[数据]。\n\n简报：\n{s1}\n\n结构：\n{s2}",
        },
        output: { es: "Borrador completo.", en: "A complete draft.", pt: "Rascunho completo.", zh: "完整初稿。" },
        dependsOn: [1, 2],
        checks: [
          { es: "Sigue la estructura propuesta", en: "Follows the proposed structure", pt: "Segue a estrutura proposta", zh: "遵循拟定的结构" },
          { es: "No inventa cifras", en: "Invents no figures", pt: "Não inventa números", zh: "没有编造数字" },
        ],
      },
      {
        title: { es: "Editar y pulir", en: "Edit and polish", pt: "Editar e polir", zh: "编辑润色" },
        goal: { es: "Dejar la versión final con el título y la apertura elegidos.", en: "Produce the final version with the chosen headline and opener.", pt: "Deixar a versão final com o título e a abertura escolhidos.", zh: "用选定的标题和开头完成终稿。" },
        prompt: {
          es: "Editá este borrador: poné el título y la apertura elegidos, cortá repeticiones, mejorá el ritmo y dejalo en unas 1.200 palabras. Al final, listá los cambios.\n\nTítulo y apertura:\n{s3}\n\nBorrador:\n{s4}",
          en: "Edit this draft: use the chosen headline and opener, cut repetition, improve the rhythm and bring it to about 1,200 words. At the end, list the changes.\n\nHeadline and opener:\n{s3}\n\nDraft:\n{s4}",
          pt: "Edite este rascunho: use o título e a abertura escolhidos, corte repetições, melhore o ritmo e deixe com cerca de 1.200 palavras. No final, liste as mudanças.\n\nTítulo e abertura:\n{s3}\n\nRascunho:\n{s4}",
          zh: "编辑这份初稿：换上选定的标题和开头，删掉重复，改善节奏，篇幅控制在约1200字。最后列出所做的修改。\n\n标题和开头：\n{s3}\n\n初稿：\n{s4}",
        },
        output: { es: "Artículo final.", en: "The final post.", pt: "Artigo final.", zh: "最终文章。" },
        dependsOn: [3, 4],
        checks: [
          { es: "Usa el título y la apertura elegidos", en: "Uses the chosen headline and opener", pt: "Usa o título e a abertura escolhidos", zh: "使用了选定的标题和开头" },
          { es: "Tiene unas 1.200 palabras", en: "Is about 1,200 words long", pt: "Tem cerca de 1.200 palavras", zh: "约1200字" },
          { es: "Lista los cambios hechos", en: "Lists the changes made", pt: "Lista as mudanças feitas", zh: "列出了所做的修改" },
        ],
      },
    ],
  },
};

function fill(template: string, lang: Lang, task: string): string {
  return template.replace(/\{s(\d)\}/g, (_m, n: string) => stepPlaceholder(lang, Number(n))).replace("{task}", task);
}

/** The guide an example belongs to. */
export function exampleGuide(id: FlowExampleId): string {
  return EXAMPLES[id].guide;
}

/** Short chip label of an example. */
export function exampleLabel(id: FlowExampleId, lang: Lang): string {
  return EXAMPLES[id].label[lang];
}

/** The example's drafts (before routing). Exported for tests. */
export function exampleDrafts(id: FlowExampleId, lang: Lang): FlowStepDraft[] {
  const ex = EXAMPLES[id];
  const task = ex.task[lang];
  return ex.steps.map((s) => ({
    title: s.title[lang],
    goal: s.goal[lang],
    prompt: fill(s.prompt[lang], lang, task),
    output: s.output[lang],
    dependsOn: [...s.dependsOn],
    checks: s.checks.map((c) => c[lang]),
  }));
}

/** A complete, routed v2 plan for the example. Server-side (routing uses the matcher). */
export function examplePlan(id: FlowExampleId, lang: Lang): FlowPlan {
  const ex = EXAMPLES[id];
  const task = ex.task[lang];
  const drafts = cleanDrafts(exampleDrafts(id, lang))!;
  const { steps, levels } = assembleSteps(drafts, lang, task, "example");
  return normalizePlan({ v: 2, lang, task, summary: ex.summary[lang], steps, levels, source: "example", exampleId: id });
}

/** The example chips of the flow page: id + label, no plan (that loads on click). */
export function exampleChips(lang: Lang): Array<{ id: FlowExampleId; label: string }> {
  return FLOW_EXAMPLE_IDS.map((id) => ({ id, label: EXAMPLES[id].label[lang] }));
}
