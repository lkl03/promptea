// lib/seo/content/pricingPage.ts
//
// v2.1.2 — the copy of /models/pricing, shared by the page, its markdown twin
// and its JSON-LD. The numbers are not here: they come from lib/modelPrices.ts.

import type { Locale } from "../site";

type L<T = string> = Record<Locale, T>;

export const PRICING_SLUG = "pricing";

export const PRICING = {
  crumb: { en: "Pricing", es: "Precios", pt: "Preços", zh: "价格" } as L,
  metaTitle: {
    en: "AI API pricing: GPT, Claude, Gemini and more",
    es: "Precios de APIs de IA: GPT, Claude, Gemini y más",
    pt: "Preços de APIs de IA: GPT, Claude, Gemini e mais",
    zh: "AI API价格对比：GPT、Claude、Gemini等",
  } as L,
  h1: { en: "What each AI model costs", es: "Cuánto cuesta cada modelo de IA", pt: "Quanto custa cada modelo de IA", zh: "每个AI模型的价格" } as L,
  description: {
    en: "API list prices per million tokens for the current GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax and Doubao models: input, cached input and output, each with its official source and date.",
    es: "Precios de lista de las APIs por millón de tokens para los modelos vigentes de GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax y Doubao: entrada, entrada en caché y salida, con fuente oficial y fecha.",
    pt: "Preços de tabela das APIs por milhão de tokens para os modelos atuais de GPT, Claude, Gemini, Grok, DeepSeek, Kimi, Qwen, GLM, MiniMax e Doubao: entrada, entrada em cache e saída, com fonte oficial e data.",
    zh: "GPT、Claude、Gemini、Grok、DeepSeek、Kimi、Qwen、GLM、MiniMax和Doubao当前模型的API标价（每百万token）：输入、缓存输入和输出，均附官方来源和日期。",
  } as L,
  cols: {
    model: { en: "Model", es: "Modelo", pt: "Modelo", zh: "模型" } as L,
    input: { en: "Input", es: "Entrada", pt: "Entrada", zh: "输入" } as L,
    cached: { en: "Cached input", es: "Entrada en caché", pt: "Entrada em cache", zh: "缓存输入" } as L,
    output: { en: "Output", es: "Salida", pt: "Saída", zh: "输出" } as L,
    sample: { en: "1,000 requests", es: "1.000 pedidos", pt: "1.000 pedidos", zh: "1,000次请求" } as L,
  },
  tableTitle: { en: "Prices per million tokens", es: "Precios por millón de tokens", pt: "Preços por milhão de tokens", zh: "每百万token价格" } as L,
  tableNote: {
    en: "Standard list prices in US dollars (Doubao in yuan), before taxes and discounts. “1,000 requests” is our own calculation: 1,000 tokens in and 500 out per request, without cache.",
    es: "Precios de lista estándar en dólares (Doubao, en yuanes), sin impuestos ni descuentos. «1.000 pedidos» es un cálculo nuestro: 1.000 tokens de entrada y 500 de salida por pedido, sin caché.",
    pt: "Preços de tabela padrão em dólares (Doubao, em yuans), sem impostos nem descontos. “1.000 pedidos” é um cálculo nosso: 1.000 tokens de entrada e 500 de saída por pedido, sem cache.",
    zh: "标准标价，单位为美元（Doubao为人民币），不含税费和折扣。“1,000次请求”是我们的计算：每次请求1,000个输入token、500个输出token，不使用缓存。",
  } as L,
  otherRates: { en: "Other rates (input / cached / output)", es: "Otras tarifas (entrada / caché / salida)", pt: "Outras tarifas (entrada / cache / saída)", zh: "其他费率（输入 / 缓存 / 输出）" } as L,
  source: { en: "official source", es: "fuente oficial", pt: "fonte oficial", zh: "官方来源" } as L,
  perplexity: {
    en: "Perplexity is not in the table: its Agent API charges the tokens of the model each effort level runs on, plus a fee per search and tool call.",
    es: "Perplexity no está en la tabla: su Agent API cobra los tokens del modelo que usa cada nivel de esfuerzo, más un cargo por búsqueda y por uso de herramientas.",
    pt: "A Perplexity não está na tabela: a Agent API cobra os tokens do modelo usado em cada nível de esforço, mais uma taxa por busca e por uso de ferramentas.",
    zh: "表中没有Perplexity：它的Agent API按各effort级别所用模型的token收费，另外按每次搜索和工具调用收费。",
  } as L,
  howTitle: { en: "How to read these prices", es: "Cómo leer estos precios", pt: "Como ler estes preços", zh: "如何看懂这些价格" } as L,
  how: {
    en: [
      "Output usually costs three to five times more than input, so a long answer weighs more on the bill than a long prompt. Asking for a shorter format is often the quickest saving.",
      "Reasoning models bill their thinking as output tokens, even when you do not see it. The same prompt can cost several times more at a high effort level than at a low one.",
      "Cached input is the discounted rate for the part of a prompt that repeats between requests. Put what never changes (instructions, examples, documents) first and what changes last.",
      "Some models charge more above a prompt size or at certain hours. Those rates are listed under each model that has them.",
      "A token is not the same amount of text in every model: tokenizers differ, so compare the cost of a real task and not only the price per million.",
    ],
    es: [
      "La salida suele costar entre tres y cinco veces más que la entrada, así que una respuesta larga pesa más en la cuenta que un prompt largo. Pedir un formato más corto suele ser el ahorro más rápido.",
      "Los modelos que razonan cobran ese razonamiento como tokens de salida, aunque no lo veas. El mismo prompt puede costar varias veces más con esfuerzo alto que con esfuerzo bajo.",
      "La entrada en caché es la tarifa con descuento para la parte del prompt que se repite entre pedidos. Poné primero lo que nunca cambia (instrucciones, ejemplos, documentos) y al final lo que cambia.",
      "Algunos modelos cobran más a partir de cierto tamaño de prompt o en ciertos horarios. Esas tarifas figuran debajo de cada modelo que las tiene.",
      "Un token no equivale a la misma cantidad de texto en todos los modelos: los tokenizadores son distintos, así que compará el costo de una tarea real y no solo el precio por millón.",
    ],
    pt: [
      "A saída costuma custar de três a cinco vezes mais que a entrada, então uma resposta longa pesa mais na conta do que um prompt longo. Pedir um formato mais curto costuma ser a economia mais rápida.",
      "Os modelos de raciocínio cobram esse raciocínio como tokens de saída, mesmo quando você não o vê. O mesmo prompt pode custar várias vezes mais com esforço alto do que com esforço baixo.",
      "A entrada em cache é a tarifa com desconto para a parte do prompt que se repete entre pedidos. Coloque primeiro o que nunca muda (instruções, exemplos, documentos) e no final o que muda.",
      "Alguns modelos cobram mais acima de certo tamanho de prompt ou em certos horários. Essas tarifas aparecem embaixo de cada modelo que as tem.",
      "Um token não equivale à mesma quantidade de texto em todos os modelos: os tokenizadores são diferentes, então compare o custo de uma tarefa real, e não só o preço por milhão.",
    ],
    zh: [
      "输出通常比输入贵三到五倍，所以长回答比长提示词更影响账单。要求更短的格式往往是最快的省钱方法。",
      "推理模型会把思考过程按输出token计费，即使你看不到它。同一条提示词在高effort下的费用可能是低effort的好几倍。",
      "缓存输入是对请求之间重复的提示词部分给出的优惠价。把不变的内容（指令、示例、文档）放在前面，把变化的内容放在最后。",
      "有些模型在提示词超过一定长度或在特定时段收费更高。这些费率列在相应模型的下方。",
      "一个token在不同模型中代表的文本量并不相同：分词器各不相同，所以要比较真实任务的成本，而不只是每百万token的价格。",
    ],
  } as L<string[]>,
  faqTitle: { en: "Frequently asked questions", es: "Preguntas frecuentes", pt: "Perguntas frequentes", zh: "常见问题" } as L,
  faq: [
    {
      q: { en: "Do I pay these prices in ChatGPT, Claude or Gemini?", es: "¿Pago estos precios en ChatGPT, Claude o Gemini?", pt: "Eu pago estes preços no ChatGPT, no Claude ou no Gemini?", zh: "在ChatGPT、Claude或Gemini里使用也按这些价格付费吗？" },
      a: {
        en: "No. The chat apps are free or charge a monthly subscription. These prices are for the API, the way developers connect a model to their own app, script or agent, where you pay for the tokens you use.",
        es: "No. Las apps de chat son gratis o cobran una suscripción mensual. Estos precios son los de la API, la forma en que los desarrolladores conectan un modelo a su app, script o agente, donde se paga por los tokens que se usan.",
        pt: "Não. Os aplicativos de chat são gratuitos ou cobram uma assinatura mensal. Estes preços são da API, a forma como desenvolvedores conectam um modelo ao próprio app, script ou agente, em que se paga pelos tokens usados.",
        zh: "不是。聊天应用要么免费，要么按月订阅。这里的价格针对API，也就是开发者把模型接入自己的应用、脚本或智能体的方式，按实际使用的token付费。",
      },
    },
    {
      q: { en: "Which AI model is the cheapest?", es: "¿Cuál es el modelo de IA más barato?", pt: "Qual é o modelo de IA mais barato?", zh: "哪个AI模型最便宜？" },
      a: {
        en: "The small, fast models: the “1,000 requests” column shows the difference at a glance. The cheapest model per token is not always the cheapest per task, because a weaker model can need longer prompts, retries or a human fix. Test two or three on your own task before choosing.",
        es: "Los modelos chicos y rápidos: la columna «1.000 pedidos» muestra la diferencia de un vistazo. El más barato por token no siempre es el más barato por tarea, porque un modelo más flojo puede necesitar prompts más largos, reintentos o una corrección humana. Probá dos o tres con tu propia tarea antes de elegir.",
        pt: "Os modelos pequenos e rápidos: a coluna “1.000 pedidos” mostra a diferença rapidamente. O mais barato por token nem sempre é o mais barato por tarefa, porque um modelo mais fraco pode exigir prompts mais longos, novas tentativas ou correção humana. Teste dois ou três na sua própria tarefa antes de escolher.",
        zh: "小而快的模型：“1,000次请求”一列可以一眼看出差别。按token最便宜的模型，按任务算不一定最便宜，因为较弱的模型可能需要更长的提示词、重试或人工修正。选择之前，先用自己的任务测试两三个模型。",
      },
    },
    {
      q: { en: "How often are these prices checked?", es: "¿Cada cuánto se revisan estos precios?", pt: "Com que frequência estes preços são verificados?", zh: "这些价格多久核实一次？" },
      a: {
        en: "With every model update on Promptea. The date of the last check is at the top of the page and every model links to the provider's own page, which is the one that counts if the two ever differ.",
        es: "Con cada actualización de modelos de Promptea. La fecha de la última revisión está arriba en la página y cada modelo enlaza a la página del proveedor, que es la que vale si alguna vez no coinciden.",
        pt: "A cada atualização de modelos do Promptea. A data da última verificação está no topo da página, e cada modelo tem um link para a página do provedor, que é a que vale se houver diferença.",
        zh: "每次Promptea更新模型时都会核实。最近一次核实的日期在页面顶部，每个模型都链接到提供商自己的页面；如有出入，以提供商页面为准。",
      },
    },
  ] as Array<{ q: L; a: L }>,
  next: {
    title: { en: "Spend less for the same result", es: "Gastar menos por el mismo resultado", pt: "Gastar menos pelo mesmo resultado", zh: "花更少的钱，得到同样的结果" } as L,
    links: [
      { path: "/guides/reduce-ai-api-costs", label: { en: "How to cut your AI API bill", es: "Cómo bajar el gasto en APIs de IA", pt: "Como reduzir a conta das APIs de IA", zh: "如何降低AI API费用" } as L },
      { path: "/glossary/prompt-caching", label: { en: "What prompt caching is", es: "Qué es el prompt caching", pt: "O que é prompt caching", zh: "什么是提示词缓存" } as L },
      { path: "/glossary/reasoning-effort", label: { en: "What reasoning effort is", es: "Qué es el esfuerzo de razonamiento", pt: "O que é esforço de raciocínio", zh: "什么是推理强度" } as L },
      { path: "/benchmarks", label: { en: "AI model benchmarks", es: "Benchmarks de modelos de IA", pt: "Benchmarks de modelos de IA", zh: "AI模型基准测试" } as L },
      { path: "/best-ai", label: { en: "Find the best AI for your task", es: "Encontrar la mejor IA para tu tarea", pt: "Encontrar a melhor IA para a sua tarefa", zh: "为你的任务找到最合适的AI" } as L },
    ],
  },
} as const;
