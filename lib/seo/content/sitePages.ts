// lib/seo/content/sitePages.ts
//
// The public "who we are / how it works" copy: the crawlable block on the home
// page, /{lang}/about and /{lang}/methodology.
//
// One typed document per page feeds BOTH the HTML (components/seo/DocSections)
// and the markdown twin (lib/seo/markdown.ts, linked from llms.txt), so the two
// can never drift. Every claim is something the code does today; where a number
// or a list exists in code (scoring dimensions, purposes, model registry,
// engine version, frontier cut-off) it is read from there, not typed here.
// Sources for the method: docs/engine-contract.md, docs/matcher-methodology.md,
// lib/blog/types.ts (publication rules), lib/benchmarks/* (benchmark pipeline).

import { TARGETS, TASK_TYPES } from "@/lib/domain";
import { FRONTIER_TOP_N } from "@/lib/benchmarks/normalize";
import { getXLinks } from "@/lib/social";
import { SESSION_TTL_DAYS } from "@/lib/agentReady/session";
import { CATEGORIES, CHECK_IDS } from "@/lib/agentReady/types";
import { CHECK_TIER, CHECK_WEIGHTS } from "@/lib/agentReady/weights";
import { CONTENT_UPDATED, formatDay, modelsVerifiedAt } from "../dates";
import { ENGINE, SCORE_DIMENSIONS, currentModels } from "../facts";
import { STUDIO_NAME, STUDIO_URL, type Locale } from "../site";
import { tr, type PageDoc } from "./docShared";
import { howItWorksDoc } from "./howItWorksPage";
import { functionItems, hubLinks } from "./homePage";

export type { DocBlock, DocSection, DocFaq, DocStep, PageDoc } from "./docShared";
export { homeAboutDoc } from "./homePage";
export { howItWorksDoc } from "./howItWorksPage";


// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

export function aboutDoc(lang: Locale): PageDoc {
  const t = tr(lang);
  const x = getXLinks();

  const contactItems: Array<{ href: string; label: string }> = [
    { href: STUDIO_URL, label: `${STUDIO_NAME} (${STUDIO_URL.replace("https://", "")})` },
  ];
  if (x.handle) contactItems.push({ href: x.url, label: `X: @${x.handle}` });

  return {
    title: t("About Promptea — who builds it and why you can trust it", "Acerca de Promptea — quién la desarrolla y por qué podés confiar", "Sobre o Promptea — quem faz e por que você pode confiar", "关于Promptea：谁在开发它，为什么值得信任"),
    description: t(
      "Promptea is designed and developed by eterlab. What the product does, how it handles sources, privacy and corrections, and how to cite it.",
      "Promptea está diseñada y desarrollada por eterlab. Qué hace el producto, cómo maneja fuentes, privacidad y correcciones, y cómo citarlo.",
      "O Promptea é projetado e desenvolvido pela eterlab. O que o produto faz, como lida com fontes, privacidade e correções, e como citá-lo.",
      "Promptea由eterlab设计和开发。了解这款产品能做什么、如何处理来源、隐私和更正，以及如何引用它。",
    ),
    h1: t("About Promptea", "Acerca de Promptea", "Sobre o Promptea", "关于Promptea"),
    tldr: t(
      "Promptea is a daily hub of free AI tools, prompt analyzer included, designed and developed by eterlab. It scores prompts with public, deterministic rules, publishes one verified AI story a day with its sources, and states the source and date of every dataset it shows.",
      "Promptea es un hub diario de herramientas de IA gratuitas, con su analizador de prompts, diseñado y desarrollado por eterlab. Puntúa prompts con reglas públicas y determinísticas, publica una noticia de IA verificada por día con sus fuentes y declara la fuente y la fecha de cada conjunto de datos que muestra.",
      "O Promptea é um hub diário de ferramentas de IA gratuitas, com o seu analisador de prompts, projetado e desenvolvido pela eterlab. Ele pontua prompts com regras públicas e determinísticas, publica uma notícia de IA verificada por dia com as fontes e informa a fonte e a data de cada conjunto de dados que mostra.",
      "Promptea是一个每日更新的免费AI工具中心（含提示词分析器），由eterlab设计和开发。它用公开、确定性的规则为提示词评分，每天发布一条经过核实并附带来源的AI新闻，并为展示的每一组数据注明来源和日期。",
    ),
    sections: [
      {
        id: "who",
        heading: t("Who is behind Promptea", "Quién está detrás de Promptea", "Quem está por trás do Promptea", "谁在打造Promptea"),
        blocks: [
          {
            type: "p",
            text: t(
              `Promptea is designed and developed by ${STUDIO_NAME}. Every release is documented in the public changelog.`,
              `Promptea está diseñada y desarrollada por ${STUDIO_NAME}. Cada versión queda documentada en el changelog público.`,
              `O Promptea é projetado e desenvolvido pela ${STUDIO_NAME}. Cada versão é documentada no histórico de versões público.`,
              `Promptea由${STUDIO_NAME}设计和开发。每次发布都记录在公开的更新日志中。`,
            ),
          },
          { type: "links", items: contactItems },
        ],
      },
      {
        id: "what",
        heading: t("What Promptea does", "Qué hace Promptea", "O que o Promptea faz", "Promptea能做什么"),
        blocks: [
          // v2.0.0: read from lib/functions.ts (the single list of functions), like the home hub and How It Works.
          { type: "dl", items: functionItems(lang) },
          { type: "links", items: hubLinks(lang) },
        ],
      },
      {
        id: "principles",
        heading: t("Principles", "Principios", "Princípios", "原则"),
        blocks: [
          {
            type: "ul",
            items: [
              t("Public method. How the score and the AI recommendation are computed is documented on the methodology page.", "Método público. Cómo se calcula el puntaje y la recomendación de IA está documentado en la página de metodología.", "Método público. A forma como a pontuação e a recomendação de IA são calculadas está documentada na página de metodologia.", "方法公开。评分和AI推荐如何计算，都写在方法论页面上。"),
              t("Sources and dates on everything. News links its sources, model data carries the date it was verified, and benchmarks show their source and update date.", "Fuentes y fechas en todo. Las noticias enlazan sus fuentes, los datos de modelos llevan la fecha en que se verificaron y los benchmarks muestran su fuente y fecha de actualización.", "Fontes e datas em tudo. As notícias trazem links para as fontes, os dados dos modelos levam a data em que foram verificados e os benchmarks mostram a fonte e a data de atualização.", "处处注明来源和日期。新闻附有来源链接，模型数据标明核实日期，基准测试显示来源和更新日期。"),
              t("No invented authorship. AI Daily is signed “Promptea Editorial”, not a made-up person, and says it is researched with AI assistance.", "Sin autoría inventada. IA al Día se firma “Promptea Editorial”, no una persona inventada, y aclara que se investiga con asistencia de IA.", "Sem autoria inventada. O AI Daily é assinado como “Promptea Editorial”, não por uma pessoa fictícia, e informa que é pesquisado com apoio de IA.", "不虚构作者。AI Daily的署名是“Promptea Editorial”，而不是一个虚构的人，并说明它是在AI协助下调研完成的。"),
              t("Corrections are visible. A corrected article keeps its URL and shows a correction notice.", "Las correcciones se ven. Un artículo corregido conserva su URL y muestra un aviso de corrección.", "As correções ficam visíveis. Um artigo corrigido mantém a URL e mostra um aviso de correção.", "更正公开可见。更正后的文章保留原有URL，并显示更正说明。"),
              t("Privacy by default. Telemetry keeps metadata, not your prompt text.", "Privacidad por defecto. La telemetría guarda metadatos, no el texto de tus prompts.", "Privacidade por padrão. A telemetria guarda metadados, não o texto do seu prompt.", "默认保护隐私。遥测只保存元数据，不保存你的提示词文本。"),
              t("Honest limits. Promptea says what it does not do (see the methodology).", "Límites honestos. Promptea dice qué no hace (ver la metodología).", "Limites declarados. O Promptea diz o que não faz (veja a metodologia).", "坦诚说明局限。Promptea会说明自己不做什么（见方法论）。"),
            ],
          },
        ],
      },
      {
        id: "cite",
        heading: t("How to cite Promptea", "Cómo citar Promptea", "Como citar o Promptea", "如何引用Promptea"),
        blocks: [
          {
            type: "p",
            text: t(
              "Cite the page you used, with its title and the date you accessed it, for example: “Promptea. Prompt analyzer methodology. promptea.me/en/methodology (accessed 8 November 2026).” For news, cite the AI Daily article and, wherever possible, the primary sources it links. For benchmark figures, name the original source shown on the page (Artificial Analysis, OpenRouter or Design Arena) and its “as of” date.",
              "Citá la página que usaste, con su título y la fecha de acceso, por ejemplo: “Promptea. Metodología del analizador de prompts. promptea.me/es/methodology (consultado el 8 de noviembre de 2026).” Para noticias, citá el artículo de IA al Día y, siempre que se pueda, las fuentes primarias que enlaza. Para cifras de benchmarks, nombrá la fuente original que muestra la página (Artificial Analysis, OpenRouter o Design Arena) y su fecha de actualización.",
              "Cite a página que você usou, com o título e a data de acesso, por exemplo: “Promptea. Metodologia do analisador de prompts. promptea.me/pt/methodology (acesso em 8 de novembro de 2026).” Para notícias, cite o artigo do AI Daily e, sempre que possível, as fontes primárias que ele indica. Para números de benchmarks, nomeie a fonte original mostrada na página (Artificial Analysis, OpenRouter ou Design Arena) e a data de referência.",
              "引用时请注明你使用的页面、页面标题和访问日期，例如：“Promptea。提示词分析器方法论。promptea.me/zh/methodology（访问日期：2026年11月8日）。”引用新闻时，请引用AI Daily的文章，并尽可能同时引用文章所链接的一手来源。引用基准测试数据时，请注明页面上显示的原始来源（Artificial Analysis、OpenRouter或Design Arena）及其数据截至日期。",
            ),
          },
        ],
      },
      {
        id: "machine-readable",
        heading: t("For search engines and AI assistants", "Para buscadores y asistentes de IA", "Para buscadores e assistentes de IA", "面向搜索引擎和AI助手"),
        blocks: [
          {
            type: "p",
            text: t(
              "Promptea publishes a machine-readable map of its content: an llms.txt index, a full-text llms-full.txt, a markdown version of every guide, glossary term, model page and AI Daily story (add .md to the page URL), an XML sitemap and an RSS feed per language. Public pages are open to search and AI crawlers (see robots.txt).",
              "Promptea publica un mapa legible por máquinas de su contenido: un índice llms.txt, un llms-full.txt con el texto completo, una versión en markdown de cada guía, término del glosario, página de modelo y nota de IA al Día (agregá .md a la URL de la página), un sitemap XML y un feed RSS por idioma. Las páginas públicas están abiertas a rastreadores de búsqueda y de IA (ver robots.txt).",
              "O Promptea publica um mapa do seu conteúdo legível por máquinas: um índice llms.txt, um llms-full.txt com o texto completo, uma versão em markdown de cada guia, termo do glossário e página de modelo (adicione .md à URL da página), um sitemap XML e um feed RSS do AI Daily em inglês e em espanhol. As páginas públicas estão abertas a buscadores e crawlers de IA (veja o robots.txt).",
              "Promptea发布了一份机器可读的内容地图：llms.txt索引、包含全文的llms-full.txt、每篇指南、术语表词条和模型页面的Markdown版本（在页面URL后加上“.md”）、XML站点地图，以及AI Daily的英文和西班牙文RSS订阅源。公开页面向搜索引擎和AI爬虫开放（见robots.txt）。",
            ),
          },
          {
            type: "links",
            items: [
              { href: "/llms.txt", label: "llms.txt" },
              { href: "/llms-full.txt", label: "llms-full.txt" },
              { href: "/sitemap.xml", label: "sitemap.xml" },
              { href: `/${lang}/blog/feed.xml`, label: t("AI Daily RSS feed", "Feed RSS de IA al Día", "Feed RSS do AI Daily", "AI Daily RSS订阅源") },
            ],
          },
        ],
      },
      {
        id: "feedback",
        heading: t("Feedback and corrections", "Feedback y correcciones", "Feedback e correções", "反馈和更正"),
        blocks: [
          {
            type: "p",
            text: t(
              "Found a mistake in an article, a guide or a model entry? Use the “Feedback” button in the footer of any page. Verified corrections are published with a visible note.",
              "¿Encontraste un error en un artículo, una guía o una ficha de modelo? Usá el botón “Feedback” del pie de cualquier página. Las correcciones verificadas se publican con una nota visible.",
              "Encontrou um erro em um artigo, um guia ou na ficha de um modelo? Use o botão “Feedback” no rodapé de qualquer página. As correções verificadas são publicadas com uma nota visível.",
              "在文章、指南或模型条目中发现了错误？请使用任意页面页脚的“反馈”按钮。经过核实的更正会附上醒目的说明后发布。",
            ),
          },
        ],
      },
    ],
    faq: [
      {
        q: t("Who makes Promptea?", "¿Quién hace Promptea?", "Quem faz o Promptea?", "Promptea是谁开发的？"),
        a: t(`Promptea is designed and developed by ${STUDIO_NAME} (${STUDIO_URL.replace("https://", "")}).`, `Promptea está diseñada y desarrollada por ${STUDIO_NAME} (${STUDIO_URL.replace("https://", "")}).`, `O Promptea é projetado e desenvolvido pela ${STUDIO_NAME} (${STUDIO_URL.replace("https://", "")}).`, `Promptea由${STUDIO_NAME}（${STUDIO_URL.replace("https://", "")}）设计和开发。`),
      },
      {
        q: t("Who writes AI Daily?", "¿Quién escribe IA al Día?", "Quem escreve o AI Daily?", "AI Daily由谁撰写？"),
        a: t(
          "AI Daily is signed “Promptea Editorial”. Each story is researched with AI assistance and verified against primary sources before publishing, and every claim links to its source. There is no individual byline because no individual writes it.",
          "IA al Día se firma “Promptea Editorial”. Cada nota se investiga con asistencia de IA y se verifica contra fuentes primarias antes de publicarse, y cada afirmación enlaza a su fuente. No hay firma personal porque no la escribe una persona en particular.",
          "O AI Daily é assinado como “Promptea Editorial”. Cada notícia é pesquisada com apoio de IA e verificada em fontes primárias antes da publicação, e cada afirmação leva um link para a fonte. Não há assinatura individual porque nenhuma pessoa o escreve sozinha.",
          "AI Daily的署名是“Promptea Editorial”。每条新闻都在AI协助下完成调研，并在发布前对照一手来源核实，每一项说法都链接到出处。没有个人署名，因为它并不是由某一个人撰写的。",
        ),
      },
      {
        q: t("Can I reuse or cite Promptea's content?", "¿Puedo reutilizar o citar el contenido de Promptea?", "Posso reutilizar ou citar o conteúdo do Promptea?", "我可以使用或引用Promptea的内容吗？"),
        a: t(
          "You can cite and link to any public page. Please name Promptea and link to the page you used. For benchmark figures, also name the original source and date shown on the page.",
          "Podés citar y enlazar cualquier página pública. Nombrá a Promptea y enlazá la página que usaste. Para cifras de benchmarks, nombrá también la fuente original y la fecha que muestra la página.",
          "Você pode citar e linkar qualquer página pública. Nomeie o Promptea e inclua o link da página usada. Para números de benchmarks, nomeie também a fonte original e a data mostradas na página.",
          "你可以引用和链接任何公开页面。请注明Promptea，并附上你所用页面的链接。引用基准测试数据时，还请注明页面上显示的原始来源和日期。",
        ),
      },
    ],
    updated: CONTENT_UPDATED.about,
  };
}

