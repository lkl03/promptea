// lib/seo/content/v212Guides.ts
//
// v2.1.2 — three guides: cutting the cost of an AI API, résumés and cover
// letters, and social media posts. Written in the four languages and spread
// into `guides`. No price or saving percentage is quoted: the numbers live in
// lib/modelPrices.ts and are shown on /models/pricing.

import type { Guide } from "./guides";

const U = "2026-12-22";

export const V212_GUIDES: Guide[] = [
  {
    slug: "reduce-ai-api-costs",
    updated: U,
    title: {
      en: "How to reduce AI API costs without losing quality",
      es: "Cómo bajar el gasto en APIs de IA sin perder calidad",
      pt: "Como reduzir o custo das APIs de IA sem perder qualidade",
      zh: "如何在不损失质量的前提下降低AI API费用",
    },
    description: {
      en: "Where the money goes in an AI API bill and what to change first: shorter outputs, prompt caching, the right model for each step, less reasoning effort and a test that proves the quality held.",
      es: "En qué se va la plata en una cuenta de API de IA y qué cambiar primero: salidas más cortas, prompt caching, el modelo justo para cada paso, menos esfuerzo de razonamiento y una prueba de que la calidad se mantuvo.",
      pt: "Para onde vai o dinheiro em uma conta de API de IA e o que mudar primeiro: saídas mais curtas, prompt caching, o modelo certo para cada etapa, menos esforço de raciocínio e um teste que prove que a qualidade se manteve.",
      zh: "AI API账单的钱花在哪里、应该先改什么：缩短输出、提示词缓存、为每个步骤选对模型、降低推理强度，并用测试证明质量没有下降。",
    },
    sections: [
      {
        heading: { en: "Find out what you are paying for", es: "Averiguá qué estás pagando", pt: "Descubra o que você está pagando", zh: "先弄清楚钱花在哪里" },
        bullets: {
          en: [
            "Log four numbers for every request: input tokens, cached input tokens, output tokens and the model. The API returns them in the usage field of each response.",
            "Group the cost by task, not by day. Usually one or two tasks make up most of the bill, and those are the only ones worth optimizing.",
            "Reasoning models bill their thinking as output. If the output tokens are far higher than the text you see, the effort level is the first thing to look at.",
          ],
          es: [
            "Registrá cuatro números por pedido: tokens de entrada, tokens de entrada en caché, tokens de salida y modelo. La API los devuelve en el campo de uso de cada respuesta.",
            "Agrupá el costo por tarea, no por día. Casi siempre una o dos tareas concentran la mayor parte de la cuenta, y son las únicas que vale la pena optimizar.",
            "Los modelos de razonamiento cobran lo que piensan como salida. Si los tokens de salida son muchos más que el texto que ves, lo primero que hay que mirar es el nivel de esfuerzo.",
          ],
          pt: [
            "Registre quatro números por pedido: tokens de entrada, tokens de entrada em cache, tokens de saída e modelo. A API os devolve no campo de uso de cada resposta.",
            "Agrupe o custo por tarefa, não por dia. Quase sempre uma ou duas tarefas concentram a maior parte da conta, e são as únicas que vale a pena otimizar.",
            "Os modelos de raciocínio cobram o que pensam como saída. Se os tokens de saída forem muito mais numerosos que o texto que você vê, o primeiro item a verificar é o nível de esforço.",
          ],
          zh: [
            "为每次请求记录四个数字：输入token、缓存输入token、输出token和所用模型。API会在每个响应的用量字段中返回它们。",
            "按任务而不是按天汇总费用。通常一两个任务就占了账单的大部分，只有它们值得优化。",
            "推理模型会把思考按输出计费。如果输出token远多于你看到的文字，首先要检查的就是effort级别。",
          ],
        },
      },
      {
        heading: { en: "Five changes, in the order that usually pays off", es: "Cinco cambios, en el orden que suele rendir", pt: "Cinco mudanças, na ordem que costuma render mais", zh: "五项改动，按通常的收益排序" },
        bullets: {
          en: [
            "1 — Shorten the output. It costs more per token than the input. Ask for the exact fields or a word limit and forbid introductions and repetition. Before: 'Analyze this review.' After: 'Return sentiment (positive, neutral or negative) and one reason in at most 12 words.'",
            "2 — Order the prompt for caching: fixed rules, examples and documents first, variable data last. The repeated part is then billed at the cached rate.",
            "3 — Send only the context the task needs. Ten relevant passages beat a whole manual, in cost and often in accuracy.",
            "4 — Use a smaller model for the easy steps, such as classifying, extracting or routing, and keep the large one for the step that really needs it.",
            "5 — Lower the reasoning effort on tasks that do not need it. For work that can wait, check whether the provider offers a cheaper batch mode.",
          ],
          es: [
            "1 — Acortá la salida. Cuesta más por token que la entrada. Pedí los campos exactos o un límite de palabras y prohibí introducciones y repeticiones. Antes: 'Analizá esta reseña.' Después: 'Devolvé el sentimiento (positivo, neutro o negativo) y un motivo en 12 palabras como máximo.'",
            "2 — Ordená el prompt para la caché: primero reglas fijas, ejemplos y documentos; al final, los datos que cambian. Así la parte repetida se cobra a la tarifa en caché.",
            "3 — Mandá solo el contexto que necesita la tarea. Diez pasajes relevantes le ganan a un manual entero, en costo y muchas veces en precisión.",
            "4 — Usá un modelo más chico para los pasos fáciles, como clasificar, extraer o derivar, y dejá el grande para el paso que de verdad lo necesita.",
            "5 — Bajá el esfuerzo de razonamiento en las tareas que no lo necesitan. Para trabajo que puede esperar, fijate si el proveedor ofrece un modo por lotes más barato.",
          ],
          pt: [
            "1 — Encurte a saída. Ela custa mais por token que a entrada. Peça os campos exatos ou um limite de palavras e proíba introduções e repetições. Antes: 'Analise esta avaliação.' Depois: 'Retorne o sentimento (positivo, neutro ou negativo) e um motivo em no máximo 12 palavras.'",
            "2 — Ordene o prompt para o cache: primeiro regras fixas, exemplos e documentos; no final, os dados que mudam. Assim a parte repetida é cobrada pela tarifa em cache.",
            "3 — Envie só o contexto de que a tarefa precisa. Dez trechos relevantes superam um manual inteiro, em custo e muitas vezes em precisão.",
            "4 — Use um modelo menor nas etapas fáceis, como classificar, extrair ou encaminhar, e deixe o grande para a etapa que realmente precisa dele.",
            "5 — Reduza o esforço de raciocínio nas tarefas que não precisam dele. Para trabalhos que podem esperar, veja se o provedor oferece um modo em lote mais barato.",
          ],
          zh: [
            "1 — 缩短输出。输出每个token都比输入贵。要求确切的字段或字数上限，并禁止开场白和重复。修改前：“分析这条评论。”修改后：“返回情感（正面、中性或负面）和一个不超过12个词的理由。”",
            "2 — 为缓存安排提示词顺序：固定规则、示例和文档在前，变化的数据在后。这样重复部分就按缓存价格计费。",
            "3 — 只发送任务需要的上下文。十段相关内容胜过整本手册，不仅更便宜，往往也更准确。",
            "4 — 简单步骤（如分类、提取、分流）使用较小的模型，把大模型留给真正需要它的步骤。",
            "5 — 对不需要深入推理的任务降低effort。对于可以等待的工作，看看提供商是否有更便宜的批处理模式。",
          ],
        },
      },
      {
        heading: { en: "Prove that quality held", es: "Comprobá que la calidad se mantuvo", pt: "Comprove que a qualidade se manteve", zh: "证明质量没有下降" },
        bullets: {
          en: [
            "Before changing anything, save 20 to 50 real inputs with the output you would accept. That is your test set.",
            "Change one thing at a time and run the whole set again. If two changes go in together, you will not know which one broke the result.",
            "Compare the cost per accepted answer, not per request. A cheap model that needs two retries and a manual fix can cost more than an expensive one.",
            "Prices and models change: repeat the comparison when a provider launches a new version.",
          ],
          es: [
            "Antes de cambiar nada, guardá entre 20 y 50 entradas reales con la salida que aceptarías. Ese es tu set de prueba.",
            "Cambiá una cosa por vez y corré todo el set de nuevo. Si entran dos cambios juntos, no vas a saber cuál rompió el resultado.",
            "Compará el costo por respuesta aceptada, no por pedido. Un modelo barato que necesita dos reintentos y una corrección a mano puede salir más caro que uno caro.",
            "Los precios y los modelos cambian: repetí la comparación cuando un proveedor lance una versión nueva.",
          ],
          pt: [
            "Antes de mudar qualquer coisa, guarde de 20 a 50 entradas reais com a saída que você aceitaria. Esse é o seu conjunto de teste.",
            "Mude uma coisa por vez e rode o conjunto inteiro de novo. Se duas mudanças entrarem juntas, você não saberá qual delas estragou o resultado.",
            "Compare o custo por resposta aceita, não por pedido. Um modelo barato que exige duas novas tentativas e uma correção manual pode sair mais caro que um modelo caro.",
            "Preços e modelos mudam: repita a comparação quando um provedor lançar uma nova versão.",
          ],
          zh: [
            "在做任何改动之前，保存20到50个真实输入以及你能接受的输出。这就是你的测试集。",
            "每次只改一处，然后重新运行整个测试集。如果同时改两处，就不知道是哪一处影响了结果。",
            "比较每个被接受答案的成本，而不是每次请求的成本。便宜的模型如果需要两次重试和人工修正，可能比昂贵的模型更贵。",
            "价格和模型都会变化：提供商发布新版本时，请重新比较。",
          ],
        },
      },
    ],
    templates: [
      {
        title: { en: "Shrink a prompt without changing its result", es: "Achicar un prompt sin cambiar su resultado", pt: "Encurtar um prompt sem mudar o resultado", zh: "在不改变结果的前提下精简提示词" },
        purpose: "text",
        target: "claude",
        prompt: {
          en: `Rewrite the prompt below so it uses fewer tokens and produces the same result.

<prompt>
[paste your prompt]
</prompt>

Rules:
- Keep every requirement, limit and output field. Do not drop an example that shows an edge case.
- Move what never changes to the top and what changes in each request to the end.
- Add a maximum length to the output if there is none.

Return:
1. The new prompt.
2. A table: what you removed or moved | why it is safe.
3. Any requirement you were unsure about, as a question.`,
          es: `Reescribí el prompt de abajo para que use menos tokens y dé el mismo resultado.

<prompt>
[pegá tu prompt]
</prompt>

Reglas:
- Conservá todos los requisitos, límites y campos de salida. No saques un ejemplo que muestre un caso límite.
- Pasá al principio lo que nunca cambia y al final lo que cambia en cada pedido.
- Si la salida no tiene un largo máximo, agregale uno.

Devolvé:
1. El prompt nuevo.
2. Una tabla: qué sacaste o moviste | por qué es seguro.
3. Los requisitos sobre los que tengas dudas, como preguntas.`,
          pt: `Reescreva o prompt abaixo para que use menos tokens e produza o mesmo resultado.

<prompt>
[cole o seu prompt]
</prompt>

Regras:
- Mantenha todos os requisitos, limites e campos de saída. Não remova um exemplo que mostre um caso de borda.
- Coloque no início o que nunca muda e no final o que muda em cada pedido.
- Se a saída não tiver um tamanho máximo, acrescente um.

Retorne:
1. O novo prompt.
2. Uma tabela: o que você removeu ou moveu | por que é seguro.
3. Os requisitos sobre os quais tiver dúvida, em forma de pergunta.`,
          zh: `改写下面的提示词，使其使用更少的token并产生相同的结果。

<prompt>
[粘贴你的提示词]
</prompt>

规则：
- 保留所有要求、限制和输出字段。不要删除展示边界情况的示例。
- 把从不变化的内容放到开头，把每次请求都会变化的内容放到结尾。
- 如果输出没有长度上限，请加上。

返回：
1. 新的提示词。
2. 一个表格：删除或移动了什么 | 为什么是安全的。
3. 你不确定的要求，以问题形式列出。`,
        },
      },
      {
        title: { en: "Choose the model for each step", es: "Elegir el modelo de cada paso", pt: "Escolher o modelo de cada etapa", zh: "为每个步骤选择模型" },
        purpose: "data",
        target: "gpt",
        prompt: {
          en: `Here is a workflow that uses an AI API:

[list each step: what goes in, what comes out, requests per month, average input and output tokens]

Prices per million tokens of the models I can use:
[paste them]

1. Say which steps are simple (classify, extract, reformat) and which need a stronger model, with the reason.
2. Calculate the monthly cost now and with your proposal. Show the arithmetic.
3. For each step you move to a smaller model, describe a test with real inputs that would prove the quality held.

Use only the prices and volumes above. If a number is missing, ask for it.`,
          es: `Este es un flujo que usa una API de IA:

[listá cada paso: qué entra, qué sale, pedidos por mes, tokens promedio de entrada y de salida]

Precios por millón de tokens de los modelos que puedo usar:
[pegalos]

1. Decí qué pasos son simples (clasificar, extraer, cambiar formato) y cuáles necesitan un modelo más fuerte, con el motivo.
2. Calculá el costo mensual actual y el de tu propuesta. Mostrá las cuentas.
3. Para cada paso que pases a un modelo más chico, describí una prueba con entradas reales que demuestre que la calidad se mantuvo.

Usá solo los precios y volúmenes de arriba. Si falta un número, pedímelo.`,
          pt: `Este é um fluxo que usa uma API de IA:

[liste cada etapa: o que entra, o que sai, pedidos por mês, média de tokens de entrada e de saída]

Preços por milhão de tokens dos modelos que posso usar:
[cole aqui]

1. Diga quais etapas são simples (classificar, extrair, mudar o formato) e quais precisam de um modelo mais forte, com o motivo.
2. Calcule o custo mensal atual e o da sua proposta. Mostre as contas.
3. Para cada etapa que passar a um modelo menor, descreva um teste com entradas reais que prove que a qualidade se manteve.

Use apenas os preços e volumes acima. Se faltar um número, peça.`,
          zh: `下面是一个使用AI API的工作流：

[列出每个步骤：输入什么、输出什么、每月请求数、平均输入和输出token数]

我可以使用的模型的每百万token价格：
[粘贴]

1. 说明哪些步骤是简单的（分类、提取、改格式），哪些需要更强的模型，并给出理由。
2. 计算目前的月度成本和你方案的月度成本，并展示计算过程。
3. 对每个改用较小模型的步骤，描述一个使用真实输入的测试，以证明质量没有下降。

只使用上面的价格和数量。如果缺少某个数字，请向我询问。`,
        },
      },
    ],
    faq: [
      {
        q: { en: "What is the fastest way to lower an AI API bill?", es: "¿Cuál es la forma más rápida de bajar la cuenta de una API de IA?", pt: "Qual é a forma mais rápida de reduzir a conta de uma API de IA?", zh: "降低AI API账单最快的方法是什么？" },
        a: {
          en: "Limit the output. Ask only for the fields you use and set a maximum length. Output is the most expensive part per token, and the change takes one line in the prompt.",
          es: "Limitar la salida. Pedí solo los campos que usás y fijá un largo máximo. La salida es lo más caro por token, y el cambio es una línea en el prompt.",
          pt: "Limitar a saída. Peça só os campos que você usa e defina um tamanho máximo. A saída é a parte mais cara por token, e a mudança é uma linha no prompt.",
          zh: "限制输出。只要求你会用到的字段，并设置最大长度。输出是每个token最贵的部分，而这项改动只需在提示词中加一行。",
        },
      },
      {
        q: { en: "Is the cheapest model always the best deal?", es: "¿El modelo más barato es siempre el que más conviene?", pt: "O modelo mais barato é sempre o melhor negócio?", zh: "最便宜的模型总是最划算吗？" },
        a: {
          en: "No. What counts is the cost of an answer you can use. If a cheap model fails often, retries and manual fixes erase the saving. Test it on your own examples before switching.",
          es: "No. Lo que cuenta es el costo de una respuesta que puedas usar. Si un modelo barato falla seguido, los reintentos y las correcciones a mano se comen el ahorro. Probalo con tus propios ejemplos antes de cambiar.",
          pt: "Não. O que conta é o custo de uma resposta que você possa usar. Se um modelo barato falha com frequência, as novas tentativas e as correções manuais anulam a economia. Teste com os seus próprios exemplos antes de trocar.",
          zh: "不是。重要的是得到一个可用答案的成本。如果便宜的模型经常出错，重试和人工修正会抵消省下的钱。切换之前，请用自己的示例测试。",
        },
      },
      {
        q: { en: "Do shorter prompts give worse answers?", es: "¿Los prompts más cortos dan peores respuestas?", pt: "Prompts mais curtos dão respostas piores?", zh: "更短的提示词会让回答变差吗？" },
        a: {
          en: "Only if you cut requirements. Removing repetition, courtesy phrases and unrelated context usually keeps the quality or improves it. Removing limits, examples or data the task needs makes it worse.",
          es: "Solo si recortás requisitos. Sacar repeticiones, frases de cortesía y contexto que no viene al caso suele mantener la calidad o mejorarla. Sacar límites, ejemplos o datos que la tarea necesita la empeora.",
          pt: "Só se você cortar requisitos. Remover repetições, frases de cortesia e contexto sem relação costuma manter a qualidade ou melhorá-la. Remover limites, exemplos ou dados de que a tarefa precisa a piora.",
          zh: "只有在删掉要求时才会。去除重复、客套话和无关的上下文通常能保持甚至提高质量；删掉任务需要的限制、示例或数据则会让结果变差。",
        },
      },
    ],
  },
  {
    slug: "ai-prompts-for-resumes",
    updated: U,
    title: {
      en: "AI prompts for resumes and cover letters (without inventing anything)",
      es: "Prompts de IA para CV y cartas de presentación (sin inventar nada)",
      pt: "Prompts de IA para currículo e carta de apresentação (sem inventar nada)",
      zh: "用AI写简历和求职信的提示词（不编造任何内容）",
    },
    description: {
      en: "How to use ChatGPT, Claude or Gemini to adapt a resume to a job ad, turn tasks into achievements, write a short cover letter and prepare the interview, using only facts you can defend.",
      es: "Cómo usar ChatGPT, Claude o Gemini para adaptar el CV a un aviso, convertir tareas en logros, escribir una carta corta y preparar la entrevista, usando solo datos que puedas defender.",
      pt: "Como usar o ChatGPT, o Claude ou o Gemini para adaptar o currículo a uma vaga, transformar tarefas em resultados, escrever uma carta curta e se preparar para a entrevista, só com fatos que você possa sustentar.",
      zh: "如何用ChatGPT、Claude或Gemini针对职位调整简历、把工作内容写成成果、撰写简短的求职信并准备面试，只使用你能够证实的事实。",
    },
    sections: [
      {
        heading: { en: "Give the model facts before you ask for wording", es: "Dale datos al modelo antes de pedirle redacción", pt: "Dê fatos ao modelo antes de pedir a redação", zh: "先提供事实，再要求措辞" },
        bullets: {
          en: [
            "Keep one master document with everything you have done: roles, dates, projects, tools and results. Every version for a job comes from there.",
            "Paste the full job ad. Without it, the model writes a generic resume that could be anyone's.",
            "Before: 'Improve my resume.' After: 'Using only my notes, rewrite these five bullets for this job ad. Mark [missing] where a number would help and I did not give one.'",
            "Never accept a figure, a tool or a job title that you did not provide. You will be asked about it in the interview.",
          ],
          es: [
            "Tené un documento maestro con todo lo que hiciste: puestos, fechas, proyectos, herramientas y resultados. Cada versión para un aviso sale de ahí.",
            "Pegá el aviso completo. Sin eso, el modelo escribe un CV genérico que podría ser de cualquiera.",
            "Antes: 'Mejorá mi CV.' Después: 'Usando solo mis notas, reescribí estos cinco puntos para este aviso. Marcá [falta] donde ayudaría un número y no te lo di.'",
            "No aceptes nunca una cifra, una herramienta o un puesto que no hayas dado vos. En la entrevista te lo van a preguntar.",
          ],
          pt: [
            "Mantenha um documento mestre com tudo o que você fez: cargos, datas, projetos, ferramentas e resultados. Cada versão para uma vaga sai dele.",
            "Cole o anúncio completo da vaga. Sem ele, o modelo escreve um currículo genérico que poderia ser de qualquer pessoa.",
            "Antes: 'Melhore meu currículo.' Depois: 'Usando apenas as minhas anotações, reescreva estes cinco tópicos para esta vaga. Marque [falta] onde um número ajudaria e eu não informei.'",
            "Nunca aceite um número, uma ferramenta ou um cargo que você não tenha informado. Vão perguntar sobre isso na entrevista.",
          ],
          zh: [
            "准备一份完整的主文档，记录你做过的一切：职位、日期、项目、工具和成果。针对每个职位的版本都从这里产生。",
            "粘贴完整的招聘信息。没有它，模型只会写出一份谁都能用的通用简历。",
            "修改前：“改进我的简历。”修改后：“只使用我的笔记，针对这份招聘信息改写这五条要点。如果某处加上数字会更好而我没有提供，请标注[缺少]。”",
            "绝不要接受你没有提供过的数字、工具或职位名称。面试时会被问到。",
          ],
        },
      },
      {
        heading: { en: "From tasks to achievements", es: "De tareas a logros", pt: "De tarefas a resultados", zh: "从工作内容到成果" },
        bullets: {
          en: [
            "A strong bullet says what you did, how and what changed: 'Rewrote the onboarding emails and cut support tickets from new users by a third.'",
            "If you have no number, use scope or frequency: team size, number of clients, how often, before and after.",
            "Use the ad's own words for skills you really have. If it says 'accounts payable', do not write only 'finance tasks'.",
            "Keep the layout simple: one column, standard section names, text instead of images. It is easier to read for people and for the software many companies use.",
          ],
          es: [
            "Un buen punto dice qué hiciste, cómo y qué cambió: 'Reescribí los mails de bienvenida y bajé un tercio las consultas de usuarios nuevos.'",
            "Si no tenés un número, usá alcance o frecuencia: tamaño del equipo, cantidad de clientes, cada cuánto, antes y después.",
            "Usá las palabras del aviso para lo que de verdad sabés hacer. Si dice 'cuentas a pagar', no pongas solo 'tareas de finanzas'.",
            "Dejá un diseño simple: una columna, nombres de sección habituales, texto en lugar de imágenes. Se lee mejor, tanto para las personas como para el software que usan muchas empresas.",
          ],
          pt: [
            "Um bom tópico diz o que você fez, como e o que mudou: 'Reescrevi os e-mails de boas-vindas e reduzi em um terço os chamados de novos usuários.'",
            "Se você não tem um número, use alcance ou frequência: tamanho da equipe, quantidade de clientes, com que frequência, antes e depois.",
            "Use as palavras do anúncio para o que você realmente sabe fazer. Se ele diz 'contas a pagar', não escreva apenas 'tarefas de finanças'.",
            "Mantenha o layout simples: uma coluna, nomes de seção comuns, texto em vez de imagens. Fica mais fácil de ler para as pessoas e para o software que muitas empresas usam.",
          ],
          zh: [
            "好的要点会说明你做了什么、怎么做的、带来了什么变化：“重写了新用户欢迎邮件，使新用户的客服咨询减少了三分之一。”",
            "如果没有数字，就用规模或频率：团队人数、客户数量、多久一次、前后对比。",
            "对于你确实具备的技能，使用招聘信息中的原词。如果写的是“应付账款”，就不要只写“财务工作”。",
            "版式要简单：单栏、常见的板块名称、用文字而不是图片。无论是人还是许多公司使用的筛选软件，都更容易读取。",
          ],
        },
      },
      {
        heading: { en: "Cover letter, interview and privacy", es: "Carta, entrevista y privacidad", pt: "Carta, entrevista e privacidade", zh: "求职信、面试与隐私" },
        bullets: {
          en: [
            "A cover letter needs three things: why this company, the one experience that best proves you can do the job, and what you propose next. Half a page is enough.",
            "Read it out loud and change whatever you would never say. Recruiters read many letters with the same openings.",
            "Then use the model as an interviewer: ask it for the hardest questions about your own resume and practise the answers.",
            "Remove your address, ID number, phone and references before pasting. The model does not need them to write.",
          ],
          es: [
            "Una carta necesita tres cosas: por qué esa empresa, la experiencia que mejor demuestra que podés hacer el trabajo y qué proponés como próximo paso. Media página alcanza.",
            "Leela en voz alta y cambiá todo lo que nunca dirías. Quienes seleccionan leen muchas cartas con los mismos comienzos.",
            "Después usá el modelo como entrevistador: pedile las preguntas más difíciles sobre tu propio CV y practicá las respuestas.",
            "Antes de pegar, sacá domicilio, documento, teléfono y referencias. El modelo no los necesita para escribir.",
          ],
          pt: [
            "Uma carta precisa de três coisas: por que essa empresa, a experiência que melhor prova que você consegue fazer o trabalho e o que você propõe como próximo passo. Meia página basta.",
            "Leia em voz alta e mude tudo o que você nunca diria. Quem recruta lê muitas cartas com as mesmas aberturas.",
            "Depois use o modelo como entrevistador: peça as perguntas mais difíceis sobre o seu próprio currículo e pratique as respostas.",
            "Antes de colar, remova endereço, documentos, telefone e referências. O modelo não precisa deles para escrever.",
          ],
          zh: [
            "求职信需要三点：为什么选择这家公司、最能证明你能胜任的一段经历，以及你建议的下一步。半页就够了。",
            "大声读一遍，把你平时绝不会说的话改掉。招聘人员读过太多开头雷同的求职信。",
            "然后让模型扮演面试官：请它针对你的简历提出最难的问题，并练习回答。",
            "粘贴之前，请删除住址、证件号码、电话和推荐人信息。模型写作并不需要这些。",
          ],
        },
      },
    ],
    templates: [
      {
        title: { en: "Adapt a resume to a job ad", es: "Adaptar el CV a un aviso", pt: "Adaptar o currículo a uma vaga", zh: "针对职位调整简历" },
        purpose: "text",
        target: "claude",
        prompt: {
          en: `Adapt my resume to the job ad below.

<job_ad>
[paste the full ad]
</job_ad>

<my_notes>
[roles, dates, projects, tools, results: everything, even if messy]
</my_notes>

Step 1: a table with each requirement of the ad | my evidence for it, quoted from the notes | strong, partial or missing.
Step 2: a professional summary of at most 50 words.
Step 3: up to five bullets per role: action + how + result, the most relevant first.

Rules:
- Use only facts from my notes. Do not add figures, tools, titles or dates.
- Where a number would help and there is none, write [missing: what to look up].
- No adjectives such as "passionate", "dynamic" or "results-driven".`,
          es: `Adaptá mi CV al aviso de abajo.

<aviso>
[pegá el aviso completo]
</aviso>

<mis_notas>
[puestos, fechas, proyectos, herramientas, resultados: todo, aunque esté desordenado]
</mis_notas>

Paso 1: una tabla con cada requisito del aviso | mi evidencia, citada de las notas | fuerte, parcial o falta.
Paso 2: un resumen profesional de 50 palabras como máximo.
Paso 3: hasta cinco puntos por puesto: acción + cómo + resultado, con lo más relevante primero.

Reglas:
- Usá solo datos de mis notas. No agregues cifras, herramientas, puestos ni fechas.
- Donde ayudaría un número y no hay, escribí [falta: qué buscar].
- Sin adjetivos como "apasionado", "dinámico" u "orientado a resultados".`,
          pt: `Adapte meu currículo à vaga abaixo.

<vaga>
[cole o anúncio completo]
</vaga>

<minhas_anotacoes>
[cargos, datas, projetos, ferramentas, resultados: tudo, mesmo desorganizado]
</minhas_anotacoes>

Etapa 1: uma tabela com cada requisito da vaga | minha evidência, citada das anotações | forte, parcial ou ausente.
Etapa 2: um resumo profissional de no máximo 50 palavras.
Etapa 3: até cinco tópicos por cargo: ação + como + resultado, com o mais relevante primeiro.

Regras:
- Use apenas fatos das minhas anotações. Não acrescente números, ferramentas, cargos nem datas.
- Onde um número ajudaria e não há, escreva [falta: o que procurar].
- Sem adjetivos como "apaixonado", "dinâmico" ou "focado em resultados".`,
          zh: `针对下面的招聘信息调整我的简历。

<job_ad>
[粘贴完整的招聘信息]
</job_ad>

<my_notes>
[职位、日期、项目、工具、成果：全部写上，杂乱也没关系]
</my_notes>

第1步：制作表格：职位的每项要求 | 我的证据（引用笔记原文） | 充分、部分或缺失。
第2步：不超过50个词的个人简介。
第3步：每个职位最多五条要点：行动 + 方式 + 结果，最相关的放在最前。

规则：
- 只使用笔记中的事实。不要添加数字、工具、职位名称或日期。
- 如果某处加上数字会更好但笔记中没有，写[缺少：需要查什么]。
- 不要使用“充满热情”“积极进取”“结果导向”之类的形容词。`,
        },
      },
      {
        title: { en: "Short cover letter", es: "Carta de presentación corta", pt: "Carta de apresentação curta", zh: "简短的求职信" },
        purpose: "text",
        target: "gpt",
        prompt: {
          en: `Write a cover letter of 150 to 200 words for this job.

Job ad: """[paste]"""
Why this company interests me (in my own words): [one or two real reasons]
The experience that best proves I can do it: [situation, what I did, result]
Tone: [direct / warm / formal]

Rules:
- Open with the reason or the experience, never with "I am writing to apply".
- Do not repeat the resume or praise the company in general terms.
- Do not invent anything. If you need a fact, ask me before writing.
- Close with one concrete next step.

Then list the three sentences that sound least like a person, with an alternative for each.`,
          es: `Escribí una carta de presentación de 150 a 200 palabras para este puesto.

Aviso: """[pegá]"""
Por qué me interesa esta empresa (con mis palabras): [uno o dos motivos reales]
La experiencia que mejor demuestra que puedo hacerlo: [situación, qué hice, resultado]
Tono: [directo / cálido / formal]

Reglas:
- Empezá por el motivo o por la experiencia, nunca con "Me dirijo a ustedes para postularme".
- No repitas el CV ni elogies a la empresa en general.
- No inventes nada. Si te falta un dato, preguntame antes de escribir.
- Cerrá con un próximo paso concreto.

Después listá las tres frases que menos suenan a una persona, con una alternativa para cada una.`,
          pt: `Escreva uma carta de apresentação de 150 a 200 palavras para esta vaga.

Vaga: """[cole aqui]"""
Por que esta empresa me interessa (com as minhas palavras): [um ou dois motivos reais]
A experiência que melhor prova que consigo fazer o trabalho: [situação, o que fiz, resultado]
Tom: [direto / caloroso / formal]

Regras:
- Comece pelo motivo ou pela experiência, nunca com "Venho por meio desta me candidatar".
- Não repita o currículo nem elogie a empresa em termos gerais.
- Não invente nada. Se faltar um dado, pergunte antes de escrever.
- Termine com um próximo passo concreto.

Depois liste as três frases que menos parecem escritas por uma pessoa, com uma alternativa para cada uma.`,
          zh: `为这个职位写一封150到200个词的求职信。

招聘信息："""[粘贴]"""
我对这家公司感兴趣的原因（用我自己的话）：[一两个真实原因]
最能证明我能胜任的经历：[情境、我做了什么、结果]
语气：[直接 / 亲切 / 正式]

规则：
- 以原因或经历开头，绝不要用“我写信应聘贵公司的……”开头。
- 不要重复简历内容，也不要泛泛地称赞公司。
- 不要编造任何内容。如果缺少信息，请在动笔前问我。
- 以一个具体的下一步结尾。

然后列出最不像真人写的三句话，并为每句给出替代写法。`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Is it OK to use AI to write a resume?", es: "¿Está bien usar IA para escribir el CV?", pt: "Tudo bem usar IA para escrever o currículo?", zh: "可以用AI写简历吗？" },
        a: {
          en: "Using it to order, shorten and adapt your real experience is like asking someone to edit it. The problem is inventing. Check whether the employer has a rule about AI in applications and follow it.",
          es: "Usarla para ordenar, acortar y adaptar tu experiencia real es como pedirle a alguien que te lo corrija. El problema es inventar. Fijate si la empresa tiene una regla sobre IA en las postulaciones y respetala.",
          pt: "Usá-la para organizar, encurtar e adaptar a sua experiência real é como pedir a alguém que revise. O problema é inventar. Veja se a empresa tem uma regra sobre IA nas candidaturas e siga-a.",
          zh: "用它来整理、精简和调整你的真实经历，就像请人帮忙修改一样。问题在于编造。请查看雇主是否有关于在求职材料中使用AI的规定，并遵守它。",
        },
      },
      {
        q: { en: "Should I make a different resume for each job?", es: "¿Hay que hacer un CV distinto para cada aviso?", pt: "Devo fazer um currículo diferente para cada vaga?", zh: "每个职位都要做一份不同的简历吗？" },
        a: {
          en: "Adapt the summary, the order of the bullets and the vocabulary; the facts stay the same. With a master document and the template above, each version takes minutes instead of an afternoon.",
          es: "Adaptá el resumen, el orden de los puntos y el vocabulario; los datos son siempre los mismos. Con un documento maestro y la plantilla de arriba, cada versión lleva minutos en lugar de una tarde.",
          pt: "Adapte o resumo, a ordem dos tópicos e o vocabulário; os fatos continuam os mesmos. Com um documento mestre e o template acima, cada versão leva minutos em vez de uma tarde.",
          zh: "调整个人简介、要点顺序和用词即可，事实保持不变。有了主文档和上面的模板，每个版本只需几分钟，而不是一个下午。",
        },
      },
      {
        q: { en: "Which AI is best for writing a resume?", es: "¿Qué IA es mejor para escribir un CV?", pt: "Qual IA é melhor para escrever um currículo?", zh: "哪款AI最适合写简历？" },
        a: {
          en: "Any current model does it well if you give it the job ad and your notes. The difference comes from the facts you provide, not from the brand. Run the same prompt in two of them and keep the clearer version.",
          es: "Cualquier modelo actual lo hace bien si le das el aviso y tus notas. La diferencia la hacen los datos que aportás, no la marca. Probá el mismo prompt en dos y quedate con la versión más clara.",
          pt: "Qualquer modelo atual faz isso bem se você fornecer a vaga e as suas anotações. A diferença vem dos fatos que você informa, não da marca. Rode o mesmo prompt em dois deles e fique com a versão mais clara.",
          zh: "只要提供招聘信息和你的笔记，目前的任何模型都能做好。差别来自你提供的事实，而不是品牌。用同一条提示词在两款模型上各跑一次，留下更清晰的版本。",
        },
      },
    ],
  },
  {
    slug: "ai-prompts-for-social-media",
    updated: U,
    title: {
      en: "AI prompts for social media: posts that sound like you",
      es: "Prompts de IA para redes sociales: posteos que suenen a vos",
      pt: "Prompts de IA para redes sociais: posts com a sua voz",
      zh: "社交媒体AI提示词：写出像你本人的内容",
    },
    description: {
      en: "How to use AI to plan and write posts for Instagram, LinkedIn, X or TikTok: give it your voice and one real idea, ask for several openings, adapt to each network and check facts before publishing.",
      es: "Cómo usar IA para planificar y escribir posteos de Instagram, LinkedIn, X o TikTok: dale tu voz y una idea real, pedile varios comienzos, adaptá a cada red y verificá los datos antes de publicar.",
      pt: "Como usar IA para planejar e escrever posts para Instagram, LinkedIn, X ou TikTok: dê a sua voz e uma ideia real, peça várias aberturas, adapte a cada rede e confira os fatos antes de publicar.",
      zh: "如何用AI策划和撰写Instagram、LinkedIn、X或TikTok内容：提供你的语气和一个真实的想法，要求多个开头，按平台调整，并在发布前核实事实。",
    },
    sections: [
      {
        heading: { en: "Why AI posts all sound the same", es: "Por qué los posteos hechos con IA suenan iguales", pt: "Por que os posts feitos com IA parecem iguais", zh: "为什么AI写的帖子都差不多" },
        bullets: {
          en: [
            "Because the prompt has only a topic. Without your experience, data or opinion, the model writes the average of everything it has read on it.",
            "Give it material: something that happened to you, a customer's question, a number of your own, a mistake and what you learned.",
            "Before: 'Write a LinkedIn post about productivity.' After: 'Write a post about how we went from five weekly meetings to two. Facts: [list]. What we lost: [one thing]. For: managers of small teams.'",
            "Show your voice with three posts you wrote yourself, and list the words and tricks you never use.",
          ],
          es: [
            "Porque el prompt trae solo un tema. Sin tu experiencia, tus datos o tu opinión, el modelo escribe el promedio de todo lo que leyó sobre eso.",
            "Dale material: algo que te pasó, la pregunta de un cliente, un número propio, un error y lo que aprendiste.",
            "Antes: 'Escribí un posteo de LinkedIn sobre productividad.' Después: 'Escribí un posteo sobre cómo pasamos de cinco reuniones semanales a dos. Datos: [lista]. Qué perdimos: [una cosa]. Para: líderes de equipos chicos.'",
            "Mostrale tu voz con tres posteos escritos por vos, y listá las palabras y los trucos que nunca usás.",
          ],
          pt: [
            "Porque o prompt traz só um tema. Sem a sua experiência, os seus dados ou a sua opinião, o modelo escreve a média de tudo o que leu sobre o assunto.",
            "Dê material: algo que aconteceu com você, a pergunta de um cliente, um número seu, um erro e o que você aprendeu.",
            "Antes: 'Escreva um post de LinkedIn sobre produtividade.' Depois: 'Escreva um post sobre como passamos de cinco reuniões semanais para duas. Fatos: [lista]. O que perdemos: [uma coisa]. Para: líderes de equipes pequenas.'",
            "Mostre a sua voz com três posts escritos por você e liste as palavras e os truques que nunca usa.",
          ],
          zh: [
            "因为提示词里只有一个主题。没有你的经历、数据或观点，模型写出的就是它读过的相关内容的平均值。",
            "给它素材：你遇到的一件事、客户提的一个问题、你自己的一个数字、一个错误以及你学到的东西。",
            "修改前：“写一篇关于效率的LinkedIn帖子。”修改后：“写一篇帖子，讲我们如何把每周五次会议减到两次。事实：[列表]。我们失去了什么：[一点]。读者：小团队的管理者。”",
            "用三篇你自己写的帖子展示你的语气，并列出你从不使用的词和套路。",
          ],
        },
      },
      {
        heading: { en: "One idea, several formats", es: "Una idea, varios formatos", pt: "Uma ideia, vários formatos", zh: "一个想法，多种形式" },
        bullets: {
          en: [
            "Start from one complete piece (an article, a talk, a case) and ask for a post, a carousel outline and a 30-second script from it.",
            "Ask for five openings and choose one. The first line decides whether people keep reading, so it deserves more work than the rest.",
            "Adapt it to each network instead of copying it: length, tone, whether links work well there and what the image must explain by itself.",
            "Ask for one call to action that fits the post: a question you really want answered is better than 'What do you think?'.",
          ],
          es: [
            "Partí de una pieza completa (un artículo, una charla, un caso) y pedí a partir de ella un posteo, el guion de un carrusel y un video de 30 segundos.",
            "Pedí cinco comienzos y elegí uno. La primera línea decide si la gente sigue leyendo, así que merece más trabajo que el resto.",
            "Adaptá a cada red en lugar de copiar: largo, tono, si ahí conviene poner links y qué tiene que explicar la imagen por sí sola.",
            "Pedí un solo llamado a la acción que tenga que ver con el posteo: una pregunta que de verdad quieras que te respondan es mejor que '¿Qué opinás?'.",
          ],
          pt: [
            "Parta de uma peça completa (um artigo, uma palestra, um caso) e peça a partir dela um post, o roteiro de um carrossel e um vídeo de 30 segundos.",
            "Peça cinco aberturas e escolha uma. A primeira linha decide se as pessoas continuam lendo, então merece mais trabalho que o resto.",
            "Adapte a cada rede em vez de copiar: tamanho, tom, se links funcionam bem ali e o que a imagem precisa explicar sozinha.",
            "Peça uma única chamada para ação ligada ao post: uma pergunta cuja resposta você realmente queira é melhor que 'O que você acha?'.",
          ],
          zh: [
            "从一份完整的内容（文章、演讲、案例）出发，让AI据此生成一篇帖子、一组轮播图大纲和一段30秒视频脚本。",
            "要求五个开头并从中选一个。第一行决定人们是否继续读下去，值得比其他部分花更多功夫。",
            "针对每个平台进行调整，而不是照搬：长度、语气、是否适合放链接，以及图片本身需要说明什么。",
            "只要求一个与帖子相关的行动号召：一个你真正想得到回答的问题，胜过“你怎么看？”。",
          ],
        },
      },
      {
        heading: { en: "Before you publish", es: "Antes de publicar", pt: "Antes de publicar", zh: "发布之前" },
        bullets: {
          en: [
            "Check every number, name and quote. A model can produce a statistic that looks real and has no source.",
            "Do not publish private information about customers, colleagues or results, even if you changed the name.",
            "If you share an image or a video made with AI that could pass for real, label it: several networks require it.",
            "Every month, paste your posts with their results and ask what the best ones have in common. Use your data, not general advice about the algorithm.",
          ],
          es: [
            "Verificá cada número, nombre y cita. Un modelo puede armar una estadística que parece real y no tiene fuente.",
            "No publiques información privada de clientes, colegas o resultados, aunque hayas cambiado el nombre.",
            "Si compartís una imagen o un video hechos con IA que podrían pasar por reales, etiquetalos: varias redes lo exigen.",
            "Una vez por mes, pegá tus posteos con sus resultados y preguntá qué tienen en común los mejores. Usá tus datos, no consejos generales sobre el algoritmo.",
          ],
          pt: [
            "Confira cada número, nome e citação. Um modelo pode criar uma estatística que parece real e não tem fonte.",
            "Não publique informações privadas de clientes, colegas ou resultados, mesmo trocando o nome.",
            "Se compartilhar uma imagem ou um vídeo feito com IA que possa passar por real, identifique: várias redes exigem isso.",
            "Uma vez por mês, cole os seus posts com os resultados e pergunte o que os melhores têm em comum. Use os seus dados, não conselhos gerais sobre o algoritmo.",
          ],
          zh: [
            "核实每个数字、姓名和引文。模型可能写出看似真实却没有来源的统计数据。",
            "不要发布客户、同事或业绩的私密信息，即使改了名字也不行。",
            "如果分享的AI图片或视频可能被误认为真实内容，请加以标注：多个平台对此有要求。",
            "每月把你的帖子和数据粘贴给模型，问它表现最好的几篇有什么共同点。使用自己的数据，而不是关于算法的泛泛建议。",
          ],
        },
      },
    ],
    templates: [
      {
        title: { en: "A post in your own voice", es: "Un posteo con tu voz", pt: "Um post com a sua voz", zh: "用你自己的语气写一篇帖子" },
        purpose: "marketing",
        target: "claude",
        prompt: {
          en: `Write a post for [network] in my voice.

<my_posts>
[paste three posts you wrote yourself]
</my_posts>

What happened or what I think: [the real idea, in two or three sentences]
Facts you may use: [numbers, names, dates]
Reader: [who and what they care about]
Goal: [a reply, a visit, a sale, being remembered for a topic]

First describe my voice in five lines: rhythm, vocabulary, how I open, how I close, what I avoid.
Then write:
1. Five different first lines.
2. The complete post with the best one, at most [N] words.
3. One call to action that fits this idea.

Rules: use only the facts above; no hashtags unless my posts have them; no "In today's world", no rhetorical question as an opening.`,
          es: `Escribí un posteo para [red] con mi voz.

<mis_posteos>
[pegá tres posteos escritos por vos]
</mis_posteos>

Qué pasó o qué pienso: [la idea real, en dos o tres frases]
Datos que podés usar: [números, nombres, fechas]
Lector: [quién es y qué le importa]
Objetivo: [una respuesta, una visita, una venta, que me recuerden por un tema]

Primero describí mi voz en cinco líneas: ritmo, vocabulario, cómo empiezo, cómo cierro, qué evito.
Después escribí:
1. Cinco primeras líneas distintas.
2. El posteo completo con la mejor, de [N] palabras como máximo.
3. Un llamado a la acción que tenga que ver con esta idea.

Reglas: usá solo los datos de arriba; sin hashtags, salvo que mis posteos los tengan; nada de "En el mundo de hoy" ni de empezar con una pregunta retórica.`,
          pt: `Escreva um post para [rede] com a minha voz.

<meus_posts>
[cole três posts escritos por você]
</meus_posts>

O que aconteceu ou o que eu penso: [a ideia real, em duas ou três frases]
Fatos que você pode usar: [números, nomes, datas]
Leitor: [quem é e com o que se importa]
Objetivo: [uma resposta, uma visita, uma venda, ser lembrado por um tema]

Primeiro descreva a minha voz em cinco linhas: ritmo, vocabulário, como começo, como termino, o que evito.
Depois escreva:
1. Cinco primeiras linhas diferentes.
2. O post completo com a melhor delas, com no máximo [N] palavras.
3. Uma chamada para ação ligada a esta ideia.

Regras: use apenas os fatos acima; sem hashtags, a menos que os meus posts tenham; nada de "No mundo de hoje" nem de abrir com uma pergunta retórica.`,
          zh: `用我的语气为[平台]写一篇帖子。

<my_posts>
[粘贴三篇你自己写的帖子]
</my_posts>

发生了什么或我的看法：[真实的想法，两三句话]
可以使用的事实：[数字、姓名、日期]
读者：[是谁，关心什么]
目标：[得到回复、访问、成交，或让人因某个主题记住我]

先用五行描述我的语气：节奏、用词、如何开头、如何结尾、避免什么。
然后写出：
1. 五个不同的第一行。
2. 用最好的一个写成完整帖子，不超过[N]个词。
3. 一个与这个想法相关的行动号召。

规则：只使用上面的事实；除非我的帖子里有话题标签，否则不要添加；不要用“在当今世界”，也不要以反问句开头。`,
        },
      },
      {
        title: { en: "Two-week content plan", es: "Plan de contenido para dos semanas", pt: "Plano de conteúdo para duas semanas", zh: "两周内容计划" },
        purpose: "marketing",
        target: "gpt",
        prompt: {
          en: `Make a two-week content plan for [network].

Who I am and what I offer: [one sentence]
Audience: [who, what they are trying to solve]
Time I have: [hours per week]
Real material: [customer questions, cases, data, articles, mistakes]
What worked before: [posts and results, if you have them]

Return a table: day | idea in one sentence | source in my material | format | first line | effort (low, medium, high).

Rules:
- Every idea must come from my material. If there is not enough, propose fewer posts and tell me what to collect.
- At most one promotional post in five.
- The plan must fit in the hours I have.`,
          es: `Armá un plan de contenido de dos semanas para [red].

Quién soy y qué ofrezco: [una frase]
Audiencia: [quiénes son y qué quieren resolver]
Tiempo que tengo: [horas por semana]
Material real: [preguntas de clientes, casos, datos, artículos, errores]
Qué funcionó antes: [posteos y resultados, si tenés]

Devolvé una tabla: día | idea en una frase | de qué parte de mi material sale | formato | primera línea | esfuerzo (bajo, medio, alto).

Reglas:
- Cada idea tiene que salir de mi material. Si no alcanza, proponé menos posteos y decime qué juntar.
- Como máximo, un posteo promocional cada cinco.
- El plan tiene que entrar en las horas que tengo.`,
          pt: `Monte um plano de conteúdo de duas semanas para [rede].

Quem eu sou e o que ofereço: [uma frase]
Público: [quem é e o que tenta resolver]
Tempo que tenho: [horas por semana]
Material real: [perguntas de clientes, casos, dados, artigos, erros]
O que funcionou antes: [posts e resultados, se houver]

Retorne uma tabela: dia | ideia em uma frase | de que parte do meu material vem | formato | primeira linha | esforço (baixo, médio, alto).

Regras:
- Cada ideia precisa vir do meu material. Se não for suficiente, proponha menos posts e diga o que devo reunir.
- No máximo um post promocional a cada cinco.
- O plano precisa caber nas horas que tenho.`,
          zh: `为[平台]制定一份两周内容计划。

我是谁、提供什么：[一句话]
受众：[是谁，想解决什么问题]
我的时间：[每周小时数]
真实素材：[客户问题、案例、数据、文章、错误]
以往效果好的内容：[帖子和数据，如果有]

返回表格：日期 | 一句话说明想法 | 来自我的哪份素材 | 形式 | 第一行 | 工作量（低、中、高）。

规则：
- 每个想法都必须来自我的素材。如果素材不够，就少安排几篇，并告诉我需要收集什么。
- 每五篇中最多一篇推广内容。
- 计划必须能在我可用的时间内完成。`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Do social networks penalize posts written with AI?", es: "¿Las redes castigan los posteos escritos con IA?", pt: "As redes sociais penalizam posts escritos com IA?", zh: "社交平台会惩罚用AI写的帖子吗？" },
        a: {
          en: "Rules vary and change, so read each network's policy. What is certain is that people skip generic text, whoever wrote it. A post with a real experience and a clear opinion does not have that problem.",
          es: "Las reglas varían y cambian, así que leé la política de cada red. Lo seguro es que la gente pasa de largo el texto genérico, lo escriba quien lo escriba. Un posteo con una experiencia real y una opinión clara no tiene ese problema.",
          pt: "As regras variam e mudam, então leia a política de cada rede. O certo é que as pessoas ignoram texto genérico, seja quem for o autor. Um post com uma experiência real e uma opinião clara não tem esse problema.",
          zh: "各平台规则不同且会变化，请阅读各自的政策。可以肯定的是，无论谁写的，人们都会跳过千篇一律的文字。有真实经历和明确观点的帖子不会有这个问题。",
        },
      },
      {
        q: { en: "How do I make AI write in my style?", es: "¿Cómo hago para que la IA escriba con mi estilo?", pt: "Como faço para a IA escrever no meu estilo?", zh: "怎样让AI用我的风格写作？" },
        a: {
          en: "Paste three to five texts of your own and ask it to describe your style before writing. Correct that description, save it and reuse it at the start of every request. Examples work better than adjectives.",
          es: "Pegá entre tres y cinco textos tuyos y pedile que describa tu estilo antes de escribir. Corregí esa descripción, guardala y usala al principio de cada pedido. Los ejemplos funcionan mejor que los adjetivos.",
          pt: "Cole de três a cinco textos seus e peça que descreva o seu estilo antes de escrever. Corrija essa descrição, guarde-a e use-a no início de cada pedido. Exemplos funcionam melhor que adjetivos.",
          zh: "粘贴三到五篇你自己的文字，让它在写作前先描述你的风格。修正这段描述并保存，以后每次请求都放在开头。示例比形容词更有效。",
        },
      },
      {
        q: { en: "How many posts should I ask for at once?", es: "¿Cuántos posteos conviene pedir de una vez?", pt: "Quantos posts devo pedir de uma vez?", zh: "一次应该让AI写几篇帖子？" },
        a: {
          en: "One at a time for the final text, and many options for the ideas and first lines. When you ask for ten finished posts, the quality drops and they start to repeat the same structure.",
          es: "El texto final, de a uno; las ideas y las primeras líneas, muchas opciones juntas. Cuando pedís diez posteos terminados, baja la calidad y empiezan a repetir la misma estructura.",
          pt: "O texto final, um por vez; as ideias e as primeiras linhas, muitas opções juntas. Quando você pede dez posts prontos, a qualidade cai e eles começam a repetir a mesma estrutura.",
          zh: "成稿一次写一篇；想法和第一行则可以一次要很多选项。如果一次要求十篇成稿，质量会下降，结构也会开始重复。",
        },
      },
    ],
  },
];
