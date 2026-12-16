// lib/seo/content/chineseModels.ts
//
// v1.8.6 — model pages and prompt guides for Qwen (Alibaba Cloud), GLM (Z.ai /
// Zhipu AI), MiniMax and Doubao (ByteDance / Volcengine Ark), built the same way
// as the Kimi and DeepSeek ones. Every product fact here comes from the
// provider's own documentation, checked on 2026-11-14 (the registry entries in
// lib/models.ts carry the exact source URL of each model):
//
//   Qwen     alibabacloud.com/help/en/model-studio (models, prompt-engineering-guide,
//            deep-thinking, json-mode, web-search)
//   GLM      docs.z.ai (glm-5.3, glm-5.3-flash, struct-output) and
//            docs.bigmodel.cn/cn/best-practice/prompt-engineering-general
//   MiniMax  platform.minimax.io/docs (models-intro, text-m3-function-call)
//   Doubao   docs.volcengine.com/docs/82379/1330310 (models) and
//            docs/ark/deep-thinking, docs/ark/structured-output-beta
//
// Guides are written in English, Spanish and Chinese (v1.8.7); Portuguese readers
// get the English text (guideLang() falls back when the pt title equals the en
// one), like other guides that are not translated yet.

import type { Locale } from "../site";
import type { Guide } from "./guides";
import type { ModelPage } from "./models";

type L = Record<Locale, string>;
/** English + Spanish + Chinese; Portuguese shows the English original (see guideLang) until translated. */
const enEsZh = (en: string, es: string, zh: string): L => ({ en, es, pt: en, zh });
const enEsZhList = (en: string[], es: string[], zh: string[]): Record<Locale, string[]> => ({ en, es, pt: en, zh });

const UPDATED = "2026-11-14";
/** 2026-12-15: Qwen4 Max, GLM-5.4 and MiniMax-M4 replaced the previous flagships in the copy. */
const UPDATED_DEC = "2026-12-15";

// ---------------------------------------------------------------------------
// Model pages (/models/<slug>), all four languages
// ---------------------------------------------------------------------------

