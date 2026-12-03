// lib/seo/content/flowContent.ts
//
// The FAQ of /{lang}/flow. One source for the visible FAQ, its FAQPage
// structured data and (v1.9.0) the page's markdown twin, so they cannot drift.
//
// v2.0.0 (Flujo v2): two more answers (running the flow in Claude Code, Codex
// or Orca; the validation step) and the server-rendered explainer of the page
// (flowPageCopy): what the exports are, what a gate is, the static example.

import { pick, type Lang } from "@/lib/domain";

export function flowFaq(lang: Lang): Array<{ q: string; a: string }> {
  return [
    {
      q: pick(lang, {
        es: "¿Qué es un flujo de prompts?",
        en: "What is a prompt flow?",
        pt: "O que é um fluxo de prompts?",
        zh: "什么是提示词流程？",
      }),
      a: pick(lang, {
        es: "Es una tarea grande dividida en una cadena de prompts más chicos: cada paso hace una sola cosa y le pasa su resultado al siguiente. Los pasos que no dependen entre sí se pueden hacer en paralelo.",
        en: "It is a big task split into a chain of smaller prompts: each step does one thing and hands its result to the next. Steps that don't depend on each other can run in parallel.",
        pt: "É uma tarefa grande dividida em uma cadeia de prompts menores: cada etapa faz uma só coisa e passa o resultado para a próxima. As etapas que não dependem umas das outras podem ser feitas em paralelo.",
        zh: "就是把一项大任务拆成一串较小的提示词：每一步只做一件事，并把结果交给下一步。彼此独立的步骤可以并行进行。",
      }),
    },
    {
      q: pick(lang, {
        es: "¿Por qué conviene dividir una tarea en varios prompts?",
        en: "Why split a task into several prompts?",
        pt: "Por que vale a pena dividir uma tarefa em vários prompts?",
        zh: "为什么要把任务拆成多个提示词？",
      }),
      a: pick(lang, {
        es: "Porque un prompt con un solo objetivo es más fácil de escribir, revisar y corregir. Encadenar pasos reduce los errores en tareas largas y te deja usar una IA distinta para cada parte.",
        en: "Because a prompt with a single goal is easier to write, check and fix. Chaining steps cuts errors on long tasks and lets you use a different AI for each part.",
        pt: "Porque um prompt com um único objetivo é mais fácil de escrever, revisar e corrigir. Encadear etapas reduz os erros em tarefas longas e permite usar uma IA diferente para cada parte.",
        zh: "因为目标单一的提示词更容易编写、检查和修改。把步骤串联起来可以减少长任务中的错误，还能为每个部分选用不同的AI。",
      }),
    },
    {
      q: pick(lang, {
        es: "¿Qué IA usa Promptea para armar el flujo?",
        en: "Which AI does Promptea use to build the flow?",
        pt: "Qual IA o Promptea usa para montar o fluxo?",
        zh: "Promptea用哪个AI来生成流程？",
      }),
      a: pick(lang, {
        es: "Claude, de Anthropic, con un tope de uso mensual. Si la IA no está disponible, el motor propio de Promptea arma un plan básico. La IA sugerida para cada paso la elige el motor de «Elegir la mejor IA».",
        en: "Claude, by Anthropic, within a monthly usage cap. When AI isn't available, Promptea's own engine builds a basic plan. The AI suggested for each step is picked by the \"Find the best AI\" engine.",
        pt: "O Claude, da Anthropic, com um limite de uso mensal. Se a IA não estiver disponível, o motor do próprio Promptea monta um plano básico. A IA sugerida para cada etapa é escolhida pelo motor de \"Encontrar a melhor IA\".",
        zh: "使用Anthropic的Claude，并设有每月使用上限。AI不可用时，由Promptea自己的引擎生成基础方案。每一步推荐的AI由“找到最合适的AI”的引擎挑选。",
      }),
    },
    {
      q: pick(lang, {
        es: "¿Puedo correr el flujo en Claude Code, Codex u Orca?",
        en: "Can I run the flow in Claude Code, Codex or Orca?",
        pt: "Posso rodar o fluxo no Claude Code, no Codex ou no Orca?",
        zh: "可以在Claude Code、Codex或Orca中运行这个流程吗？",
      }),
      a: pick(lang, {
        es: "Sí. Exportá el flujo y Promptea arma los archivos: para Claude Code, un subagente por paso y un comando que los coordina; para Codex, una sección de AGENTS.md, un prompt por paso y un script que los corre fila por fila; para Orca (experimental), un brief para su coordinador y una tarea por paso. Descargalos en un .zip o copiá un prompt de instalación que le pide al agente que los cree. Promptea escribe los prompts y los archivos; no corre ningún agente.",
        en: "Yes. Export the flow and Promptea writes the files: for Claude Code, one subagent per step and a command that coordinates them; for Codex, an AGENTS.md section, one prompt per step and a script that runs them row by row; for Orca (experimental), a brief for its coordinator and one task per step. Download them as a .zip or copy a setup prompt that asks the agent to create them. Promptea writes the prompts and the files; it doesn't run any agent.",
        pt: "Sim. Exporte o fluxo e o Promptea monta os arquivos: para o Claude Code, um subagente por etapa e um comando que coordena tudo; para o Codex, uma seção do AGENTS.md, um prompt por etapa e um script que roda linha por linha; para o Orca (experimental), um briefing para o coordenador e uma tarefa por etapa. Baixe tudo em um .zip ou copie um prompt de instalação que pede ao agente para criar os arquivos. O Promptea escreve os prompts e os arquivos; ele não roda nenhum agente.",
        zh: "可以。导出流程后，Promptea会生成相应文件：Claude Code是每步一个子代理加一个协调它们的命令；Codex是一段AGENTS.md内容、每步一个提示词文件和逐行运行的脚本；Orca（实验性）是一份给协调者的简报和每步一个任务文件。你可以下载.zip，也可以复制一段安装提示词，让代理自己创建这些文件。Promptea负责写提示词和文件，不会运行任何代理。",
      }),
    },
    {
      q: pick(lang, {
        es: "¿Qué es el paso de validación?",
        en: "What is the validation step?",
        pt: "O que é a etapa de validação?",
        zh: "什么是验证步骤？",
      }),
      a: pick(lang, {
        es: "Cada paso que cierra una rama trae dos a cuatro criterios para revisar su resultado antes de pasarlo al siguiente, y un prompt de validación listo para pegar. No es un paso más: va pegado al paso que revisa, así el flujo sigue siendo corto.",
        en: "Every step that ends a branch comes with two to four criteria to check its output before it is passed on, plus a ready-to-paste check prompt. It isn't an extra step: it is attached to the step it checks, so the flow stays short.",
        pt: "Cada etapa que fecha um ramo traz de dois a quatro critérios para conferir o resultado antes de passá-lo adiante, e um prompt de validação pronto para colar. Não é uma etapa a mais: fica junto da etapa que confere, assim o fluxo continua curto.",
        zh: "每个分支的最后一步都附带两到四条标准，用来在把结果交给下一步之前进行检查，并附有一段可直接粘贴的验证提示词。它不是额外的一步，而是挂在被检查的步骤上，所以流程依然简短。",
      }),
    },
  ];
}

