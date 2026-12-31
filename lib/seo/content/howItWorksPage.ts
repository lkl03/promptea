// lib/seo/content/howItWorksPage.ts
//
// v2.0.0 — the /{lang}/how-it-works document: ONE part per Promptea function
// (lib/functions.ts), written for search engines and generative engines (GEO).
//
// The same typed document feeds the HTML (components/seo/DocSections), the
// markdown twin (/{lang}/how-it-works.md, lib/seo/markdown.ts), llms-full.txt
// and the JSON-LD (HowTo from `steps`, FAQPage from `faq`), so they cannot
// drift. Shape of every function part, in this order (GEO: the answer first,
// then self-contained, quotable sentences):
//
//   p      "<Name> is …" — the definition, entity-rich
//   dl     When to use it / What you get
//   steps  how it works, in concrete steps
//   ul     facts read from code (optional)
//   links  the tool first, then where the method is documented
//
// Rule (as in sitePages.ts): every claim is something the code does today, and
// every number is read from the code that implements it — model counts, check
// counts, score halves, step limits, benchmark sources, content counts. Nothing
// here is typed by hand that the code already knows.
//
// Spanish uses Argentine voseo; Portuguese is pt-BR (see i18n.pt-content.test).

import { INTL_LOCALE, MATCH_CATEGORIES, PURPOSES, TARGETS, TASK_TYPES } from "@/lib/domain";
import { MAX_ATTACHMENTS } from "@/lib/attachments";
import { CATEGORIES, CHECK_IDS } from "@/lib/agentReady/types";
import { SESSION_TTL_DAYS } from "@/lib/agentReady/session";
import { CATEGORY_LABELS, CATEGORY_ORDER, SOURCE_INFO } from "@/lib/benchmarks/catalog";
import { MAX_COMPARE } from "@/lib/benchmarks/model";
import { FRONTIER_TOP_N } from "@/lib/benchmarks/normalize";
import { REVALIDATE_SECONDS } from "@/lib/benchmarks/load";
import { FLOW_LIMITS } from "@/lib/flow/types";
import { functionById, functionHref, type FunctionId } from "@/lib/functions";
import { CONTENT_UPDATED, formatDay, modelsVerifiedAt } from "../dates";
import { SCORE_DIMENSIONS, currentModels, purposeList } from "../facts";
import { STUDIO_NAME, type Locale } from "../site";
import { agentReadyCopy, tierPoints } from "./agentReadyContent";
import { glossary } from "./glossary";
import { guides } from "./guides";
import { modelPages } from "./models";
import { tr, modelFamilyList, type DocStep, type PageDoc } from "./docShared";

/**
 * The function parts of the page, in reading order: section id (the stable
 * deep link, `/how-it-works#flow`) → the function it explains. The page uses
 * this for the in-page index and the part numbers; the ids are also the
 * sections' ids in the document below.
 */
export const HOW_IT_WORKS_PARTS: ReadonlyArray<{ id: string; fn: FunctionId }> = [
  { id: "analyzer", fn: "analyzer" },
  { id: "best-ai", fn: "best-ai" },
  { id: "flow", fn: "flow" },
  { id: "agent-ready", fn: "agent-ready" },
  { id: "mcps", fn: "mcps" },
  { id: "ai-daily", fn: "daily" },
  { id: "benchmarks", fn: "benchmarks" },
  { id: "resources", fn: "resources" },
];

/** The two sections before the parts (what Promptea is, the whole workflow). */
export const HOW_IT_WORKS_INTRO = ["what-is-promptea", "workflow"] as const;

/** Localised href of a function by id (`/es/flow`). */
function hrefOf(lang: Locale, id: FunctionId): string {
  const f = functionById(id);
  return f?.path ? functionHref(lang, { path: f.path }) : `/${lang}`;
}

/** Localised short name of a function (the navbar label). */
function nameOf(lang: Locale, id: FunctionId): string {
  return functionById(id)?.title[lang] ?? id;
}

const fmt = (n: number, lang: Locale) => new Intl.NumberFormat(INTL_LOCALE[lang]).format(n);

/**
 * /{lang}/how-it-works — what Promptea is, the whole workflow (the HowTo), one
 * part per function and the FAQ.
 */