export const CHINESE_MODEL_PAGES: ModelPage[] = [
  {
    slug: "qwen",
    title: {
      en: "Prompts for Qwen: clear sections, delimiters and one example",
      es: "Prompts para Qwen: secciones claras, delimitadores y un ejemplo",
      pt: "Prompts para Qwen: seções claras, delimitadores e um exemplo",
      zh: "通义千问（Qwen）提示词：分段清晰、用好分隔符、附一个示例",
    },
    description: {
      en: "How to prompt Qwen4 Max, Qwen3.7 Plus and Qwen3.8 Flash on Alibaba Cloud Model Studio: the section framework Alibaba recommends, ### delimiters, examples and JSON mode.",
      es: "Cómo promptear Qwen4 Max, Qwen3.7 Plus y Qwen3.8 Flash en Alibaba Cloud Model Studio: el esquema de secciones que recomienda Alibaba, delimitadores ###, ejemplos y modo JSON.",
      pt: "Como escrever prompts para Qwen4 Max, Qwen3.7 Plus e Qwen3.8 Flash no Alibaba Cloud Model Studio: o esquema de seções que a Alibaba recomenda, delimitadores ###, exemplos e modo JSON.",
      zh: "如何在阿里云百炼（Model Studio）上为Qwen4 Max、Qwen3.7 Plus和Qwen3.8 Flash编写提示词：Alibaba推荐的分段框架、###分隔符、示例和JSON模式。",
    },
    bullets: {
      en: [
        "Alibaba's prompt guide suggests six parts: context, objective, style, tone, audience and response (the exact output form). Drop the ones a task does not need.",
        "Mark blocks of material with distinctive delimiters such as ### or ===, so the model can tell instructions from the text it should work on.",
        "Add an example of the output when you can: Alibaba says examples make answers more consistent, and a format template plus sample data works best for structured output.",
        "For JSON mode (json_object) the word 'JSON' must appear in the prompt or the API returns an error; json_schema with strict enforces a schema.",
      ],
      es: [
        "La guía de prompts de Alibaba propone seis partes: contexto, objetivo, estilo, tono, audiencia y respuesta (la forma exacta de la salida). Sacá las que la tarea no necesita.",
        "Marcá los bloques de material con delimitadores bien distintos como ### o ===, para que el modelo distinga las instrucciones del texto sobre el que trabaja.",
        "Sumá un ejemplo de la salida cuando puedas: según Alibaba, los ejemplos hacen las respuestas más consistentes, y para salida estructurada lo que mejor funciona es una plantilla de formato con datos de ejemplo.",
        "En modo JSON (json_object) la palabra 'JSON' tiene que aparecer en el prompt o la API devuelve un error; json_schema con strict obliga a respetar un esquema.",
      ],
      pt: [
        "O guia de prompts da Alibaba propõe seis partes: contexto, objetivo, estilo, tom, público e resposta (o formato exato da saída). Tire as que a tarefa não precisa.",
        "Marque os blocos de material com delimitadores bem distintos, como ### ou ===, para o modelo separar as instruções do texto em que vai trabalhar.",
        "Inclua um exemplo da saída quando puder: segundo a Alibaba, exemplos deixam as respostas mais consistentes, e para saída estruturada o que funciona melhor é um modelo de formato com dados de exemplo.",
        "No modo JSON (json_object) a palavra 'JSON' precisa aparecer no prompt, senão a API retorna erro; json_schema com strict obriga a seguir um esquema.",
      ],
      zh: [
        "Alibaba的提示词指南建议分成六个部分：背景、目标、风格、语气、受众和回复（输出的具体形式）。任务用不到的部分可以删掉。",
        "用###或===这类醒目的分隔符标出各段材料，让模型分清哪些是指令、哪些是要处理的文本。",
        "尽量附上一个输出示例：Alibaba表示，示例能让回答更一致；对于结构化输出，格式模板加示例数据的效果最好。",
        "使用JSON模式（json_object）时，提示词中必须出现“JSON”一词，否则API会返回错误；json_schema配合strict会强制遵循schema。",
      ],
    },
    templates: [
      {
        title: { en: "Six-part brief", es: "Brief en seis partes", pt: "Briefing em seis partes", zh: "六段式需求说明" },
        purpose: "text",
        prompt: {
          en: `### Context
[background the model needs]
### Objective
[the one task to complete]
### Style
[e.g. a product manager's status note]
### Tone
[e.g. plain, direct]
### Audience
[who reads it and what they already know]
### Response
[exact format: e.g. 5 bullets, max 15 words each]`,
          es: `### Contexto
[lo que el modelo necesita saber]
### Objetivo
[la única tarea a completar]
### Estilo
[ej.: nota de estado de un product manager]
### Tono
[ej.: simple, directo]
### Audiencia
[quién lo lee y qué sabe ya]
### Respuesta
[formato exacto: ej. 5 viñetas, máximo 15 palabras cada una]`,
          pt: `### Contexto
[o que o modelo precisa saber]
### Objetivo
[a única tarefa a cumprir]
### Estilo
[ex.: nota de status de um product manager]
### Tom
[ex.: simples, direto]
### Público
[quem lê e o que já sabe]
### Resposta
[formato exato: ex. 5 tópicos, no máximo 15 palavras cada]`,
          zh: `### 背景
[模型需要了解的背景信息]
### 目标
[要完成的唯一任务]
### 风格
[例如：产品经理写的进度说明]
### 语气
[例如：朴实、直接]
### 受众
[谁来读，他们已经知道什么]
### 回复
[确切格式：例如5个要点，每条不超过15个字]`,
        },
      },
      {
        title: { en: "JSON extraction (json_object mode)", es: "Extracción a JSON (modo json_object)", pt: "Extração para JSON (modo json_object)", zh: "JSON提取（json_object模式）" },
        purpose: "data",
        prompt: {
          en: `Extract the fields below from the text and return JSON only.
Fields: "name" (string), "company" (string or null), "email" (string or null).
If a field is missing, use null; do not guess.
Example: {"name": "Ana Ruiz", "company": "Tasklight", "email": null}
###
[paste the text here]
###`,
          es: `Extraé los campos de abajo del texto y devolvé solo JSON.
Campos: "name" (string), "company" (string o null), "email" (string o null).
Si falta un campo, usá null; no adivines.
Ejemplo: {"name": "Ana Ruiz", "company": "Tasklight", "email": null}
###
[pegá el texto acá]
###`,
          pt: `Extraia os campos abaixo do texto e retorne só JSON.
Campos: "name" (string), "company" (string ou null), "email" (string ou null).
Se faltar um campo, use null; não invente.
Exemplo: {"name": "Ana Ruiz", "company": "Tasklight", "email": null}
###
[cole o texto aqui]
###`,
          zh: `从下面的文本中提取以下字段，只返回JSON。
字段："name"（string）、"company"（string或null）、"email"（string或null）。
如果某个字段缺失，填null，不要猜测。
示例：{"name": "Ana Ruiz", "company": "Tasklight", "email": null}
###
[在这里粘贴文本]
###`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Which Qwen model should I pick?", es: "¿Qué modelo de Qwen elijo?", pt: "Qual modelo do Qwen eu escolho?", zh: "该选哪个Qwen模型？" },
        a: {
          en: "Alibaba calls Qwen3.7 Plus the recommended starting point (capability and cost in balance). Use Qwen4 Max for the hardest reasoning and long multimodal inputs, and Qwen3.8 Flash for short, high-volume tasks.",
          es: "Alibaba presenta a Qwen3.7 Plus como el punto de partida recomendado (equilibra capacidad y costo). Usá Qwen4 Max para el razonamiento más difícil y entradas multimodales largas, y Qwen3.8 Flash para tareas cortas de alto volumen.",
          pt: "A Alibaba apresenta o Qwen3.7 Plus como o ponto de partida recomendado (equilibra capacidade e custo). Use o Qwen4 Max para o raciocínio mais difícil e entradas multimodais longas, e o Qwen3.8 Flash para tarefas curtas e de alto volume.",
          zh: "Alibaba把Qwen3.7 Plus列为推荐的入门选择（能力与成本兼顾）。最难的推理和较长的多模态输入用Qwen4 Max，简短且调用量大的任务用Qwen3.8 Flash。",
        },
      },
      {
        q: { en: "Should I turn thinking off?", es: "¿Conviene apagar el razonamiento?", pt: "Vale a pena desligar o raciocínio?", zh: "要不要关闭思考模式？" },
        a: {
          en: "Thinking is on by default. Turn it off (enable_thinking: false) for quick, simple answers, or cap it with thinking_budget; keep it on for reasoning, math and code.",
          es: "El razonamiento viene activado. Apagalo (enable_thinking: false) para respuestas simples y rápidas, o limitalo con thinking_budget; dejalo activo para razonamiento, matemática y código.",
          pt: "O raciocínio vem ligado. Desligue (enable_thinking: false) para respostas simples e rápidas, ou limite com thinking_budget; deixe ligado para raciocínio, matemática e código.",
          zh: "思考模式默认开启。需要快速、简单的回答时可以关闭（enable_thinking: false），或用thinking_budget设定上限；推理、数学和代码任务建议保持开启。",
        },
      },
    ],
  },
  {
    slug: "glm",
    title: {
      en: "Prompts for GLM: constraints first, no inflated roles",
      es: "Prompts para GLM: restricciones primero, sin roles inflados",
      pt: "Prompts para GLM: restrições primeiro, sem papéis inflados",
      zh: "智谱GLM提示词：约束先行，不要夸大角色",
    },
    description: {
      en: "How to prompt GLM-5.4 and GLM-5.3 Flash from Z.ai (Zhipu AI): always-on reasoning, key constraints early, roles that serve the task and JSON with explicit fields.",
      es: "Cómo promptear GLM-5.4 y GLM-5.3 Flash de Z.ai (Zhipu AI): razonamiento siempre activo, restricciones clave al principio, roles al servicio de la tarea y JSON con campos explícitos.",
      pt: "Como escrever prompts para GLM-5.4 e GLM-5.3 Flash da Z.ai (Zhipu AI): raciocínio sempre ligado, restrições-chave no começo, papéis a serviço da tarefa e JSON com campos explícitos.",
      zh: "如何为Z.ai（智谱AI）的GLM-5.4和GLM-5.3 Flash编写提示词：推理始终开启，关键约束尽早给出，角色要服务于任务，JSON要写明字段。",
    },
    bullets: {
      en: [
        "Zhipu's prompt guide says to give the important constraints you already know as early as possible, not as an afterthought at the end.",
        "A role should serve the task: skip titles like 'world-class expert'. A role does not replace the task description, the source material or the criteria to check the answer.",
        "Use tags or delimiters named after what they contain, consistently, so the model separates the rules it must follow from the material it must process.",
        "GLM-5.4 always reasons and reads text, images, video and files; choose reasoning_effort (low, high or max), and lower it if it overthinks a simple task.",
      ],
      es: [
        "La guía de prompts de Zhipu dice que des las restricciones importantes que ya conocés lo antes posible, no como un agregado al final.",
        "Un rol tiene que servir a la tarea: evitá títulos como 'experto de nivel mundial'. El rol no reemplaza la descripción de la tarea, el material fuente ni los criterios para verificar la respuesta.",
        "Usá etiquetas o delimitadores con el nombre de lo que contienen, siempre iguales, para que el modelo separe las reglas que debe seguir del material que debe procesar.",
        "GLM-5.4 siempre razona y lee texto, imágenes, video y archivos; elegí reasoning_effort (low, high o max) y bajalo si piensa de más en una tarea simple.",
      ],
      pt: [
        "O guia de prompts da Zhipu diz para dar as restrições importantes que você já conhece o mais cedo possível, e não como um acréscimo no final.",
        "Um papel deve servir à tarefa: evite títulos como 'especialista de nível mundial'. O papel não substitui a descrição da tarefa, o material-fonte nem os critérios para conferir a resposta.",
        "Use tags ou delimitadores com o nome do que contêm, sempre iguais, para o modelo separar as regras que deve seguir do material que deve processar.",
        "O GLM-5.4 sempre raciocina e lê texto, imagens, vídeo e arquivos; escolha reasoning_effort (low, high ou max) e reduza-o se ele pensar demais em uma tarefa simples.",
      ],
      zh: [
        "智谱的提示词指南建议，把你已知的重要约束尽早写出来，而不是在结尾顺带补充。",
        "角色要服务于任务：别用“世界级专家”这类头衔。角色代替不了任务描述、原始材料和检验答案的标准。",
        "用按内容命名的标签或分隔符，并保持前后一致，让模型把必须遵守的规则和需要处理的材料区分开。",
        "GLM-5.4始终进行推理，可读取文本、图片、视频和文件；可以选择reasoning_effort（low、high或max），如果它在简单任务上想得太多，就调低。",
      ],
    },
    templates: [
      {
        title: { en: "Constraints-first task", es: "Tarea con restricciones primero", pt: "Tarefa com restrições primeiro", zh: "约束先行的任务" },
        purpose: "text",
        prompt: {
          en: `Constraints (apply to everything below):
- Audience: [who]
- Length: [limit]
- Must not: [what to avoid]

Task: [what to produce]

<source>
[material to work on]
</source>

Done when: [how to check the answer]`,
          es: `Restricciones (valen para todo lo que sigue):
- Audiencia: [quién]
- Largo: [límite]
- No debe: [qué evitar]

Tarea: [qué producir]

<fuente>
[material sobre el que trabajar]
</fuente>

Listo cuando: [cómo verificar la respuesta]`,
          pt: `Restrições (valem para tudo o que vem abaixo):
- Público: [quem]
- Tamanho: [limite]
- Não deve: [o que evitar]

Tarefa: [o que produzir]

<fonte>
[material a ser trabalhado]
</fonte>

Pronto quando: [como conferir a resposta]`,
          zh: `约束（适用于以下全部内容）：
- 受众：[谁]
- 篇幅：[上限]
- 不得：[要避免什么]

任务：[要产出什么]

<source>
[要处理的材料]
</source>

完成标准：[如何检验答案]`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Can I turn GLM-5.4's reasoning off?", es: "¿Se puede apagar el razonamiento de GLM-5.4?", pt: "Dá para desligar o raciocínio do GLM-5.4?", zh: "可以关闭GLM-5.4的推理吗？" },
        a: {
          en: "No. Z.ai's docs say disabling reasoning is no longer supported; set reasoning_effort to low for quick tasks instead (the default is max).",
          es: "No. La documentación de Z.ai dice que ya no se puede desactivar; para tareas rápidas poné reasoning_effort en low (el valor por defecto es max).",
          pt: "Não. A documentação da Z.ai diz que não é mais possível desativar; para tarefas rápidas use reasoning_effort low (o padrão é max).",
          zh: "不可以。Z.ai的文档说明已不再支持关闭推理；处理快速任务时，可以把reasoning_effort设为low（默认值为max）。",
        },
      },
      {
        q: { en: "Is asking for 'JSON' enough?", es: "¿Alcanza con pedir 'JSON'?", pt: "Basta pedir 'JSON'?", zh: "只要求输出“JSON”就够了吗？" },
        a: {
          en: "No. Zhipu's guide asks you to define the structure, what each field means and which values it allows, and to keep validating the result in your application.",
          es: "No. La guía de Zhipu pide definir la estructura, qué significa cada campo y qué valores admite, y seguir validando el resultado en tu aplicación.",
          pt: "Não. O guia da Zhipu pede para definir a estrutura, o que cada campo significa e quais valores aceita, e continuar validando o resultado na sua aplicação.",
          zh: "不够。智谱的指南要求你定义结构、每个字段的含义和允许的取值，并且仍要在你的应用中校验结果。",
        },
      },
    ],
  },
  {
    slug: "minimax",
    title: {
      en: "Prompts for MiniMax: coding and agent tasks with clear checks",
      es: "Prompts para MiniMax: código y agentes con verificaciones claras",
      pt: "Prompts para MiniMax: código e agentes com verificações claras",
      zh: "MiniMax提示词：编程与智能体任务，检验标准要明确",
    },
    description: {
      en: "How to prompt MiniMax-M4 and MiniMax-M3.1 Flash: models for coding and agents with 1M context, fixed sampling, and tool loops that must send the full response back.",
      es: "Cómo promptear MiniMax-M4 y MiniMax-M3.1 Flash: modelos para código y agentes con contexto de 1M, muestreo fijo y loops de herramientas que deben devolver la respuesta completa.",
      pt: "Como escrever prompts para MiniMax-M4 e MiniMax-M3.1 Flash: modelos para código e agentes com contexto de 1M, amostragem fixa e loops de ferramentas que devem devolver a resposta completa.",
      zh: "如何为MiniMax-M4和MiniMax-M3.1 Flash编写提示词：它们面向编程和智能体，拥有1M上下文，采样参数固定，工具调用循环中必须回传完整响应。",
    },
    bullets: {
      en: [
        "MiniMax aims both models at coding and agents: give repository context, concrete acceptance criteria and the command that proves the change works.",
        "Temperature and top_p are fixed (MiniMax always uses 1 and 0.95), so steer the output with instructions, not sampling settings.",
        "MiniMax documents no JSON mode: when you need JSON, describe the exact shape with an example and ask for the JSON only.",
        "In tool-calling loops, send the model's full response back on every turn, reasoning_content included.",
      ],
      es: [
        "MiniMax orienta los dos modelos a código y agentes: dales contexto del repositorio, criterios de aceptación concretos y el comando que prueba que el cambio funciona.",
        "La temperatura y top_p están fijos (MiniMax siempre usa 1 y 0.95), así que guiá la salida con instrucciones, no con parámetros de muestreo.",
        "MiniMax no documenta un modo JSON: si necesitás JSON, describí la forma exacta con un ejemplo y pedí solo el JSON.",
        "En loops con herramientas, devolvé la respuesta completa del modelo en cada turno, reasoning_content incluido.",
      ],
      pt: [
        "A MiniMax orienta os dois modelos para código e agentes: dê o contexto do repositório, critérios de aceitação concretos e o comando que prova que a mudança funciona.",
        "A temperatura e o top_p são fixos (a MiniMax sempre usa 1 e 0.95), então conduza a saída com instruções, não com parâmetros de amostragem.",
        "A MiniMax não documenta um modo JSON: se você precisar de JSON, descreva o formato exato com um exemplo e peça só o JSON.",
        "Em loops com ferramentas, devolva a resposta completa do modelo a cada turno, incluindo o reasoning_content.",
      ],
      zh: [
        "MiniMax把这两个模型定位于编程和智能体：请提供代码仓库的上下文、具体的验收标准，以及能证明改动有效的命令。",
        "temperature（温度）和top_p是固定的（MiniMax始终使用1和0.95），所以要靠指令而不是采样参数来引导输出。",
        "MiniMax的文档中没有JSON模式：需要JSON时，用一个示例说明确切的结构，并要求只返回JSON。",
        "在工具调用循环中，每一轮都要回传模型的完整响应，包括reasoning_content。",
      ],
    },
    templates: [
      {
        title: { en: "Agent coding task", es: "Tarea de código para un agente", pt: "Tarefa de código para um agente", zh: "智能体编程任务" },
        purpose: "code",
        prompt: {
          en: `Goal: [the change, in one sentence]
Repository context: [relevant files and how they connect]
Acceptance criteria:
- [observable behavior 1]
- [observable behavior 2]
Verify with: [test command]
Constraints: [what must not change]
When done: report the diff summary and anything left unverified.`,
          es: `Objetivo: [el cambio, en una oración]
Contexto del repositorio: [archivos relevantes y cómo se conectan]
Criterios de aceptación:
- [comportamiento observable 1]
- [comportamiento observable 2]
Verificá con: [comando de tests]
Restricciones: [qué no debe cambiar]
Al terminar: resumí el diff y decí qué quedó sin verificar.`,
          pt: `Objetivo: [a mudança, em uma frase]
Contexto do repositório: [arquivos relevantes e como se conectam]
Critérios de aceitação:
- [comportamento observável 1]
- [comportamento observável 2]
Verifique com: [comando de testes]
Restrições: [o que não pode mudar]
Ao terminar: resuma o diff e diga o que ficou sem verificar.`,
          zh: `目标：[要做的改动，用一句话说明]
代码仓库上下文：[相关文件及其相互关系]
验收标准：
- [可观察的行为1]
- [可观察的行为2]
验证方式：[测试命令]
约束：[哪些内容不能改]
完成后：汇报diff摘要，以及尚未验证的内容。`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Which MiniMax model should I use?", es: "¿Qué modelo de MiniMax uso?", pt: "Qual modelo da MiniMax eu uso?", zh: "该用哪个MiniMax模型？" },
        a: {
          en: "MiniMax-M4 is the flagship, for long coding and agent work; MiniMax-M3.1 Flash is the faster option. Both always reason and let you tune the depth. MiniMax-M3 is now a legacy model, and M2.5 and M2.7 were retired on 2026-11-18.",
          es: "MiniMax-M4 es el modelo insignia, para trabajo largo de código y agentes; MiniMax-M3.1 Flash es la opción más rápida. Los dos siempre razonan y dejan ajustar la profundidad. MiniMax-M3 ahora es un modelo legacy, y M2.5 y M2.7 se retiraron el 2026-11-18.",
          pt: "O MiniMax-M4 é o modelo principal, para trabalhos longos de código e agentes; o MiniMax-M3.1 Flash é a opção mais rápida. Os dois sempre raciocinam e deixam ajustar a profundidade. O MiniMax-M3 agora é um modelo legacy, e o M2.5 e o M2.7 foram aposentados em 18/11/2026.",
          zh: "MiniMax-M4是旗舰模型，适合长时间的编程和智能体任务；MiniMax-M3.1 Flash速度更快。两者始终进行推理，并可调整推理深度。MiniMax-M3现为legacy模型，M2.5和M2.7已于2026年11月18日下线。",
        },
      },
    ],
  },
  {
    slug: "doubao",
    title: {
      en: "Prompts for Doubao: goal and scenario, not step-by-step",
      es: "Prompts para Doubao: objetivo y escenario, no paso a paso",
      pt: "Prompts para Doubao: objetivo e cenário, não passo a passo",
      zh: "豆包（Doubao）提示词：讲清目标和场景，不要拆成步骤",
    },
    description: {
      en: "How to prompt Doubao Seed 2.1 (Pro, Lite, Turbo) on ByteDance's Volcengine Ark: give the goal and scenario, avoid step-by-step decomposition, put instructions in the user message and raise max_tokens.",
      es: "Cómo promptear Doubao Seed 2.1 (Pro, Lite, Turbo) en Volcengine Ark de ByteDance: dar objetivo y escenario, evitar descomponer en pasos, poner las instrucciones en el mensaje del usuario y subir max_tokens.",
      pt: "Como escrever prompts para Doubao Seed 2.1 (Pro, Lite, Turbo) no Volcengine Ark da ByteDance: dar objetivo e cenário, evitar decompor em passos, pôr as instruções na mensagem do usuário e aumentar max_tokens.",
      zh: "如何在ByteDance旗下的火山方舟（Volcengine Ark）上为Doubao Seed 2.1（Pro、Lite、Turbo）编写提示词：给出目标和场景，避免拆解成步骤，把指令放在用户消息里，并调高max_tokens。",
    },
    bullets: {
      en: [
        "Volcengine's guide for reasoning models says to add the goal and the scenario (who it is for, what it is used for, what a good outcome is) to the problem itself.",
        "It also says to reduce or avoid breaking the problem into steps or giving examples: with thinking on, that limits the model's own reasoning.",
        "Use fewer system prompts: send the prompt information as the user message.",
        "Default max output is 4K tokens: raise max_tokens for long answers. For JSON (beta), json_object needs the word 'json' in the input; json_schema with strict enforces a schema.",
      ],
      es: [
        "La guía de Volcengine para modelos con razonamiento dice que sumes al problema el objetivo y el escenario (para quién es, para qué se usa, cómo se ve un buen resultado).",
        "También dice que reduzcas o evites descomponer el problema en pasos o dar ejemplos: con el razonamiento activo, eso limita la lógica propia del modelo.",
        "Usá menos prompts de sistema: mandá la información del prompt como mensaje del usuario.",
        "La salida máxima por defecto es de 4K tokens: subí max_tokens para respuestas largas. Para JSON (beta), json_object necesita la palabra 'json' en la entrada; json_schema con strict obliga a respetar un esquema.",
      ],
      pt: [
        "O guia da Volcengine para modelos com raciocínio diz para acrescentar ao problema o objetivo e o cenário (para quem é, para que será usado, como é um bom resultado).",
        "Também diz para reduzir ou evitar decompor o problema em passos ou dar exemplos: com o raciocínio ligado, isso limita a lógica do próprio modelo.",
        "Use menos prompts de sistema: mande as informações do prompt como mensagem do usuário.",
        "A saída máxima padrão é de 4K tokens: aumente max_tokens para respostas longas. Para JSON (beta), json_object precisa da palavra 'json' na entrada; json_schema com strict obriga a seguir um esquema.",
      ],
      zh: [
        "火山引擎（Volcengine）针对推理模型的指南建议，在问题本身之外补充目标和场景（给谁用、用来做什么、怎样算好结果）。",
        "指南还建议尽量减少或避免把问题拆成步骤、提供示例：开启思考时，这样做会限制模型自身的推理。",
        "少用系统提示词：把提示词信息作为用户消息发送。",
        "默认最大输出为4K token：需要长回答时请调高max_tokens。JSON输出（beta）方面，json_object要求输入中包含“json”一词；json_schema配合strict会强制遵循schema。",
      ],
    },
    templates: [
      {
        title: { en: "Goal + scenario request", es: "Pedido con objetivo + escenario", pt: "Pedido com objetivo + cenário", zh: "目标+场景式请求" },
        purpose: "text",
        prompt: {
          en: `Problem: [what you need]
Goal: [what a good result lets you do]
Scenario: [who will use it, where and when]
Audience: [who reads it and what they already know]
Constraints: [length, tone, must-nots]
Output format: [exact shape]`,
          es: `Problema: [qué necesitás]
Objetivo: [qué te permite hacer un buen resultado]
Escenario: [quién lo va a usar, dónde y cuándo]
Audiencia: [quién lo lee y qué sabe ya]
Restricciones: [largo, tono, lo que no debe hacer]
Formato de salida: [forma exacta]`,
          pt: `Problema: [o que você precisa]
Objetivo: [o que um bom resultado permite fazer]
Cenário: [quem vai usar, onde e quando]
Público: [quem lê e o que já sabe]
Restrições: [tamanho, tom, o que não fazer]
Formato de saída: [formato exato]`,
          zh: `问题：[你需要什么]
目标：[好的结果能让你做成什么]
场景：[谁会在何时何地使用]
受众：[谁来读，他们已经知道什么]
约束：[篇幅、语气、禁止事项]
输出格式：[确切的形式]`,
        },
      },
    ],
    faq: [
      {
        q: { en: "Doubao or Dola Seed?", es: "¿Doubao o Dola Seed?", pt: "Doubao ou Dola Seed?", zh: "豆包还是Dola Seed？" },
        a: {
          en: "The same family under two brands: Doubao on Volcengine Ark (China), Dola Seed on BytePlus ModelArk (international). Promptea lists the Volcengine model ids.",
          es: "La misma familia con dos marcas: Doubao en Volcengine Ark (China) y Dola Seed en BytePlus ModelArk (internacional). Promptea lista los ids de modelo de Volcengine.",
          pt: "A mesma família com duas marcas: Doubao no Volcengine Ark (China) e Dola Seed no BytePlus ModelArk (internacional). O Promptea lista os ids de modelo da Volcengine.",
          zh: "同一个模型家族，两个品牌：在火山方舟（Volcengine Ark，中国）上叫豆包（Doubao），在BytePlus ModelArk（国际）上叫Dola Seed。Promptea列出的是火山引擎的模型ID。",
        },
      },
      {
        q: { en: "Why is my Doubao answer cut short?", es: "¿Por qué la respuesta de Doubao sale cortada?", pt: "Por que a resposta do Doubao sai cortada?", zh: "为什么豆包的回答被截断了？" },
        a: {
          en: "The default max output is 4K tokens even though the models allow up to 256K. Set max_tokens explicitly for long answers.",
          es: "La salida máxima por defecto es de 4K tokens aunque los modelos admiten hasta 256K. Fijá max_tokens a mano para respuestas largas.",
          pt: "A saída máxima padrão é de 4K tokens, embora os modelos aceitem até 256K. Defina max_tokens explicitamente para respostas longas.",
          zh: "默认最大输出只有4K token，尽管模型最多支持256K。需要长回答时，请显式设置max_tokens。",
        },
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Guides (/guides/<family>-prompt-guide), English + Spanish + Chinese
// ---------------------------------------------------------------------------

export const CHINESE_MODEL_GUIDES: Guide[] = [
  {
    slug: "qwen-prompt-guide",
    updated: UPDATED_DEC,
    title: enEsZh(
      "Qwen prompt guide: Alibaba's six-part framework, delimiters and JSON mode",
      "Guía de prompts para Qwen: el esquema de seis partes de Alibaba, delimitadores y modo JSON",
      "通义千问（Qwen）提示词指南：Alibaba的六段式框架、分隔符与JSON模式",
    ),
    description: enEsZh(
      "How to write prompts for Qwen4 Max, Qwen3.7 Plus and Qwen3.8 Flash, following Alibaba Cloud Model Studio's own prompt guide and API docs.",
      "Cómo escribir prompts para Qwen4 Max, Qwen3.7 Plus y Qwen3.8 Flash siguiendo la guía de prompts y la documentación de la API de Alibaba Cloud Model Studio.",
      "依据阿里云百炼（Model Studio）官方的提示词指南和API文档，介绍如何为Qwen4 Max、Qwen3.7 Plus和Qwen3.8 Flash编写提示词。",
    ),
    sections: [
      {
        heading: enEsZh("What Alibaba recommends", "Qué recomienda Alibaba", "Alibaba的建议"),
        bullets: enEsZhList(
          [
            "Build the prompt from six parts: context, objective, style, tone, audience and response. Each one answers a question the model would otherwise guess; leave out the ones the task does not need.",
            "Response is the exact output form: a list, a table, JSON with named fields, a word limit.",
            "Separate blocks of material with distinctive markers such as ### or ===, so the boundaries are unmistakable.",
            "Give examples when the format matters: they let the model imitate the format, terms and tone, and make answers more consistent. For structured output, pair a format template with sample data.",
          ],
          [
            "Armá el prompt con seis partes: contexto, objetivo, estilo, tono, audiencia y respuesta. Cada una responde algo que el modelo tendría que adivinar; dejá afuera las que la tarea no necesita.",
            "Respuesta es la forma exacta de la salida: una lista, una tabla, JSON con campos con nombre, un límite de palabras.",
            "Separá los bloques de material con marcadores bien distintos como ### o ===, para que los límites no se confundan.",
            "Dá ejemplos cuando importa el formato: permiten que el modelo imite el formato, los términos y el tono, y hacen las respuestas más consistentes. Para salida estructurada, combiná una plantilla de formato con datos de ejemplo.",
          ],
          [
            "用六个部分搭建提示词：背景、目标、风格、语气、受众和回复。每一部分都回答一个模型原本只能去猜的问题；任务用不到的部分可以省略。",
            "“回复”指输出的具体形式：列表、表格、带命名字段的JSON、字数限制等。",
            "用###或===这类醒目的标记把各段材料隔开，让边界一目了然。",
            "格式重要时就给示例：示例能让模型模仿格式、术语和语气，让回答更一致。对于结构化输出，把格式模板和示例数据搭配使用。",
          ],
        ),
      },
      {
        heading: enEsZh("Settings that change the prompt", "Ajustes que cambian el prompt", "会影响提示词的设置"),
        bullets: enEsZhList(
          [
            "Thinking is on by default on Qwen4 Max, Qwen3.7 Plus and Qwen3.8 Flash. Turn it off with enable_thinking for quick answers, or cap it with thinking_budget.",
            "JSON mode: with response_format json_object, the word 'JSON' must appear in the prompt or the request fails. json_schema with strict enforces a schema.",
            "Web search is a parameter (enable_search), not something to ask for in prose. Which regions offer it depends on the model, so check its page.",
            "All three take text, image and video input with a 1M-token context, so long documents fit — but say which part of them matters.",
          ],
          [
            "El razonamiento viene activado en Qwen4 Max, Qwen3.7 Plus y Qwen3.8 Flash. Apagalo con enable_thinking para respuestas rápidas, o limitalo con thinking_budget.",
            "Modo JSON: con response_format json_object, la palabra 'JSON' tiene que aparecer en el prompt o el pedido falla. json_schema con strict obliga a respetar un esquema.",
            "La búsqueda web es un parámetro (enable_search), no algo que se pide en el texto. Las regiones donde está disponible dependen del modelo: mirá su página.",
            "Los tres aceptan texto, imagen y video con un contexto de 1M de tokens, así que entran documentos largos, pero decí qué parte importa.",
          ],
          [
            "Qwen4 Max、Qwen3.7 Plus和Qwen3.8 Flash默认开启思考模式。需要快速回答时可用enable_thinking关闭，或用thinking_budget设定上限。",
            "JSON模式：使用response_format json_object时，提示词中必须出现“JSON”一词，否则请求会失败。json_schema配合strict会强制遵循schema。",
            "联网搜索是一个参数（enable_search），不是在正文里提出的要求。支持的地域因模型而异，请查看该模型的页面。",
            "三个模型都支持文本、图片和视频输入，上下文窗口为1M token，长文档也放得下，但要说明其中哪一部分最重要。",
          ],
        ),
      },
    ],
    templates: [
      {
        title: enEsZh("Six-part brief", "Brief en seis partes", "六段式需求说明"),
        purpose: "text",
        target: "qwen",
        prompt: enEsZh(
          `### Context
[background the model needs]
### Objective
[the one task to complete]
### Style
[e.g. a support agent's reply]
### Tone
[e.g. warm, concise]
### Audience
[who reads it and what they already know]
### Response
[exact format, e.g. 3 short paragraphs, max 120 words]`,
          `### Contexto
[lo que el modelo necesita saber]
### Objetivo
[la única tarea a completar]
### Estilo
[ej.: respuesta de un agente de soporte]
### Tono
[ej.: cálido, conciso]
### Audiencia
[quién lo lee y qué sabe ya]
### Respuesta
[formato exacto, ej. 3 párrafos cortos, máximo 120 palabras]`,
          `### 背景
[模型需要了解的背景信息]
### 目标
[要完成的唯一任务]
### 风格
[例如：客服人员的回复]
### 语气
[例如：亲切、简洁]
### 受众
[谁来读，他们已经知道什么]
### 回复
[确切格式，例如：3个短段落，不超过120字]`,
        ),
      },
      {
        title: enEsZh("Classification with examples", "Clasificación con ejemplos", "带示例的分类"),
        purpose: "data",
        target: "qwen",
        prompt: enEsZh(
          `Classify each support ticket as "billing", "bug" or "how-to". Return JSON: [{"id": number, "label": string}].

Examples:
"I was charged twice" -> billing
"The export button does nothing" -> bug
"How do I add a teammate?" -> how-to

### Tickets
[paste tickets with their ids]
###`,
          `Clasificá cada ticket de soporte como "billing", "bug" o "how-to". Devolvé JSON: [{"id": number, "label": string}].

Ejemplos:
"Me cobraron dos veces" -> billing
"El botón de exportar no hace nada" -> bug
"¿Cómo agrego a un compañero?" -> how-to

### Tickets
[pegá los tickets con su id]
###`,
          `把每张客服工单归类为"billing"、"bug"或"how-to"。返回JSON：[{"id": number, "label": string}]。

示例：
"我被扣了两次费" -> billing
"点导出按钮没有任何反应" -> bug
"怎么添加团队成员？" -> how-to

### 工单
[粘贴工单及其id]
###`,
        ),
      },
    ],
    faq: [
      {
        q: enEsZh("Why does my JSON-mode request fail?", "¿Por qué falla mi pedido en modo JSON?", "为什么我的JSON模式请求失败了？"),
        a: enEsZh(
          "With json_object, Model Studio requires the word 'JSON' in the prompt. Add it (for example 'Return JSON with these fields…') or switch to json_schema.",
          "Con json_object, Model Studio exige que la palabra 'JSON' esté en el prompt. Agregala (por ejemplo, 'Devolvé JSON con estos campos…') o pasá a json_schema.",
          "使用json_object时，阿里云百炼要求提示词中包含“JSON”一词。把它加上（例如“返回包含以下字段的JSON……”），或者改用json_schema。",
        ),
      },
      {
        q: enEsZh("Is there a Qwen coder model?", "¿Hay un modelo de Qwen para código?", "Qwen有专门的代码模型吗？"),
        a: enEsZh(
          "Alibaba's docs now point coding work to the latest general-purpose model, so use Qwen4 Max or Qwen3.7 Plus with clear acceptance criteria.",
          "La documentación de Alibaba ahora recomienda el modelo general más reciente para código, así que usá Qwen4 Max o Qwen3.7 Plus con criterios de aceptación claros.",
          "Alibaba的文档现在建议用最新的通用模型处理编程任务，所以请使用Qwen4 Max或Qwen3.7 Plus，并给出清晰的验收标准。",
        ),
      },
    ],
  },
  {
    slug: "glm-prompt-guide",
    updated: UPDATED_DEC,
    title: enEsZh(
      "GLM prompt guide: constraints early, useful roles and explicit JSON",
      "Guía de prompts para GLM: restricciones al principio, roles útiles y JSON explícito",
      "智谱GLM提示词指南：约束尽早给出，角色要有用，JSON要明确",
    ),
    description: enEsZh(
      "How to write prompts for GLM-5.4 and GLM-5.3 Flash from Z.ai (Zhipu AI), following Zhipu's general prompt-engineering guide and the GLM-5.4 docs.",
      "Cómo escribir prompts para GLM-5.4 y GLM-5.3 Flash de Z.ai (Zhipu AI), siguiendo la guía general de prompt engineering de Zhipu y la documentación de GLM-5.4.",
      "依据智谱的通用提示词工程指南和GLM-5.4文档，介绍如何为Z.ai（智谱AI）的GLM-5.4和GLM-5.3 Flash编写提示词。",
    ),
    sections: [
      {
        heading: enEsZh("What Zhipu recommends", "Qué recomienda Zhipu", "智谱的建议"),
        bullets: enEsZhList(
          [
            "Give the important constraints you already know as early as possible. A rule that arrives at the end is easy to under-weight.",
            "Roles should serve the task. Skip inflated identities like 'world-class expert'; a role cannot replace the task description, the source evidence or the validation criteria.",
            "Name tags after what they contain and keep them consistent, so the model can tell the requirements it must follow from the material it must process.",
            "The number of examples is not the goal: cover the differences that matter.",
            "For JSON, spell out the structure, what each field means and the allowed values. A structured prompt describes the result but cannot guarantee valid data, so validate it in your app.",
          ],
          [
            "Dá las restricciones importantes que ya conocés lo antes posible. Una regla que llega al final es fácil de subestimar.",
            "Los roles tienen que servir a la tarea. Evitá identidades infladas como 'experto de nivel mundial'; un rol no reemplaza la descripción de la tarea, la evidencia fuente ni los criterios de validación.",
            "Nombrá las etiquetas según lo que contienen y mantenelas iguales, para que el modelo distinga los requisitos que debe seguir del material que debe procesar.",
            "La cantidad de ejemplos no es el objetivo: cubrí las diferencias que importan.",
            "Para JSON, explicitá la estructura, qué significa cada campo y los valores permitidos. Un prompt estructurado describe el resultado pero no garantiza datos válidos, así que validalos en tu app.",
          ],
          [
            "把你已知的重要约束尽早给出。放在最后的规则很容易得不到足够的重视。",
            "角色应当服务于任务。别用“世界级专家”这类夸大的身份；角色代替不了任务描述、原始依据和验证标准。",
            "按内容给标签命名并保持一致，让模型能分清必须遵守的要求和需要处理的材料。",
            "示例的数量不是目的：要覆盖那些关键的差异。",
            "对于JSON，要写清结构、每个字段的含义和允许的取值。结构化的提示词能描述结果，但无法保证数据有效，所以要在你的应用里做校验。",
          ],
        ),
      },
      {
        heading: enEsZh("What is different about GLM-5.4", "Qué cambia con GLM-5.4", "GLM-5.4有哪些不同"),
        bullets: enEsZhList(
          [
            "Reasoning is always on: disabling it is no longer supported. Pick reasoning_effort low, high or max (default max); low is the setting for quick tasks.",
            "GLM-5.4 takes text, images, video and files, with a 1M-token context and up to 128K tokens of output. The previous GLM-5.3 is text only.",
            "Because it already reasons, you do not need 'think step by step'. Spend the words on constraints and on how to check the answer.",
          ],
          [
            "El razonamiento está siempre activo: ya no se puede desactivar. Elegí reasoning_effort low, high o max (por defecto max); low es el ajuste para tareas rápidas.",
            "GLM-5.4 acepta texto, imágenes, video y archivos, con un contexto de 1M de tokens y hasta 128K de salida. El GLM-5.3 anterior es solo texto.",
            "Como ya razona, no hace falta 'pensá paso a paso'. Usá esas palabras para las restricciones y para cómo verificar la respuesta.",
          ],
          [
            "推理始终开启，已不再支持关闭。reasoning_effort可选low、high或max（默认max）；快速任务用low。",
            "GLM-5.4接受文本、图片、视频和文件输入，上下文为1M token，输出最多128K token。上一代的GLM-5.3仅支持文本。",
            "它本身就会推理，所以不需要写“一步一步思考”。把笔墨花在约束和答案的检验方式上。",
          ],
        ),
      },
    ],
    templates: [
      {
        title: enEsZh("Constraints-first review", "Revisión con restricciones primero", "约束先行的审阅"),
        purpose: "text",
        target: "glm",
        prompt: enEsZh(
          `Constraints (apply to everything below):
- Audience: [who]
- Max length: [limit]
- Do not: [what to avoid]

Task: review the draft below and return the 5 most important fixes, most important first.

<draft>
[paste the draft]
</draft>

Done when: each fix names the sentence it applies to and the reason.`,
          `Restricciones (valen para todo lo que sigue):
- Audiencia: [quién]
- Largo máximo: [límite]
- No: [qué evitar]

Tarea: revisá el borrador de abajo y devolvé las 5 correcciones más importantes, de mayor a menor.

<borrador>
[pegá el borrador]
</borrador>

Listo cuando: cada corrección nombra la oración a la que aplica y el motivo.`,
          `约束（适用于以下全部内容）：
- 受众：[谁]
- 最大篇幅：[上限]
- 不要：[要避免什么]

任务：审阅下面的草稿，给出最重要的5处修改，按重要性从高到低排列。

<draft>
[粘贴草稿]
</draft>

完成标准：每处修改都指明对应的句子和理由。`,
        ),
      },
      {
        title: enEsZh("JSON with allowed values", "JSON con valores permitidos", "限定取值的JSON"),
        purpose: "data",
        target: "glm",
        prompt: enEsZh(
          `Read the review below and return JSON only:
{"sentiment": "positive" | "neutral" | "negative", "topics": string[] (max 3, lowercase), "refund_requested": boolean}
- sentiment: the reviewer's overall view.
- topics: what the review is about (e.g. "delivery", "price").
- refund_requested: true only if the reviewer asks for money back.

<review>
[paste the review]
</review>`,
          `Leé la reseña de abajo y devolvé solo JSON:
{"sentiment": "positive" | "neutral" | "negative", "topics": string[] (máximo 3, en minúscula), "refund_requested": boolean}
- sentiment: la opinión general de quien escribe.
- topics: de qué habla la reseña (ej. "envío", "precio").
- refund_requested: true solo si pide que le devuelvan el dinero.

<reseña>
[pegá la reseña]
</reseña>`,
          `阅读下面的评价，只返回JSON：
{"sentiment": "positive" | "neutral" | "negative", "topics": string[]（最多3个，小写）, "refund_requested": boolean}
- sentiment：评价者的总体看法。
- topics：评价涉及的主题（例如"delivery"、"price"）。
- refund_requested：仅当评价者要求退款时为true。

<review>
[粘贴评价]
</review>`,
        ),
      },
    ],
    faq: [
      {
        q: enEsZh("Should I ask GLM-5.4 to think step by step?", "¿Le pido a GLM-5.4 que piense paso a paso?", "要让GLM-5.4一步一步思考吗？"),
        a: enEsZh(
          "No need: it always reasons. Adjust depth with reasoning_effort and use the prompt for constraints, material and success criteria.",
          "No hace falta: siempre razona. Ajustá la profundidad con reasoning_effort y usá el prompt para restricciones, material y criterios de éxito.",
          "不需要：它始终会推理。用reasoning_effort调整推理深度，把提示词留给约束、材料和成功标准。",
        ),
      },
      {
        q: enEsZh("Z.ai or Zhipu AI?", "¿Z.ai o Zhipu AI?", "Z.ai还是智谱AI？"),
        a: enEsZh(
          "Both are Zhipu AI platforms: Z.ai (docs.z.ai) for international users and BigModel (bigmodel.cn) in China. Promptea lists the model ids from the Z.ai docs.",
          "Las dos son plataformas de Zhipu AI: Z.ai (docs.z.ai) para usuarios internacionales y BigModel (bigmodel.cn) en China. Promptea lista los ids de modelo de la documentación de Z.ai.",
          "两者都是智谱AI的平台：Z.ai（docs.z.ai）面向国际用户，BigModel（bigmodel.cn）面向中国国内。Promptea列出的是Z.ai文档中的模型ID。",
        ),
      },
    ],
  },
  {
    slug: "minimax-prompt-guide",
    updated: UPDATED_DEC,
    title: enEsZh(
      "MiniMax prompt guide: coding and agent prompts for MiniMax-M4",
      "Guía de prompts para MiniMax: prompts de código y agentes para MiniMax-M4",
      "MiniMax提示词指南：MiniMax-M4的编程与智能体提示词",
    ),
    description: enEsZh(
      "How to write prompts for MiniMax-M4 and MiniMax-M3.1 Flash: acceptance criteria, fixed sampling, JSON without a JSON mode and tool loops, from MiniMax's API docs.",
      "Cómo escribir prompts para MiniMax-M4 y MiniMax-M3.1 Flash: criterios de aceptación, muestreo fijo, JSON sin modo JSON y loops de herramientas, según la documentación de la API de MiniMax.",
      "根据MiniMax的API文档，介绍如何为MiniMax-M4和MiniMax-M3.1 Flash编写提示词：验收标准、固定采样、没有JSON模式时如何拿到JSON，以及工具调用循环。",
    ),
    sections: [
      {
        heading: enEsZh("What the docs tell you", "Qué dice la documentación", "文档怎么说"),
        bullets: enEsZhList(
          [
            "MiniMax aims both models at coding and agents, with a 1M-token context and text, image and video input.",
            "Temperature and top_p are ignored: the models always run at 1 and 0.95. Precision has to come from the prompt.",
            "Both models always reason: it cannot be turned off. Tune the effort (default max) and count the reasoning tokens inside the output limit.",
            "In tool calling, send the model's full response back on every turn, including reasoning_content, or the loop loses its reasoning.",
            "MiniMax publishes no general prompting guide, so the advice below is about what makes a coding prompt checkable.",
          ],
          [
            "MiniMax orienta los dos modelos a código y agentes, con contexto de 1M de tokens y entrada de texto, imagen y video.",
            "La temperatura y top_p se ignoran: los modelos siempre corren en 1 y 0.95. La precisión tiene que salir del prompt.",
            "Los dos modelos siempre razonan: no se puede apagar. Ajustá el effort (por defecto max) y contá los tokens de razonamiento dentro del límite de salida.",
            "Con herramientas, devolvé la respuesta completa del modelo en cada turno, reasoning_content incluido, o el loop pierde su razonamiento.",
            "MiniMax no publica una guía general de prompts, así que los consejos de abajo apuntan a que un prompt de código se pueda verificar.",
          ],
          [
            "MiniMax把这两个模型定位于编程和智能体，上下文为1M token，支持文本、图片和视频输入。",
            "temperature（温度）和top_p会被忽略：模型始终以1和0.95运行。精确度只能靠提示词来保证。",
            "两个模型都始终进行推理，无法关闭。可调节effort（默认max），并把推理token计入输出上限。",
            "在工具调用中，每一轮都要回传模型的完整响应，包括reasoning_content，否则循环会丢失推理内容。",
            "MiniMax没有发布通用的提示词指南，所以下面的建议着眼于如何让编程提示词的结果可以检验。",
          ],
        ),
      },
      {
        heading: enEsZh("Patterns that work", "Patrones que funcionan", "行之有效的写法"),
        bullets: enEsZhList(
          [
            "State the goal in one sentence, then the acceptance criteria as observable behavior, then the command that verifies them.",
            "Name the files that matter and what must not change; agents widen the scope when nothing bounds it.",
            "For JSON there is no documented JSON mode: give the exact shape, one example and 'return the JSON only'.",
            "Ask for a closing report: what changed, what was verified and what was not.",
          ],
          [
            "Decí el objetivo en una oración, después los criterios de aceptación como comportamiento observable, y después el comando que los verifica.",
            "Nombrá los archivos que importan y qué no debe cambiar; los agentes amplían el alcance cuando nada lo limita.",
            "Para JSON no hay un modo documentado: dá la forma exacta, un ejemplo y 'devolvé solo el JSON'.",
            "Pedí un reporte final: qué cambió, qué se verificó y qué no.",
          ],
          [
            "先用一句话说明目标，再把验收标准写成可观察的行为，最后给出验证它们的命令。",
            "列出相关的文件和不能改动的内容；没有边界时，智能体会扩大改动范围。",
            "文档里没有JSON模式：需要JSON时，给出确切的结构、一个示例，并写明“只返回JSON”。",
            "要求最后给出一份报告：改了什么、验证了什么、哪些没有验证。",
          ],
        ),
      },
    ],
    templates: [
      {
        title: enEsZh("Bug fix with a failing test first", "Arreglo de bug con un test que falla primero", "先写失败的测试，再修复bug"),
        purpose: "code",
        target: "minimax",
        prompt: enEsZh(
          `Goal: fix [bug, one sentence].
Expected: [behavior]. Actual: [behavior + error message].
Relevant files: [paths]
Do not change: [public API, other modules]
Steps:
1) Write a test that reproduces the bug and fails.
2) Fix the code until it passes.
Verify with: [test command]
Report: the cause, the diff summary and anything left unverified.`,
          `Objetivo: arreglar [bug, una oración].
Esperado: [comportamiento]. Real: [comportamiento + mensaje de error].
Archivos relevantes: [rutas]
No cambiar: [API pública, otros módulos]
Pasos:
1) Escribí un test que reproduzca el bug y falle.
2) Corregí el código hasta que pase.
Verificá con: [comando de tests]
Reporte: la causa, el resumen del diff y lo que quedó sin verificar.`,
          `目标：修复[bug，用一句话说明]。
预期：[行为]。实际：[行为+错误信息]。
相关文件：[路径]
不要改动：[公开API、其他模块]
步骤：
1) 写一个能复现该bug、会失败的测试。
2) 修改代码，直到测试通过。
验证方式：[测试命令]
报告：原因、diff摘要，以及尚未验证的内容。`,
        ),
      },
    ],
    faq: [
      {
        q: enEsZh("Can I make MiniMax more deterministic with temperature 0?", "¿Puedo hacer a MiniMax más determinístico con temperatura 0?", "把temperature设为0，能让MiniMax的输出更确定吗？"),
        a: enEsZh(
          "No: MiniMax ignores temperature and top_p on these models. Make the output stable with an exact format, an example and explicit acceptance criteria.",
          "No: MiniMax ignora temperature y top_p en estos modelos. Estabilizá la salida con un formato exacto, un ejemplo y criterios de aceptación explícitos.",
          "不能：在这些模型上，MiniMax会忽略temperature和top_p。要让输出稳定，请给出确切的格式、一个示例和明确的验收标准。",
        ),
      },
      {
        q: enEsZh("What happens to MiniMax-M2.7?", "¿Qué pasa con MiniMax-M2.7?", "MiniMax-M2.7会怎样？"),
        a: enEsZh(
          "MiniMax retired M2.5 and M2.7 on 2026-11-18. Move to MiniMax-M4.",
          "MiniMax retiró M2.5 y M2.7 el 2026-11-18. Pasá a MiniMax-M4.",
          "MiniMax已于2026年11月18日下线M2.5和M2.7。请迁移到MiniMax-M4。",
        ),
      },
    ],
  },
  {
    slug: "doubao-prompt-guide",
    updated: UPDATED,
    title: enEsZh(
      "Doubao prompt guide: goal and scenario for Doubao Seed 2.1",
      "Guía de prompts para Doubao: objetivo y escenario para Doubao Seed 2.1",
      "豆包（Doubao）提示词指南：为Doubao Seed 2.1讲清目标和场景",
    ),
    description: enEsZh(
      "How to write prompts for ByteDance's Doubao Seed 2.1 Pro, Lite and Turbo on Volcengine Ark, following Volcengine's guidance for reasoning models.",
      "Cómo escribir prompts para Doubao Seed 2.1 Pro, Lite y Turbo de ByteDance en Volcengine Ark, siguiendo las recomendaciones de Volcengine para modelos con razonamiento.",
      "依据火山引擎（Volcengine）针对推理模型的建议，介绍如何在火山方舟（Volcengine Ark）上为ByteDance的Doubao Seed 2.1 Pro、Lite和Turbo编写提示词。",
    ),
    sections: [
      {
        heading: enEsZh("What Volcengine recommends for reasoning models", "Qué recomienda Volcengine para modelos con razonamiento", "火山引擎对推理模型的建议"),
        bullets: enEsZhList(
          [
            "Besides the problem itself, add the goal and the scenario: who the answer is for, what it will be used for and what a good outcome looks like.",
            "Reduce or avoid breaking the problem into steps or giving worked examples: with thinking on, that constrains the model's own reasoning.",
            "Use fewer system prompts; send the prompt information as the user message.",
            "In multi-turn chats, keep the reasoning_content field of earlier turns; in agent tool loops, some models require the encrypted reasoning to be passed back unchanged.",
          ],
          [
            "Además del problema en sí, sumá el objetivo y el escenario: para quién es la respuesta, para qué se va a usar y cómo se ve un buen resultado.",
            "Reducí o evitá descomponer el problema en pasos o dar ejemplos resueltos: con el razonamiento activo, eso limita la lógica propia del modelo.",
            "Usá menos prompts de sistema; mandá la información del prompt como mensaje del usuario.",
            "En chats de varios turnos, conservá el campo reasoning_content de los turnos anteriores; en loops de agente con herramientas, algunos modelos exigen devolver el razonamiento cifrado sin cambios.",
          ],
          [
            "除了问题本身，还要补充目标和场景：回答是给谁的、用来做什么、好的结果是什么样。",
            "尽量减少或避免把问题拆成步骤、给出解题示例：开启思考时，这样做会束缚模型自身的推理。",
            "少用系统提示词；把提示词信息作为用户消息发送。",
            "在多轮对话中，保留之前各轮的reasoning_content字段；在智能体的工具调用循环中，部分模型要求原样回传加密的推理内容。",
          ],
        ),
      },
      {
        heading: enEsZh("Settings that change the result", "Ajustes que cambian el resultado", "会影响结果的设置"),
        bullets: enEsZhList(
          [
            "Thinking is on by default; turn it off with thinking type disabled for simple tasks. reasoning_effort defaults to high on Seed 2.1.",
            "Default max output is 4K tokens even though the models allow up to 256K: set max_tokens for long answers.",
            "Structured output is in beta: json_object needs the string 'json' in the input; json_schema with strict enforces the schema. Do not combine it with frequency or presence penalties.",
            "Pro and Lite have a 1024K context; Turbo, built for low latency, has 256K. Lite also accepts audio.",
          ],
          [
            "El razonamiento viene activado; apagalo con thinking type disabled para tareas simples. En Seed 2.1, reasoning_effort viene en high.",
            "La salida máxima por defecto es de 4K tokens aunque los modelos admiten hasta 256K: fijá max_tokens para respuestas largas.",
            "La salida estructurada está en beta: json_object necesita la cadena 'json' en la entrada; json_schema con strict obliga a respetar el esquema. No la combines con penalizaciones de frecuencia o presencia.",
            "Pro y Lite tienen contexto de 1024K; Turbo, pensado para baja latencia, de 256K. Lite además acepta audio.",
          ],
          [
            "思考模式默认开启；简单任务可以把thinking的type设为disabled来关闭。Seed 2.1上reasoning_effort默认为high。",
            "默认最大输出只有4K token，尽管模型最多支持256K：需要长回答时请设置max_tokens。",
            "结构化输出目前是beta功能：json_object要求输入中包含字符串“json”；json_schema配合strict会强制遵循schema。不要与频率惩罚或存在惩罚同时使用。",
            "Pro和Lite的上下文为1024K；面向低延迟的Turbo为256K。Lite还支持音频输入。",
          ],
        ),
      },
    ],
    templates: [
      {
        title: enEsZh("Goal + scenario request", "Pedido con objetivo + escenario", "目标+场景式请求"),
        purpose: "marketing",
        target: "doubao",
        prompt: enEsZh(
          `Problem: write the launch email for [product/feature].
Goal: existing customers try [feature] this week.
Scenario: sent on [day] to [segment]; most read it on their phone.
Audience: [who they are and what they already use]
Constraints: under 150 words, no discounts, plain language.
Output format: subject line (max 8 words) + body + one call to action.`,
          `Problema: escribí el email de lanzamiento de [producto/función].
Objetivo: que los clientes actuales prueben [función] esta semana.
Escenario: se envía el [día] a [segmento]; la mayoría lo lee en el celular.
Audiencia: [quiénes son y qué usan ya]
Restricciones: menos de 150 palabras, sin descuentos, lenguaje simple.
Formato de salida: asunto (máximo 8 palabras) + cuerpo + un llamado a la acción.`,
          `问题：为[产品/功能]写一封发布邮件。
目标：让现有客户在本周试用[功能]。
场景：在[日期]发送给[用户群]；大多数人会在手机上阅读。
受众：[他们是谁，已经在用什么]
约束：不超过150字，不提折扣，语言平实。
输出格式：邮件标题（不超过8个字）+正文+一个行动号召。`,
        ),
      },
    ],
    faq: [
      {
        q: enEsZh("Should I give Doubao a step-by-step plan?", "¿Le doy a Doubao un plan paso a paso?", "要给豆包一份分步计划吗？"),
        a: enEsZh(
          "With thinking on, Volcengine advises against it: describe the goal, the scenario and the constraints, and let the model plan the steps.",
          "Con el razonamiento activo, Volcengine lo desaconseja: describí el objetivo, el escenario y las restricciones, y dejá que el modelo planifique los pasos.",
          "开启思考时，火山引擎不建议这样做：描述目标、场景和约束，让模型自己规划步骤。",
        ),
      },
      {
        q: enEsZh("Doubao or Dola Seed?", "¿Doubao o Dola Seed?", "豆包还是Dola Seed？"),
        a: enEsZh(
          "The same model family: Doubao on Volcengine Ark in China, Dola Seed on BytePlus ModelArk internationally.",
          "La misma familia de modelos: Doubao en Volcengine Ark en China y Dola Seed en BytePlus ModelArk a nivel internacional.",
          "同一个模型家族：在中国的火山方舟（Volcengine Ark）上叫豆包（Doubao），在国际上的BytePlus ModelArk上叫Dola Seed。",
        ),
      },
    ],
  },
];