export type FlowPageCopy = {
  exportsTitle: string;
  exportsLead: string;
  targets: Array<{ name: string; text: string }>;
  gatesTitle: string;
  gatesText: string;
  exampleTitle: string;
  exampleLead: string;
  exampleOpen: string;
  faqTitle: string;
};

/** v2.0.0: the server-rendered explainer of /{lang}/flow (visible text, never hidden). */
export function flowPageCopy(lang: Lang): FlowPageCopy {
  return {
    exportsTitle: pick(lang, { es: "Del plan a tus herramientas", en: "From the plan to your tools", pt: "Do plano para as suas ferramentas", zh: "从计划到你的工具" }),
    exportsLead: pick(lang, {
      es: "Promptea escribe los prompts y los archivos; no corre ningún agente. Las exportaciones para Claude Code, Codex y Orca se descargan en un .zip o se instalan con un prompt de instalación que copiás y pegás; Markdown se descarga como un solo archivo .md o se copia al portapapeles.",
      en: "Promptea writes the prompts and the files; it doesn't run any agent. The Claude Code, Codex and Orca exports download as a .zip or install with a setup prompt you copy and paste; Markdown downloads as a single .md file or copies to your clipboard.",
      pt: "O Promptea escreve os prompts e os arquivos; ele não roda nenhum agente. As exportações para Claude Code, Codex e Orca são baixadas em um .zip ou instaladas com um prompt de instalação que você copia e cola; o Markdown é baixado como um único arquivo .md ou copiado para a área de transferência.",
      zh: "Promptea负责写提示词和文件，不会运行任何代理。Claude Code、Codex和Orca的导出可以下载为.zip，或者用一段复制粘贴的安装提示词来安装；Markdown则下载为单个.md文件，或复制到剪贴板。",
    }),
    targets: [
      {
        name: "Markdown",
        text: pick(lang, {
          es: "Todo el flujo en un documento, con las validaciones y el brief del coordinador.",
          en: "The whole flow as one document, with the checks and the coordinator brief.",
          pt: "Todo o fluxo em um documento, com as validações e o briefing do coordenador.",
          zh: "整个流程汇成一份文档，包含验证标准和协调者简报。",
        }),
      },
      {
        name: "Claude Code",
        text: pick(lang, {
          es: "Un subagente por paso, un validador y un comando que corre las filas en orden.",
          en: "One subagent per step, a checker and a command that runs the rows in order.",
          pt: "Um subagente por etapa, um validador e um comando que roda as linhas em ordem.",
          zh: "每步一个子代理、一个检查代理，以及按顺序运行各行的命令。",
        }),
      },
      {
        name: "Codex",
        text: pick(lang, {
          es: "Una sección de AGENTS.md, un prompt por paso y un script (bash y PowerShell).",
          en: "An AGENTS.md section, one prompt per step and a script (bash and PowerShell).",
          pt: "Uma seção do AGENTS.md, um prompt por etapa e um script (bash e PowerShell).",
          zh: "一段AGENTS.md内容、每步一个提示词，以及脚本（bash和PowerShell）。",
        }),
      },
      {
        name: "Orca",
        text: pick(lang, {
          es: "Experimental: un brief para el coordinador de Orca y una tarea por paso y por validación.",
          en: "Experimental: a brief for Orca's coordinator and one task per step and per check.",
          pt: "Experimental: um briefing para o coordenador do Orca e uma tarefa por etapa e por validação.",
          zh: "实验性：一份给Orca协调者的简报，以及每一步、每个验证点各一个任务。",
        }),
      },
    ],
    gatesTitle: pick(lang, { es: "Validar antes de pasar el resultado", en: "Check before passing a result on", pt: "Validar antes de passar o resultado", zh: "交出结果前先验证" }),
    gatesText: pick(lang, {
      es: "Cuando una rama termina, su último paso trae criterios concretos y un prompt de validación. Revisás el resultado ahí, antes de que los pasos siguientes lo usen.",
      en: "When a branch ends, its last step comes with concrete criteria and a check prompt. You check the result there, before the next steps use it.",
      pt: "Quando um ramo termina, a última etapa traz critérios concretos e um prompt de validação. Você confere o resultado ali, antes que as próximas etapas o usem.",
      zh: "一个分支结束时，它的最后一步会附带具体的标准和一段验证提示词。你在那里检查结果，然后再交给后续步骤使用。",
    }),
    exampleTitle: pick(lang, { es: "Un flujo de ejemplo", en: "An example flow", pt: "Um fluxo de exemplo", zh: "流程示例" }),
    exampleLead: pick(lang, {
      es: "Así queda una tarea dividida en pasos: los de la misma fila corren en paralelo, y cada paso dice qué usa y qué entrega.",
      en: "This is a task split into steps: steps on the same row run in parallel, and each one says what it uses and what it hands over.",
      pt: "É assim que fica uma tarefa dividida em etapas: as da mesma linha rodam em paralelo, e cada etapa diz o que usa e o que entrega.",
      zh: "这就是一项拆分成步骤的任务：同一行的步骤可以并行，每一步都说明它使用什么、交付什么。",
    }),
    exampleOpen: pick(lang, { es: "Abrir este ejemplo para editarlo", en: "Open this example to edit it", pt: "Abrir este exemplo para editar", zh: "打开这个示例进行编辑" }),
    faqTitle: pick(lang, { es: "Preguntas frecuentes", en: "Frequently asked questions", pt: "Perguntas frequentes", zh: "常见问题" }),
  };
}