export function howItWorksDoc(lang: Locale): PageDoc {
  const t = tr(lang);
  const zhList = (items: string[]) => items.join("、");
  const purposes = purposeList(lang);
  const models = currentModels();
  const families = TARGETS.length;
  const familyList = lang === "zh" ? modelFamilyList().replace(/, /g, "、") : modelFamilyList();
  const verified = formatDay(modelsVerifiedAt(), lang);
  const minSteps = FLOW_LIMITS.minSteps;
  const maxSteps = FLOW_LIMITS.maxSteps;
  const editedSteps = FLOW_LIMITS.maxEditedSteps;
  const taskChars = fmt(FLOW_LIMITS.maxTaskChars, lang);
  const checks = CHECK_IDS.length;
  const core = tierPoints("core");
  const emerging = tierPoints("emerging");
  const arCategories = CATEGORIES.map((c) => agentReadyCopy(lang).categories[c]);
  const benchCategories = CATEGORY_ORDER.map((c) => CATEGORY_LABELS[c][lang]);
  const benchSources = Object.values(SOURCE_INFO).map((s) => s.name);
  const refreshHours = Math.round(REVALIDATE_SECONDS / 3600);
  const list = (items: string[], and: string) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`);
  const andWord = t("and", "y", "e", "和");
  const inlineList = (items: string[]) => (lang === "zh" ? zhList(items) : list(items, andWord));
  // Lower-case the first letter of a label inside a sentence, but keep acronyms ("API & MCP", "Data/JSON" → "data/JSON").
  const lowerFirst = (x: string) => (/^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
  const lower = (items: string[]) => (lang === "zh" ? items : items.map(lowerFirst));

  // ── The whole workflow: the page's HowTo (JSON-LD #howto) ────────────────
  const workflowSteps: DocStep[] = [
    {
      name: t("Describe the task", "Describí la tarea", "Descreva a tarefa", "描述任务"),
      text: t(
        `Write what you need in ${nameOf(lang, "best-ai")}. Promptea names the AI model that fits the task and explains why.`,
        `Escribí lo que necesitás en ${nameOf(lang, "best-ai")}. Promptea te dice qué modelo de IA conviene para esa tarea y por qué.`,
        `Escreva o que você precisa em ${nameOf(lang, "best-ai")}. O Promptea indica o modelo de IA que combina com a tarefa e explica por quê.`,
        `在“${nameOf(lang, "best-ai")}”中写下你的需求。Promptea会告诉你哪个AI模型最适合这项任务，并说明原因。`,
      ),
    },
    {
      name: t("Split it if it is big", "Dividila si es grande", "Divida-a se for grande", "任务较大时先拆分"),
      text: t(
        `If the task has several parts, write it in ${nameOf(lang, "flow")}. Promptea turns it into a tree of ${minSteps} to ${maxSteps} steps, each with a ready-to-paste prompt and the AI that fits it.`,
        `Si la tarea tiene varias partes, escribila en ${nameOf(lang, "flow")}. Promptea la convierte en un árbol de ${minSteps} a ${maxSteps} pasos, cada uno con un prompt listo para pegar y la IA que le conviene.`,
        `Se a tarefa tem várias partes, escreva-a no ${nameOf(lang, "flow")}. O Promptea a transforma em uma árvore de ${minSteps} a ${maxSteps} etapas, cada uma com um prompt pronto para colar e a IA mais adequada.`,
        `如果任务包含多个部分，就在“${nameOf(lang, "flow")}”中写下它。Promptea会把它拆成${minSteps}到${maxSteps}步的树状结构，每一步都附带可直接粘贴的提示词和最合适的AI。`,
      ),
    },
    {
      name: t("Run the prompt through the Analyzer", "Pasá el prompt por el Analizador", "Passe o prompt pelo Analisador", "用分析器检查提示词"),
      text: t(
        "Paste your prompt, or one step of the flow, into the Analyzer and pick its purpose and target AI. You get a 0–100 score on six criteria and the exact gaps to close.",
        "Pegá tu prompt, o un paso del flujo, en el Analizador y elegí su propósito y la IA de destino. Recibís un puntaje de 0 a 100 en seis criterios y los huecos concretos que hay que cerrar.",
        "Cole o seu prompt, ou uma etapa do fluxo, no Analisador e escolha o propósito e a IA de destino. Você recebe uma pontuação de 0 a 100 em seis critérios e as lacunas exatas a corrigir.",
        "把你的提示词（或流程中的某一步）粘贴到分析器，选择用途和目标AI。你会得到按六项标准给出的0到100分评分，以及需要补上的具体缺口。",
      ),
    },
    {
      name: t("Copy the optimized prompt", "Copiá el prompt optimizado", "Copie o prompt otimizado", "复制优化后的提示词"),
      text: t(
        "Apply the findings, copy the optimized version for your model and, if you want, save the analysis to your Library, which stays in your browser.",
        "Aplicá los hallazgos, copiá la versión optimizada para tu modelo y, si querés, guardá el análisis en tu Biblioteca, que queda en tu navegador.",
        "Aplique os achados, copie a versão otimizada para o seu modelo e, se quiser, salve a análise na sua Biblioteca, que fica no seu navegador.",
        "根据发现的问题修改，复制针对你的模型优化后的版本；如果需要，可以把分析保存到只存在你浏览器里的提示词库。",
      ),
    },
    {
      name: t("Check the model and the news", "Revisá el modelo y las novedades", "Confira o modelo e as novidades", "核对模型与最新动态"),
      text: t(
        `Before you commit to a model, compare it in ${nameOf(lang, "benchmarks")}; to keep up with what changes, read ${nameOf(lang, "daily")}.`,
        `Antes de quedarte con un modelo, comparalo en ${nameOf(lang, "benchmarks")}; para estar al tanto de lo que cambia, leé ${nameOf(lang, "daily")}.`,
        `Antes de escolher um modelo de vez, compare-o em ${nameOf(lang, "benchmarks")}; para acompanhar o que muda, leia o ${nameOf(lang, "daily")}.`,
        `确定使用某个模型之前，先在“${nameOf(lang, "benchmarks")}”中比较；想跟上变化，就读${nameOf(lang, "daily")}。`,
      ),
    },
  ];

  // ── Analyzer ─────────────────────────────────────────────────────────────
  const analyzerSteps: DocStep[] = [
    {
      // seo.llms.test pins this name as the first step of a steps block in the twin.
      name: t("Paste your prompt", "Pegá tu prompt", "Cole seu prompt", "粘贴你的提示词"),
      text: t(
        `Paste the prompt you want to improve into the Analyzer. You can also dictate it, or attach up to ${MAX_ATTACHMENTS} text or code files as context.`,
        `Pegá el prompt que querés mejorar en el Analizador. También podés dictarlo o adjuntar hasta ${MAX_ATTACHMENTS} archivos de texto o código como contexto.`,
        `Cole no Analisador o prompt que você quer melhorar. Você também pode ditá-lo ou anexar até ${MAX_ATTACHMENTS} arquivos de texto ou código como contexto.`,
        `把你想改进的提示词粘贴到分析器中。你也可以用语音输入，或附加最多${MAX_ATTACHMENTS}个文本或代码文件作为上下文。`,
      ),
    },
    {
      name: t("Choose purpose and AI", "Elegí propósito e IA", "Escolha o propósito e a IA", "选择用途和AI"),
      text: t(
        `Pick what the prompt is for (${PURPOSES.length} purposes: ${lower(purposes).join(", ")}) and the AI family and model you will use it with.`,
        `Elegí para qué es el prompt (${PURPOSES.length} propósitos: ${lower(purposes).join(", ")}) y la familia y el modelo de IA con los que lo vas a usar.`,
        `Escolha para que serve o prompt (${PURPOSES.length} propósitos: ${lower(purposes).join(", ")}) e a família e o modelo de IA com que você vai usá-lo.`,
        `选择这条提示词的用途（共${PURPOSES.length}种：${zhList(purposes)}），以及你要搭配使用的AI系列和模型。`,
      ),
    },
    {
      name: t("Read the score and the findings", "Leé el puntaje y los hallazgos", "Leia a pontuação e os achados", "查看评分和发现的问题"),
      text: t(
        "Check the 0–100 score, its breakdown by criterion and the findings, each one with what to change.",
        "Revisá el puntaje de 0 a 100, su desglose por criterio y los hallazgos, cada uno con qué cambiar.",
        "Confira a pontuação de 0 a 100, o detalhamento por critério e os achados, cada um com o que mudar.",
        "查看0到100分的评分、各项标准的分项得分，以及每条问题对应的修改建议。",
      ),
    },
    {
      name: t("Copy or save the result", "Copiá o guardá el resultado", "Copie ou salve o resultado", "复制或保存结果"),
      text: t(
        "Copy the optimized prompt for your model, or save the analysis to your Library.",
        "Copiá el prompt optimizado para tu modelo o guardá el análisis en tu Biblioteca.",
        "Copie o prompt otimizado para o seu modelo ou salve a análise na sua Biblioteca.",
        "复制针对你的模型优化后的提示词，或把这次分析保存到你的提示词库。",
      ),
    },
  ];

  // ── Best AI ──────────────────────────────────────────────────────────────
  const bestAiSteps: DocStep[] = [
    {
      name: t("Describe the task or paste a prompt", "Describí la tarea o pegá un prompt", "Descreva a tarefa ou cole um prompt", "描述任务或粘贴提示词"),
      text: t(
        "Write or dictate what you need, in any of the site's languages.",
        "Escribí o dictá lo que necesitás, en cualquiera de los idiomas del sitio.",
        "Escreva ou dite o que você precisa, em qualquer um dos idiomas do site.",
        "用本站支持的任意语言写下或口述你的需求。",
      ),
    },
    {
      name: t("Promptea reads the signals", "Promptea lee las señales", "O Promptea lê os sinais", "Promptea识别信号"),
      text: t(
        `It detects weighted signals across ${MATCH_CATEGORIES.length} task categories, such as coding, research, long context, data extraction or image prompts.`,
        `Detecta señales ponderadas en ${MATCH_CATEGORIES.length} categorías de tarea, como programación, investigación, contexto largo, extracción de datos o prompts de imagen.`,
        `Ele detecta sinais ponderados em ${MATCH_CATEGORIES.length} categorias de tarefa, como programação, pesquisa, contexto longo, extração de dados ou prompts de imagem.`,
        `它会在${MATCH_CATEGORIES.length}个任务类别中识别加权信号，例如编程、调研、长上下文、数据提取或图像提示词。`,
      ),
    },
    {
      name: t("Every current model is scored", "Se puntúa cada modelo vigente", "Cada modelo atual é pontuado", "为每个当前模型打分"),
      text: t(
        "Each current model in the registry is scored on how well its verified capabilities fit those categories. Hard gates apply: a model without image input cannot win an image task.",
        "Cada modelo vigente del registro se puntúa según cuánto encajan sus capacidades verificadas con esas categorías. Hay filtros duros: un modelo sin entrada de imagen no puede ganar una tarea con imágenes.",
        "Cada modelo atual do registro é pontuado pelo quanto as capacidades verificadas dele combinam com essas categorias. Há filtros rígidos: um modelo sem entrada de imagem não pode vencer uma tarefa com imagens.",
        "注册表中的每个当前模型都会按其经过核实的能力与这些类别的契合程度打分。硬性门槛同样适用：不支持图像输入的模型不可能在图像任务中胜出。",
      ),
    },
    {
      name: t("Pick and continue", "Elegí y seguí", "Escolha e continue", "选定并继续"),
      text: t(
        "Read the recommendation, its confidence (low, medium or high) and the alternatives, then open the Analyzer to rewrite your prompt for that model.",
        "Leé la recomendación, su confianza (baja, media o alta) y las alternativas, y abrí el Analizador para reescribir tu prompt para ese modelo.",
        "Leia a recomendação, a confiança dela (baixa, média ou alta) e as alternativas e depois abra o Analisador para reescrever o seu prompt para esse modelo.",
        "查看推荐结果、置信度（低、中、高）和备选方案，然后打开分析器，为该模型改写你的提示词。",
      ),
    },
  ];

  // ── Flow ─────────────────────────────────────────────────────────────────
  const flowSteps: DocStep[] = [
    {
      name: t("Write the main task", "Escribí la tarea principal", "Escreva a tarefa principal", "写下主任务"),
      text: t(
        `Describe the goal in one box, up to ${taskChars} characters, with the names, numbers and constraints that matter.`,
        `Describí el objetivo en un solo cuadro, hasta ${taskChars} caracteres, con los nombres, números y restricciones que importan.`,
        `Descreva o objetivo em uma única caixa, com até ${taskChars} caracteres, incluindo os nomes, números e restrições que importam.`,
        `在一个输入框里描述目标（最多${taskChars}个字符），写清重要的名称、数字和约束条件。`,
      ),
    },
    {
      name: t("Get the plan", "Recibí el plan", "Receba o plano", "获得方案"),
      text: t(
        `Claude, by Anthropic, splits it into ${minSteps} to ${maxSteps} steps and says which earlier steps each one needs. The AI for each step is chosen by the same deterministic matcher as ${nameOf(lang, "best-ai")}.`,
        `Claude, de Anthropic, la divide en ${minSteps} a ${maxSteps} pasos y dice qué pasos anteriores necesita cada uno. La IA de cada paso la elige el mismo motor determinístico de ${nameOf(lang, "best-ai")}.`,
        `O Claude, da Anthropic, a divide em ${minSteps} a ${maxSteps} etapas e diz de quais etapas anteriores cada uma precisa. A IA de cada etapa é escolhida pelo mesmo motor determinístico do ${nameOf(lang, "best-ai")}.`,
        `由Anthropic的Claude把任务拆成${minSteps}到${maxSteps}步，并标明每一步依赖哪些前面的步骤。每一步使用的AI由与“${nameOf(lang, "best-ai")}”相同的确定性引擎挑选。`,
      ),
    },
    {
      name: t("Adjust the plan", "Ajustá el plan", "Ajuste o plano", "调整方案"),
      text: t(
        `Reorder steps within a row, change what a step depends on, add or remove steps, or regenerate or split a single step (up to ${editedSteps} steps in all). Regenerating and splitting have their own daily limit.`,
        `Reordená pasos dentro de una fila, cambiá de qué depende un paso, agregá o quitá pasos, o regenerá o dividí un paso suelto (hasta ${editedSteps} pasos en total). Regenerar y dividir tienen su propio límite diario.`,
        `Reordene etapas dentro de uma linha, mude do que uma etapa depende, adicione ou remova etapas, ou regenere ou divida uma etapa (até ${editedSteps} etapas no total). Regenerar e dividir têm o seu próprio limite diário.`,
        `可以在同一行内调整步骤顺序、修改步骤的依赖、添加或删除步骤，也可以单独重新生成或拆分某一步（总共最多${editedSteps}步）。重新生成和拆分有单独的每日上限。`,
      ),
    },
    {
      name: t("Work step by step", "Avanzá paso a paso", "Avance etapa por etapa", "逐步推进"),
      text: t(
        "Copy each step's prompt into its AI and mark it done. Steps on the same row can run at the same time, in separate chats. The last step of each branch carries a validation gate: concrete criteria and a check prompt to review the result before the next steps use it. Any step can go to the Analyzer first.",
        "Copiá el prompt de cada paso en su IA y marcalo como hecho. Los pasos de la misma fila se pueden hacer a la vez, en chats separados. El último paso de cada rama trae una validación: criterios concretos y un prompt para revisar el resultado antes de que lo usen los pasos siguientes. Cualquier paso puede pasar antes por el Analizador.",
        "Copie o prompt de cada etapa para a IA indicada e marque-a como concluída. As etapas da mesma linha podem ser feitas ao mesmo tempo, em chats separados. A última etapa de cada ramo traz uma validação: critérios concretos e um prompt para revisar o resultado antes que as próximas etapas o usem. Qualquer etapa pode passar antes pelo Analisador.",
        "把每一步的提示词复制到对应的AI中，完成后标记为已完成。同一行的步骤可以在不同对话中同时进行。每个分支的最后一步都带有验证点：具体的标准和一段验证提示词，在后续步骤使用结果之前先检查。任何一步都可以先送到分析器改进。",
      ),
    },
    {
      name: t("Export or save the flow", "Exportá o guardá el flujo", "Exporte ou salve o fluxo", "导出或保存流程"),
      text: t(
        "Copy it as Markdown, or export it for Claude Code (subagents and a command), Codex (AGENTS.md and a script) or Orca (experimental), as a .zip or a setup prompt you paste. Promptea writes the files; it runs no agent. Save keeps the flow in your Library's Flows tab, in this browser.",
        "Copialo en Markdown, o exportalo para Claude Code (subagentes y un comando), Codex (AGENTS.md y un script) u Orca (experimental), en un .zip o con un prompt de instalación que pegás. Promptea escribe los archivos; no corre ningún agente. Guardar deja el flujo en la pestaña Flujos de tu Biblioteca, en este navegador.",
        "Copie-o em Markdown, ou exporte-o para Claude Code (subagentes e um comando), Codex (AGENTS.md e um script) ou Orca (experimental), em um .zip ou com um prompt de instalação que você cola. O Promptea escreve os arquivos; não roda nenhum agente. Salvar guarda o fluxo na aba Fluxos da sua Biblioteca, neste navegador.",
        "可以复制为Markdown，或导出到Claude Code（子代理和一个命令）、Codex（AGENTS.md和脚本）或Orca（实验性），形式为.zip或一段粘贴即可安装的提示词。Promptea只负责写文件，不运行任何代理。点击保存会把流程存到提示词库的“流程”标签页（仅限本浏览器）。",
      ),
    },
  ];

  // ── Agent-Ready ──────────────────────────────────────────────────────────
  const agentReadySteps: DocStep[] = [
    {
      name: t("Enter the address", "Ingresá la dirección", "Digite o endereço", "输入网址"),
      text: t(
        "Type the URL of the page you want to check.",
        "Escribí la URL de la página que querés revisar.",
        "Digite a URL da página que você quer verificar.",
        "输入你想检查的页面网址。",
      ),
    },
    {
      name: t("Promptea fetches it like an agent", "Promptea la lee como un agente", "O Promptea a lê como um agente", "Promptea像智能体一样抓取页面"),
      text: t(
        "It downloads the page without running JavaScript, plus the files agents look for: robots.txt, the sitemap, llms.txt and the API and MCP catalogs.",
        "Descarga la página sin ejecutar JavaScript, más los archivos que buscan los agentes: robots.txt, el sitemap, llms.txt y los catálogos de API y MCP.",
        "Ele baixa a página sem executar JavaScript, além dos arquivos que os agentes procuram: robots.txt, o sitemap, llms.txt e os catálogos de API e MCP.",
        "它在不执行JavaScript的情况下下载页面，并获取智能体会查找的文件：robots.txt、站点地图、llms.txt，以及API和MCP目录。",
      ),
    },
    {
      name: t("Read the two-part score", "Leé el puntaje en dos partes", "Leia a nota em duas partes", "查看分为两部分的评分"),
      text: t(
        `${checks} deterministic checks run on what came back: core signals are worth ${core} points and emerging signals ${emerging}. The same site gets the same score, and no AI decides it.`,
        `Sobre lo que volvió corren ${checks} chequeos determinísticos: las señales básicas valen ${core} puntos y las nuevas ${emerging}. El mismo sitio obtiene el mismo puntaje y ninguna IA lo decide.`,
        `${checks} verificações determinísticas rodam sobre o que voltou: os sinais básicos valem ${core} pontos e os emergentes, ${emerging}. O mesmo site recebe a mesma nota, e nenhuma IA a decide.`,
        `对抓取结果运行${checks}项确定性检查：核心信号占${core}分，新兴信号占${emerging}分。同一网站总是得到相同的评分，评分不由AI决定。`,
      ),
    },
    {
      name: t("Fix it with your coding agent", "Arreglalo con tu agente de código", "Corrija com o seu agente de código", "交给编程智能体修复"),
      text: t(
        `Arrange the findings into a fix plan. The audit is kept for ${SESSION_TTL_DAYS} days, and a coding agent such as Claude Code or Cursor connects to it through Promptea's MCP server to implement the plan in your repository.`,
        `Ordená los hallazgos en un plan de arreglos. La auditoría se guarda ${SESSION_TTL_DAYS} días, y un agente de código como Claude Code o Cursor se conecta a ella por el servidor MCP de Promptea para implementar el plan en tu repositorio.`,
        `Organize os achados em um plano de correções. A auditoria fica guardada por ${SESSION_TTL_DAYS} dias, e um agente de código como o Claude Code ou o Cursor se conecta a ela pelo servidor MCP do Promptea para implementar o plano no seu repositório.`,
        `把发现的问题整理成修复计划。审计结果保留${SESSION_TTL_DAYS}天，Claude Code或Cursor等编程智能体可通过Promptea的MCP服务器连接它，在你的代码仓库中实施修复。`,
      ),
    },
  ];

  // ── AI Daily ─────────────────────────────────────────────────────────────
  const dailySteps: DocStep[] = [
    {
      name: t("One event of the day", "Un hecho del día", "Um fato do dia", "当天的一件事"),
      text: t(
        "The day's stories are about events of the same editorial day (Buenos Aires time); the morning edition also covers the evening before, from 20:00, and on Mondays all of Sunday. An older event is published only with a disclosed reason.",
        "Las noticias del día tratan hechos del mismo día editorial (hora de Buenos Aires); la edición de la mañana también cubre la noche anterior, desde las 20:00, y los lunes todo el domingo. Un hecho anterior solo se publica con un motivo declarado.",
        "As notícias do dia tratam de fatos do mesmo dia editorial (horário de Buenos Aires); a edição da manhã também cobre a noite anterior, a partir das 20:00, e às segundas-feiras todo o domingo. Um fato anterior só é publicado com um motivo declarado.",
        "每日报道都针对同一编辑日（布宜诺斯艾利斯时间）发生的事件；早间版还涵盖前一天20:00之后的事件，周一则涵盖整个周日。更早的事件只有在说明理由后才会发布。",
      ),
    },
    {
      name: t("Researched and verified", "Investigada y verificada", "Pesquisada e verificada", "调研与核实"),
      text: t(
        "Stories are researched with AI assistance and verified against primary sources: official announcements, documentation, model cards or papers.",
        "Las notas se investigan con asistencia de IA y se verifican contra fuentes primarias: anuncios oficiales, documentación, model cards o papers.",
        "As matérias são pesquisadas com apoio de IA e verificadas em fontes primárias: anúncios oficiais, documentação, model cards ou artigos científicos.",
        "报道借助AI进行调研，并对照一手来源核实：官方公告、文档、模型卡或论文。",
      ),
    },
    {
      name: t("Sources on the page", "Fuentes a la vista", "Fontes à vista", "来源公开列出"),
      text: t(
        "Every story lists its sources with publisher, type and date accessed. It needs at least one primary source and a second independent one, or a visible single-source notice.",
        "Cada nota lista sus fuentes con medio, tipo y fecha de consulta. Necesita al menos una fuente primaria y una segunda independiente, o un aviso visible de fuente única.",
        "Cada matéria lista as fontes com veículo, tipo e data de acesso. Ela precisa de pelo menos uma fonte primária e uma segunda independente, ou de um aviso visível de fonte única.",
        "每篇报道都列出来源的发布方、类型和访问日期。至少需要一个一手来源和一个独立的第二来源，否则须显示“单一来源”提示。",
      ),
    },
    {
      name: t("Corrections in the open", "Correcciones a la vista", "Correções à vista", "公开更正"),
      text: t(
        "A correction keeps the article's URL and adds a visible notice.",
        "Una corrección mantiene la URL de la nota y agrega un aviso visible.",
        "Uma correção mantém a URL da matéria e acrescenta um aviso visível.",
        "更正会保留文章的网址，并添加醒目的更正说明。",
      ),
    },
  ];

  // ── Benchmarks ───────────────────────────────────────────────────────────
  const benchSteps: DocStep[] = [
    {
      name: t("Pick a category", "Elegí una categoría", "Escolha uma categoria", "选择类别"),
      text: t(
        `Start from the category that matches your work: ${lower(benchCategories).join(", ")}.`,
        `Empezá por la categoría de tu trabajo: ${lower(benchCategories).join(", ")}.`,
        `Comece pela categoria do seu trabalho: ${lower(benchCategories).join(", ")}.`,
        `从与你的工作相符的类别开始：${zhList(benchCategories)}。`,
      ),
    },
    {
      name: t("Read one ranking at a time", "Leé un ranking por vez", "Leia um ranking por vez", "逐个查看排名"),
      text: t(
        "Each benchmark is its own ranking, best first, with its metric, source and date. A missing score means not measured, never zero.",
        "Cada benchmark es su propio ranking, del mejor al peor, con su métrica, fuente y fecha. Un puntaje que falta significa que no se midió, nunca cero.",
        "Cada benchmark é um ranking próprio, do melhor para o pior, com métrica, fonte e data. Uma pontuação ausente significa que não foi medida, nunca zero.",
        "每个基准测试都是独立的排名，从高到低排列，并注明指标、来源和日期。缺失的分数表示未测量，绝不按零分计算。",
      ),
    },
    {
      name: t("Open or compare models", "Abrí o compará modelos", "Abra ou compare modelos", "查看或比较模型"),
      text: t(
        `Open a model to see its price, its position in every benchmark it appears in and where it stands out, or compare up to ${MAX_COMPARE} models side by side.`,
        `Abrí un modelo para ver su precio, su posición en cada benchmark en el que aparece y en qué se destaca, o compará hasta ${MAX_COMPARE} modelos lado a lado.`,
        `Abra um modelo para ver o preço, a posição dele em cada benchmark em que aparece e onde ele se destaca, ou compare até ${MAX_COMPARE} modelos lado a lado.`,
        `打开某个模型，查看它的价格、在所有相关基准测试中的位置及其优势；也可以并排比较最多${MAX_COMPARE}个模型。`,
      ),
    },
  ];

  // ── Resources ────────────────────────────────────────────────────────────
  const resourceSteps: DocStep[] = [
    {
      name: t("Start from a template", "Empezá por una plantilla", "Comece por um template", "从模板开始"),
      text: t(
        "Pick a prompt pack or a guide template close to what you need.",
        "Elegí un pack de prompts o una plantilla de guía parecida a lo que necesitás.",
        "Escolha um pacote de prompts ou um template de guia parecido com o que você precisa.",
        "选择一个与你需求接近的提示词合集或指南模板。",
      ),
    },
    {
      name: t("Open it in the Analyzer", "Abrila en el Analizador", "Abra-o no Analisador", "在分析器中打开"),
      text: t(
        "Fill in the blanks and open it in the Analyzer to score it and adapt it to your AI.",
        "Completá los espacios y abrila en el Analizador para puntuarla y adaptarla a tu IA.",
        "Preencha as lacunas e abra-o no Analisador para pontuá-lo e adaptá-lo à sua IA.",
        "填好空白处，在分析器中打开，为它评分并针对你的AI进行调整。",
      ),
    },
    {
      name: t("Keep what works", "Guardá lo que funciona", "Guarde o que funciona", "保存好用的提示词"),
      text: t(
        "Save the prompts that work in your Library, on your own device.",
        "Guardá en tu Biblioteca los prompts que funcionan, en tu propio dispositivo.",
        "Salve na sua Biblioteca os prompts que funcionam, no seu próprio dispositivo.",
        "把好用的提示词保存在你自己设备上的提示词库里。",
      ),
    },
  ];

  const whenTerm = t("When to use it", "Cuándo usarlo", "Quando usar", "适用场景");
  const getTerm = t("What you get", "Qué obtenés", "O que você recebe", "你会得到什么");

  return {
    title: t(
      "How Promptea works: every tool, step by step",
      "Cómo funciona Promptea: cada herramienta, paso a paso",
      "Como o Promptea funciona, ferramenta por ferramenta",
      "Promptea的工作原理：每个工具的用法与步骤",
    ),
    description: t(
      "What each Promptea tool does and how to use it: the prompt analyzer, Best AI, Flow, Agent-Ready, MCPs, AI Daily, benchmarks and resources. Free, no account.",
      "Qué hace cada herramienta de Promptea y cómo usarla: el analizador de prompts, Elegir IA, Flujo, Agent-Ready, MCPs, IA al Día, benchmarks y recursos. Gratis, sin cuenta.",
      "O que cada ferramenta do Promptea faz e como usá-la: o analisador de prompts, Melhor IA, Fluxo, Agent-Ready, MCPs, AI Daily, benchmarks e recursos. Gratuito, sem conta.",
      "Promptea每个工具的作用和用法：提示词分析器、选择AI、流程、Agent-Ready、MCP、AI Daily、基准测试和资源。免费，无需注册。",
    ),
    h1: t("How Promptea works", "Cómo funciona Promptea", "Como o Promptea funciona", "Promptea的工作原理"),
    tldr: t(
      `Promptea is a free web toolkit for working with AI, with no account needed. The Analyzer scores a prompt from 0 to 100 on six criteria and rewrites it for the AI you pick (${families} AI families, ${models.length} current models). Best AI tells you which model fits a task, Flow splits a big task into ${minSteps} to ${maxSteps} prompts, Agent-Ready checks whether AI agents can read a website, MCPs lists Model Context Protocol servers with the config for your client and builds a starter server for you, AI Daily publishes one verified AI story a day, Benchmarks ranks models with source and date, and Resources holds prompt packs, guides, model pages, a glossary and your library.`,
      `Promptea es un conjunto gratuito de herramientas web para trabajar con IA, sin cuenta. El Analizador puntúa un prompt de 0 a 100 en seis criterios y lo reescribe para la IA que elijas (${families} familias de IA, ${models.length} modelos vigentes). Elegir IA te dice qué modelo conviene para una tarea, Flujo divide una tarea grande en ${minSteps} a ${maxSteps} prompts, Agent-Ready revisa si los agentes de IA pueden leer un sitio, MCPs reúne servidores del Model Context Protocol con la configuración para tu cliente y te arma uno base, IA al Día publica una noticia de IA verificada por día, Benchmarks ordena los modelos con fuente y fecha, y Recursos reúne packs de prompts, guías, páginas por modelo, un glosario y tu biblioteca.`,
      `O Promptea é um conjunto gratuito de ferramentas web para trabalhar com IA, sem precisar de conta. O Analisador pontua um prompt de 0 a 100 em seis critérios e o reescreve para a IA que você escolher (${families} famílias de IA, ${models.length} modelos atuais). O Melhor IA diz qual modelo combina com uma tarefa, o Fluxo divide uma tarefa grande em ${minSteps} a ${maxSteps} prompts, o Agent-Ready verifica se os agentes de IA conseguem ler um site, o MCPs reúne servidores do Model Context Protocol com a configuração para o seu cliente e monta um servidor base para você, o AI Daily publica uma notícia de IA verificada por dia, os Benchmarks classificam os modelos com fonte e data, e os Recursos reúnem pacotes de prompts, guias, páginas por modelo, um glossário e a sua biblioteca.`,
      `Promptea是一套免费的AI网页工具，无需注册。分析器按六项标准为提示词打出0到100分，并为你选择的AI改写它（覆盖${families}个AI系列、${models.length}个当前模型）。“选择AI”告诉你哪个模型适合某项任务；“流程”把大任务拆成${minSteps}到${maxSteps}个提示词；Agent-Ready检查AI智能体能否读懂一个网站；MCP目录列出Model Context Protocol服务器及各客户端的配置，还能为你生成一个基础服务器；AI Daily每天发布一条经过核实的AI新闻；基准测试按类别为模型排名，并注明来源和日期；“资源”汇集了提示词合集、指南、模型页面、术语表和你的提示词库。`,
    ),
    sections: [
      {
        id: "what-is-promptea",
        heading: t("What is Promptea?", "¿Qué es Promptea?", "O que é o Promptea?", "Promptea是什么？"),
        blocks: [
          {
            type: "p",
            text: t(
              `Promptea is a free web toolkit, designed and developed by ${STUDIO_NAME}, that helps people get better results from AI models such as ChatGPT, Claude and Gemini. It works in English, Spanish, Portuguese and Chinese, and none of its tools needs an account.`,
              `Promptea es un conjunto gratuito de herramientas web, diseñado y desarrollado por ${STUDIO_NAME}, que ayuda a obtener mejores resultados de modelos de IA como ChatGPT, Claude y Gemini. Funciona en español, inglés, portugués y chino, y ninguna de sus herramientas pide cuenta.`,
              `O Promptea é um conjunto gratuito de ferramentas web, projetado e desenvolvido pela ${STUDIO_NAME}, que ajuda a obter resultados melhores de modelos de IA como ChatGPT, Claude e Gemini. Funciona em português, inglês, espanhol e chinês, e nenhuma das ferramentas exige conta.`,
              `Promptea是由${STUDIO_NAME}设计和开发的一套免费网页工具，帮助人们从ChatGPT、Claude、Gemini等AI模型获得更好的结果。它支持中文、英语、西班牙语和葡萄牙语，所有工具都无需注册。`,
            ),
          },
          {
            type: "p",
            text: t(
              "It has one part per job: improving a prompt (Analyzer), choosing a model (Best AI), planning multi-step work (Flow), checking a website for AI agents (Agent-Ready), keeping up with AI news (AI Daily), comparing models (Benchmarks) and learning (Resources). Its scores — the prompt score, the Best AI match and the Agent-Ready score — come from deterministic rules, not from a language model, so the same input always gives the same result.",
              "Tiene una parte para cada trabajo: mejorar un prompt (Analizador), elegir un modelo (Elegir IA), planificar trabajo en varios pasos (Flujo), revisar un sitio para agentes de IA (Agent-Ready), estar al día con las noticias de IA (IA al Día), comparar modelos (Benchmarks) y aprender (Recursos). Sus puntajes —el del prompt, la recomendación de Elegir IA y el de Agent-Ready— salen de reglas determinísticas, no de un modelo de lenguaje, así que la misma entrada siempre da el mismo resultado.",
              "Há uma parte para cada trabalho: melhorar um prompt (Analisador), escolher um modelo (Melhor IA), planejar trabalho em várias etapas (Fluxo), verificar um site para agentes de IA (Agent-Ready), acompanhar as notícias de IA (AI Daily), comparar modelos (Benchmarks) e aprender (Recursos). As notas — a do prompt, a recomendação do Melhor IA e a do Agent-Ready — vêm de regras determinísticas, não de um modelo de linguagem, então a mesma entrada sempre dá o mesmo resultado.",
              "它为每类工作提供一个部分：改进提示词（分析器）、选择模型（选择AI）、规划多步骤工作（流程）、检查网站对AI智能体是否友好（Agent-Ready）、跟进AI新闻（AI Daily）、比较模型（基准测试）以及学习（资源）。它的各项评分——提示词评分、“选择AI”的匹配结果和Agent-Ready评分——都来自确定性规则而不是语言模型，因此同样的输入总是得到同样的结果。",
            ),
          },
        ],
      },
      {
        id: "workflow",
        heading: t(
          "From an idea to a ready prompt, step by step",
          "De una idea a un prompt listo, paso a paso",
          "De uma ideia a um prompt pronto, passo a passo",
          "从想法到可用的提示词，一步步来",
        ),
        blocks: [
          {
            type: "p",
            text: t(
              "Each tool works on its own, and together they form one workflow. This is the usual path:",
              "Cada herramienta funciona sola, y juntas forman un mismo recorrido. Este es el camino habitual:",
              "Cada ferramenta funciona sozinha e, juntas, formam um único fluxo de trabalho. Este é o caminho habitual:",
              "每个工具都可以单独使用，组合起来就是一套完整的工作流程。常见的路径如下：",
            ),
          },
          { type: "steps", items: workflowSteps },
        ],
      },
      {
        id: "analyzer",
        heading: t("Analyzer: score and optimize a prompt", "Analizador: puntuá y optimizá un prompt", "Analisador: pontue e otimize um prompt", "分析器：为提示词评分并优化"),
        blocks: [
          {
            type: "p",
            text: t(
              `The Promptea Analyzer is a prompt checker and optimizer: it scores a prompt from 0 to 100 on six criteria, lists the specific problems it found and writes an optimized version for the AI you choose (${familyList}).`,
              `El Analizador de Promptea es un evaluador y optimizador de prompts: puntúa un prompt de 0 a 100 en seis criterios, lista los problemas concretos que encontró y escribe una versión optimizada para la IA que elijas (${familyList}).`,
              `O Analisador do Promptea avalia e otimiza prompts: ele dá uma pontuação de 0 a 100 em seis critérios, lista os problemas específicos que encontrou e escreve uma versão otimizada para a IA que você escolher (${familyList}).`,
              `Promptea分析器是一款提示词检查和优化工具：它按六项标准为提示词打出0到100分，列出发现的具体问题，并为你选择的AI（${familyList}）写出优化版本。`,
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "Before you send an important prompt to ChatGPT, Claude, Gemini or another model; when an AI keeps giving vague or off-target answers; when a team wants its prompts written to one standard.",
                  "Antes de mandarle un prompt importante a ChatGPT, Claude, Gemini u otro modelo; cuando una IA te da respuestas vagas o fuera de foco; cuando un equipo quiere escribir sus prompts con un mismo criterio.",
                  "Antes de enviar um prompt importante ao ChatGPT, Claude, Gemini ou outro modelo; quando uma IA dá respostas vagas ou fora do foco; quando uma equipe quer escrever os prompts com um mesmo padrão.",
                  "在把重要的提示词发给ChatGPT、Claude、Gemini或其他模型之前；当AI总是给出含糊或跑题的回答时；当团队希望按统一标准编写提示词时。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  "A 0–100 score with a breakdown per criterion and a confidence value, findings with concrete fixes, and an optimized prompt you can copy as a checklist or as JSON.",
                  "Un puntaje de 0 a 100 con desglose por criterio y un valor de confianza, hallazgos con arreglos concretos y un prompt optimizado que podés copiar como checklist o como JSON.",
                  "Uma pontuação de 0 a 100 com detalhamento por critério e um valor de confiança, achados com correções concretas e um prompt otimizado que você pode copiar como checklist ou como JSON.",
                  "0到100分的评分及各项标准的分项得分和置信度、附具体修改方法的问题清单，以及可以复制为清单或JSON格式的优化提示词。",
                ),
              },
            ],
          },
          { type: "steps", items: analyzerSteps },
          {
            type: "p",
            text: t(
              "The score combines six dimensions with fixed rules: the same prompt always gets the same score, and no language model decides it. The weight of each dimension depends on the kind of task the engine detects.",
              "El puntaje combina seis dimensiones con reglas fijas: el mismo prompt siempre obtiene el mismo puntaje y ningún modelo de lenguaje lo decide. El peso de cada dimensión depende del tipo de tarea que detecta el motor.",
              "A pontuação combina seis dimensões com regras fixas: o mesmo prompt sempre recebe a mesma pontuação, e nenhum modelo de linguagem a decide. O peso de cada dimensão depende do tipo de tarefa que o motor detecta.",
              "评分用固定规则综合六个维度：同一条提示词总是得到相同的评分，评分不由任何语言模型决定。每个维度的权重取决于引擎识别出的任务类型。",
            ),
          },
          { type: "dl", items: SCORE_DIMENSIONS.map((d) => ({ term: d.label[lang], text: d.measures[lang] })) },
          {
            type: "ul",
            items: [
              t(
                `It writes prompts for ${models.length} current models in ${families} AI families, checked against each provider's own documentation (last on ${verified}). It does not run your prompt on them: the optional test of both prompts runs on Claude Haiku 5.5 only.`,
                `Escribe prompts para ${models.length} modelos vigentes de ${families} familias de IA, verificados contra la documentación de cada proveedor (por última vez el ${verified}). No ejecuta tu prompt en ellos: la prueba opcional de los dos prompts corre solo en Claude Haiku 5.5.`,
                `Ele escreve prompts para ${models.length} modelos atuais de ${families} famílias de IA, verificados na documentação de cada provedor (pela última vez em ${verified}). Ele não executa o seu prompt neles: o teste opcional dos dois prompts roda apenas no Claude Haiku 5.5.`,
                `它为${families}个AI系列中的${models.length}个当前模型编写提示词，这些模型均对照各提供商自己的文档核实（最近一次核实于${verified}）。它不会在这些模型上运行你的提示词：可选的“测试两个提示词”只在Claude Haiku 5.5上运行。`,
              ),
              t(
                `Beyond the purpose you pick, the engine detects ${TASK_TYPES.length} task types (for example debugging, data extraction or customer support) and adapts its rules to them.`,
                `Además del propósito que elegís, el motor detecta ${TASK_TYPES.length} tipos de tarea (por ejemplo depuración, extracción de datos o atención al cliente) y adapta sus reglas a cada uno.`,
                `Além do propósito que você escolhe, o motor detecta ${TASK_TYPES.length} tipos de tarefa (por exemplo, depuração, extração de dados ou atendimento ao cliente) e adapta as regras a eles.`,
                `除了你选择的用途，引擎还能识别${TASK_TYPES.length}种任务类型（例如调试、数据提取或客户支持），并据此调整规则。`,
              ),
              t(
                "An optional rewrite step can polish the optimized prompt with an LLM; it must pass a quality gate and never changes the score.",
                "Un paso opcional puede pulir el prompt optimizado con un LLM; tiene que pasar un control de calidad y nunca cambia el puntaje.",
                "Uma etapa opcional pode refinar o prompt otimizado com um LLM; ela precisa passar por um controle de qualidade e nunca muda a pontuação.",
                "可选的改写步骤会用LLM润色优化后的提示词；它必须通过质量检查，并且从不改变评分。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "analyzer"), label: t("Open the Analyzer", "Abrir el Analizador", "Abrir o Analisador", "打开分析器") },
              { href: `/${lang}/methodology#dimensions`, label: t("How the score is calculated", "Cómo se calcula el puntaje", "Como a pontuação é calculada", "评分如何计算") },
              { href: hrefOf(lang, "models"), label: t("Prompts by model", "Prompts por modelo", "Prompts por modelo", "按模型分类的提示词") },
            ],
          },
        ],
      },
      {
        id: "best-ai",
        heading: t("Best AI: find the right model for a task", "Elegir IA: encontrá el modelo justo para tu tarea", "Melhor IA: encontre o modelo certo para a tarefa", "选择AI：为任务找到合适的模型"),
        blocks: [
          {
            type: "p",
            text: t(
              `Best AI ("Find the best AI") is Promptea's model matcher: you describe a task or paste a prompt, and it recommends the AI model that fits it best among ${models.length} current models, with the reasons, a confidence level and solid alternatives.`,
              `Elegir IA es el recomendador de modelos de Promptea: describís una tarea o pegás un prompt, y te recomienda el modelo de IA que mejor le conviene entre ${models.length} modelos vigentes, con los motivos, un nivel de confianza y alternativas sólidas.`,
              `O Melhor IA é o recomendador de modelos do Promptea: você descreve uma tarefa ou cola um prompt, e ele recomenda o modelo de IA mais adequado entre ${models.length} modelos atuais, com os motivos, um nível de confiança e boas alternativas.`,
              `“选择AI”是Promptea的模型匹配工具：你描述任务或粘贴提示词，它会从${models.length}个当前模型中推荐最合适的AI模型，并给出理由、置信度和可靠的备选方案。`,
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "When you are not sure whether to use ChatGPT, Claude, Gemini, DeepSeek or another model for a job, or when you compare providers for a kind of work.",
                  "Cuando no sabés si usar ChatGPT, Claude, Gemini, DeepSeek u otro modelo para un trabajo, o cuando comparás proveedores para un tipo de tarea.",
                  "Quando você não sabe se deve usar ChatGPT, Claude, Gemini, DeepSeek ou outro modelo para um trabalho, ou quando compara provedores para um tipo de tarefa.",
                  "当你不确定某项工作该用ChatGPT、Claude、Gemini、DeepSeek还是其他模型，或者需要为某类工作比较不同提供商时。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  "The best-fit model and why it wins, what the engine detected in your prompt, alternatives with their trade-offs, tips to get the most out of it, and a handoff to the Analyzer to improve the prompt for that AI.",
                  "El modelo que mejor encaja y por qué gana, qué detectó el motor en tu prompt, alternativas con sus contras, consejos para sacarle el máximo y un pase al Analizador para mejorar el prompt para esa IA.",
                  "O modelo mais adequado e por que ele vence, o que o motor detectou no seu prompt, alternativas com os prós e contras, dicas para aproveitá-lo ao máximo e um atalho para o Analisador melhorar o prompt para essa IA.",
                  "最合适的模型及其胜出原因、引擎在你的提示词中识别到的信号、各有取舍的备选方案、充分发挥该模型的建议，以及一键转到分析器、为该AI改进提示词。",
                ),
              },
            ],
          },
          { type: "steps", items: bestAiSteps },
          {
            type: "ul",
            items: [
              t(
                "Deterministic: no language model makes the recommendation, so the same text always gets the same answer.",
                "Determinístico: ningún modelo de lenguaje hace la recomendación, así que el mismo texto siempre recibe la misma respuesta.",
                "Determinístico: nenhum modelo de linguagem faz a recomendação, então o mesmo texto sempre recebe a mesma resposta.",
                "确定性：推荐不由任何语言模型做出，因此同样的文本总是得到同样的答案。",
              ),
              t(
                "Only current models can be recommended; retired models never are.",
                "Solo se pueden recomendar modelos vigentes; los retirados, nunca.",
                "Só modelos atuais podem ser recomendados; os aposentados, nunca.",
                "只推荐当前模型，已退役的模型从不推荐。",
              ),
              t(
                "Tools such as Claude Code or Codex are treated as environments, not as models.",
                "Herramientas como Claude Code o Codex se tratan como entornos, no como modelos.",
                "Ferramentas como Claude Code ou Codex são tratadas como ambientes, não como modelos.",
                "Claude Code、Codex等工具被视为使用环境，而不是模型。",
              ),
              t(
                "A near-tie is reported as one, with the factor that decided it.",
                "Un casi empate se informa como tal, con el factor que lo definió.",
                "Um quase empate é informado como tal, com o fator que o decidiu.",
                "接近平局时会如实说明，并指出起决定作用的因素。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "best-ai"), label: t("Find the best AI", "Elegir la mejor IA", "Encontrar a melhor IA", "找到最合适的AI") },
              { href: `/${lang}/methodology#best-ai`, label: t("How the match is decided", "Cómo se decide la recomendación", "Como a recomendação é decidida", "匹配结果如何得出") },
            ],
          },
        ],
      },
      {
        id: "flow",
        heading: t("Flow: split a big task into a chain of prompts", "Flujo: dividí una tarea grande en una cadena de prompts", "Fluxo: divida uma tarefa grande em uma cadeia de prompts", "流程：把大任务拆成一串提示词"),
        blocks: [
          {
            type: "p",
            text: t(
              `Flow (the prompt flow) turns one big task into a tree of ${minSteps} to ${maxSteps} smaller prompts. Each step does one thing, comes with a ready-to-paste prompt and names the AI that fits it best; steps that do not depend on each other sit on the same row and can run in parallel.`,
              `Flujo (el flujo de prompts) convierte una tarea grande en un árbol de ${minSteps} a ${maxSteps} prompts más chicos. Cada paso hace una sola cosa, viene con un prompt listo para pegar e indica la IA que mejor le conviene; los pasos que no dependen entre sí quedan en la misma fila y se pueden hacer en paralelo.`,
              `O Fluxo (o fluxo de prompts) transforma uma tarefa grande em uma árvore de ${minSteps} a ${maxSteps} prompts menores. Cada etapa faz uma só coisa, vem com um prompt pronto para colar e indica a IA mais adequada; as etapas que não dependem umas das outras ficam na mesma linha e podem ser feitas em paralelo.`,
              `“流程”（提示词流程）把一项大任务拆成由${minSteps}到${maxSteps}个较小提示词组成的树。每一步只做一件事，附带可直接粘贴的提示词，并指出最适合它的AI；互不依赖的步骤位于同一行，可以并行进行。`,
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "For work with several stages, such as launching a newsletter, building and testing a feature, a research report or a sales proposal, and whenever you want a different AI for each part.",
                  "Para trabajos con varias etapas, como lanzar un newsletter, construir y testear una funcionalidad, un informe de investigación o una propuesta comercial, y cada vez que quieras una IA distinta para cada parte.",
                  "Para trabalhos com várias fases, como lançar uma newsletter, construir e testar uma funcionalidade, um relatório de pesquisa ou uma proposta comercial, e sempre que você quiser uma IA diferente para cada parte.",
                  "适合包含多个阶段的工作，例如创办邮件通讯、开发并测试一个功能、撰写调研报告或销售方案，也适合想为每个部分选用不同AI的情况。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  "A visual tree with the main task on top and one card per step (goal, prompt, what it hands over and the recommended AI), validation gates on the steps that end a branch, a progress counter, and exports as Markdown or for Claude Code, Codex and Orca.",
                  "Un árbol visual con la tarea principal arriba y una tarjeta por paso (objetivo, prompt, qué entrega y la IA recomendada), validaciones en los pasos que cierran una rama, un contador de avance y exportaciones en Markdown o para Claude Code, Codex y Orca.",
                  "Uma árvore visual com a tarefa principal no topo e um cartão por etapa (objetivo, prompt, o que ela entrega e a IA recomendada), validações nas etapas que fecham um ramo, um contador de progresso e exportações em Markdown ou para Claude Code, Codex e Orca.",
                  "一棵可视化的树：主任务在最上方，每一步一张卡片（目标、提示词、交付内容和推荐的AI），在结束分支的步骤上设有验证点，附带进度计数，并可导出为Markdown或用于Claude Code、Codex和Orca。",
                ),
              },
            ],
          },
          { type: "steps", items: flowSteps },
          {
            type: "ul",
            items: [
              t(
                "When AI is not available or the daily limit is reached, Promptea's own engine builds a basic plan from templates, so the tool always answers.",
                "Cuando la IA no está disponible o se llegó al límite diario, el motor propio de Promptea arma un plan básico con plantillas, así que la herramienta siempre responde.",
                "Quando a IA não está disponível ou o limite diário foi atingido, o motor do próprio Promptea monta um plano básico com templates, então a ferramenta sempre responde.",
                "当AI不可用或已达到每日上限时，Promptea自己的引擎会用模板生成基础方案，因此这个工具总会给出结果。",
              ),
              t(
                "Promptea does not store the task or the plan on its servers: they live in your browser, and in your Library only if you click Save.",
                "Promptea no guarda la tarea ni el plan en sus servidores: viven en tu navegador, y en tu Biblioteca solo si tocás Guardar.",
                "O Promptea não guarda a tarefa nem o plano nos seus servidores: eles ficam no seu navegador, e na sua Biblioteca só se você clicar em Salvar.",
                "Promptea不会在服务器上保存任务和方案：它们只存在于你的浏览器中，只有点击保存后才会进入你的提示词库。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "flow"), label: t("Open Flow", "Abrir Flujo", "Abrir o Fluxo", "打开流程") },
              { href: `/${lang}/methodology#flow`, label: t("How the flow is built", "Cómo se arma el flujo", "Como o fluxo é montado", "流程如何生成") },
            ],
          },
        ],
      },
      {
        id: "agent-ready",
        heading: t("Agent-Ready: check whether AI agents can read your site", "Agent-Ready: revisá si los agentes de IA pueden leer tu sitio", "Agent-Ready: veja se os agentes de IA conseguem ler seu site", "Agent-Ready：检查AI智能体能否读懂你的网站"),
        blocks: [
          {
            type: "p",
            text: t(
              "Agent-Ready is Promptea's website audit for AI agents: it reads a page the way an AI agent does and scores from 0 to 100 how easily agents and AI search engines can read it, cite it and act on it.",
              "Agent-Ready es la auditoría de sitios web de Promptea para agentes de IA: lee una página como lo hace un agente de IA y puntúa de 0 a 100 qué tan fácil les resulta a los agentes y a los buscadores con IA leerla, citarla y usarla.",
              "O Agent-Ready é a auditoria de sites do Promptea para agentes de IA: ele lê uma página como um agente de IA faz e dá uma nota de 0 a 100 para a facilidade com que agentes e buscadores com IA conseguem lê-la, citá-la e usá-la.",
              "Agent-Ready是Promptea面向AI智能体的网站审计工具：它像AI智能体那样读取页面，并以0到100分评估智能体和AI搜索引擎读取、引用和使用该页面的难易程度。",
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "When you want your site to show up in AI answers (generative engine optimization), before a launch, or after you change robots.txt, structured data or your docs.",
                  "Cuando querés que tu sitio aparezca en las respuestas de las IA (optimización para motores generativos), antes de un lanzamiento o después de cambiar robots.txt, los datos estructurados o tu documentación.",
                  "Quando você quer que o seu site apareça nas respostas das IAs (otimização para motores generativos), antes de um lançamento ou depois de mudar o robots.txt, os dados estruturados ou a sua documentação.",
                  "当你希望网站出现在AI的回答中（生成式引擎优化），在上线之前，或在修改robots.txt、结构化数据或文档之后。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  `A score split into core signals (${core} points) and emerging signals (${emerging} points), ${checks} checks in ${CATEGORIES.length} areas, your page side by side with what an agent reads from it, and a fix plan your coding agent can apply.`,
                  `Un puntaje dividido en señales básicas (${core} puntos) y señales nuevas (${emerging} puntos), ${checks} chequeos en ${CATEGORIES.length} áreas, tu página al lado de lo que un agente lee de ella y un plan de arreglos que tu agente de código puede aplicar.`,
                  `Uma nota dividida em sinais básicos (${core} pontos) e sinais emergentes (${emerging} pontos), ${checks} verificações em ${CATEGORIES.length} áreas, a sua página lado a lado com o que um agente lê dela e um plano de correções que o seu agente de código pode aplicar.`,
                  `分为核心信号（${core}分）和新兴信号（${emerging}分）的评分、覆盖${CATEGORIES.length}个方面的${checks}项检查、你的页面与智能体实际读到内容的并排对比，以及可交给编程智能体执行的修复计划。`,
                ),
              },
            ],
          },
          { type: "steps", items: agentReadySteps },
          {
            type: "ul",
            items: [
              t(
                `Areas checked: ${lower(arCategories).join(", ")}.`,
                `Áreas que revisa: ${lower(arCategories).join(", ")}.`,
                `Áreas verificadas: ${lower(arCategories).join(", ")}.`,
                `检查的方面：${zhList(arCategories)}。`,
              ),
              t(
                "The points lean toward what agents demonstrably use today: text that exists without JavaScript, markdown, structured data, and APIs or MCP.",
                "Los puntos se inclinan hacia lo que los agentes usan de forma comprobada hoy: texto que existe sin JavaScript, markdown, datos estructurados y APIs o MCP.",
                "Os pontos pesam mais no que os agentes comprovadamente usam hoje: texto que existe sem JavaScript, markdown, dados estruturados e APIs ou MCP.",
                "分值偏向智能体目前确实会用到的内容：无需JavaScript即可读取的文本、Markdown、结构化数据，以及API或MCP。",
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "agent-ready"), label: t("Check your site", "Revisar tu sitio", "Verificar seu site", "检查你的网站") },
              { href: `/${lang}/methodology#agent-ready`, label: t("How the score is calculated", "Cómo se calcula el puntaje", "Como a pontuação é calculada", "评分如何计算") },
            ],
          },
        ],
      },
      {
        // v2.1.0: the MCP Hub.
        id: "mcps",
        heading: t("MCPs: find a server for your agent, or create one", "MCPs: encontrá un servidor para tu agente o creá uno", "MCPs: encontre um servidor para o seu agente ou crie um", "MCP：为你的智能体找到服务器，或自己创建一个"),
        blocks: [
          {
            type: "p",
            text: t(
              "MCP (Model Context Protocol) servers give an AI agent new tools: reading files, searching the web, driving a browser or calling an API. Promptea's MCP directory lists servers checked by hand with the exact config for each client, and its creator turns a description into a TypeScript server you can run.",
              "Los servidores MCP (Model Context Protocol) le dan herramientas nuevas a un agente de IA: leer archivos, buscar en la web, manejar un navegador o llamar a una API. El directorio de MCPs de Promptea reúne servidores revisados a mano con la configuración exacta para cada cliente, y su creador convierte una descripción en un servidor TypeScript que podés correr.",
              "Os servidores MCP (Model Context Protocol) dão novas ferramentas a um agente de IA: ler arquivos, buscar na web, controlar um navegador ou chamar uma API. O diretório de MCPs do Promptea reúne servidores revisados à mão com a configuração exata para cada cliente, e o criador transforma uma descrição em um servidor TypeScript que você pode rodar.",
              "MCP（Model Context Protocol）服务器为AI智能体提供新工具：读取文件、搜索网页、操作浏览器或调用API。Promptea的MCP目录收录经人工核对的服务器，并为每个客户端给出准确配置；创建器则能把一段描述变成可运行的TypeScript服务器。",
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "When you want your coding agent to reach a tool it cannot use yet, or to expose your own API or data to Claude Code, Cursor or another client.",
                  "Cuando querés que tu agente de código use una herramienta que todavía no tiene, o exponer tu propia API o tus datos a Claude Code, Cursor u otro cliente.",
                  "Quando você quer que o seu agente de código use uma ferramenta que ainda não tem, ou expor a sua própria API ou os seus dados ao Claude Code, ao Cursor ou a outro cliente.",
                  "当你想让编程智能体使用它还没有的工具，或想把自己的API或数据开放给Claude Code、Cursor等客户端时。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  "The config to paste for Claude Code, Claude Desktop, Cursor, VS Code, Codex and Windsurf, what each server can do, and, from the creator, a zip with the project, a README, a CLAUDE.md and the prompt to finish it.",
                  "La configuración para pegar en Claude Code, Claude Desktop, Cursor, VS Code, Codex y Windsurf, qué puede hacer cada servidor y, desde el creador, un zip con el proyecto, un README, un CLAUDE.md y el prompt para terminarlo.",
                  "A configuração para colar no Claude Code, Claude Desktop, Cursor, VS Code, Codex e Windsurf, o que cada servidor pode fazer e, pelo criador, um zip com o projeto, um README, um CLAUDE.md e o prompt para terminá-lo.",
                  "可直接粘贴到Claude Code、Claude Desktop、Cursor、VS Code、Codex和Windsurf的配置，每个服务器能做什么；创建器还会给你一个zip，内含项目、README、CLAUDE.md和完成它的提示词。",
                ),
              },
            ],
          },
          {
            type: "steps",
            items: [
              {
                name: t("Find a server", "Buscá un servidor", "Encontre um servidor", "查找服务器"),
                text: t(
                  "Search the directory by name or filter it by client and category. Servers checked by Promptea carry a mark.",
                  "Buscá en el directorio por nombre o filtrá por cliente y categoría. Los que revisó Promptea llevan una marca.",
                  "Busque no diretório pelo nome ou filtre por cliente e categoria. Os que o Promptea revisou levam uma marca.",
                  "在目录中按名称搜索，或按客户端和类别筛选。经Promptea核对的服务器带有标记。",
                ),
              },
              {
                name: t("Copy the config", "Copiá la configuración", "Copie a configuração", "复制配置"),
                text: t(
                  "Pick your client and copy the command or the JSON into its settings. Promptea runs nothing on your machine.",
                  "Elegí tu cliente y copiá el comando o el JSON en su configuración. Promptea no ejecuta nada en tu equipo.",
                  "Escolha o seu cliente e copie o comando ou o JSON nas configurações dele. O Promptea não executa nada no seu computador.",
                  "选择你的客户端，把命令或JSON复制到它的设置里。Promptea不会在你的电脑上运行任何东西。",
                ),
              },
              {
                name: t("Publish yours", "Publicá el tuyo", "Publique o seu", "发布你的服务器"),
                text: t(
                  "Paste the address of a public GitHub repository. If it passes the automatic checks, it is listed right away in the community section.",
                  "Pegá la dirección de un repositorio público de GitHub. Si pasa los controles automáticos, aparece en el momento en la sección de la comunidad.",
                  "Cole o endereço de um repositório público do GitHub. Se passar nas verificações automáticas, aparece na hora na seção da comunidade.",
                  "粘贴一个公开GitHub仓库的地址。通过自动检查后，它会立即出现在社区板块中。",
                ),
              },
              {
                name: t("Or create your own", "O creá el tuyo", "Ou crie o seu", "或者自己创建"),
                text: t(
                  "Describe the server and its tools, let the AI suggest them if you want, and download the project. It is built in your browser.",
                  "Describí el servidor y sus herramientas, dejá que la IA te las sugiera si querés y descargá el proyecto. Se arma en tu navegador.",
                  "Descreva o servidor e as ferramentas dele, deixe a IA sugeri-las se quiser e baixe o projeto. Ele é montado no seu navegador.",
                  "描述服务器及其工具，愿意的话可以让AI给出建议，然后下载项目。项目在你的浏览器中生成。",
                ),
              },
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "mcps"), label: t("Browse the directory", "Ver el directorio", "Ver o diretório", "浏览目录") },
              { href: `/${lang}/mcps/new`, label: t("Create an MCP server", "Crear un servidor MCP", "Criar um servidor MCP", "创建MCP服务器") },
            ],
          },
        ],
      },
      {
        id: "ai-daily",
        heading: t("AI Daily: one verified AI story a day", "IA al Día: una noticia de IA verificada por día", "AI Daily: uma notícia de IA verificada por dia", "AI Daily：每天一条经过核实的AI新闻"),
        blocks: [
          {
            type: "p",
            text: t(
              "AI Daily (IA al Día in Spanish) is Promptea's newsroom: one main AI story each morning, cross-checked against primary sources and published with the sources attached. AI Daily Tech adds one technology story a day, and a weekly digest recaps the stories that mattered.",
              "IA al Día (AI Daily en inglés) es la redacción de Promptea: una noticia principal de IA cada mañana, contrastada con fuentes primarias y publicada con sus fuentes. IA al Día Tech suma una noticia de tecnología por día, y un resumen semanal repasa las noticias que importaron.",
              "O AI Daily (IA al Día em espanhol) é a redação do Promptea: uma notícia principal de IA toda manhã, conferida em fontes primárias e publicada com as fontes. O AI Daily Tech acrescenta uma notícia de tecnologia por dia, e um resumo semanal recapitula as notícias que importaram.",
              "AI Daily（西班牙语名为IA al Día）是Promptea的新闻栏目：每天早上发布一条AI主新闻，对照一手来源交叉核实，并附上来源。AI Daily Tech每天另有一条科技新闻，每周摘要则回顾当周的重要报道。",
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "When you want one checked AI story a day instead of an endless feed, or a dated source you can cite.",
                  "Cuando querés una noticia de IA chequeada por día en lugar de un feed infinito, o una fuente con fecha que puedas citar.",
                  "Quando você quer uma notícia de IA verificada por dia em vez de um feed infinito, ou uma fonte datada que possa citar.",
                  "当你想每天只看一条经过核实的AI新闻，而不是刷没完没了的信息流，或者需要一个注明日期、可以引用的来源时。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  "A short story with what happened and why it matters, its sources with publisher, type and date accessed, and a visible notice if it is ever corrected.",
                  "Una nota corta con qué pasó y por qué importa, sus fuentes con medio, tipo y fecha de consulta, y un aviso visible si alguna vez se corrige.",
                  "Uma matéria curta com o que aconteceu e por que importa, as fontes com veículo, tipo e data de acesso, e um aviso visível se ela for corrigida.",
                  "一篇简短的报道，说明发生了什么、为什么重要，列出来源的发布方、类型和访问日期；如有更正，会显示醒目的说明。",
                ),
              },
            ],
          },
          { type: "steps", items: dailySteps },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "daily"), label: t("Read AI Daily", "Leer IA al Día", "Ler o AI Daily", "阅读AI Daily") },
              { href: `/${lang}/sources`, label: t("Sources and editorial policy", "Fuentes y política editorial", "Fontes e política editorial", "来源与编辑方针") },
            ],
          },
        ],
      },
      {
        id: "benchmarks",
        heading: t("Benchmarks: compare AI models with measured data", "Benchmarks: compará modelos de IA con datos medidos", "Benchmarks: compare modelos de IA com dados medidos", "基准测试：用实测数据比较AI模型"),
        blocks: [
          {
            type: "p",
            text: t(
              `Promptea Benchmarks ranks AI models by category (${lower(benchCategories).join(", ")}), with the source, the metric and the date of every benchmark. The data comes from OpenRouter's benchmarks API, which republishes results from ${inlineList(benchSources)}.`,
              `Los Benchmarks de Promptea ordenan los modelos de IA por categoría (${lower(benchCategories).join(", ")}), con la fuente, la métrica y la fecha de cada benchmark. Los datos salen de la API de benchmarks de OpenRouter, que republica resultados de ${inlineList(benchSources)}.`,
              `Os Benchmarks do Promptea classificam os modelos de IA por categoria (${lower(benchCategories).join(", ")}), com a fonte, a métrica e a data de cada benchmark. Os dados vêm da API de benchmarks do OpenRouter, que republica resultados de ${inlineList(benchSources)}.`,
              `Promptea基准测试按类别（${zhList(benchCategories)}）为AI模型排名，并注明每个基准测试的来源、指标和日期。数据来自OpenRouter的基准测试API，它转载${inlineList(benchSources)}的结果。`,
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: whenTerm,
                text: t(
                  "When you choose a model for coding, agents, research or design and want measured performance and list prices rather than marketing claims.",
                  "Cuando elegís un modelo para programar, agentes, investigación o diseño y querés rendimiento medido y precios de lista en lugar de promesas de marketing.",
                  "Quando você escolhe um modelo para programação, agentes, pesquisa ou design e quer desempenho medido e preços de tabela em vez de promessas de marketing.",
                  "当你要为编程、智能体、调研或设计挑选模型，想看实测表现和标价而不是营销宣传时。",
                ),
              },
              {
                term: getTerm,
                text: t(
                  `One ranking per benchmark, list prices per million tokens, an analysis panel per model, and a side-by-side comparison of up to ${MAX_COMPARE} models.`,
                  `Un ranking por benchmark, precios de lista por millón de tokens, un panel de análisis por modelo y una comparación lado a lado de hasta ${MAX_COMPARE} modelos.`,
                  `Um ranking por benchmark, preços de tabela por milhão de tokens, um painel de análise por modelo e uma comparação lado a lado de até ${MAX_COMPARE} modelos.`,
                  `每个基准测试一个排名、每百万token的标价、每个模型的分析面板，以及最多${MAX_COMPARE}个模型的并排比较。`,
                ),
              },
            ],
          },
          { type: "steps", items: benchSteps },
          {
            type: "ul",
            items: [
              t(
                "Benchmarks are never added, averaged or merged into one score: each one keeps its own metric.",
                "Los benchmarks nunca se suman, promedian ni fusionan en un solo puntaje: cada uno conserva su propia métrica.",
                "Os benchmarks nunca são somados, combinados em média nem fundidos em uma única nota: cada um mantém a própria métrica.",
                "不同基准测试从不相加、平均或合并成一个总分：每个测试保留自己的指标。",
              ),
              t(
                `A "frontier model" is one in the top ${FRONTIER_TOP_N} of at least one general-capability benchmark in the current snapshot.`,
                `Un "modelo de frontera" es uno que está entre los ${FRONTIER_TOP_N} primeros de al menos un benchmark de capacidad general en la foto actual de los datos.`,
                `Um "modelo de fronteira" é aquele que está entre os ${FRONTIER_TOP_N} primeiros de pelo menos um benchmark de capacidade geral no retrato atual dos dados.`,
                `“前沿模型”是指在当前数据快照中，至少在一项通用能力基准测试中排名前${FRONTIER_TOP_N}的模型。`,
              ),
              t(
                `The data is read on the server and refreshed every ${refreshHours} hours; if the source is unreachable, the last valid snapshot is shown with its age.`,
                `Los datos se leen en el servidor y se actualizan cada ${refreshHours} horas; si la fuente no responde, se muestra la última foto válida con su antigüedad.`,
                `Os dados são lidos no servidor e atualizados a cada ${refreshHours} horas; se a fonte não responder, o último retrato válido é mostrado com a idade dele.`,
                `数据在服务器端读取，每${refreshHours}小时更新一次；如果来源无法访问，会显示最近一次有效快照及其时间。`,
              ),
            ],
          },
          {
            type: "links",
            items: [
              { href: hrefOf(lang, "benchmarks"), label: t("See the benchmarks", "Ver los benchmarks", "Ver os benchmarks", "查看基准测试") },
              { href: `/${lang}/methodology#benchmarks`, label: t("Where the numbers come from", "De dónde salen los números", "De onde vêm os números", "数据从哪里来") },
            ],
          },
        ],
      },
      {
        id: "resources",
        heading: t(
          "Resources: prompts, guides, models, glossary and your library",
          "Recursos: prompts, guías, modelos, glosario y tu biblioteca",
          "Recursos: prompts, guias, modelos, glossário e sua biblioteca",
          "资源：提示词、指南、模型、术语表和你的提示词库",
        ),
        blocks: [
          {
            type: "p",
            text: t(
              "Resources is the learning side of Promptea: ready-made prompts, step-by-step guides, how to prompt each model, the vocabulary of prompting and a private library of your own analyses and flows.",
              "Recursos es la parte de aprendizaje de Promptea: prompts listos, guías paso a paso, cómo promptear cada modelo, el vocabulario del prompting y una biblioteca privada con tus propios análisis y flujos.",
              "Recursos é a parte de aprendizado do Promptea: prompts prontos, guias passo a passo, como escrever prompts para cada modelo, o vocabulário do prompting e uma biblioteca privada com as suas próprias análises e fluxos.",
              "“资源”是Promptea的学习板块：现成的提示词、分步指南、各模型的提示词写法、提示词术语，以及保存你自己的分析记录和流程的私人提示词库。",
            ),
          },
          {
            type: "dl",
            items: [
              {
                term: nameOf(lang, "prompts"),
                text: t(
                  "Copy-ready prompt packs by purpose: study, text, code, data, image and marketing. Any template opens in the Analyzer, ready to tune.",
                  "Packs de prompts listos para copiar, por propósito: estudio, texto, código, datos, imagen y marketing. Cualquier plantilla se abre en el Analizador, lista para ajustar.",
                  "Pacotes de prompts prontos para copiar, por propósito: estudo, texto, código, dados, imagem e marketing. Qualquer template abre no Analisador, pronto para ajustar.",
                  "按用途整理、可直接复制的提示词合集：学习、文本、代码、数据、图像和营销。任何模板都能在分析器中打开并调整。",
                ),
              },
              {
                term: nameOf(lang, "guides"),
                text: t(
                  `${guides.length} practical guides: prompt structure, JSON output, code, roles, few-shot examples, per-model advice and use cases by job.`,
                  `${guides.length} guías prácticas: estructura de un prompt, salida en JSON, código, roles, ejemplos few-shot, consejos por modelo y casos de uso por oficio.`,
                  `${guides.length} guias práticos: estrutura de um prompt, saída em JSON, código, papéis, exemplos few-shot, dicas por modelo e casos de uso por profissão.`,
                  `${guides.length}篇实用指南：提示词结构、JSON输出、代码、角色设定、少样本示例、各模型建议以及按职业划分的用例。`,
                ),
              },
              {
                term: nameOf(lang, "models"),
                text: t(
                  `${modelPages.length} model pages (${familyList}) with the current models of each family, their verified capabilities and templates.`,
                  `${modelPages.length} páginas por modelo (${familyList}) con los modelos vigentes de cada familia, sus capacidades verificadas y plantillas.`,
                  `${modelPages.length} páginas por modelo (${familyList}) com os modelos atuais de cada família, as capacidades verificadas e templates.`,
                  `${modelPages.length}个模型页面（${familyList}），列出各系列的当前模型、经过核实的能力和模板。`,
                ),
              },
              {
                term: nameOf(lang, "glossary"),
                text: t(
                  `${glossary.length} prompting terms, each with a short definition and a copy-paste example.`,
                  `${glossary.length} términos del prompting, cada uno con una definición corta y un ejemplo para copiar.`,
                  `${glossary.length} termos de prompting, cada um com uma definição curta e um exemplo para copiar.`,
                  `${glossary.length}个提示词术语，每个都附有简短定义和可复制的示例。`,
                ),
              },
              {
                term: nameOf(lang, "library"),
                text: t(
                  "Your saved analyses and flows (in two tabs). They are stored only in your browser, on your device.",
                  "Tus análisis y flujos guardados (en dos pestañas). Se guardan solo en tu navegador, en tu dispositivo.",
                  "Suas análises e fluxos salvos (em duas abas). Eles ficam só no seu navegador, no seu dispositivo.",
                  "你保存的分析记录和流程（分两个标签页），只存储在你设备上的浏览器里。",
                ),
              },
            ],
          },
          { type: "steps", items: resourceSteps },
          {
            type: "links",
            items: (["prompts", "guides", "models", "glossary", "library"] as const).map((id) => ({ href: hrefOf(lang, id), label: nameOf(lang, id) })),
          },
        ],
      },
    ],
    steps: {
      name: t(
        "How to go from an idea to a ready prompt with Promptea",
        "Cómo pasar de una idea a un prompt listo con Promptea",
        "Como passar de uma ideia a um prompt pronto com o Promptea",
        "如何用Promptea把想法变成可用的提示词",
      ),
      steps: workflowSteps,
    },
    faq: [
      {
        q: t("What is Promptea?", "¿Qué es Promptea?", "O que é o Promptea?", "Promptea是什么？"),
        a: t(
          `Promptea is a free web toolkit for working with AI. Its Analyzer scores a prompt from 0 to 100 on six criteria, lists what to fix and writes an optimized version for the model you choose; around it, Best AI recommends a model for a task, Flow splits big tasks into chains of prompts, Agent-Ready audits websites for AI agents, AI Daily publishes one verified AI story each morning, and Benchmarks ranks models with source and date.`,
          `Promptea es un conjunto gratuito de herramientas web para trabajar con IA. Su Analizador puntúa un prompt de 0 a 100 en seis criterios, lista qué corregir y escribe una versión optimizada para el modelo que elijas; alrededor, Elegir IA recomienda un modelo para una tarea, Flujo divide tareas grandes en cadenas de prompts, Agent-Ready audita sitios para agentes de IA, IA al Día publica cada mañana una noticia de IA verificada y Benchmarks ordena los modelos con fuente y fecha.`,
          `O Promptea é um conjunto gratuito de ferramentas web para trabalhar com IA. O Analisador pontua um prompt de 0 a 100 em seis critérios, lista o que corrigir e escreve uma versão otimizada para o modelo que você escolher; em volta dele, o Melhor IA recomenda um modelo para uma tarefa, o Fluxo divide tarefas grandes em cadeias de prompts, o Agent-Ready audita sites para agentes de IA, o AI Daily publica toda manhã uma notícia de IA verificada e os Benchmarks classificam os modelos com fonte e data.`,
          `Promptea是一套免费的AI网页工具。它的分析器按六项标准为提示词打出0到100分，列出需要修改的地方，并为你选择的模型写出优化版本；此外，“选择AI”为任务推荐模型，“流程”把大任务拆成一串提示词，Agent-Ready为AI智能体审计网站，AI Daily每天早上发布一条经过核实的AI新闻，基准测试则按类别为模型排名，并注明来源和日期。`,
        ),
      },
      {
        q: t("How do I know which AI to use for my task?", "¿Cómo sé qué IA usar para mi tarea?", "Como sei qual IA usar para a minha tarefa?", "我怎么知道该用哪个AI完成任务？"),
        a: t(
          `Use Best AI: describe the task or paste your prompt and Promptea recommends the model that fits it, with the reasons, a confidence level and alternatives. The match uses deterministic rules over ${MATCH_CATEGORIES.length} task categories and a registry of ${models.length} current models checked against each provider's documentation; no language model decides it.`,
          `Usá Elegir IA: describí la tarea o pegá tu prompt y Promptea te recomienda el modelo que le conviene, con los motivos, un nivel de confianza y alternativas. La recomendación usa reglas determinísticas sobre ${MATCH_CATEGORIES.length} categorías de tarea y un registro de ${models.length} modelos vigentes verificados contra la documentación de cada proveedor; ningún modelo de lenguaje la decide.`,
          `Use o Melhor IA: descreva a tarefa ou cole o seu prompt e o Promptea recomenda o modelo mais adequado, com os motivos, um nível de confiança e alternativas. A recomendação usa regras determinísticas sobre ${MATCH_CATEGORIES.length} categorias de tarefa e um registro de ${models.length} modelos atuais verificados na documentação de cada provedor; nenhum modelo de linguagem a decide.`,
          `使用“选择AI”：描述任务或粘贴提示词，Promptea会推荐最合适的模型，并给出理由、置信度和备选方案。匹配基于${MATCH_CATEGORIES.length}个任务类别的确定性规则，以及一个收录${models.length}个当前模型、均对照各提供商文档核实的注册表；不由任何语言模型决定。`,
        ),
      },
      {
        q: t("How does Promptea score a prompt?", "¿Cómo puntúa Promptea un prompt?", "Como o Promptea pontua um prompt?", "Promptea如何给提示词评分？"),
        a: t(
          `It applies fixed, deterministic rules to the text and combines six dimensions: ${SCORE_DIMENSIONS.map((d) => d.label.en.toLowerCase()).join(", ")}. The weight of each dimension depends on the kind of task it detects, and the same prompt always gets the same score. No language model decides the score. The method is public on the methodology page.`,
          `Aplica reglas fijas y determinísticas al texto y combina seis dimensiones: ${SCORE_DIMENSIONS.map((d) => d.label.es.toLowerCase()).join(", ")}. El peso de cada dimensión depende del tipo de tarea que detecta, y el mismo prompt siempre da el mismo puntaje. Ningún modelo de lenguaje decide el puntaje. El método es público en la página de metodología.`,
          `Ele aplica regras fixas e determinísticas ao texto e combina seis dimensões: ${SCORE_DIMENSIONS.map((d) => d.label.pt.toLowerCase()).join(", ")}. O peso de cada dimensão depende do tipo de tarefa detectado, e o mesmo prompt sempre recebe a mesma pontuação. Nenhum modelo de linguagem decide a pontuação. O método é público na página de metodologia.`,
          `它对文本应用固定的确定性规则，并综合六个维度：${SCORE_DIMENSIONS.map((d) => d.label.zh).join("、")}。每个维度的权重取决于识别出的任务类型，同一条提示词总是得到相同的评分。评分不由任何语言模型决定。具体方法公开在方法论页面上。`,
        ),
      },
      {
        q: t("Does a high score guarantee a better answer?", "¿Un puntaje alto garantiza una mejor respuesta?", "Uma pontuação alta garante uma resposta melhor?", "评分高就能保证得到更好的回答吗？"),
        a: t(
          "No. The score measures how completely a prompt is specified (goal, context, limits, output format, checkability, safety). The score itself does not run the prompt and cannot predict the quality of a model's answer. To see the difference, press “Test both prompts” in the result: your original prompt and the optimized one are run once each on Claude Haiku 5.5 and the two answers are shown side by side. That is one run on one model, so test the prompt with your own model too.",
          "No. El puntaje mide qué tan completo está un prompt (objetivo, contexto, límites, formato de salida, verificabilidad, seguridad). El puntaje en sí no ejecuta el prompt y no puede predecir la calidad de la respuesta de un modelo. Para ver la diferencia, usá «Probar los dos prompts» en el resultado: tu prompt original y el optimizado corren una vez cada uno en Claude Haiku 5.5 y las dos respuestas se muestran lado a lado. Es una sola corrida en un solo modelo, así que probá el prompt también con tu modelo.",
          "Não. A pontuação mede o quanto um prompt está completamente especificado (objetivo, contexto, limites, formato de saída, verificabilidade, segurança). A pontuação em si não executa o prompt e não consegue prever a qualidade da resposta de um modelo. Para ver a diferença, use “Testar os dois prompts” no resultado: o seu prompt original e o otimizado rodam uma vez cada no Claude Haiku 5.5, e as duas respostas aparecem lado a lado. É uma única execução em um único modelo, então teste o prompt também com o seu modelo.",
          "不能。评分衡量的是提示词描述得是否完整（目标、上下文、限制、输出格式、可验证性、安全性）。评分本身不会运行提示词，也无法预测模型回答的质量。想看差别，可以在结果中点击“测试两个提示词”：原始提示词和优化后的提示词各在Claude Haiku 5.5上运行一次，两个回答并排显示。这只是在一个模型上运行一次，所以也请用你自己的模型测试这条提示词。",
        ),
      },
      {
        q: t("Which AI models does Promptea support?", "¿Qué modelos de IA soporta Promptea?", "Com quais modelos de IA o Promptea é compatível?", "Promptea支持哪些AI模型？"),
        a: t(
          `It writes prompts for ${familyList}, with ${models.length} current models in its registry (verified against the providers' own documentation, last on ${verified}). Promptea optimizes prompts for these models; it does not run them, except for the optional test of both prompts, which uses Claude Haiku 5.5.`,
          `Escribe prompts para ${familyList}, con ${models.length} modelos vigentes en su registro (verificados contra la documentación oficial de cada proveedor, por última vez el ${verified}). Promptea optimiza prompts para esos modelos; no los ejecuta, salvo en la prueba opcional de los dos prompts, que usa Claude Haiku 5.5.`,
          `Ele escreve prompts para ${familyList}, com ${models.length} modelos atuais no registro (verificados na documentação dos próprios provedores, pela última vez em ${verified}). O Promptea otimiza prompts para esses modelos; ele não os executa, a não ser no teste opcional dos dois prompts, que usa o Claude Haiku 5.5.`,
          `它为${familyList}编写提示词，模型注册表中收录了${models.length}个当前模型（均对照各提供商自己的文档核实，最近一次核实于${verified}）。Promptea为这些模型优化提示词，但不运行它们；唯一的例外是可选的“测试两个提示词”，它使用Claude Haiku 5.5。`,
        ),
      },
      {
        q: t("How do I split a big task into several prompts?", "¿Cómo divido una tarea grande en varios prompts?", "Como divido uma tarefa grande em vários prompts?", "如何把一项大任务拆成多个提示词？"),
        a: t(
          `Write the task in Flow. Promptea splits it into ${minSteps} to ${maxSteps} steps, each with a ready-to-paste prompt, what it hands to the next step and the AI that fits it; steps that do not depend on each other can run in parallel. The last step of each branch carries a validation gate, and you can copy the flow as Markdown or export it for Claude Code, Codex or Orca.`,
          `Escribí la tarea en Flujo. Promptea la divide en ${minSteps} a ${maxSteps} pasos, cada uno con un prompt listo para pegar, lo que le pasa al paso siguiente y la IA que le conviene; los pasos que no dependen entre sí se pueden hacer en paralelo. El último paso de cada rama trae una validación, y podés copiar el flujo en Markdown o exportarlo para Claude Code, Codex u Orca.`,
          `Escreva a tarefa no Fluxo. O Promptea a divide em ${minSteps} a ${maxSteps} etapas, cada uma com um prompt pronto para colar, o que ela passa para a etapa seguinte e a IA mais adequada; as etapas que não dependem umas das outras podem ser feitas em paralelo. A última etapa de cada ramo traz uma validação, e você pode copiar o fluxo em Markdown ou exportá-lo para Claude Code, Codex ou Orca.`,
          `在“流程”中写下任务。Promptea会把它拆成${minSteps}到${maxSteps}步，每一步都有可直接粘贴的提示词、要交给下一步的内容以及最合适的AI；互不依赖的步骤可以并行进行。每个分支的最后一步都带有验证点，你可以把流程复制为Markdown，或导出到Claude Code、Codex或Orca。`,
        ),
      },
      {
        q: t("How can I check if AI agents can read my website?", "¿Cómo reviso si los agentes de IA pueden leer mi sitio?", "Como verifico se os agentes de IA conseguem ler o meu site?", "如何检查AI智能体能否读懂我的网站？"),
        a: t(
          `Run it through Agent-Ready. Promptea fetches the page the way an agent does, without JavaScript, plus robots.txt, the sitemap, llms.txt and the API and MCP catalogs, then runs ${checks} deterministic checks. The 0–100 score is split into core signals (${core} points) and emerging signals (${emerging} points), and the fixes can be handed to a coding agent through Promptea's MCP server.`,
          `Pasalo por Agent-Ready. Promptea lee la página como lo hace un agente, sin JavaScript, más robots.txt, el sitemap, llms.txt y los catálogos de API y MCP, y corre ${checks} chequeos determinísticos. El puntaje de 0 a 100 se divide en señales básicas (${core} puntos) y señales nuevas (${emerging} puntos), y los arreglos se le pueden pasar a un agente de código por el servidor MCP de Promptea.`,
          `Passe-o pelo Agent-Ready. O Promptea lê a página como um agente faz, sem JavaScript, além do robots.txt, do sitemap, do llms.txt e dos catálogos de API e MCP, e roda ${checks} verificações determinísticas. A nota de 0 a 100 é dividida em sinais básicos (${core} pontos) e sinais emergentes (${emerging} pontos), e as correções podem ser passadas a um agente de código pelo servidor MCP do Promptea.`,
          `用Agent-Ready检查。Promptea会像智能体那样在不执行JavaScript的情况下抓取页面，并获取robots.txt、站点地图、llms.txt以及API和MCP目录，然后运行${checks}项确定性检查。0到100分的评分分为核心信号（${core}分）和新兴信号（${emerging}分），修复项可以通过Promptea的MCP服务器交给编程智能体处理。`,
        ),
      },
      {
        q: t("How are AI Daily stories verified?", "¿Cómo se verifican las noticias de IA al Día?", "Como as notícias do AI Daily são verificadas?", "AI Daily的报道如何核实？"),
        a: t(
          "Each story is researched with AI assistance and checked against primary sources (official announcements, documentation, model cards or papers). A published story needs at least one primary source and either a second independent source or a visible single-source notice, and it lists every source with publisher, type and date accessed. Corrections keep the URL and add a notice.",
          "Cada noticia se investiga con asistencia de IA y se contrasta con fuentes primarias (anuncios oficiales, documentación, model cards o papers). Una nota publicada necesita al menos una fuente primaria y una segunda fuente independiente o un aviso visible de fuente única, y lista cada fuente con medio, tipo y fecha de consulta. Las correcciones mantienen la URL y agregan un aviso.",
          "Cada notícia é pesquisada com apoio de IA e conferida em fontes primárias (anúncios oficiais, documentação, model cards ou artigos científicos). Uma matéria publicada precisa de pelo menos uma fonte primária e de uma segunda fonte independente ou de um aviso visível de fonte única, e lista cada fonte com veículo, tipo e data de acesso. As correções mantêm a URL e acrescentam um aviso.",
          "每篇报道都借助AI调研，并对照一手来源（官方公告、文档、模型卡或论文）核实。已发布的报道至少需要一个一手来源，以及一个独立的第二来源或醒目的“单一来源”提示，并列出每个来源的发布方、类型和访问日期。更正会保留原网址并添加说明。",
        ),
      },
      {
        q: t("Why doesn't Promptea combine benchmarks into one score?", "¿Por qué Promptea no combina los benchmarks en un solo puntaje?", "Por que o Promptea não junta os benchmarks em uma única nota?", "为什么Promptea不把基准测试合并成一个总分？"),
        a: t(
          "Because each benchmark uses its own metric (indices, accuracy, F1, Elo) and measures a different test. Adding or averaging them would produce a number that means nothing, so every benchmark stays its own ranking, with its source and date.",
          "Porque cada benchmark usa su propia métrica (índices, precisión, F1, Elo) y mide una prueba distinta. Sumarlos o promediarlos daría un número sin sentido, así que cada benchmark queda como su propio ranking, con su fuente y su fecha.",
          "Porque cada benchmark usa a própria métrica (índices, acurácia, F1, Elo) e mede um teste diferente. Somá-los ou tirar a média produziria um número sem sentido, então cada benchmark continua sendo um ranking próprio, com fonte e data.",
          "因为每个基准测试使用自己的指标（指数、准确率、F1、Elo），衡量的是不同的测试。把它们相加或平均只会得到一个没有意义的数字，所以每个基准测试都保持为独立的排名，并注明来源和日期。",
        ),
      },
      {
        q: t("Is Promptea free? Do I need an account?", "¿Promptea es gratis? ¿Necesito una cuenta?", "O Promptea é gratuito? Preciso de uma conta?", "Promptea免费吗？需要注册账号吗？"),
        a: t(
          "Yes, every tool is free and none needs an account. Five steps call an AI, each with its own daily limit: the flow planner, regenerating or splitting one flow step, the optional rewrite in the analyzer, the summary of the Agent-Ready report and the tool suggestions of the MCP creator. When a limit is reached, the flow uses a template plan, a split becomes a simple two-step split, the analyzer keeps the engine's own optimized prompt, the report keeps its rule-written summary and the MCP creator lets you write the tools yourself; regenerating a step is not available until the next day. The weekly newsletter is optional and only asks for an email address if you subscribe.",
          "Sí, todas las herramientas son gratis y ninguna pide cuenta. Cinco pasos usan una IA, cada uno con su propio límite diario: el planificador del flujo, regenerar o dividir un paso del flujo, la reescritura opcional del analizador, el resumen del informe de Agent-Ready y las herramientas que sugiere el creador de MCPs. Cuando se llega al límite, el flujo usa un plan de plantilla, dividir un paso lo parte en dos de forma simple, el analizador se queda con el prompt optimizado por su propio motor, el informe, con su resumen escrito por reglas, y en el creador de MCPs escribís las herramientas vos; regenerar un paso no está disponible hasta el día siguiente. El newsletter semanal es opcional y solo pide un email si te suscribís.",
          "Sim, todas as ferramentas são gratuitas e nenhuma exige conta. Cinco etapas usam uma IA, cada uma com seu próprio limite diário: o planejador do fluxo, regenerar ou dividir uma etapa do fluxo, a reescrita opcional do analisador, o resumo do relatório do Agent-Ready e as ferramentas sugeridas pelo criador de MCPs. Quando o limite é atingido, o fluxo usa um plano de modelo, dividir uma etapa a separa em duas de forma simples, o analisador fica com o prompt otimizado pelo próprio motor, o relatório, com o resumo escrito por regras, e no criador de MCPs você escreve as ferramentas; regenerar uma etapa não fica disponível até o dia seguinte. A newsletter semanal é opcional e só pede um e-mail se você assinar.",
          "是的，所有工具都免费，也都不需要账号。有五个步骤会调用AI，各有自己的每日上限：流程规划、重新生成或拆分流程中的某一步、分析器中可选的提示词改写、Agent-Ready报告的摘要，以及MCP创建器的工具建议。达到上限后，流程改用模板方案，拆分改为简单地一分为二，分析器保留引擎自己优化后的提示词，报告保留按规则写成的摘要，MCP创建器则由你自己填写工具；重新生成某一步则要等到第二天才能使用。每周邮件通讯是可选的，只有订阅时才需要填写电子邮箱地址。",
        ),
      },
      {
        q: t("Does Promptea store my prompts?", "¿Promptea guarda mis prompts?", "O Promptea guarda os meus prompts?", "Promptea会保存我的提示词吗？"),
        a: t(
          "By default, telemetry stores only metadata (score, task type, target model, language, finding IDs), not the text of your prompt. Your prompt library lives in your own browser, and Flow keeps the task and the plan in your browser tab. Share cards carry numbers only, never the prompt. Details are in the privacy policy.",
          "Por defecto, la telemetría guarda solo metadatos (puntaje, tipo de tarea, modelo destino, idioma, IDs de hallazgos), no el texto de tu prompt. Tu biblioteca de prompts vive en tu propio navegador, y Flujo mantiene la tarea y el plan en la pestaña de tu navegador. Las tarjetas para compartir llevan solo números, nunca el prompt. Los detalles están en la política de privacidad.",
          "Por padrão, a telemetria guarda apenas metadados (pontuação, tipo de tarefa, modelo de destino, idioma, IDs dos achados), não o texto do seu prompt. Sua biblioteca de prompts fica no seu próprio navegador, e o Fluxo mantém a tarefa e o plano na aba do seu navegador. Os cartões para compartilhar levam só números, nunca o prompt. Os detalhes estão na política de privacidade.",
          "默认情况下，遥测只保存元数据（评分、任务类型、目标模型、语言、问题ID），不保存你的提示词文本。你的提示词库保存在你自己的浏览器里，“流程”也只把任务和方案保留在你的浏览器标签页中。分享卡片只包含数字，从不包含提示词。详情请见隐私政策。",
        ),
      },
      {
        q: t("What kinds of prompts can I analyze?", "¿Qué tipos de prompts puedo analizar?", "Que tipos de prompt posso analisar?", "我可以分析哪些类型的提示词？"),
        a: t(
          `${purposes.length} purposes: ${purposes.join(", ")}. Beyond the purpose you pick, the engine detects ${TASK_TYPES.length} task types (for example debugging, data extraction or customer support) and adapts the rules to them.`,
          `${purposes.length} propósitos: ${purposes.join(", ")}. Además del propósito que elegís, el motor detecta ${TASK_TYPES.length} tipos de tarea (por ejemplo depuración, extracción de datos o atención al cliente) y adapta las reglas a cada uno.`,
          `${purposes.length} propósitos: ${purposes.join(", ")}. Além do propósito que você escolhe, o motor detecta ${TASK_TYPES.length} tipos de tarefa (por exemplo, depuração, extração de dados ou atendimento ao cliente) e adapta as regras a eles.`,
          `${purposes.length}种用途：${zhList(purposes)}。除了你选择的用途，引擎还能识别${TASK_TYPES.length}种任务类型（例如调试、数据提取或客户支持），并据此调整规则。`,
        ),
      },
    ],
    updated: CONTENT_UPDATED.howItWorks,
  };
}

