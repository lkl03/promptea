// lib/seo/content/v212Terms.ts
//
// v2.1.2 — six glossary terms about how models are used today: prompt caching,
// reasoning effort, AI agents, tool calling, embeddings and fine-tuning. Spread
// into `glossary`, so they get the same pages, twins, sitemap entries and
// structured data as every other term. No price is quoted here: prices live in
// lib/modelPrices.ts and are shown on /models/pricing.

import type { GlossaryTerm } from "./glossary";

const U = "2026-12-22";

export const V212_TERMS: GlossaryTerm[] = [
  {
    slug: "prompt-caching",
    updated: U,
    title: { en: "Prompt caching", es: "Prompt caching (caché de prompts)", pt: "Prompt caching (cache de prompts)", zh: "提示词缓存（Prompt caching）" },
    description: {
      en: "Reusing the already processed beginning of a prompt across API requests, so the repeated part costs less and the answer starts sooner.",
      es: "Reutilizar entre pedidos a la API el comienzo ya procesado de un prompt, para que la parte repetida cueste menos y la respuesta empiece antes.",
      pt: "Reaproveitar entre pedidos à API o começo já processado de um prompt, para que a parte repetida custe menos e a resposta comece antes.",
      zh: "在多次API请求之间复用提示词中已处理过的开头部分，让重复内容更便宜，回答也更快开始。",
    },
    body: {
      en: [
        "Definition: when two requests start with exactly the same text, the provider can keep the work it did on that beginning and charge the second request a lower “cached input” rate for it.",
        "Why it matters: assistants and agents send the same instructions, examples and documents over and over. Those repeated tokens are often most of the bill, and the cached rate is a fraction of the normal one.",
        "How to apply it: order the prompt from stable to variable. Rules, tool definitions, examples and reference documents go first; the user's question, the date and anything that changes go last. Then check the cached tokens in the usage data of the response.",
        "Common mistake: putting a timestamp, a user name or a random id in the first line. A cache matches from the beginning, so one changed character there means nothing after it is reused.",
      ],
      es: [
        "Definición: cuando dos pedidos empiezan exactamente con el mismo texto, el proveedor puede guardar el trabajo que ya hizo sobre ese comienzo y cobrarle al segundo una tarifa menor, la de «entrada en caché».",
        "Por qué importa: los asistentes y los agentes mandan una y otra vez las mismas instrucciones, ejemplos y documentos. Esos tokens repetidos suelen ser la mayor parte de la cuenta, y la tarifa en caché es una fracción de la normal.",
        "Cómo aplicarlo: ordená el prompt de lo estable a lo variable. Primero van las reglas, las herramientas, los ejemplos y los documentos de referencia; al final, la pregunta, la fecha y todo lo que cambia. Después mirá los tokens en caché en los datos de uso de la respuesta.",
        "Error común: poner la hora, el nombre del usuario o un id al azar en la primera línea. La caché compara desde el principio, así que si cambia un solo carácter ahí, no se reutiliza nada de lo que sigue.",
      ],
      pt: [
        "Definição: quando dois pedidos começam exatamente com o mesmo texto, o provedor pode guardar o trabalho que já fez sobre esse começo e cobrar do segundo uma tarifa menor, a de “entrada em cache”.",
        "Por que importa: assistentes e agentes enviam repetidamente as mesmas instruções, exemplos e documentos. Esses tokens repetidos costumam ser a maior parte da conta, e a tarifa em cache é uma fração da normal.",
        "Como aplicar: ordene o prompt do estável para o variável. Primeiro vêm as regras, as ferramentas, os exemplos e os documentos de referência; no final, a pergunta, a data e tudo o que muda. Depois confira os tokens em cache nos dados de uso da resposta.",
        "Erro comum: colocar o horário, o nome do usuário ou um id aleatório na primeira linha. O cache compara desde o início, então um único caractere diferente ali impede o reaproveitamento de tudo o que vem depois.",
      ],
      zh: [
        "定义：当两次请求以完全相同的文本开头时，提供商可以保留对这段开头的处理结果，并对第二次请求按更低的“缓存输入”价格收费。",
        "为什么重要：助手和智能体会一遍遍发送相同的指令、示例和文档。这些重复的token往往占账单的大部分，而缓存价格只是正常价格的一小部分。",
        "如何应用：按从稳定到变化的顺序组织提示词。规则、工具定义、示例和参考文档放在前面；用户的问题、日期和其他会变化的内容放在最后。然后在响应的用量数据中查看缓存token数。",
        "常见错误：在第一行写入时间戳、用户名或随机ID。缓存从开头开始匹配，那里只要有一个字符不同，后面的内容就都无法复用。",
      ],
    },
    example: {
      purpose: "text",
      target: "claude",
      prompt: {
        en: `Role: support assistant for [product].
Rules:
- Answer only from the manual below.
- If the manual does not cover it, say so and offer to open a ticket.

<manual>
[full manual: the same text in every request]
</manual>

--- everything above never changes; everything below does ---

Customer plan: [plan]
Question: [question]`,
        es: `Rol: asistente de soporte de [producto].
Reglas:
- Respondé solo con el manual de abajo.
- Si el manual no lo cubre, decilo y ofrecé abrir un ticket.

<manual>
[manual completo: el mismo texto en cada pedido]
</manual>

--- lo de arriba nunca cambia; lo de abajo, sí ---

Plan del cliente: [plan]
Pregunta: [pregunta]`,
        pt: `Papel: assistente de suporte de [produto].
Regras:
- Responda apenas com o manual abaixo.
- Se o manual não cobrir o assunto, diga isso e ofereça abrir um chamado.

<manual>
[manual completo: o mesmo texto em cada pedido]
</manual>

--- o que está acima nunca muda; o que está abaixo, sim ---

Plano do cliente: [plano]
Pergunta: [pergunta]`,
        zh: `角色：[产品]的客服助手。
规则：
- 只根据下面的手册回答。
- 如果手册没有涉及，请说明，并提出可以创建工单。

<manual>
[完整手册：每次请求都是同样的文本]
</manual>

--- 以上内容从不变化；以下内容会变化 ---

客户套餐：[套餐]
问题：[问题]`,
      },
    },
    faq: [
      {
        q: { en: "Does prompt caching change the answer?", es: "¿El prompt caching cambia la respuesta?", pt: "O prompt caching muda a resposta?", zh: "提示词缓存会改变回答吗？" },
        a: {
          en: "No. The model receives the same prompt; only the repeated beginning is not processed again. It changes the cost and the time until the first word, not the content.",
          es: "No. El modelo recibe el mismo prompt; lo único que no se vuelve a procesar es el comienzo repetido. Cambia el costo y el tiempo hasta la primera palabra, no el contenido.",
          pt: "Não. O modelo recebe o mesmo prompt; só o começo repetido não é processado de novo. Mudam o custo e o tempo até a primeira palavra, não o conteúdo.",
          zh: "不会。模型收到的是同样的提示词，只是重复的开头不再重新处理。它改变的是费用和首个词出现前的等待时间，而不是内容。",
        },
      },
      {
        q: { en: "Do I have to turn prompt caching on?", es: "¿Hay que activar el prompt caching?", pt: "Preciso ativar o prompt caching?", zh: "需要手动开启提示词缓存吗？" },
        a: {
          en: "It depends on the provider: some apply it automatically above a minimum prompt length and others ask you to mark what to cache. Some also charge for writing the cache, so read the provider's page first.",
          es: "Depende del proveedor: algunos lo aplican solos a partir de un largo mínimo de prompt y otros piden que marques qué guardar. Algunos además cobran por escribir la caché, así que leé antes la página del proveedor.",
          pt: "Depende do provedor: alguns aplicam automaticamente a partir de um tamanho mínimo de prompt e outros pedem que você marque o que guardar. Alguns também cobram pela gravação do cache, então leia antes a página do provedor.",
          zh: "取决于提供商：有的在提示词超过最小长度后自动启用，有的要求你标记要缓存的内容。有些还会对写入缓存收费，所以请先阅读提供商的说明页面。",
        },
      },
    ],
    relatedGuides: ["reduce-ai-api-costs", "system-prompts", "context-engineering"],
    relatedTerms: ["tokens", "context-window", "system-prompt"],
  },
  {
    slug: "reasoning-effort",
    updated: U,
    title: { en: "Reasoning effort", es: "Esfuerzo de razonamiento (reasoning effort)", pt: "Esforço de raciocínio (reasoning effort)", zh: "推理强度（Reasoning effort）" },
    description: {
      en: "A setting that tells a reasoning model how much to think before it answers: more effort can improve hard tasks, and it costs more time and tokens.",
      es: "Un ajuste que le dice a un modelo de razonamiento cuánto pensar antes de responder: más esfuerzo puede mejorar tareas difíciles y cuesta más tiempo y tokens.",
      pt: "Um ajuste que diz a um modelo de raciocínio quanto pensar antes de responder: mais esforço pode melhorar tarefas difíceis e custa mais tempo e tokens.",
      zh: "告诉推理模型在回答前要思考多少的设置：强度越高，难题的结果可能越好，但耗费的时间和token也越多。",
    },
    body: {
      en: [
        "Definition: reasoning models work through a problem before writing the answer. The effort setting, usually a level such as low, medium or high, controls how much of that work they do. Its name and levels change from one provider to another.",
        "Why it matters: the thinking is billed as output tokens even when you do not see it. The same prompt can be fast and cheap at a low level, or slow and several times more expensive at a high one.",
        "How to apply it: start at the default or one level lower, measure on real examples, and go up only where the result improves. Multi-step math, debugging and planning often benefit; rewriting, extraction and short answers rarely do.",
        "Common mistake: raising the effort to fix a vague prompt. If the goal, the data or the format is missing, the model spends more tokens guessing. Fix the request first and adjust the effort later.",
      ],
      es: [
        "Definición: los modelos de razonamiento trabajan el problema antes de escribir la respuesta. El ajuste de esfuerzo, casi siempre un nivel como low, medium o high, controla cuánto de ese trabajo hacen. El nombre y los niveles cambian según el proveedor.",
        "Por qué importa: ese razonamiento se cobra como tokens de salida aunque no lo veas. El mismo prompt puede ser rápido y barato en un nivel bajo, o lento y varias veces más caro en uno alto.",
        "Cómo aplicarlo: empezá con el valor por defecto o un nivel menos, medí con ejemplos reales y subí solo donde el resultado mejore. La matemática de varios pasos, la depuración y la planificación suelen aprovecharlo; reescribir, extraer datos o dar respuestas cortas, casi nunca.",
        "Error común: subir el esfuerzo para arreglar un prompt vago. Si falta el objetivo, los datos o el formato, el modelo gasta más tokens adivinando. Primero corregí el pedido y después ajustá el esfuerzo.",
      ],
      pt: [
        "Definição: os modelos de raciocínio trabalham o problema antes de escrever a resposta. O ajuste de esforço, quase sempre um nível como low, medium ou high, controla quanto desse trabalho eles fazem. O nome e os níveis mudam conforme o provedor.",
        "Por que importa: esse raciocínio é cobrado como tokens de saída mesmo quando você não o vê. O mesmo prompt pode ser rápido e barato em um nível baixo, ou lento e várias vezes mais caro em um nível alto.",
        "Como aplicar: comece com o valor padrão ou um nível abaixo, meça com exemplos reais e suba só onde o resultado melhorar. Matemática de várias etapas, depuração e planejamento costumam se beneficiar; reescrever, extrair dados ou dar respostas curtas, raramente.",
        "Erro comum: aumentar o esforço para corrigir um prompt vago. Se faltam o objetivo, os dados ou o formato, o modelo gasta mais tokens adivinhando. Corrija primeiro o pedido e ajuste o esforço depois.",
      ],
      zh: [
        "定义：推理模型在写出答案之前会先思考问题。effort设置通常是low、medium、high这样的级别，用来控制思考的多少。它的名称和级别因提供商而异。",
        "为什么重要：即使你看不到思考过程，它也按输出token计费。同一条提示词在低级别下可能又快又便宜，在高级别下则可能很慢，费用高出数倍。",
        "如何应用：从默认值或低一级开始，用真实示例测量，只有在结果确实变好时才提高。多步数学、调试和规划往往受益；改写、信息提取和简短回答则很少受益。",
        "常见错误：用提高effort来弥补含糊的提示词。如果缺少目标、数据或格式，模型只会花更多token去猜。先改好请求，再调整effort。",
      ],
    },
    example: {
      purpose: "code",
      target: "gpt",
      prompt: {
        en: `Find the cause of this bug before proposing a fix.

Symptom: [what happens]
Expected: [what should happen]
Code:
"""[paste]"""

Return:
1. The most likely cause, with the line that proves it.
2. The smallest fix.
3. One test that fails before the fix and passes after it.`,
        es: `Encontrá la causa de este bug antes de proponer un arreglo.

Síntoma: [qué pasa]
Esperado: [qué debería pasar]
Código:
"""[pegá]"""

Devolvé:
1. La causa más probable, con la línea que lo demuestra.
2. El arreglo más chico posible.
3. Un test que falle antes del arreglo y pase después.`,
        pt: `Encontre a causa deste bug antes de propor uma correção.

Sintoma: [o que acontece]
Esperado: [o que deveria acontecer]
Código:
"""[cole aqui]"""

Retorne:
1. A causa mais provável, com a linha que a comprova.
2. A menor correção possível.
3. Um teste que falhe antes da correção e passe depois.`,
        zh: `先找出这个bug的原因，再提出修复方案。

现象：[发生了什么]
预期：[应该发生什么]
代码：
"""[粘贴]"""

返回：
1. 最可能的原因，并指出能证明它的那一行。
2. 改动最小的修复。
3. 一个修复前失败、修复后通过的测试。`,
      },
    },
    faq: [
      {
        q: { en: "Is reasoning effort the same as temperature?", es: "¿El esfuerzo de razonamiento es lo mismo que la temperatura?", pt: "Esforço de raciocínio é o mesmo que temperatura?", zh: "推理强度和温度是一回事吗？" },
        a: {
          en: "No. Temperature controls how varied the wording is; effort controls how much the model works before answering. Some reasoning models do not accept a temperature at all.",
          es: "No. La temperatura controla cuánto varía la redacción; el esfuerzo controla cuánto trabaja el modelo antes de responder. Algunos modelos de razonamiento ni siquiera aceptan temperatura.",
          pt: "Não. A temperatura controla quanto a redação varia; o esforço controla quanto o modelo trabalha antes de responder. Alguns modelos de raciocínio nem aceitam temperatura.",
          zh: "不是。温度控制措辞的变化程度；effort控制模型在回答前做多少工作。有些推理模型根本不接受温度参数。",
        },
      },
      {
        q: { en: "Should I still write “think step by step”?", es: "¿Sigue haciendo falta escribir «pensá paso a paso»?", pt: "Ainda preciso escrever “pense passo a passo”?", zh: "还需要写“一步一步思考”吗？" },
        a: {
          en: "Usually not with a reasoning model: it already does that, and the effort level is the better control. State the goal, the constraints and how to check the result instead.",
          es: "Con un modelo de razonamiento, casi nunca: ya lo hace, y el nivel de esfuerzo es mejor control. En su lugar, indicá el objetivo, las restricciones y cómo verificar el resultado.",
          pt: "Com um modelo de raciocínio, quase nunca: ele já faz isso, e o nível de esforço é um controle melhor. Em vez disso, informe o objetivo, as restrições e como verificar o resultado.",
          zh: "使用推理模型时通常不需要：它本来就会这样做，effort级别是更好的控制方式。更有用的是说明目标、约束以及如何检查结果。",
        },
      },
    ],
    relatedGuides: ["reasoning-model-prompts", "reduce-ai-api-costs", "chain-of-thought"],
    relatedTerms: ["chain-of-thought", "tokens", "temperature"],
  },
  {
    slug: "ai-agent",
    updated: U,
    title: { en: "AI agent", es: "Agente de IA", pt: "Agente de IA", zh: "AI智能体（AI agent）" },
    description: {
      en: "A model that works towards a goal in a loop: it decides the next step, uses a tool, reads the result and continues until it finishes or has to stop.",
      es: "Un modelo que trabaja hacia un objetivo en un ciclo: decide el próximo paso, usa una herramienta, lee el resultado y sigue hasta terminar o tener que parar.",
      pt: "Um modelo que trabalha rumo a um objetivo em um ciclo: decide o próximo passo, usa uma ferramenta, lê o resultado e continua até terminar ou precisar parar.",
      zh: "围绕目标循环工作的模型：决定下一步、使用工具、读取结果，然后继续，直到完成或必须停止。",
    },
    body: {
      en: [
        "Definition: a chat model answers once. An agent repeats a cycle of deciding, acting with a tool (search, files, code, an API) and reading what came back, and it chooses the steps itself.",
        "Why it matters: it can finish work that does not fit in one answer, such as fixing a failing test or comparing ten documents. It can also repeat a mistake many times or act on something it misread, so limits matter more than in a chat.",
        "How to apply it: write a brief, not a question. Give the goal, how it will know it is done, the tools it may use, what it must never do and when to stop and ask. Ask for evidence of the result, such as the test output.",
        "Common mistake: using an agent for a fixed sequence. If the steps are always the same, a prompt chain or a script is cheaper, faster and easier to check.",
      ],
      es: [
        "Definición: un modelo de chat responde una vez. Un agente repite un ciclo: decide, actúa con una herramienta (búsqueda, archivos, código, una API) y lee lo que volvió. Los pasos los elige el propio agente.",
        "Por qué importa: puede terminar trabajo que no entra en una sola respuesta, como arreglar un test que falla o comparar diez documentos. También puede repetir un error muchas veces o actuar sobre algo que leyó mal, así que los límites importan más que en un chat.",
        "Cómo aplicarlo: escribí un encargo, no una pregunta. Dale el objetivo, cómo va a saber que terminó, qué herramientas puede usar, qué no debe hacer nunca y cuándo parar a preguntar. Pedile evidencia del resultado, como la salida de los tests.",
        "Error común: usar un agente para una secuencia fija. Si los pasos son siempre los mismos, una cadena de prompts o un script es más barato, más rápido y más fácil de revisar.",
      ],
      pt: [
        "Definição: um modelo de chat responde uma vez. Um agente repete um ciclo: decide, age com uma ferramenta (busca, arquivos, código, uma API) e lê o que voltou. É o próprio agente que escolhe os passos.",
        "Por que importa: ele consegue concluir trabalhos que não cabem em uma única resposta, como corrigir um teste que falha ou comparar dez documentos. Também pode repetir um erro muitas vezes ou agir com base em algo que leu errado, então os limites importam mais do que em um chat.",
        "Como aplicar: escreva uma instrução de trabalho, não uma pergunta. Informe o objetivo, como ele saberá que terminou, quais ferramentas pode usar, o que nunca deve fazer e quando parar para perguntar. Peça evidências do resultado, como a saída dos testes.",
        "Erro comum: usar um agente para uma sequência fixa. Se os passos são sempre os mesmos, uma cadeia de prompts ou um script é mais barato, mais rápido e mais fácil de conferir.",
      ],
      zh: [
        "定义：聊天模型只回答一次。智能体则重复一个循环：做决定、用工具行动（搜索、文件、代码、API）、读取返回的结果，而且步骤由它自己选择。",
        "为什么重要：它能完成一次回答装不下的工作，例如修复失败的测试或比较十份文档。它也可能多次重复同一个错误，或根据误读的内容采取行动，因此边界比在聊天中更重要。",
        "如何应用：写一份任务说明，而不是一个问题。给出目标、判断完成的标准、可以使用的工具、绝对不能做的事，以及何时停下来询问。要求它提供结果的证据，例如测试输出。",
        "常见错误：用智能体执行固定流程。如果步骤总是一样，提示词链或脚本更便宜、更快，也更容易检查。",
      ],
    },
    example: {
      purpose: "code",
      target: "claude",
      prompt: {
        en: `Goal: make the failing test in [file] pass without changing the test.

Done when: the full test suite passes and you show me its output.
You may: read any file, edit files under src/, run the tests.
Never: install packages, touch the database, commit or push.
Stop and ask if: the fix needs a change outside src/, or two attempts fail.

Start by stating the cause you suspect and how you will confirm it.`,
        es: `Objetivo: que pase el test que falla en [archivo], sin cambiar el test.

Terminado cuando: pasa toda la suite de tests y me mostrás la salida.
Podés: leer cualquier archivo, editar archivos dentro de src/, correr los tests.
Nunca: instalar paquetes, tocar la base de datos, commitear ni pushear.
Pará y preguntá si: el arreglo exige cambiar algo fuera de src/ o fallan dos intentos.

Empezá diciendo qué causa sospechás y cómo la vas a confirmar.`,
        pt: `Objetivo: fazer passar o teste que falha em [arquivo], sem alterar o teste.

Concluído quando: toda a suíte de testes passar e você me mostrar a saída.
Você pode: ler qualquer arquivo, editar arquivos em src/, rodar os testes.
Nunca: instalar pacotes, mexer no banco de dados, fazer commit ou push.
Pare e pergunte se: a correção exigir mudanças fora de src/ ou duas tentativas falharem.

Comece dizendo qual causa você suspeita e como vai confirmá-la.`,
        zh: `目标：在不修改测试的前提下，让[文件]中失败的测试通过。

完成标准：整个测试套件通过，并向我展示输出。
可以：读取任何文件、编辑src/下的文件、运行测试。
绝不：安装软件包、改动数据库、commit或push。
遇到以下情况请停下来询问：修复需要改动src/以外的内容，或两次尝试都失败。

先说明你怀疑的原因，以及打算如何确认。`,
      },
    },
    faq: [
      {
        q: { en: "What is the difference between an AI agent and a chatbot?", es: "¿Qué diferencia hay entre un agente de IA y un chatbot?", pt: "Qual é a diferença entre um agente de IA e um chatbot?", zh: "AI智能体和聊天机器人有什么区别？" },
        a: {
          en: "A chatbot replies to each message. An agent takes several steps by itself towards a goal and uses tools along the way. Many chat products now do both, depending on the request.",
          es: "Un chatbot responde a cada mensaje. Un agente da varios pasos por su cuenta hacia un objetivo y usa herramientas en el camino. Muchos productos de chat hoy hacen las dos cosas, según el pedido.",
          pt: "Um chatbot responde a cada mensagem. Um agente dá vários passos por conta própria rumo a um objetivo e usa ferramentas no caminho. Muitos produtos de chat hoje fazem as duas coisas, conforme o pedido.",
          zh: "聊天机器人对每条消息作出回复。智能体会自行朝目标执行多个步骤，并在过程中使用工具。如今许多聊天产品会根据请求兼具两者。",
        },
      },
      {
        q: { en: "Is it safe to give an agent access to my accounts?", es: "¿Es seguro darle a un agente acceso a mis cuentas?", pt: "É seguro dar a um agente acesso às minhas contas?", zh: "让智能体访问我的账户安全吗？" },
        a: {
          en: "Give the least access that does the job, prefer read-only, and keep a confirmation for anything that sends, pays or deletes. Text the agent reads can contain hidden instructions, which is known as prompt injection.",
          es: "Dale el acceso mínimo que alcance, preferí solo lectura y dejá una confirmación para todo lo que envíe, pague o borre. El texto que lee el agente puede traer instrucciones ocultas: eso se llama prompt injection.",
          pt: "Dê o menor acesso suficiente, prefira somente leitura e mantenha uma confirmação para tudo o que envia, paga ou apaga. O texto que o agente lê pode trazer instruções escondidas, o que se chama injeção de prompt.",
          zh: "只授予完成任务所需的最小权限，优先只读，并对发送、付款或删除类操作保留确认步骤。智能体读取的文本可能含有隐藏指令，这被称为提示词注入。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "prompt-chaining", "context-engineering"],
    relatedTerms: ["tool-calling", "mcp", "prompt-injection"],
  },
  {
    slug: "tool-calling",
    updated: U,
    title: { en: "Tool calling (function calling)", es: "Tool calling (function calling)", pt: "Tool calling (function calling)", zh: "工具调用（Function calling）" },
    description: {
      en: "The way a model asks your application to run a function: it returns the function's name and arguments, your code runs it and sends the result back.",
      es: "La forma en que un modelo le pide a tu aplicación que ejecute una función: devuelve el nombre y los argumentos, tu código la corre y le manda el resultado.",
      pt: "A forma como um modelo pede à sua aplicação que execute uma função: ele devolve o nome e os argumentos, o seu código a executa e envia o resultado de volta.",
      zh: "模型请求你的应用运行某个函数的方式：它返回函数名和参数，由你的代码执行，再把结果传回给模型。",
    },
    body: {
      en: [
        "Definition: you send the model a list of functions, each with a name, a description and a schema of its arguments. When it needs one, it answers with a structured call instead of prose. Your code decides whether to run it.",
        "Why it matters: a model cannot check an order, a price or today's weather by itself. With tools it can use live data and act on other systems, while your code keeps control of what really happens.",
        "How to apply it: write each description for a new colleague: what it does, when to use it and when not to. Use few tools with distinct names, limit arguments with enums and return short results and clear errors that the model can act on.",
        "Common mistake: trusting the arguments. The model can invent an id or pick the wrong tool, so validate every call as you would validate a form from the internet, and ask for confirmation before anything irreversible.",
      ],
      es: [
        "Definición: le mandás al modelo una lista de funciones, cada una con nombre, descripción y el esquema de sus argumentos. Cuando necesita una, responde con una llamada estructurada en lugar de texto. Tu código decide si la ejecuta.",
        "Por qué importa: un modelo no puede consultar por sí solo un pedido, un precio o el clima de hoy. Con herramientas puede usar datos en vivo y actuar en otros sistemas, mientras tu código mantiene el control de lo que pasa de verdad.",
        "Cómo aplicarlo: escribí cada descripción como para un compañero nuevo: qué hace, cuándo usarla y cuándo no. Usá pocas herramientas con nombres distintos, limitá los argumentos con enums y devolvé resultados cortos y errores claros con los que el modelo pueda hacer algo.",
        "Error común: confiar en los argumentos. El modelo puede inventar un id o elegir la herramienta equivocada, así que validá cada llamada como validarías un formulario de internet, y pedí confirmación antes de algo irreversible.",
      ],
      pt: [
        "Definição: você envia ao modelo uma lista de funções, cada uma com nome, descrição e o esquema dos argumentos. Quando precisa de uma, ele responde com uma chamada estruturada em vez de texto. O seu código decide se a executa.",
        "Por que importa: um modelo não consegue consultar sozinho um pedido, um preço ou o clima de hoje. Com ferramentas, ele usa dados ao vivo e age em outros sistemas, enquanto o seu código mantém o controle do que realmente acontece.",
        "Como aplicar: escreva cada descrição como para um colega novo: o que faz, quando usar e quando não usar. Use poucas ferramentas com nomes distintos, limite os argumentos com enums e devolva resultados curtos e erros claros com os quais o modelo possa trabalhar.",
        "Erro comum: confiar nos argumentos. O modelo pode inventar um id ou escolher a ferramenta errada, então valide cada chamada como validaria um formulário da internet e peça confirmação antes de algo irreversível.",
      ],
      zh: [
        "定义：你向模型发送一份函数列表，每个函数都有名称、描述和参数的schema。需要时，模型会返回一个结构化调用，而不是一段文字。是否执行由你的代码决定。",
        "为什么重要：模型自己无法查询订单、价格或今天的天气。有了工具，它可以使用实时数据并操作其他系统，而真正发生什么仍由你的代码控制。",
        "如何应用：像写给新同事那样写每个描述：它做什么、何时使用、何时不用。工具要少，名称要有区分度，用enum限制参数，并返回简短的结果和模型能据此处理的清晰错误。",
        "常见错误：直接信任参数。模型可能编造ID或选错工具，所以要像校验来自互联网的表单一样校验每次调用，并在执行不可逆操作前请求确认。",
      ],
    },
    example: {
      purpose: "code",
      target: "gpt",
      prompt: {
        en: `Write the definition of a tool a model will call.

What the function does: [e.g. looks up an order by its number]
When it must NOT be used: [e.g. for refunds]
Arguments: [name, type, allowed values]

Return JSON with name, description and parameters (JSON Schema, required fields, additionalProperties: false).
Then list three user messages that should trigger it and three that should not.`,
        es: `Escribí la definición de una herramienta que va a llamar un modelo.

Qué hace la función: [ej. busca un pedido por su número]
Cuándo NO hay que usarla: [ej. para reembolsos]
Argumentos: [nombre, tipo, valores permitidos]

Devolvé un JSON con name, description y parameters (JSON Schema, campos requeridos, additionalProperties: false).
Después listá tres mensajes de usuario que deberían activarla y tres que no.`,
        pt: `Escreva a definição de uma ferramenta que um modelo vai chamar.

O que a função faz: [ex.: busca um pedido pelo número]
Quando ela NÃO deve ser usada: [ex.: para reembolsos]
Argumentos: [nome, tipo, valores permitidos]

Retorne um JSON com name, description e parameters (JSON Schema, campos obrigatórios, additionalProperties: false).
Depois liste três mensagens de usuário que deveriam acioná-la e três que não.`,
        zh: `编写一个供模型调用的工具定义。

函数的作用：[例如：按编号查询订单]
何时不能使用：[例如：用于退款]
参数：[名称、类型、允许的值]

返回包含name、description和parameters的JSON（JSON Schema，标明必填字段，additionalProperties: false）。
然后列出三条应该触发它的用户消息，以及三条不应该触发的。`,
      },
    },
    faq: [
      {
        q: { en: "Is tool calling the same as MCP?", es: "¿Tool calling es lo mismo que MCP?", pt: "Tool calling é o mesmo que MCP?", zh: "工具调用和MCP是一回事吗？" },
        a: {
          en: "No. Tool calling is how a model asks for a function. MCP is an open standard for publishing tools so that many applications can use them without a custom integration for each one.",
          es: "No. Tool calling es la forma en que un modelo pide una función. MCP es un estándar abierto para publicar herramientas, de modo que muchas aplicaciones las usen sin una integración a medida para cada una.",
          pt: "Não. Tool calling é a forma como um modelo pede uma função. MCP é um padrão aberto para publicar ferramentas, de modo que muitos aplicativos as usem sem uma integração específica para cada um.",
          zh: "不是。工具调用是模型请求函数的方式；MCP是发布工具的开放标准，让许多应用无需逐一定制集成就能使用这些工具。",
        },
      },
      {
        q: { en: "Does the model run the function itself?", es: "¿El modelo ejecuta la función por su cuenta?", pt: "O modelo executa a função sozinho?", zh: "函数是由模型自己执行的吗？" },
        a: {
          en: "With your own functions, no: it only returns the name and the arguments, and your code runs them. Some providers also offer built-in tools, such as web search, that run on their servers.",
          es: "Con tus propias funciones, no: solo devuelve el nombre y los argumentos, y los ejecuta tu código. Algunos proveedores ofrecen además herramientas integradas, como la búsqueda web, que corren en sus servidores.",
          pt: "Com as suas próprias funções, não: ele só devolve o nome e os argumentos, e o seu código executa. Alguns provedores também oferecem ferramentas integradas, como a busca na web, que rodam nos servidores deles.",
          zh: "对于你自己的函数，不是：模型只返回名称和参数，由你的代码执行。有些提供商还提供在其服务器上运行的内置工具，例如网页搜索。",
        },
      },
    ],
    relatedGuides: ["mcp-servers-explained", "structured-output-prompting", "json-output"],
    relatedTerms: ["ai-agent", "mcp-tools", "json-schema"],
  },
  {
    slug: "embeddings",
    updated: U,
    title: { en: "Embeddings", es: "Embeddings", pt: "Embeddings", zh: "嵌入向量（Embeddings）" },
    description: {
      en: "Lists of numbers that represent the meaning of a text, so a program can find passages that say something similar even with different words.",
      es: "Listas de números que representan el significado de un texto, para que un programa encuentre pasajes que dicen algo parecido aunque usen otras palabras.",
      pt: "Listas de números que representam o significado de um texto, para que um programa encontre trechos que dizem algo parecido mesmo com outras palavras.",
      zh: "用一串数字表示文本的含义，让程序即使在用词不同的情况下，也能找到意思相近的段落。",
    },
    body: {
      en: [
        "Definition: an embedding model turns a text into a vector, a long list of numbers. Texts with a similar meaning get vectors that are close to each other, and that closeness can be measured.",
        "Why it matters: it is the usual way to search your own documents before asking a model. “How do I get my money back?” can find the page titled “Refund policy” although they share no important word.",
        "How to apply it: split documents into passages that make sense alone, keep the title and date with each one, embed them, and at question time retrieve the closest few. Combine this with keyword search when people look for codes, names or exact terms.",
        "Common mistake: blaming the prompt when the wrong passage was retrieved. Look at what the search returned first; if the answer is not there, no wording will make the model find it.",
      ],
      es: [
        "Definición: un modelo de embeddings convierte un texto en un vector, una lista larga de números. Los textos con significado parecido quedan con vectores cercanos entre sí, y esa cercanía se puede medir.",
        "Por qué importa: es la forma habitual de buscar en tus propios documentos antes de preguntarle a un modelo. «¿Cómo recupero mi plata?» puede encontrar la página «Política de reembolsos» aunque no compartan ninguna palabra importante.",
        "Cómo aplicarlo: dividí los documentos en pasajes que se entiendan solos, guardá el título y la fecha con cada uno, generá sus embeddings y, ante una pregunta, traé los pocos más cercanos. Combinalo con búsqueda por palabras cuando la gente busca códigos, nombres o términos exactos.",
        "Error común: echarle la culpa al prompt cuando se recuperó el pasaje equivocado. Mirá primero qué devolvió la búsqueda; si la respuesta no está ahí, ninguna redacción va a hacer que el modelo la encuentre.",
      ],
      pt: [
        "Definição: um modelo de embeddings transforma um texto em um vetor, uma longa lista de números. Textos com significado parecido ficam com vetores próximos entre si, e essa proximidade pode ser medida.",
        "Por que importa: é a forma habitual de buscar nos seus próprios documentos antes de perguntar a um modelo. “Como recebo meu dinheiro de volta?” pode encontrar a página “Política de reembolso” mesmo sem nenhuma palavra importante em comum.",
        "Como aplicar: divida os documentos em trechos que façam sentido sozinhos, guarde o título e a data com cada um, gere os embeddings e, diante de uma pergunta, recupere os poucos mais próximos. Combine com busca por palavras quando as pessoas procuram códigos, nomes ou termos exatos.",
        "Erro comum: culpar o prompt quando o trecho errado foi recuperado. Veja primeiro o que a busca devolveu; se a resposta não estiver ali, nenhuma redação fará o modelo encontrá-la.",
      ],
      zh: [
        "定义：嵌入模型把一段文本转换成向量，也就是一长串数字。含义相近的文本，其向量也彼此接近，而这种接近程度可以测量。",
        "为什么重要：这是在向模型提问之前搜索自有文档的常用方法。“怎么把钱退回来？”可以找到标题为“退款政策”的页面，尽管两者没有共同的关键词。",
        "如何应用：把文档切分成能独立理解的段落，为每段保留标题和日期，生成嵌入向量，提问时检索最接近的几段。如果用户会查找编号、名称或精确术语，请与关键词搜索结合使用。",
        "常见错误：检索到了错误的段落，却归咎于提示词。先看搜索返回了什么；如果答案不在其中，再怎么改措辞，模型也找不到。",
      ],
    },
    example: {
      purpose: "text",
      target: "claude",
      prompt: {
        en: `Answer the question using only the passages below.

<passages>
[1] (title, date) [text]
[2] (title, date) [text]
[3] (title, date) [text]
</passages>

Question: [question]

Rules:
- Cite the passage number after each claim.
- If two passages disagree, say so and prefer the newer one.
- If the passages do not contain the answer, reply "not in the documents".`,
        es: `Respondé la pregunta usando solo los pasajes de abajo.

<pasajes>
[1] (título, fecha) [texto]
[2] (título, fecha) [texto]
[3] (título, fecha) [texto]
</pasajes>

Pregunta: [pregunta]

Reglas:
- Citá el número de pasaje después de cada afirmación.
- Si dos pasajes se contradicen, decilo y preferí el más nuevo.
- Si los pasajes no tienen la respuesta, contestá "no está en los documentos".`,
        pt: `Responda à pergunta usando apenas os trechos abaixo.

<trechos>
[1] (título, data) [texto]
[2] (título, data) [texto]
[3] (título, data) [texto]
</trechos>

Pergunta: [pergunta]

Regras:
- Cite o número do trecho depois de cada afirmação.
- Se dois trechos se contradizem, diga isso e prefira o mais recente.
- Se os trechos não trazem a resposta, responda "não está nos documentos".`,
        zh: `只使用下面的段落回答问题。

<passages>
[1]（标题，日期）[文本]
[2]（标题，日期）[文本]
[3]（标题，日期）[文本]
</passages>

问题：[问题]

规则：
- 每个结论后注明段落编号。
- 如果两个段落相互矛盾，请指出，并优先采用较新的。
- 如果段落中没有答案，请回复“文档中没有”。`,
      },
    },
    faq: [
      {
        q: { en: "Do I need embeddings to chat with a document?", es: "¿Necesito embeddings para chatear con un documento?", pt: "Preciso de embeddings para conversar com um documento?", zh: "和文档对话需要用嵌入向量吗？" },
        a: {
          en: "Not if it fits in the model's context window: paste or attach it. Embeddings help when you have many documents, when they change often or when sending everything each time would cost too much.",
          es: "No, si entra en la ventana de contexto del modelo: pegalo o adjuntalo. Los embeddings sirven cuando hay muchos documentos, cuando cambian seguido o cuando mandar todo cada vez saldría demasiado caro.",
          pt: "Não, se ele couber na janela de contexto do modelo: cole ou anexe. Os embeddings ajudam quando há muitos documentos, quando eles mudam com frequência ou quando enviar tudo a cada vez sairia caro demais.",
          zh: "如果文档能放进模型的上下文窗口，就不需要：直接粘贴或上传即可。当文档很多、经常变化，或每次都发送全部内容成本太高时，嵌入向量才有用。",
        },
      },
      {
        q: { en: "Are embeddings the same as RAG?", es: "¿Los embeddings son lo mismo que RAG?", pt: "Embeddings são o mesmo que RAG?", zh: "嵌入向量和RAG是一回事吗？" },
        a: {
          en: "No. RAG is the whole method: retrieve relevant passages and answer from them. Embeddings are one way to do the retrieval step; keyword search or a database query can do it too.",
          es: "No. RAG es el método completo: recuperar pasajes relevantes y responder con ellos. Los embeddings son una forma de hacer la recuperación; también sirven una búsqueda por palabras o una consulta a una base de datos.",
          pt: "Não. RAG é o método completo: recuperar trechos relevantes e responder com base neles. Os embeddings são uma forma de fazer a recuperação; uma busca por palavras ou uma consulta ao banco de dados também serve.",
          zh: "不是。RAG是完整的方法：检索相关段落并据此回答。嵌入向量只是完成检索步骤的一种方式，关键词搜索或数据库查询同样可以。",
        },
      },
    ],
    relatedGuides: ["context-engineering", "ai-prompts-for-research"],
    relatedTerms: ["retrieval-augmented-generation", "context-window", "hallucinations"],
  },
  {
    slug: "fine-tuning",
    updated: U,
    title: { en: "Fine-tuning", es: "Fine-tuning (ajuste fino)", pt: "Fine-tuning (ajuste fino)", zh: "微调（Fine-tuning）" },
    description: {
      en: "Training an existing model further on your own examples so it learns a consistent behaviour, format or tone without long instructions in every prompt.",
      es: "Seguir entrenando un modelo existente con ejemplos propios para que aprenda un comportamiento, formato o tono constante sin instrucciones largas en cada prompt.",
      pt: "Continuar o treinamento de um modelo existente com exemplos próprios para que ele aprenda um comportamento, formato ou tom constante sem instruções longas em cada prompt.",
      zh: "用你自己的示例继续训练现有模型，让它学会稳定的行为、格式或语气，而不必在每条提示词中写长篇指令。",
    },
    body: {
      en: [
        "Definition: a base model already knows language in general. Fine-tuning shows it many pairs of input and ideal output, and adjusts its weights so that it answers in that style by default.",
        "Why it matters: it can give a small, cheap model a very steady format or tone in one narrow task, and it shortens prompts because the examples are no longer sent each time.",
        "How to apply it: try prompting first, then examples in the prompt, then retrieval. Consider fine-tuning only when you have a stable task, a few hundred good examples and a test set to prove that it beats the best prompt.",
        "Common mistake: using it to teach facts. Knowledge learned this way is hard to update and the model can still get it wrong; for facts that change, retrieve the document and put it in the prompt.",
      ],
      es: [
        "Definición: un modelo base ya sabe lenguaje en general. El fine-tuning le muestra muchos pares de entrada y salida ideal, y ajusta sus pesos para que responda en ese estilo por defecto.",
        "Por qué importa: puede darle a un modelo chico y barato un formato o un tono muy estable en una tarea acotada, y acorta los prompts porque los ejemplos ya no se mandan cada vez.",
        "Cómo aplicarlo: probá primero con el prompt, después con ejemplos dentro del prompt y después con recuperación de documentos. Pensá en fine-tuning solo si la tarea es estable, tenés unos cientos de ejemplos buenos y un set de prueba que demuestre que le gana al mejor prompt.",
        "Error común: usarlo para enseñar datos. Lo que se aprende así es difícil de actualizar y el modelo igual puede equivocarse; para datos que cambian, recuperá el documento y ponelo en el prompt.",
      ],
      pt: [
        "Definição: um modelo base já conhece a linguagem em geral. O fine-tuning mostra a ele muitos pares de entrada e saída ideal e ajusta seus pesos para que responda nesse estilo por padrão.",
        "Por que importa: pode dar a um modelo pequeno e barato um formato ou tom muito estável em uma tarefa específica, e encurta os prompts porque os exemplos deixam de ser enviados a cada vez.",
        "Como aplicar: tente primeiro com o prompt, depois com exemplos no prompt e depois com recuperação de documentos. Considere o fine-tuning só se a tarefa for estável, houver algumas centenas de bons exemplos e um conjunto de teste que prove que ele supera o melhor prompt.",
        "Erro comum: usá-lo para ensinar fatos. O que se aprende assim é difícil de atualizar, e o modelo ainda pode errar; para fatos que mudam, recupere o documento e coloque-o no prompt.",
      ],
      zh: [
        "定义：基础模型已经掌握了通用语言能力。微调会向它展示大量“输入与理想输出”的配对，并调整其权重，使它默认以这种风格回答。",
        "为什么重要：它能让一个小而便宜的模型在某项具体任务上保持非常稳定的格式或语气，并且因为不必每次发送示例，提示词也更短。",
        "如何应用：先尝试优化提示词，再尝试在提示词中加入示例，然后尝试检索。只有当任务稳定、拥有几百个高质量示例，并且有测试集能证明它优于最好的提示词时，才考虑微调。",
        "常见错误：用微调来教授事实。这样学到的知识很难更新，模型仍可能出错；对于会变化的事实，应检索文档并放进提示词。",
      ],
    },
    example: {
      purpose: "data",
      target: "gpt",
      prompt: {
        en: `Help me decide whether I need fine-tuning.

Task: [what the model must do]
Current prompt: """[paste]"""
Ten real inputs with the ideal output: [paste]
What fails today: [format, tone, accuracy, cost]

1. Say which failures a better prompt or examples could fix, and write that prompt.
2. Say which ones need documents in the context instead.
3. Only for what is left, say whether fine-tuning is justified and how many examples I would need.`,
        es: `Ayudame a decidir si necesito fine-tuning.

Tarea: [qué tiene que hacer el modelo]
Prompt actual: """[pegá]"""
Diez entradas reales con su salida ideal: [pegá]
Qué falla hoy: [formato, tono, precisión, costo]

1. Decí qué fallas se arreglan con un mejor prompt o con ejemplos, y escribí ese prompt.
2. Decí cuáles necesitan documentos en el contexto.
3. Solo para lo que quede, decí si se justifica el fine-tuning y cuántos ejemplos necesitaría.`,
        pt: `Ajude-me a decidir se preciso de fine-tuning.

Tarefa: [o que o modelo precisa fazer]
Prompt atual: """[cole aqui]"""
Dez entradas reais com a saída ideal: [cole aqui]
O que falha hoje: [formato, tom, precisão, custo]

1. Diga quais falhas um prompt melhor ou exemplos resolveriam e escreva esse prompt.
2. Diga quais precisam de documentos no contexto.
3. Só para o que sobrar, diga se o fine-tuning se justifica e quantos exemplos eu precisaria.`,
        zh: `帮我判断是否需要微调。

任务：[模型要做什么]
当前提示词："""[粘贴]"""
十个真实输入及其理想输出：[粘贴]
目前的问题：[格式、语气、准确性、成本]

1. 说明哪些问题可以通过更好的提示词或示例解决，并写出该提示词。
2. 说明哪些问题需要在上下文中加入文档。
3. 仅针对剩下的问题，说明是否值得微调，以及需要多少示例。`,
      },
    },
    faq: [
      {
        q: { en: "Is fine-tuning better than a good prompt?", es: "¿El fine-tuning es mejor que un buen prompt?", pt: "O fine-tuning é melhor que um bom prompt?", zh: "微调比好的提示词更好吗？" },
        a: {
          en: "Not by default. A clear prompt with two or three examples solves most formatting and tone problems, can be changed in a minute and works with a newer model the day it comes out.",
          es: "No por defecto. Un prompt claro con dos o tres ejemplos resuelve la mayoría de los problemas de formato y tono, se cambia en un minuto y funciona con un modelo más nuevo el día que sale.",
          pt: "Não por padrão. Um prompt claro com dois ou três exemplos resolve a maioria dos problemas de formato e tom, pode ser alterado em um minuto e funciona com um modelo mais novo no dia em que ele sai.",
          zh: "并非天然更好。清晰的提示词加上两三个示例就能解决大多数格式和语气问题，一分钟就能修改，而且新模型发布当天即可使用。",
        },
      },
      {
        q: { en: "Can I fine-tune ChatGPT, Claude or Gemini?", es: "¿Puedo hacer fine-tuning de ChatGPT, Claude o Gemini?", pt: "Posso fazer fine-tuning do ChatGPT, do Claude ou do Gemini?", zh: "可以微调ChatGPT、Claude或Gemini吗？" },
        a: {
          en: "Not in the chat apps. Some models can be fine-tuned through an API or a cloud platform, and the list changes often, so check the provider's documentation. Open-weight models can be tuned on your own hardware.",
          es: "En las apps de chat, no. Algunos modelos se pueden ajustar por API o en una plataforma de nube, y la lista cambia seguido, así que mirá la documentación del proveedor. Los modelos de pesos abiertos se pueden ajustar en tu propio equipo.",
          pt: "Nos aplicativos de chat, não. Alguns modelos podem ser ajustados por API ou em uma plataforma de nuvem, e a lista muda com frequência, então confira a documentação do provedor. Modelos de pesos abertos podem ser ajustados no seu próprio equipamento.",
          zh: "聊天应用中不行。部分模型可以通过API或云平台进行微调，名单经常变化，请查看提供商的文档。开放权重的模型可以在自己的硬件上微调。",
        },
      },
    ],
    relatedGuides: ["few-shot-prompting", "test-prompt-across-models", "prompt-debugging"],
    relatedTerms: ["few-shot", "retrieval-augmented-generation", "evaluation"],
  },
];