// ---------------------------------------------------------------------------
// Methodology
// ---------------------------------------------------------------------------

export function methodologyDoc(lang: Locale): PageDoc {
  const t = tr(lang);
  const models = currentModels();
  // Agent-Ready numbers come from its own modules, never typed here.
  const arChecks = CHECK_IDS.length;
  const arCategories = CATEGORIES.length;
  const arCore = CHECK_IDS.filter((id) => CHECK_TIER[id] === "core").reduce((sum, id) => sum + CHECK_WEIGHTS[id], 0);
  const arEmerging = CHECK_IDS.reduce((sum, id) => sum + CHECK_WEIGHTS[id], 0) - arCore;

  return {
    title: t("Methodology: how Promptea scores prompts, picks AIs and builds AI Daily", "Metodología: cómo Promptea puntúa prompts, elige IAs y arma IA al Día", "Metodologia: como o Promptea pontua prompts, escolhe IAs e monta o AI Daily", "方法论：Promptea如何为提示词评分、选择AI和编写AI Daily"),
    description: t(
      "How the 0–100 prompt score works, what is deterministic and what uses an LLM, how the best-AI match is made, the editorial policy of AI Daily and how benchmarks are collected.",
      "Cómo funciona el puntaje de 0 a 100, qué es determinístico y qué usa un LLM, cómo se hace la recomendación de IA, la política editorial de IA al Día y cómo se obtienen los benchmarks.",
      "Como funciona a pontuação de 0 a 100 do prompt, o que é determinístico e o que usa um LLM, como é feita a recomendação da melhor IA, a política editorial do AI Daily e como os benchmarks são coletados.",
      "0到100分的提示词评分如何计算，哪些环节是确定性的、哪些用到LLM，最佳AI推荐如何得出，AI Daily的编辑方针，以及基准测试数据如何收集。",
    ),
    h1: t("Methodology", "Metodología", "Metodologia", "方法论"),
    tldr: t(
      `Promptea scores prompts with deterministic rules (engine ${ENGINE.version}): the same input always gives the same score, and no language model decides it. An optional LLM step can rewrite the optimized prompt, but it never changes the score. AI recommendations come from a rule-based matcher over a model registry checked against official provider docs. AI Daily stories need sources, and benchmarks are shown per source with their date and never merged into one number.`,
      `Promptea puntúa prompts con reglas determinísticas (motor ${ENGINE.version}): la misma entrada da siempre el mismo puntaje y ningún modelo de lenguaje lo decide. Un paso opcional con LLM puede reescribir el prompt optimizado, pero nunca cambia el puntaje. Las recomendaciones de IA salen de un matcher por reglas sobre un registro de modelos verificado contra la documentación oficial. Las notas de IA al Día exigen fuentes y los benchmarks se muestran por fuente, con su fecha, y nunca se fusionan en un solo número.`,
      `O Promptea pontua prompts com regras determinísticas (motor ${ENGINE.version}): a mesma entrada sempre gera a mesma pontuação, e nenhum modelo de linguagem a decide. Uma etapa opcional com LLM pode reescrever o prompt otimizado, mas nunca altera a pontuação. As recomendações de IA vêm de um comparador baseado em regras sobre um registro de modelos conferido na documentação oficial dos provedores. As notícias do AI Daily exigem fontes, e os benchmarks são mostrados por fonte, com data, e nunca fundidos em um número só.`,
      `Promptea用确定性规则为提示词评分（引擎${ENGINE.version}）：相同的输入总是得到相同的评分，评分不由任何语言模型决定。一个可选的LLM步骤可以改写优化后的提示词，但永远不会改变评分。AI推荐来自一个基于规则的匹配器，它所依据的模型注册表已对照各提供商的官方文档核实。AI Daily的报道必须有来源；基准测试按来源分别展示并注明日期，绝不合并成一个数字。`,
    ),
    sections: [
      {
        id: "pipeline",
        heading: t("How a prompt is analyzed", "Cómo se analiza un prompt", "Como um prompt é analisado", "提示词如何被分析"),
        blocks: [
          {
            type: "ol",
            items: [
              t("Normalize the text and separate what you asked for (the core) from any scaffold Promptea generated earlier, so re-analyzing an optimized prompt does not grow it or stack headers.", "Se normaliza el texto y se separa lo que pediste (el núcleo) de cualquier estructura que Promptea haya generado antes, para que re-analizar un prompt optimizado no lo haga crecer ni apile encabezados.", "Normalizar o texto e separar o que você pediu (o núcleo) de qualquer estrutura que o Promptea tenha gerado antes, para que reanalisar um prompt otimizado não o faça crescer nem empilhe cabeçalhos.", "规范化文本，并把你真正要求的内容（核心）与Promptea之前生成的框架区分开，这样重新分析一条优化后的提示词时，它不会越变越长，也不会叠加标题。"),
              t(`Classify the task into one of ${TASK_TYPES.length} types (for example coding, debugging, data extraction, translation, marketing) using your chosen purpose and the wording of the prompt.`, `Se clasifica la tarea en uno de ${TASK_TYPES.length} tipos (por ejemplo código, depuración, extracción de datos, traducción, marketing) según el propósito elegido y la redacción del prompt.`, `Classificar a tarefa em um de ${TASK_TYPES.length} tipos (por exemplo, programação, depuração, extração de dados, tradução, marketing), usando o propósito escolhido e a redação do prompt.`, `结合你选择的用途和提示词的措辞，把任务归入${TASK_TYPES.length}种类型之一（例如编程、调试、数据提取、翻译、营销）。`),
              t("Detect features: goal, inputs, audience, examples, constraints, tone, length, timeframe, output format, success criteria, error details, reproduction steps, injection-like text and contradictions.", "Se detectan rasgos: objetivo, inputs, audiencia, ejemplos, restricciones, tono, largo, plazo, formato de salida, criterios de éxito, detalle del error, pasos de reproducción, texto con forma de inyección y contradicciones.", "Detectar características: objetivo, insumos, público, exemplos, restrições, tom, tamanho, prazo, formato de saída, critérios de sucesso, detalhes do erro, passos para reproduzir, texto com cara de injeção e contradições.", "识别特征：目标、输入、受众、示例、约束、语气、篇幅、时间范围、输出格式、成功标准、错误详情、复现步骤、类似注入的文本以及相互矛盾之处。"),
              t("Score the six dimensions and combine them with weights that depend on the task type (verifiability weighs more for debugging than for a casual text request).", "Se puntúan las seis dimensiones y se combinan con pesos que dependen del tipo de tarea (la verificabilidad pesa más en depuración que en un pedido de texto cotidiano).", "Pontuar as seis dimensões e combiná-las com pesos que dependem do tipo de tarefa (a verificabilidade pesa mais em depuração do que em um pedido casual de texto).", "为六个维度评分，并按随任务类型而变的权重进行合并（可验证性在调试任务中比在随意的文本请求中更重要）。"),
              t("Apply a cap when essential material is missing (for example a translation request with no text to translate cannot score as complete).", "Se aplica un tope cuando falta material esencial (por ejemplo, un pedido de traducción sin el texto a traducir no puede puntuar como completo).", "Aplicar um teto quando falta material essencial (por exemplo, um pedido de tradução sem o texto a traduzir não pode pontuar como completo).", "缺少关键材料时设置上限（例如，没有附上待翻译文本的翻译请求，不可能得到完整的评分）。"),
              t("Build the optimized prompt for the chosen AI from the findings, and score it again with the same rubric to show a before → after score.", "Se arma el prompt optimizado para la IA elegida a partir de los hallazgos y se vuelve a puntuar con el mismo criterio para mostrar un puntaje antes → después.", "Montar o prompt otimizado para a IA escolhida a partir dos achados e pontuá-lo de novo com a mesma rubrica, para mostrar a pontuação antes → depois.", "根据发现的问题，为所选AI构建优化后的提示词，再用同一套标准重新评分，展示优化前→优化后的评分。"),
            ],
          },
          {
            type: "p",
            text: t(
              "This core runs on the server with no network calls and accepts up to 12,000 characters. Its guarantees (idempotence, stable finding IDs, strict language localization, no amplification of prompt injection, inputs that never crash it) are written down in the engine contract and enforced by automated tests.",
              "Este núcleo corre en el servidor sin llamadas de red y acepta hasta 12.000 caracteres. Sus garantías (idempotencia, IDs de hallazgos estables, localización estricta por idioma, sin amplificar inyecciones de prompt, entradas que nunca lo hacen fallar) están escritas en el contrato del motor y verificadas con tests automáticos.",
              "Esse núcleo roda no servidor, sem chamadas de rede, e aceita até 12.000 caracteres. Suas garantias (idempotência, IDs de achados estáveis, localização estrita por idioma, não amplificar injeção de prompt, entradas que nunca o derrubam) estão escritas no contrato do motor e são verificadas por testes automatizados.",
              "这一核心在服务器上运行，不发出任何网络请求，最多接受12,000个字符。它的各项保证（幂等性、稳定的问题ID、严格按语言本地化、不放大提示词注入、任何输入都不会使其崩溃）都写在引擎契约中，并由自动化测试强制执行。",
            ),
          },
        ],
      },
      {
        id: "dimensions",
        heading: t("The six dimensions", "Las seis dimensiones", "As seis dimensões", "六个维度"),
        blocks: [
          { type: "dl", items: SCORE_DIMENSIONS.map((d) => ({ term: d.label[lang], text: d.measures[lang] })) },
          {
            type: "p",
            text: t(
              "Each dimension is scored 0–100 and the weighted total is the prompt's score. Alongside it, Promptea reports a confidence value (0–100) that says how much signal the engine found in the text. It is not a probability of the prompt being good.",
              "Cada dimensión se puntúa de 0 a 100 y el total ponderado es el puntaje del prompt. Junto a él, Promptea informa un valor de confianza (0–100) que indica cuánta señal encontró el motor en el texto. No es la probabilidad de que el prompt sea bueno.",
              "Cada dimensão recebe de 0 a 100, e o total ponderado é a pontuação do prompt. Junto com ela, o Promptea informa um valor de confiança (0–100) que diz quanto sinal o motor encontrou no texto. Não é a probabilidade de o prompt ser bom.",
              "每个维度的得分为0到100，加权总分就是提示词的评分。除此之外，Promptea还会给出一个置信度（0–100），表示引擎在文本中找到了多少信号。它并不是提示词质量好的概率。",
            ),
          },
        ],
      },
      {
        id: "llm-layer",
        heading: t("Where an LLM is used (and where it is not)", "Dónde se usa un LLM (y dónde no)", "Onde um LLM é usado (e onde não é)", "哪些环节使用LLM（哪些不用）"),
        blocks: [
          {
            type: "ul",
            items: [
              t("The score, findings and recommendations are never produced by an LLM.", "El puntaje, los hallazgos y las recomendaciones nunca los produce un LLM.", "A pontuação, os achados e as recomendações nunca são produzidos por um LLM.", "评分、发现的问题和建议从不由LLM生成。"),
              t("Optional refinement: when a provider is configured, an LLM can rewrite the optimized prompt following a strategy chosen by the engine. Providers are tried in order (by default Groq, then Anthropic’s Claude as failover). The rewrite must pass a quality gate; if it does not, or no provider is available, the deterministic prompt is returned.", "Refinado opcional: cuando hay un proveedor configurado, un LLM puede reescribir el prompt optimizado siguiendo una estrategia elegida por el motor. Los proveedores se prueban en orden (por defecto Groq y, como respaldo, Claude de Anthropic). La reescritura debe pasar un control de calidad; si no lo pasa, o no hay proveedor disponible, se devuelve el prompt determinístico.", "Refinamento opcional: quando há um provedor configurado, um LLM pode reescrever o prompt otimizado seguindo uma estratégia escolhida pelo motor. Os provedores são tentados em ordem (por padrão, Groq e depois o Claude, da Anthropic, como reserva). A reescrita precisa passar por um controle de qualidade; se não passar, ou se não houver provedor disponível, o prompt determinístico é devolvido.", "可选的润色：配置了提供商时，LLM可以按照引擎选定的策略改写优化后的提示词。提供商按顺序尝试（默认先用Groq，再以Anthropic的Claude作为备用）。改写结果必须通过质量检查；如果没有通过，或者没有可用的提供商，就返回确定性生成的提示词。"),
              t("In that step your prompt is treated as data, not as instructions; text that tries to override the instructions is removed before the rewrite and a rewrite that repeats it is rejected.", "En ese paso tu prompt se trata como dato, no como instrucciones; el texto que intenta anular las instrucciones se elimina antes de la reescritura y una reescritura que lo repite se rechaza.", "Nessa etapa o seu prompt é tratado como dado, não como instrução; texto que tenta sobrepor as instruções é removido antes da reescrita, e uma reescrita que o repita é rejeitada.", "在这一步中，你的提示词被当作数据而不是指令；试图覆盖指令的文本会在改写前被移除，重复这类文本的改写会被拒绝。"),
              // v2.2.0: the review, the answerable questions and the test of both prompts.
              t(
                "Review of your prompt: in that same call the LLM returns up to five notes, each quoting a fragment of your prompt, what it costs you in the answer and the change made. Promptea keeps a note only if the quoted fragment really is in your prompt, so a note cannot cite text you did not write. The notes explain the rewrite; they never change the score.",
                "Devolución sobre tu prompt: en esa misma llamada el LLM devuelve hasta cinco observaciones, cada una con un fragmento citado de tu prompt, lo que te cuesta en la respuesta y el cambio hecho. Promptea conserva una observación solo si el fragmento citado está de verdad en tu prompt, así que no puede citar texto que no escribiste. Las observaciones explican la reescritura; nunca cambian el puntaje.",
                "Devolutiva sobre o seu prompt: nessa mesma chamada o LLM devolve até cinco observações, cada uma com um trecho citado do seu prompt, o que ele custa na resposta e a mudança feita. O Promptea mantém uma observação apenas se o trecho citado estiver de fato no seu prompt, então ela não pode citar texto que você não escreveu. As observações explicam a reescrita; nunca mudam a pontuação.",
                "对你提示词的点评：在同一次调用中，LLM会返回最多五条意见，每条都引用你提示词中的一个片段，说明它会让回答差在哪里，以及所做的改动。只有被引用的片段确实出现在你的提示词中，Promptea才会保留这条意见，因此它不可能引用你没有写过的文字。这些意见用来解释改写，绝不会改变评分。",
              ),
              t(
                "Questions you can answer: when information is missing, the result asks for it. If you answer (up to three answers), the prompt is rewritten once more with your answers as facts; with no provider available they are added to the prompt as a short context block. The score of your original prompt does not change, and the rewrite is not counted as a new analysis.",
                "Preguntas que podés responder: cuando falta información, el resultado la pide. Si respondés (hasta tres respuestas), el prompt se reescribe una vez más con tus respuestas como hechos; si no hay proveedor disponible, se agregan al prompt como un bloque corto de contexto. El puntaje de tu prompt original no cambia y la reescritura no se cuenta como un análisis nuevo.",
                "Perguntas que você pode responder: quando falta informação, o resultado pede. Se você responder (até três respostas), o prompt é reescrito mais uma vez com as suas respostas como fatos; sem provedor disponível, elas são acrescentadas ao prompt como um bloco curto de contexto. A pontuação do seu prompt original não muda, e a reescrita não é contada como uma nova análise.",
                "可以回答的问题：缺少信息时，结果会向你提问。如果你作答（最多三条），提示词会把你的回答当作事实再改写一次；没有可用的提供商时，回答会作为一小段背景信息附加到提示词中。原始提示词的评分不会改变，这次改写也不会被计为一次新的分析。",
              ),
              t(
                "Test both prompts: only when you press the button, your original prompt and the optimized one are each run once on Claude Haiku 5.5 (Anthropic), with the same instructions, no files or tools and an answer of about 250 words at most, and the two answers are shown side by side. It is the only place where Promptea runs a prompt. It shows the difference the rewrite makes; it is not the AI you chose as target, and one run is a sample, not a measurement. It is not offered for image prompts or when you attached files. It has its own daily limit per visitor and for the whole site, inside the site's spending cap, and neither the prompts nor the answers are stored.",
                "Probar los dos prompts: solo cuando apretás el botón, tu prompt original y el optimizado corren una vez cada uno en Claude Haiku 5.5 (Anthropic), con las mismas instrucciones, sin archivos ni herramientas y con una respuesta de hasta unas 250 palabras, y las dos respuestas se muestran lado a lado. Es el único lugar donde Promptea ejecuta un prompt. Muestra la diferencia que hace la reescritura; no es la IA que elegiste como destino, y una corrida es una muestra, no una medición. No se ofrece para prompts de imagen ni cuando adjuntaste archivos. Tiene su propio límite diario por visitante y para todo el sitio, dentro del tope de gasto del sitio, y no se guardan ni los prompts ni las respuestas.",
                "Testar os dois prompts: só quando você aperta o botão, o seu prompt original e o otimizado rodam uma vez cada no Claude Haiku 5.5 (Anthropic), com as mesmas instruções, sem arquivos nem ferramentas e com uma resposta de até umas 250 palavras, e as duas respostas aparecem lado a lado. É o único lugar em que o Promptea executa um prompt. Mostra a diferença que a reescrita faz; não é a IA que você escolheu como destino, e uma execução é uma amostra, não uma medição. Não é oferecido para prompts de imagem nem quando você anexou arquivos. Tem um limite diário próprio por visitante e para o site inteiro, dentro do teto de gastos do site, e nem os prompts nem as respostas são guardados.",
                "测试两个提示词：只有在你点击按钮时，原始提示词和优化后的提示词才会各在Claude Haiku 5.5（Anthropic）上运行一次，使用相同的指令，不带文件和工具，回答最多约250词，两个回答并排显示。这是Promptea唯一会运行提示词的地方。它展示的是改写带来的差别；它不是你选为目标的AI，而且运行一次只是一个样本，不是测量。图像提示词或附带文件时不提供这项测试。它有单独的每位访客每日限额和全站每日限额，都在本站的支出上限之内，提示词和回答都不会被保存。",
              ),
              t("Optional second opinion: an LLM judge can be enabled for low-confidence cases. It can only shift a separately shown blended value by at most ±10 points; the engine’s score itself is never modified.", "Segunda opinión opcional: se puede activar un juez LLM para casos de baja confianza. Solo puede mover un valor combinado que se muestra aparte, como máximo ±10 puntos; el puntaje del motor nunca se modifica.", "Segunda opinião opcional: um LLM avaliador pode ser ativado para casos de baixa confiança. Ele só pode deslocar em até ±10 pontos um valor combinado mostrado à parte; a pontuação do motor nunca é modificada.", "可选的第二意见：低置信度时可以启用LLM评审。它最多只能把一个单独显示的综合值调整±10分；引擎本身的评分永远不会被修改。"),
              t(
                "Agent-Ready report: the executive summary of a saved audit can be written by Claude, which is given only the audit's numbers and check results (never the audited page's text), under its own daily limit. The answer is validated; when it fails, or the limit or budget is reached, the report uses a summary written by rules, and says which one it shows. The Agent-Ready score itself never involves an LLM.",
                "Informe de Agent-Ready: el resumen ejecutivo de una auditoría guardada lo puede escribir Claude, que recibe solo los números y los resultados de los checks (nunca el texto de la página auditada), con su propio límite diario. La respuesta se valida; si falla, o se llega al límite o al presupuesto, el informe usa un resumen escrito por reglas y dice cuál muestra. El puntaje de Agent-Ready nunca usa un LLM.",
                "Relatório do Agent-Ready: o resumo executivo de uma auditoria salva pode ser escrito pelo Claude, que recebe só os números e os resultados das verificações (nunca o texto da página auditada), com um limite diário próprio. A resposta é validada; se falhar, ou se o limite ou o orçamento for atingido, o relatório usa um resumo escrito por regras e diz qual está mostrando. A pontuação do Agent-Ready nunca usa um LLM.",
                "Agent-Ready报告：已保存审计的执行摘要可以由Claude撰写，它只会收到审计的数值和各项检查结果（绝不包括被审计页面的文本），并有单独的每日限额。回答会经过校验；校验失败，或达到限额或预算时，报告改用按规则写成的摘要，并注明显示的是哪一种。Agent-Ready的评分本身从不使用LLM。",
              ),
              t("Voice dictation, when you use it, sends audio to a transcription provider only to turn it into text; the audio is not stored.", "El dictado por voz, cuando lo usás, envía el audio a un proveedor de transcripción solo para convertirlo en texto; el audio no se guarda.", "O ditado por voz, quando você o usa, envia o áudio a um provedor de transcrição apenas para convertê-lo em texto; o áudio não é guardado.", "使用语音输入时，音频会发送给转写服务提供商，仅用于转换成文字；音频不会被保存。"),
            ],
          },
        ],
      },
      {
        id: "best-ai",
        heading: t("How “Find the best AI” decides", "Cómo decide “Elegir la mejor IA”", "Como o “Encontrar a melhor IA” decide", "“找到最合适的AI”如何做出判断"),
        blocks: [
          {
            type: "p",
            text: t(
              "The matcher is fully deterministic and uses no LLM. It extracts weighted signals from the prompt across 15 task categories (chat, coding, coding agent, research, long context, multimodal, data extraction, creative writing, marketing, translation, summarization, tutoring, image prompts, complex reasoning, fast/lightweight), then scores each candidate model by how well its verified capabilities fit those categories.",
              "El matcher es completamente determinístico y no usa LLM. Extrae señales ponderadas del prompt en 15 categorías de tarea (chat, código, agente de código, investigación, contexto largo, multimodal, extracción de datos, escritura creativa, marketing, traducción, resumen, tutoría, prompts de imagen, razonamiento complejo, rápido/liviano) y puntúa a cada modelo candidato según cuánto encajan sus capacidades verificadas con esas categorías.",
              "O comparador é totalmente determinístico e não usa LLM. Ele extrai do prompt sinais ponderados em 15 categorias de tarefa (chat, programação, agente de programação, pesquisa, contexto longo, multimodal, extração de dados, escrita criativa, marketing, tradução, resumo, tutoria, prompts de imagem, raciocínio complexo, rápido/leve) e depois pontua cada modelo candidato pelo quanto suas capacidades verificadas se encaixam nessas categorias.",
              "匹配器完全是确定性的，不使用LLM。它从提示词中提取15个任务类别（聊天、编程、编程智能体、调研、长上下文、多模态、数据提取、创意写作、营销、翻译、摘要、辅导、图像提示词、复杂推理、快速/轻量）的加权信号，然后根据每个候选模型经过核实的能力与这些类别的契合程度为其打分。",
            ),
          },
          {
            type: "ul",
            items: [
              t("Hard capability gates: a model without image input cannot win a multimodal task, one without native search is capped for research, one without structured output is capped for data extraction.", "Compuertas de capacidad: un modelo sin entrada de imagen no puede ganar una tarea multimodal, uno sin búsqueda nativa queda limitado en investigación, uno sin salida estructurada queda limitado en extracción de datos.", "Barreiras rígidas de capacidade: um modelo sem entrada de imagem não pode vencer uma tarefa multimodal, um sem busca nativa tem teto em pesquisa, um sem saída estruturada tem teto em extração de dados.", "硬性能力门槛：不支持图像输入的模型不可能在多模态任务中胜出；没有原生搜索的模型在调研任务中有上限；没有结构化输出的模型在数据提取任务中有上限。"),
              t("Only current models can be recommended; retired models never are.", "Solo se pueden recomendar modelos vigentes; los retirados nunca.", "Só modelos atuais podem ser recomendados; modelos aposentados nunca são.", "只推荐当前模型；已退役的模型永远不会被推荐。"),
              t("Confidence is low, medium or high, and a near-tie says so and names the deciding factor instead of faking certainty.", "La confianza es baja, media o alta, y un casi-empate lo dice y nombra el factor decisivo en lugar de aparentar certeza.", "A confiança é baixa, média ou alta, e um quase empate é informado, com o fator decisivo, em vez de fingir certeza.", "置信度分为低、中、高；几乎打平时会如实说明，并指出决定性因素，而不是假装很确定。"),
              t("Tools such as Claude Code or Codex are treated as environments, not models.", "Herramientas como Claude Code o Codex se tratan como entornos, no como modelos.", "Ferramentas como Claude Code ou Codex são tratadas como ambientes, não como modelos.", "Claude Code或Codex这类工具被视为环境，而不是模型。"),
            ],
          },
        ],
      },
      {
        // v1.8.9
        id: "flow",
        heading: t("How the Prompt flow is built", "Cómo se arma el Flujo de prompts", "Como o Fluxo de prompts é montado", "提示词流程是如何生成的"),
        blocks: [
          {
            type: "p",
            text: t(
              "The Prompt flow splits a main task into 2 to 6 steps. Claude (Anthropic’s Claude Haiku 5.5 by default) writes the steps and their prompts, and says which earlier steps each one needs; steps that need nothing from each other sit on the same row and can be done in parallel. The AI suggested for each step is then chosen by the same deterministic matcher as “Find the best AI”, so routing involves no LLM.",
              "El Flujo de prompts divide una tarea principal en 2 a 6 pasos. Claude (Claude Haiku 5.5 de Anthropic, por defecto) escribe los pasos y sus prompts, y dice qué pasos anteriores necesita cada uno; los pasos que no necesitan nada entre sí quedan en la misma fila y se pueden hacer en paralelo. Después, la IA sugerida para cada paso la elige el mismo matcher determinístico de “Elegir la mejor IA”, así que el ruteo no usa ningún LLM.",
              "O Fluxo de prompts divide uma tarefa principal em 2 a 6 etapas. O Claude (por padrão, o Claude Haiku 5.5, da Anthropic) escreve as etapas e seus prompts e indica de quais etapas anteriores cada uma precisa; as etapas que não precisam umas das outras ficam na mesma linha e podem ser feitas em paralelo. Depois, a IA sugerida para cada etapa é escolhida pelo mesmo comparador determinístico do “Encontrar a melhor IA”, então o roteamento não usa nenhum LLM.",
              "提示词流程会把一项主任务拆成2到6个步骤。由Claude（默认是Anthropic的Claude Haiku 5.5）编写各个步骤及其提示词，并说明每一步需要哪些前面的步骤；彼此互不依赖的步骤放在同一行，可以并行完成。随后，每一步推荐的AI由与“找到最合适的AI”相同的确定性匹配器挑选，因此分配过程不使用任何LLM。",
            ),
          },
          {
            type: "ul",
            items: [
              t("The task is treated as data: sentences that try to override the instructions are removed before it is sent, and the planner is told to keep every name, number and constraint as written and to invent nothing.", "La tarea se trata como dato: las frases que intentan anular las instrucciones se eliminan antes de enviarla, y al planificador se le pide conservar cada nombre, número y restricción tal como están y no inventar nada.", "A tarefa é tratada como dado: frases que tentam sobrepor as instruções são removidas antes do envio, e o planejador é instruído a manter cada nome, número e restrição como estão e a não inventar nada.", "任务被当作数据处理：试图覆盖指令的句子会在发送前被移除；规划器被要求原样保留每个名称、数字和限制条件，不得编造任何内容。"),
              t(
                "Since v2.0, the step that ends each branch carries a validation gate: up to four concrete acceptance criteria and a check prompt, so a result is reviewed before the next steps use it. You can reorder steps within a row, change dependencies, add or remove steps, and regenerate or split one step; regenerating and splitting count against their own per-visitor daily limit, separate from planning. Exports (Markdown, Claude Code, Codex, and Orca as experimental) are generated in the browser from the plan; Promptea runs no agent.",
                "Desde la v2.0, el paso que cierra cada rama trae una validación: hasta cuatro criterios de aceptación concretos y un prompt de verificación, para revisar el resultado antes de que lo usen los pasos siguientes. Podés reordenar pasos dentro de una fila, cambiar dependencias, agregar o quitar pasos, y regenerar o dividir un paso; regenerar y dividir cuentan contra su propio límite diario por visitante, aparte de la planificación. Las exportaciones (Markdown, Claude Code, Codex y Orca, experimental) se generan en el navegador a partir del plan; Promptea no corre ningún agente.",
                "Desde a v2.0, a etapa que fecha cada ramo traz uma validação: até quatro critérios de aceite concretos e um prompt de verificação, para revisar o resultado antes que as próximas etapas o usem. Você pode reordenar etapas dentro de uma linha, mudar dependências, adicionar ou remover etapas, e regenerar ou dividir uma etapa; regenerar e dividir contam contra um limite diário próprio por visitante, separado do planejamento. As exportações (Markdown, Claude Code, Codex e Orca, experimental) são geradas no navegador a partir do plano; o Promptea não roda nenhum agente.",
                "自v2.0起，每个分支的最后一步都带有验证点：最多四条具体的验收标准和一段验证提示词，让结果在后续步骤使用之前先被检查。你可以在同一行内调整步骤顺序、修改依赖、添加或删除步骤，也可以重新生成或拆分某一步；重新生成和拆分使用单独的每位访客每日限额，与规划分开计算。导出（Markdown、Claude Code、Codex，以及实验性的Orca）由浏览器根据方案生成；Promptea不运行任何代理。",
              ),
              t("Claude use has a hard monthly spending cap, a daily cap and a per-visitor daily limit. Crawlers and automated clients never trigger it. When AI is not available, Promptea’s own engine builds a basic plan from templates for the detected kind of task, so the tool always answers.", "El uso de Claude tiene un tope de gasto mensual estricto, un tope diario y un límite diario por visitante. Los crawlers y los clientes automatizados nunca lo activan. Cuando la IA no está disponible, el motor propio de Promptea arma un plan básico con plantillas para el tipo de tarea detectado, así que la herramienta siempre responde.", "O uso do Claude tem um teto de gasto mensal rígido, um teto diário e um limite diário por visitante. Crawlers e clientes automatizados nunca o acionam. Quando a IA não está disponível, o motor do próprio Promptea monta um plano básico com templates para o tipo de tarefa detectado, então a ferramenta sempre responde.", "Claude的使用设有严格的每月支出上限、每日上限和每位访客的每日次数限制。爬虫和自动化客户端永远不会触发它。AI不可用时，Promptea自己的引擎会按检测到的任务类型用模板生成基础方案，因此工具总能给出结果。"),
              t("Promptea does not store the task or the plan: they live in your browser (and in your Library only if you click Save). Only counters are kept (spend, requests, tokens, and a daily count per anonymous connection hash).", "Promptea no guarda la tarea ni el plan: quedan en tu navegador (y en tu Biblioteca solo si tocás Guardar). Solo se guardan contadores (gasto, pedidos, tokens y un conteo diario por hash anónimo de conexión).", "O Promptea não guarda a tarefa nem o plano: eles ficam no seu navegador (e na sua Biblioteca só se você clicar em Salvar). Só são guardados contadores (gasto, pedidos, tokens e uma contagem diária por hash anônimo de conexão).", "Promptea不会存储任务或方案：它们只保存在你的浏览器中（只有点击保存才会进入你的提示词库）。只记录计数（支出、请求数、token数，以及按匿名连接哈希统计的每日次数）。"),
            ],
          },
          { type: "links", items: [{ href: `/${lang}/flow`, label: t("Prompt flow", "Flujo de prompts", "Fluxo de prompts", "提示词流程") }] },
        ],
      },
      {
        // v2.0.0
        id: "agent-ready",
        heading: t("How the Agent-Ready score is calculated", "Cómo se calcula el puntaje de Agent-Ready", "Como a pontuação do Agent-Ready é calculada", "Agent-Ready评分如何计算"),
        blocks: [
          {
            type: "p",
            text: t(
              `Agent-Ready audits one public page for AI agents. It fetches a fixed set of URLs (the page, its robots.txt, sitemap, llms.txt, a markdown version and the well-known API and MCP locations) without running JavaScript, as most agents read the web, and runs ${arChecks} deterministic checks in ${arCategories} categories. No LLM decides the score: the same responses always give the same result.`,
              `Agent-Ready audita una página pública para agentes de IA. Descarga un conjunto fijo de URLs (la página, su robots.txt, el sitemap, el llms.txt, una versión en markdown y las ubicaciones conocidas de APIs y MCP) sin ejecutar JavaScript, como leen la web la mayoría de los agentes, y corre ${arChecks} checks determinísticos en ${arCategories} categorías. Ningún LLM decide el puntaje: las mismas respuestas dan siempre el mismo resultado.`,
              `O Agent-Ready audita uma página pública para agentes de IA. Ele baixa um conjunto fixo de URLs (a página, o robots.txt, o sitemap, o llms.txt, uma versão em markdown e os endereços conhecidos de APIs e MCP) sem executar JavaScript, como a maioria dos agentes lê a web, e roda ${arChecks} verificações determinísticas em ${arCategories} categorias. Nenhum LLM decide a pontuação: as mesmas respostas sempre dão o mesmo resultado.`,
              `Agent-Ready面向AI智能体审计一个公开页面。它在不执行JavaScript的情况下（大多数智能体就是这样读取网页的）抓取一组固定的URL（页面本身、robots.txt、站点地图、llms.txt、Markdown版本以及API和MCP的约定地址），并在${arCategories}个类别中运行${arChecks}项确定性检查。评分不由任何LLM决定：相同的响应总是得到相同的结果。`,
            ),
          },
          {
            type: "ul",
            items: [
              t(
                `The 100 points split into two halves: ${arCore} for core signals (published standards most well-built sites have had for years: text without JavaScript, semantics, meta tags, page weight, JSON-LD, Open Graph, robots.txt, a sitemap) and ${arEmerging} for emerging signals (conventions written for agents since 2023: markdown negotiation and .md twins, llms.txt, API catalogs, OpenAPI, MCP, WebMCP, Agent Skills, rules per AI bot). A strong site that has not adopted the new conventions scores high on the first half and low on the second.`,
                `Los 100 puntos se dividen en dos mitades: ${arCore} para señales básicas (estándares publicados que la mayoría de los sitios bien hechos tienen hace años: texto sin JavaScript, semántica, metaetiquetas, peso de la página, JSON-LD, Open Graph, robots.txt, un sitemap) y ${arEmerging} para señales nuevas (convenciones escritas para agentes desde 2023: negociación de markdown y versiones .md, llms.txt, catálogos de APIs, OpenAPI, MCP, WebMCP, Agent Skills, reglas por bot de IA). Un sitio sólido que todavía no adoptó las convenciones nuevas puntúa alto en la primera mitad y bajo en la segunda.`,
                `Os 100 pontos se dividem em duas metades: ${arCore} para sinais básicos (padrões publicados que a maioria dos sites bem feitos tem há anos: texto sem JavaScript, semântica, metatags, peso da página, JSON-LD, Open Graph, robots.txt, um sitemap) e ${arEmerging} para sinais novos (convenções escritas para agentes desde 2023: negociação de markdown e versões .md, llms.txt, catálogos de APIs, OpenAPI, MCP, WebMCP, Agent Skills, regras por bot de IA). Um site sólido que ainda não adotou as convenções novas pontua alto na primeira metade e baixo na segunda.`,
                `100分分为两半：${arCore}分给基础信号（大多数构建良好的网站多年来就具备的公开标准：无需JavaScript的文本、语义结构、元标签、页面体积、JSON-LD、Open Graph、robots.txt、站点地图），${arEmerging}分给新兴信号（2023年以来为智能体制定的约定：Markdown协商和.md版本、llms.txt、API目录、OpenAPI、MCP、WebMCP、Agent Skills、针对各AI爬虫的规则）。一个扎实但尚未采用新约定的网站，前一半得分高、后一半得分低。`,
              ),
              t(
                "Each check passes, warns or fails, and its points follow. The weights lean toward what agents demonstrably use today, and each failed or partial check comes with a concrete fix.",
                "Cada check pasa, advierte o falla, y sus puntos lo acompañan. Los pesos se inclinan hacia lo que los agentes usan de forma comprobada hoy, y cada check que falla o queda a medias trae un arreglo concreto.",
                "Cada verificação passa, alerta ou falha, e os pontos acompanham. Os pesos favorecem o que os agentes comprovadamente usam hoje, e cada verificação que falha ou fica pela metade traz uma correção concreta.",
                "每项检查的结果为通过、警告或未通过，分数随之计算。权重偏向智能体目前确实会用到的内容；每个未通过或部分通过的检查都附有具体的修复方法。",
              ),
              t(
                `A saved audit becomes a session your coding agent can read through Promptea's MCP server to work through the fixes. It is addressed by an unguessable id, holds no personal data and expires after ${SESSION_TTL_DAYS} days.`,
                `Una auditoría guardada se vuelve una sesión que tu agente de código puede leer por el servidor MCP de Promptea para ir aplicando los arreglos. Se identifica con un id imposible de adivinar, no guarda datos personales y vence a los ${SESSION_TTL_DAYS} días.`,
                `Uma auditoria salva vira uma sessão que o seu agente de código pode ler pelo servidor MCP do Promptea para aplicar as correções. Ela é identificada por um id impossível de adivinhar, não guarda dados pessoais e expira em ${SESSION_TTL_DAYS} dias.`,
                `保存的审计会成为一个会话，你的编程智能体可以通过Promptea的MCP服务器读取它，逐项完成修复。会话用一个无法猜测的id标识，不含个人数据，${SESSION_TTL_DAYS}天后过期。`,
              ),
              t(
                "The printable report adds an executive summary. Claude may write it from the audit's numbers only (see “Where an LLM is used”); otherwise the summary is written by rules.",
                "El informe para imprimir suma un resumen ejecutivo. Lo puede escribir Claude solo a partir de los números de la auditoría (ver “Dónde se usa un LLM”); si no, el resumen lo escriben reglas.",
                "O relatório para impressão traz um resumo executivo. O Claude pode escrevê-lo apenas a partir dos números da auditoria (veja “Onde um LLM é usado”); caso contrário, o resumo é escrito por regras.",
                "可打印的报告附有执行摘要。Claude可以只根据审计的数值来撰写（见“哪些环节使用LLM”）；否则由规则生成摘要。",
              ),
            ],
          },
          { type: "links", items: [{ href: `/${lang}/agent-ready`, label: t("Check your site", "Revisar tu sitio", "Verificar seu site", "检查你的网站") }] },
        ],
      },
      {
        id: "registry",
        heading: t("The model registry", "El registro de modelos", "O registro de modelos", "模型注册表"),
        blocks: [
          {
            type: "p",
            text: t(
              `Promptea’s registry lists ${models.length} current models across ${TARGETS.length} AI families. Model IDs, context windows and capabilities are taken only from each provider’s official documentation; every entry stores the source URL and the date it was verified (latest: ${formatDay(modelsVerifiedAt(), lang)}). Superseded models stay in the registry as legacy, with a pointer to their replacement, so old links keep working but they are no longer offered or recommended.`,
              `El registro de Promptea lista ${models.length} modelos vigentes en ${TARGETS.length} familias de IA. Los IDs de modelo, ventanas de contexto y capacidades se toman solo de la documentación oficial de cada proveedor; cada entrada guarda la URL de la fuente y la fecha de verificación (última: ${formatDay(modelsVerifiedAt(), lang)}). Los modelos reemplazados quedan en el registro como legados, con un puntero a su reemplazo, para que los enlaces viejos sigan funcionando, pero ya no se ofrecen ni se recomiendan.`,
              `O registro do Promptea lista ${models.length} modelos atuais em ${TARGETS.length} famílias de IA. IDs de modelo, janelas de contexto e capacidades são retirados apenas da documentação oficial de cada provedor; cada item guarda a URL da fonte e a data da verificação (a mais recente: ${formatDay(modelsVerifiedAt(), lang)}). Os modelos substituídos ficam no registro como legado, com a indicação do substituto, de modo que os links antigos continuam funcionando, mas eles não são mais oferecidos nem recomendados.`,
              `Promptea的模型注册表收录了${TARGETS.length}个AI系列的${models.length}个当前模型。模型ID、上下文窗口和能力只取自各提供商的官方文档；每个条目都保存了来源URL和核实日期（最近一次：${formatDay(modelsVerifiedAt(), lang)}）。被取代的模型以旧版身份留在注册表中，并指向替代它的模型，这样旧链接仍然有效，但这些模型不再提供，也不再被推荐。`,
            ),
          },
          { type: "links", items: [{ href: `/${lang}/models`, label: t("Models and their capabilities", "Modelos y sus capacidades", "Modelos e suas capacidades", "模型及其能力") }] },
        ],
      },
      {
        id: "ai-daily",
        heading: t("AI Daily: editorial and sourcing policy", "IA al Día: política editorial y de fuentes", "AI Daily: política editorial e de fontes", "AI Daily：编辑和来源方针"),
        blocks: [
          {
            type: "ul",
            items: [
              t("One main story each morning, plus a weekly recap and a look at the week ahead. Weekly editions say which dates they cover.", "Una nota principal cada mañana, más un repaso semanal y un vistazo a la semana que viene. Las ediciones semanales indican qué fechas cubren.", "Uma notícia principal a cada manhã, além de um resumo semanal e de um olhar para a semana seguinte. As edições semanais dizem quais datas cobrem.", "每天早上一篇主要报道，外加每周回顾和下周展望。每周版会注明涵盖的日期。"),
              t("Freshness: a daily story must be about an event of the same editorial day (Buenos Aires time). The morning edition also covers the evening before, from 20:00 (on Mondays, all of Sunday), and shows the date of the event. A story about an earlier event can only be published with a disclosed reason, shown on the article.", "Frescura: una nota diaria debe tratar un hecho del mismo día editorial (hora de Buenos Aires). La edición de la mañana también cubre la noche anterior, desde las 20:00 (los lunes, todo el domingo), y muestra la fecha del hecho. Una nota sobre un hecho anterior solo puede publicarse con un motivo declarado, visible en el artículo.", "Atualidade: uma notícia diária precisa tratar de um fato do mesmo dia editorial (horário de Buenos Aires). A edição da manhã também cobre a noite anterior, a partir das 20:00 (às segundas-feiras, todo o domingo), e mostra a data do fato. Uma notícia sobre um fato anterior só pode ser publicada com um motivo declarado, mostrado no artigo.", "时效性：每日报道必须关于同一编辑日（布宜诺斯艾利斯时间）发生的事件。早间版还涵盖前一天20:00之后的事件（周一则涵盖整个周日），并显示事件日期。关于更早事件的报道只能在说明理由的情况下发布，理由会显示在文章中。"),
              t("Sources: every article lists its sources with publisher, type and the date each was accessed. A published article needs at least one primary source (an official announcement, documentation, a model card, a paper). It also needs a second independent source, or an explicit justification shown to readers as a “single-source story” notice.", "Fuentes: cada artículo lista sus fuentes con editor, tipo y fecha de acceso. Un artículo publicado necesita al menos una fuente primaria (un anuncio oficial, documentación, una model card, un paper). Además necesita una segunda fuente independiente o una justificación explícita, que se muestra al lector como aviso de “nota de una sola fuente”.", "Fontes: cada artigo lista suas fontes com veículo, tipo e a data em que cada uma foi consultada. Um artigo publicado precisa de pelo menos uma fonte primária (um anúncio oficial, documentação, um model card, um paper). Também precisa de uma segunda fonte independente ou de uma justificativa explícita, mostrada ao leitor como um aviso de “notícia de fonte única”.", "来源：每篇文章都列出来源，注明发布方、类型和每个来源的访问日期。发布的文章至少需要一个一手来源（官方公告、文档、模型卡或论文）。它还需要第二个独立来源，或者一个明确的理由，并以“单一来源报道”提示的形式展示给读者。"),
              t("Method disclosure: stories are researched with AI assistance and verified against primary sources before publishing. They are signed “Promptea Editorial”.", "Transparencia de método: las notas se investigan con asistencia de IA y se verifican contra fuentes primarias antes de publicarse. Se firman “Promptea Editorial”.", "Transparência do método: as notícias são pesquisadas com apoio de IA e verificadas em fontes primárias antes da publicação. São assinadas como “Promptea Editorial”.", "方法披露：报道在AI协助下完成调研，并在发布前对照一手来源核实。署名为“Promptea Editorial”。"),
              t("Safety of the format: article bodies are plain typed blocks (paragraphs, headings, lists, quotes) and source links must be https. There is no raw HTML.", "Seguridad del formato: los cuerpos de los artículos son bloques tipados simples (párrafos, títulos, listas, citas) y los enlaces a fuentes deben ser https. No hay HTML crudo.", "Segurança do formato: o corpo dos artigos é feito de blocos tipados simples (parágrafos, títulos, listas, citações) e os links das fontes precisam ser https. Não há HTML bruto.", "格式安全：文章正文由简单的类型化区块（段落、标题、列表、引文）组成，来源链接必须是https。不使用原始HTML。"),
              t("Corrections keep the article’s URL and add a visible correction notice.", "Las correcciones conservan la URL del artículo y agregan un aviso de corrección visible.", "As correções mantêm a URL do artigo e acrescentam um aviso de correção visível.", "更正会保留文章的URL，并添加醒目的更正说明。"),
              t("Images: Promptea generates its own cover illustration; it does not hotlink third-party imagery.", "Imágenes: Promptea genera su propia ilustración de portada; no enlaza imágenes de terceros.", "Imagens: o Promptea gera sua própria ilustração de capa; não usa imagens de terceiros por hotlink.", "图片：Promptea自行生成封面插图，不盗链第三方图片。"),
            ],
          },
          { type: "links", items: [{ href: `/${lang}/blog`, label: "AI Daily" }] },
        ],
      },
      {
        id: "benchmarks",
        heading: t("Benchmarks: where the numbers come from", "Benchmarks: de dónde salen los números", "Benchmarks: de onde vêm os números", "基准测试：数据从哪里来"),
        blocks: [
          {
            type: "ul",
            items: [
              t("Source: OpenRouter’s benchmarks API, which republishes results from Artificial Analysis, Design Arena and OpenRouter’s own evaluations. Promptea reads it on the server and shows the source and the “as of” date next to every ranking.", "Fuente: la API de benchmarks de OpenRouter, que republica resultados de Artificial Analysis, Design Arena y evaluaciones propias de OpenRouter. Promptea la lee en el servidor y muestra la fuente y la fecha de actualización junto a cada ranking.", "Fonte: a API de benchmarks da OpenRouter, que republica resultados da Artificial Analysis, da Design Arena e das avaliações da própria OpenRouter. O Promptea a consulta no servidor e mostra a fonte e a data de referência ao lado de cada ranking.", "来源：OpenRouter的基准测试API，它转载Artificial Analysis、Design Arena以及OpenRouter自身评测的结果。Promptea在服务器端读取这些数据，并在每个排名旁边显示来源和数据截至日期。"),
              t("One benchmark, one ranking. Scores from different benchmarks use different metrics (indices, accuracy, F1, Elo) and are never added, averaged or compared with each other.", "Un benchmark, un ranking. Los puntajes de distintos benchmarks usan métricas diferentes (índices, precisión, F1, Elo) y nunca se suman, promedian ni comparan entre sí.", "Um benchmark, um ranking. As pontuações de benchmarks diferentes usam métricas diferentes (índices, acurácia, F1, Elo) e nunca são somadas, tiradas em média nem comparadas entre si.", "一个基准测试，一个排名。不同基准测试的分数使用不同的指标（指数、准确率、F1、Elo），从不相加、平均或相互比较。"),
              t("A missing score means “not measured”: the model is left out of that ranking, never counted as zero. A missing price is shown as “—”, never as free.", "Un puntaje ausente significa “sin medición”: el modelo queda fuera de ese ranking, nunca se cuenta como cero. Un precio ausente se muestra como “—”, nunca como gratis.", "Uma pontuação ausente significa “não medido”: o modelo fica de fora daquele ranking, nunca é contado como zero. Um preço ausente aparece como “—”, nunca como gratuito.", "缺少分数表示“未测量”：该模型不会出现在这个排名中，绝不按零分计算。缺少价格时显示为“—”，绝不显示为免费。"),
              t("Ranks are by score, best first; ties share a rank. Prices are list prices per million tokens as reported by the source.", "Los puestos se ordenan por puntaje, de mejor a peor; los empates comparten puesto. Los precios son de lista por millón de tokens, según informa la fuente.", "As posições seguem a pontuação, da melhor para a pior; empates dividem a posição. Os preços são de tabela, por milhão de tokens, conforme informados pela fonte.", "按分数排名，最高者在前；分数相同则名次并列。价格是来源报告的每百万token标价。"),
              t(`A “frontier model” is one placed in the top ${FRONTIER_TOP_N} of at least one general-capability benchmark in the current snapshot. The list changes when the data changes.`, `Un “modelo de frontera” es uno ubicado entre los ${FRONTIER_TOP_N} primeros de al menos un benchmark de capacidad general del snapshot vigente. La lista cambia cuando cambian los datos.`, `Um “modelo de fronteira” é aquele que fica entre os ${FRONTIER_TOP_N} primeiros de pelo menos um benchmark de capacidade geral no snapshot atual. A lista muda quando os dados mudam.`, `“前沿模型”是指在当前快照中，至少在一项通用能力基准测试里排进前${FRONTIER_TOP_N}名的模型。数据变化时，这份名单也会随之变化。`),
              t("Rows that fail validation are dropped and counted. If the source is unreachable, the last valid snapshot is shown with its age, or an empty state; nothing is invented.", "Las filas que no pasan la validación se descartan y se cuentan. Si la fuente no responde, se muestra el último snapshot válido con su antigüedad, o un estado vacío; nada se inventa.", "As linhas que falham na validação são descartadas e contadas. Se a fonte estiver inacessível, o último snapshot válido é mostrado com sua idade, ou então um estado vazio; nada é inventado.", "未通过验证的数据行会被剔除并计数。如果来源无法访问，就显示最近一次有效的快照并注明其时效，或显示空状态；不会编造任何数据。"),
              t("Limits: benchmarks measure specific tests, often composite indices that change between versions. They do not predict how a model will do on your task.", "Límites: los benchmarks miden pruebas específicas, a menudo índices compuestos que cambian entre versiones. No predicen cómo le irá a un modelo en tu tarea.", "Limites: os benchmarks medem testes específicos, muitas vezes índices compostos que mudam de uma versão para outra. Eles não preveem como um modelo vai se sair na sua tarefa.", "局限：基准测试衡量的是特定测试，往往是会随版本变化的综合指数。它们无法预测某个模型在你的任务上表现如何。"),
            ],
          },
          { type: "links", items: [{ href: `/${lang}/benchmarks`, label: t("Benchmarks", "Benchmarks", "Benchmarks", "基准测试") }] },
        ],
      },
      {
        id: "limits",
        heading: t("What Promptea does not do", "Qué no hace Promptea", "O que o Promptea não faz", "Promptea不做什么"),
        blocks: [
          {
            type: "ul",
            items: [
              t("It does not run your prompt on the target model, so it cannot tell how good that model’s answer will be. The optional test of both prompts runs on Claude Haiku 5.5: it compares two prompts on one model, once.", "No ejecuta tu prompt en el modelo destino, así que no puede saber qué tan buena será su respuesta. La prueba opcional de los dos prompts corre en Claude Haiku 5.5: compara dos prompts en un solo modelo, una sola vez.", "Ele não executa o seu prompt no modelo de destino, então não consegue dizer o quanto a resposta desse modelo será boa. O teste opcional dos dois prompts roda no Claude Haiku 5.5: compara dois prompts em um único modelo, uma única vez.", "它不会在目标模型上运行你的提示词，因此无法判断该模型的回答会有多好。可选的“测试两个提示词”在Claude Haiku 5.5上运行：它只是在一个模型上把两个提示词各比较一次。"),
              t("The score is a measure of specification quality, not a proven predictor of output quality. Its rules are heuristics, calibrated against a labeled set of example prompts for each purpose, in every language of the site.", "El puntaje mide la calidad de la especificación, no es un predictor probado de la calidad del resultado. Sus reglas son heurísticas, calibradas contra un conjunto de prompts de ejemplo etiquetados para cada propósito, en cada idioma del sitio.", "A pontuação mede a qualidade da especificação; não é um preditor comprovado da qualidade da resposta. Suas regras são heurísticas, calibradas com um conjunto rotulado de prompts de exemplo para cada propósito, em cada idioma.", "评分衡量的是提示词描述的质量，而不是经过验证的输出质量预测指标。它的规则是启发式的，依据每种用途下一组带标注的示例提示词校准，覆盖本站的每一种语言。"),
              t("The quality of the optional LLM rewrite is not part of the score and depends on the provider.", "La calidad de la reescritura opcional con LLM no forma parte del puntaje y depende del proveedor.", "A qualidade da reescrita opcional com LLM não faz parte da pontuação e depende do provedor.", "可选的LLM改写质量不计入评分，并取决于提供商。"),
              t("It does not give financial, legal or medical advice; guides on those topics are about how to write prompts, not about the subject.", "No da asesoramiento financiero, legal ni médico; las guías sobre esos temas tratan de cómo escribir prompts, no del tema en sí.", "Ele não dá aconselhamento financeiro, jurídico nem médico; os guias sobre esses temas tratam de como escrever prompts, não do assunto em si.", "它不提供财务、法律或医疗建议；关于这些主题的指南讲的是如何编写提示词，而不是主题本身。"),
            ],
          },
        ],
      },
      {
        id: "privacy",
        heading: t("Privacy in short", "Privacidad en breve", "Privacidade em resumo", "隐私要点"),
        blocks: [
          {
            type: "ul",
            items: [
              t("Telemetry stores a pseudonymous session ID and analysis metadata (score, confidence, target, language, task type, finding IDs), not the prompt text.", "La telemetría guarda un ID de sesión seudónimo y metadatos del análisis (puntaje, confianza, destino, idioma, tipo de tarea, IDs de hallazgos), no el texto del prompt.", "A telemetria guarda um ID de sessão pseudônimo e metadados da análise (pontuação, confiança, destino, idioma, tipo de tarefa, IDs dos achados), não o texto do prompt.", "遥测保存一个假名化的会话ID和分析元数据（评分、置信度、目标、语言、任务类型、问题ID），不保存提示词文本。"),
              t("With AI on, your prompt, and any answers you give to its questions, are sent to Groq or Anthropic to write the rewrite; the test of both prompts sends both to Anthropic. Promptea stores none of that text.", "Con la IA activa, tu prompt y las respuestas que des a sus preguntas se envían a Groq o a Anthropic para escribir la reescritura; la prueba de los dos prompts envía ambos a Anthropic. Promptea no guarda nada de ese texto.", "Com a IA ativa, o seu prompt e as respostas que você der às perguntas são enviados à Groq ou à Anthropic para escrever a reescrita; o teste dos dois prompts envia ambos à Anthropic. O Promptea não guarda nada desse texto.", "开启AI时，你的提示词以及你对问题的回答会发送给Groq或Anthropic用于改写；“测试两个提示词”会把两个提示词都发送给Anthropic。Promptea不会保存其中任何文本。"),
              t("Your prompt library is stored in your browser, on your device.", "Tu biblioteca de prompts se guarda en tu navegador, en tu dispositivo.", "Sua biblioteca de prompts fica guardada no seu navegador, no seu dispositivo.", "你的提示词库保存在你的浏览器里，也就是你自己的设备上。"),
              t("Share cards encode only numbers and enum values in the URL; the prompt text is never part of them.", "Las tarjetas para compartir codifican solo números y valores de una lista cerrada en la URL; el texto del prompt nunca forma parte de ellas.", "Os cartões para compartilhar codificam na URL apenas números e valores de enumeração; o texto do prompt nunca faz parte deles.", "分享卡片在URL中只编码数字和枚举值；提示词文本从不包含在内。"),
              t("The full policy is on the privacy page.", "La política completa está en la página de privacidad.", "A política completa está na página de privacidade.", "完整政策请见隐私页面。"),
            ],
          },
          { type: "links", items: [{ href: `/${lang}/privacy`, label: t("Privacy policy", "Política de privacidad", "Política de privacidade", "隐私政策") }] },
        ],
      },
      {
        id: "versioning",
        heading: t("Versioning and changes", "Versionado y cambios", "Versionamento e mudanças", "版本管理和变更"),
        blocks: [
          {
            type: "p",
            text: t(
              `The analysis engine is versioned (currently ${ENGINE.version}). A change to a finding ID or a contract rule is a major version; new heuristics are minor; internal fixes are patches. Every release, including changes to scoring, is listed in the public changelog.`,
              `El motor de análisis está versionado (hoy ${ENGINE.version}). Un cambio en el ID de un hallazgo o en una regla del contrato es una versión mayor; las heurísticas nuevas son menores; los arreglos internos son parches. Cada versión, incluidos los cambios en el puntaje, figura en el changelog público.`,
              `O motor de análise é versionado (atualmente ${ENGINE.version}). Uma mudança em um ID de achado ou em uma regra do contrato é uma versão major; novas heurísticas são minor; correções internas são patches. Cada versão, incluindo as mudanças na pontuação, é listada no histórico de versões público.`,
              `分析引擎有版本号（当前为${ENGINE.version}）。修改问题ID或契约规则属于主版本更新；新增启发式规则属于次版本更新；内部修复属于补丁版本。每次发布，包括评分方面的变更，都会列在公开的更新日志中。`,
            ),
          },
          { type: "links", items: [{ href: `/${lang}/changelog`, label: t("Changelog", "Changelog", "Changelog", "更新日志") }] },
        ],
      },
    ],
    faq: [
      {
        q: t("Is the Promptea score the same every time?", "¿El puntaje de Promptea es siempre el mismo?", "A pontuação do Promptea é sempre a mesma?", "Promptea的评分每次都一样吗？"),
        a: t(
          "Yes. The score comes from deterministic rules applied to the text of the prompt, the chosen purpose and the target, so the same input always produces the same score and breakdown.",
          "Sí. El puntaje sale de reglas determinísticas aplicadas al texto del prompt, el propósito elegido y el destino, así que la misma entrada produce siempre el mismo puntaje y desglose.",
          "Sim. A pontuação vem de regras determinísticas aplicadas ao texto do prompt, ao propósito escolhido e ao destino, então a mesma entrada sempre produz a mesma pontuação e o mesmo detalhamento.",
          "是的。评分来自应用于提示词文本、所选用途和目标的确定性规则，因此相同的输入总是得到相同的评分和细分结果。",
        ),
      },
      {
        q: t("Does Promptea use AI to score prompts?", "¿Promptea usa IA para puntuar prompts?", "O Promptea usa IA para pontuar prompts?", "Promptea会用AI给提示词评分吗？"),
        a: t(
          "No. An optional LLM step may rewrite the optimized prompt, and an optional judge can offer a bounded second opinion, but neither changes the engine’s score.",
          "No. Un paso opcional con LLM puede reescribir el prompt optimizado y un juez opcional puede dar una segunda opinión acotada, pero ninguno cambia el puntaje del motor.",
          "Não. Uma etapa opcional com LLM pode reescrever o prompt otimizado, e um avaliador opcional pode oferecer uma segunda opinião limitada, mas nenhum dos dois altera a pontuação do motor.",
          "不会。一个可选的LLM步骤可能会改写优化后的提示词，一个可选的评审也可以给出有限度的第二意见，但两者都不会改变引擎的评分。",
        ),
      },
      {
        q: t("How are the benchmark rankings built?", "¿Cómo se arman los rankings de benchmarks?", "Como os rankings de benchmarks são montados?", "基准测试排名是如何生成的？"),
        a: t(
          "Each benchmark is its own ranking with its own metric, read from OpenRouter’s benchmarks API with the source and “as of” date shown. Promptea never merges different benchmarks into a single score.",
          "Cada benchmark es su propio ranking con su propia métrica, leído de la API de benchmarks de OpenRouter, con la fuente y la fecha de actualización a la vista. Promptea nunca fusiona benchmarks distintos en un único puntaje.",
          "Cada benchmark é um ranking próprio, com sua própria métrica, lido da API de benchmarks da OpenRouter, com a fonte e a data de referência à mostra. O Promptea nunca funde benchmarks diferentes em uma única pontuação.",
          "每项基准测试都是独立的排名，使用自己的指标，数据读取自OpenRouter的基准测试API，并显示来源和数据截至日期。Promptea从不把不同的基准测试合并成一个分数。",
        ),
      },
      {
        q: t("What sources does AI Daily require?", "¿Qué fuentes exige IA al Día?", "Que fontes o AI Daily exige?", "AI Daily要求哪些来源？"),
        a: t(
          "At least one primary source (official announcement, documentation, model card or paper) and either a second independent source or a stated justification that readers see as a single-source notice.",
          "Al menos una fuente primaria (anuncio oficial, documentación, model card o paper) y, o una segunda fuente independiente, o una justificación declarada que los lectores ven como aviso de nota de una sola fuente.",
          "Pelo menos uma fonte primária (anúncio oficial, documentação, model card ou paper) e uma segunda fonte independente ou uma justificativa declarada, que o leitor vê como um aviso de fonte única.",
          "至少一个一手来源（官方公告、文档、模型卡或论文），外加第二个独立来源，或者一个公开说明的理由，读者会看到“单一来源报道”的提示。",
        ),
      },
    ],
    updated: CONTENT_UPDATED.methodology,
  };
}

/** Kept in one place so the registry, the md router and the pages agree on ids. */
export const SITE_PAGE_IDS = ["about", "methodology", "how-it-works"] as const;
export type SitePageId = (typeof SITE_PAGE_IDS)[number];

export function sitePageDoc(id: SitePageId, lang: Locale): PageDoc {
  if (id === "about") return aboutDoc(lang);
  if (id === "how-it-works") return howItWorksDoc(lang);
  return methodologyDoc(lang);
}