// ---------------------------------------------------------------------------
// Page chrome (labels around the document). Not part of the document: they do
// not go into the markdown twin. Kept here, not in the JSON dictionaries (v2.0
// rule: only the foundation, Flow and Home packages edit those).
// ---------------------------------------------------------------------------

export type HowItWorksUi = {
  breadcrumb: string;
  home: string;
  inShort: string;
  onThisPage: string;
  intro: string;
  workflow: string;
  tour: string;
  faq: string;
  partsLabel: string;
  ctaAnalyze: string;
  ctaBestAi: string;
  tourTitle: string;
  tourBody: string;
  tourCaption: string;
  tourPending: string;
  moreAria: string;
  methodology: string;
  about: string;
};

const UI: Record<Locale, HowItWorksUi> = {
  en: {
    breadcrumb: "Breadcrumb",
    home: "Home",
    inShort: "In short",
    onThisPage: "On this page",
    intro: "What is Promptea?",
    workflow: "The whole workflow",
    tour: "Video tour",
    faq: "FAQ",
    partsLabel: "The tools",
    ctaAnalyze: "Analyze a prompt",
    ctaBestAi: "Find the best AI",
    tourTitle: "A quick tour of Promptea",
    tourBody: "A real recording of the app: analyze a prompt, copy the optimized version, pick an AI, read the news and explore the benchmarks.",
    tourCaption: "Automated recording with a demo prompt, made on an earlier version: the look has changed since, the steps are the same.",
    tourPending: "The tour is being recorded again on the new design. Meanwhile, every part above walks through the same steps.",
    moreAria: "Read more",
    methodology: "Read the full methodology",
    about: "About Promptea",
  },
  es: {
    breadcrumb: "Ruta de navegación",
    home: "Inicio",
    inShort: "En breve",
    onThisPage: "En esta página",
    intro: "¿Qué es Promptea?",
    workflow: "El recorrido completo",
    tour: "Video",
    faq: "Preguntas frecuentes",
    partsLabel: "Las herramientas",
    ctaAnalyze: "Analizar un prompt",
    ctaBestAi: "Elegir la mejor IA",
    tourTitle: "Un recorrido por Promptea",
    tourBody: "Una grabación real de la app: analizar un prompt, copiar la versión optimizada, elegir una IA, leer las noticias y explorar los benchmarks.",
    tourCaption: "Grabación automática con un prompt de ejemplo, hecha sobre una versión anterior: el diseño cambió desde entonces, los pasos son los mismos.",
    tourPending: "El recorrido se está grabando de nuevo con el diseño nuevo. Mientras tanto, cada parte de arriba muestra los mismos pasos.",
    moreAria: "Seguir leyendo",
    methodology: "Leer la metodología completa",
    about: "Acerca de Promptea",
  },
  pt: {
    breadcrumb: "Trilha de navegação",
    home: "Início",
    inShort: "Em resumo",
    onThisPage: "Nesta página",
    intro: "O que é o Promptea?",
    workflow: "O fluxo completo",
    tour: "Vídeo",
    faq: "Perguntas frequentes",
    partsLabel: "As ferramentas",
    ctaAnalyze: "Analisar um prompt",
    ctaBestAi: "Encontrar a melhor IA",
    tourTitle: "Um tour rápido pelo Promptea",
    tourBody: "Uma gravação real do app: analisar um prompt, copiar a versão otimizada, escolher uma IA, ler as notícias e explorar os benchmarks.",
    tourCaption: "Gravação automática com um prompt de exemplo, feita em uma versão anterior: o visual mudou desde então, os passos são os mesmos.",
    tourPending: "O tour está sendo gravado de novo com o design novo. Enquanto isso, cada parte acima mostra os mesmos passos.",
    moreAria: "Leia mais",
    methodology: "Ler a metodologia completa",
    about: "Sobre o Promptea",
  },
  zh: {
    breadcrumb: "面包屑导航",
    home: "首页",
    inShort: "简而言之",
    onThisPage: "本页目录",
    intro: "Promptea是什么？",
    workflow: "完整流程",
    tour: "视频导览",
    faq: "常见问题",
    partsLabel: "各个工具",
    ctaAnalyze: "分析提示词",
    ctaBestAi: "找到最合适的AI",
    tourTitle: "Promptea快速导览",
    tourBody: "应用的真实录屏：分析提示词、复制优化版本、选择AI、阅读新闻和浏览基准测试。",
    tourCaption: "使用示例提示词自动录制，录制于较早的版本：界面外观已经更新，操作步骤不变。",
    tourPending: "导览视频正在按新设计重新录制。在此期间，上面的每个部分都介绍了相同的步骤。",
    moreAria: "延伸阅读",
    methodology: "阅读完整的方法论",
    about: "关于Promptea",
  },
};

export function howItWorksUi(lang: Locale): HowItWorksUi {
  return UI[lang];
}
