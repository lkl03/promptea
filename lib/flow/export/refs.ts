// lib/flow/export/refs.ts
//
// v2.0.0 (Flujo v2) — placeholder rewriting for agents, plus the localized
// wording every exporter shares. In a chat the visitor pastes "[Output of
// step 2]" by hand; an agent in a repository reads a file instead (Codex,
// Orca), and a Claude Code subagent receives its input in the Task prompt the
// coordinator writes. Files are written in the plan's language.

import type { Lang } from "@/lib/domain";
import { placeholderPattern } from "../placeholder";

/** Where a step's output is written, relative to the repository root. */
export function outPath(slug: string, id: number): string {
  return `.promptea/flows/${slug}/out/step-${id}.md`;
}

export function checkOutPath(slug: string, id: number): string {
  return `.promptea/flows/${slug}/out/check-${id}.md`;
}

const FILE_REF: Record<Lang, (path: string) => string> = {
  es: (path) => `[el contenido del archivo \`${path}\`]`,
  en: (path) => `[the contents of the file \`${path}\`]`,
  pt: (path) => `[o conteúdo do arquivo \`${path}\`]`,
  zh: (path) => `[文件\`${path}\`的内容]`,
};

const COORDINATOR_REF: Record<Lang, (id: number) => string> = {
  es: (id) => `[el resultado del paso ${id}, que el coordinador pega acá]`,
  en: (id) => `[the output of step ${id}, which the coordinator pastes here]`,
  pt: (id) => `[o resultado da etapa ${id}, que o coordenador cola aqui]`,
  zh: (id) => `[第${id}步的结果，由协调者粘贴在这里]`,
};

/** "[Output of step 2]" → "[the contents of the file `.promptea/flows/<slug>/out/step-2.md`]". */
export function toFileRefs(prompt: string, lang: Lang, slug: string): string {
  return prompt.replace(placeholderPattern(lang), (_m, raw: string) => FILE_REF[lang](outPath(slug, Number(raw))));
}

/** "[Output of step 2]" → "[the output of step 2, which the coordinator pastes here]". */
export function toCoordinatorRefs(prompt: string, lang: Lang): string {
  return prompt.replace(placeholderPattern(lang), (_m, raw: string) => COORDINATOR_REF[lang](Number(raw)));
}

export type ExportCopy = {
  workerIntro: (n: number) => string;
  handBack: string;
  checkBefore: string;
  writeTo: (path: string) => string;
  agentDesc: (n: number, head: string, goal: string) => string;
  checkerDesc: (slug: string) => string;
  checkerNote: string;
  commandDesc: (head: string) => string;
  argHint: string;
  launchParallel: string;
  afterGated: (checker: string) => string;
  criteriaTitle: string;
  criteriaFor: (n: number) => string;
  extraNotes: string;
  agentsTitle: (head: string) => string;
  agentsMerge: string;
  agentsRun: (slug: string) => string;
  agentsFiles: string;
  orcaIntro: string;
  orcaSteps: (slug: string) => string[];
  orcaAgent: string;
  setupIntro: string;
  /** Codex: the only edit outside the new files — merge the section into the repo's AGENTS.md. */
  setupAppendAgents: (sectionPath: string) => string;
  setupEnd: string;
};

export const EXPORT_COPY: Record<Lang, ExportCopy> = {
  es: {
    workerIntro: (n) => `Sos el trabajador del paso ${n} de un flujo de Promptea. Hacé solo este paso.`,
    handBack: "Qué devolvés",
    checkBefore: "Antes de responder, verificá",
    writeTo: (path) => `Escribí tu respuesta final en el archivo \`${path}\` (creá la carpeta si no existe).`,
    agentDesc: (n, head, goal) => `Paso ${n} del flujo «${head}»: ${goal} Usalo solo cuando el coordinador delegue el paso ${n}.`,
    checkerDesc: (slug) => `Valida el resultado de un paso contra sus criterios de aceptación en el flujo ${slug}.`,
    checkerNote: "El coordinador te pasa los criterios y el resultado.",
    commandDesc: (head) => `Correr el flujo de Promptea «${head}» con subagentes`,
    argHint: "[notas extra para el coordinador]",
    launchParallel: "Lanzá en paralelo los pasos de una misma fila (varias llamadas a Task en un solo mensaje), con los subagentes nombrados arriba.",
    afterGated: (checker) => `Después de cada paso con validación, llamá a ${checker} con los criterios de ese paso.`,
    criteriaTitle: "Criterios de cada validación",
    criteriaFor: (n) => `Paso ${n}`,
    extraNotes: "Notas extra del usuario",
    agentsTitle: (head) => `Flujo de Promptea: ${head}`,
    agentsMerge: "Agregá esta sección al final del AGENTS.md de la raíz del repositorio (crealo si no existe y conservá todo lo que ya tiene; si ya hay un bloque con estas mismas marcas promptea-flow, reemplazá solo ese bloque).",
    agentsRun: (slug) => `Para correrlo: \`bash .promptea/flows/${slug}/run.sh\` (o \`run.ps1\` en Windows). Agregá \`--read-only\` para que Codex no toque el árbol de trabajo.`,
    agentsFiles: "Cada paso lee los resultados que necesita de out/ y escribe el suyo ahí mismo.",
    orcaIntro: "Pegá este archivo en el agente coordinador de Orca. La orquestación de Orca es experimental y sus opciones cambian: seguí siempre la ayuda actual.",
    orcaSteps: (slug) => [
      "Corré `orca skills get orchestration --full` y usá las opciones que indique hoy.",
      "Creá la corrida: `orca orchestration run-create --objective \"<resumen>\" --json`.",
      `Por cada paso: \`orca orchestration task-create --task-title "Paso N: <título>" --spec "$(cat .promptea/flows/${slug}/tasks/step-N.md)" --json\`. Anotá el id de cada tarea.`,
      `Arrancá una fila solo cuando todas las tareas de la fila anterior tengan \`worker_done\` con resultado \`succeeded\`: \`orca orchestration worker-start --task <id> --worktree new-child --name ${slug}-step-N --agent <agente> --json\`.`,
      "Esperá resultados en bucle: `orca orchestration check --wait --types worker_done,escalation,question --json`.",
      `Pasos con validación: creá un gate con \`orca orchestration gate-create\` («El paso N cumple sus criterios») antes de despachar a los que dependen de él; corré \`.promptea/flows/${slug}/tasks/check-N.md\` (vos o un trabajador) y resolvé el gate.`,
      "Cuando todo esté listo, preguntale al usuario si quiere abrir el PR.",
    ],
    orcaAgent: "Agente por paso: `claude` cuando la IA sugerida es Claude, `codex` en los demás casos (cualquiera de los dos puede hacer un paso que no es de código).",
    setupIntro: "Creá estos archivos en la raíz del repositorio, con exactamente este contenido. No cambies nada más.",
    setupAppendAgents: (path) => `Después, y es el único otro cambio: agregá el contenido de \`${path}\` al final del AGENTS.md de la raíz del repositorio. Si AGENTS.md no existe, crealo. No borres ni reemplaces nada de lo que ya tiene; si ya hay un bloque con las mismas marcas promptea-flow, reemplazá solo ese bloque.`,
    setupEnd: "Cuando termines, listá los archivos que creaste.",
  },
  en: {
    workerIntro: (n) => `You are the worker for step ${n} of a Promptea flow. Do only this step.`,
    handBack: "What you hand back",
    checkBefore: "Before you answer, check",
    writeTo: (path) => `Write your final answer to the file \`${path}\` (create the folder if it does not exist).`,
    agentDesc: (n, head, goal) => `Step ${n} of the "${head}" flow: ${goal} Use only when the coordinator delegates step ${n}.`,
    checkerDesc: (slug) => `Validates a step's output against its acceptance criteria for the ${slug} flow.`,
    checkerNote: "The coordinator gives you the criteria and the result.",
    commandDesc: (head) => `Run the Promptea flow "${head}" with subagents`,
    argHint: "[extra notes for the coordinator]",
    launchParallel: "Launch steps on the same row in parallel (several Task calls in one message), using the subagents named above.",
    afterGated: (checker) => `After each gated step, call ${checker} with that step's criteria.`,
    criteriaTitle: "Criteria for each gate",
    criteriaFor: (n) => `Step ${n}`,
    extraNotes: "Extra notes from the user",
    agentsTitle: (head) => `Promptea flow: ${head}`,
    agentsMerge: "Append this section to AGENTS.md at the root of the repository (create the file if it does not exist and keep everything already in it; if it already has a block with these same promptea-flow markers, replace only that block).",
    agentsRun: (slug) => `To run it: \`bash .promptea/flows/${slug}/run.sh\` (or \`run.ps1\` on Windows). Add \`--read-only\` so Codex does not touch the working tree.`,
    agentsFiles: "Each step reads the outputs it needs from out/ and writes its own there.",
    orcaIntro: "Paste this file into the coordinator agent in Orca. Orca's orchestration is experimental and its flags change: always follow its current help.",
    orcaSteps: (slug) => [
      "Run `orca skills get orchestration --full` and use the flags it lists today.",
      "Create the run: `orca orchestration run-create --objective \"<summary>\" --json`.",
      `For each step: \`orca orchestration task-create --task-title "Step N: <title>" --spec "$(cat .promptea/flows/${slug}/tasks/step-N.md)" --json\`. Record each task id.`,
      `Start a row only when every task of the previous row has \`worker_done\` with outcome \`succeeded\`: \`orca orchestration worker-start --task <id> --worktree new-child --name ${slug}-step-N --agent <agent> --json\`.`,
      "Wait for results in a loop: `orca orchestration check --wait --types worker_done,escalation,question --json`.",
      `Gated steps: create a gate with \`orca orchestration gate-create\` ("Step N passes its checks") before dispatching the steps that depend on it; run \`.promptea/flows/${slug}/tasks/check-N.md\` (yourself or as a worker) and resolve the gate.`,
      "When everything is done, ask the user whether to open the PR.",
    ],
    orcaAgent: "Agent per step: `claude` when the suggested AI is Claude, `codex` otherwise (either one can do a step that is not about code).",
    setupIntro: "Create these files at the root of the repository, with exactly this content. Do not change anything else.",
    setupAppendAgents: (path) => `Then, as the only other change: append the content of \`${path}\` to AGENTS.md at the root of the repository. If AGENTS.md does not exist, create it. Do not delete or replace anything already in it; if it already has a block with the same promptea-flow markers, replace only that block.`,
    setupEnd: "When you are done, list the files you created.",
  },
  pt: {
    workerIntro: (n) => `Você é o trabalhador da etapa ${n} de um fluxo do Promptea. Faça só esta etapa.`,
    handBack: "O que você devolve",
    checkBefore: "Antes de responder, confira",
    writeTo: (path) => `Escreva sua resposta final no arquivo \`${path}\` (crie a pasta se ela não existir).`,
    agentDesc: (n, head, goal) => `Etapa ${n} do fluxo "${head}": ${goal} Use só quando o coordenador delegar a etapa ${n}.`,
    checkerDesc: (slug) => `Valida o resultado de uma etapa contra seus critérios de aceite no fluxo ${slug}.`,
    checkerNote: "O coordenador passa os critérios e o resultado.",
    commandDesc: (head) => `Rodar o fluxo do Promptea "${head}" com subagentes`,
    argHint: "[notas extras para o coordenador]",
    launchParallel: "Lance em paralelo as etapas da mesma linha (várias chamadas a Task em uma só mensagem), com os subagentes nomeados acima.",
    afterGated: (checker) => `Depois de cada etapa com validação, chame ${checker} com os critérios dessa etapa.`,
    criteriaTitle: "Critérios de cada validação",
    criteriaFor: (n) => `Etapa ${n}`,
    extraNotes: "Notas extras do usuário",
    agentsTitle: (head) => `Fluxo do Promptea: ${head}`,
    agentsMerge: "Adicione esta seção ao final do AGENTS.md na raiz do repositório (crie o arquivo se ele não existir e mantenha tudo o que já está nele; se já houver um bloco com estas mesmas marcas promptea-flow, substitua só esse bloco).",
    agentsRun: (slug) => `Para rodar: \`bash .promptea/flows/${slug}/run.sh\` (ou \`run.ps1\` no Windows). Adicione \`--read-only\` para o Codex não mexer na árvore de trabalho.`,
    agentsFiles: "Cada etapa lê de out/ os resultados de que precisa e escreve o seu ali mesmo.",
    orcaIntro: "Cole este arquivo no agente coordenador do Orca. A orquestração do Orca é experimental e as opções mudam: siga sempre a ajuda atual.",
    orcaSteps: (slug) => [
      "Rode `orca skills get orchestration --full` e use as opções que ele indicar hoje.",
      "Crie a execução: `orca orchestration run-create --objective \"<resumo>\" --json`.",
      `Para cada etapa: \`orca orchestration task-create --task-title "Etapa N: <título>" --spec "$(cat .promptea/flows/${slug}/tasks/step-N.md)" --json\`. Anote o id de cada tarefa.`,
      `Comece uma linha só quando todas as tarefas da linha anterior tiverem \`worker_done\` com resultado \`succeeded\`: \`orca orchestration worker-start --task <id> --worktree new-child --name ${slug}-step-N --agent <agente> --json\`.`,
      "Espere resultados em loop: `orca orchestration check --wait --types worker_done,escalation,question --json`.",
      `Etapas com validação: crie um gate com \`orca orchestration gate-create\` ("A etapa N atende seus critérios") antes de despachar as que dependem dela; rode \`.promptea/flows/${slug}/tasks/check-N.md\` (você ou um trabalhador) e resolva o gate.`,
      "Quando tudo estiver pronto, pergunte ao usuário se ele quer abrir o PR.",
    ],
    orcaAgent: "Agente por etapa: `claude` quando a IA sugerida é o Claude, `codex` nos outros casos (qualquer um dos dois pode fazer uma etapa que não é de código).",
    setupIntro: "Crie estes arquivos na raiz do repositório, com exatamente este conteúdo. Não mude mais nada.",
    setupAppendAgents: (path) => `Depois, como única outra mudança: adicione o conteúdo de \`${path}\` ao final do AGENTS.md na raiz do repositório. Se o AGENTS.md não existir, crie-o. Não apague nem substitua nada do que já está nele; se já houver um bloco com as mesmas marcas promptea-flow, substitua só esse bloco.`,
    setupEnd: "Quando terminar, liste os arquivos que você criou.",
  },
  zh: {
    workerIntro: (n) => `你是一个Promptea流程中第${n}步的执行者。只完成这一步。`,
    handBack: "你要交回的内容",
    checkBefore: "回答之前请检查",
    writeTo: (path) => `把你的最终答案写入文件\`${path}\`（如果文件夹不存在就先创建）。`,
    agentDesc: (n, head, goal) => `“${head}”流程的第${n}步：${goal} 只在协调者分派第${n}步时使用。`,
    checkerDesc: (slug) => `对照验收标准检查${slug}流程中某一步的结果。`,
    checkerNote: "协调者会提供标准和结果。",
    commandDesc: (head) => `用子代理运行Promptea流程“${head}”`,
    argHint: "[给协调者的补充说明]",
    launchParallel: "同一行的步骤并行启动（在一条消息中发起多个Task调用），使用上面列出的子代理。",
    afterGated: (checker) => `每个带验证的步骤完成后，用该步骤的标准调用${checker}。`,
    criteriaTitle: "各验证点的标准",
    criteriaFor: (n) => `第${n}步`,
    extraNotes: "用户的补充说明",
    agentsTitle: (head) => `Promptea流程：${head}`,
    agentsMerge: "把这一节追加到代码仓库根目录的AGENTS.md末尾（文件不存在就新建，保留其中已有的全部内容；如果已经有带相同promptea-flow标记的区块，只替换那个区块）。",
    agentsRun: (slug) => `运行方式：\`bash .promptea/flows/${slug}/run.sh\`（Windows上用\`run.ps1\`）。加上\`--read-only\`可以让Codex不修改工作区。`,
    agentsFiles: "每一步从out/读取所需的结果，并把自己的结果写到同一个目录。",
    orcaIntro: "把这个文件粘贴给Orca中的协调者代理。Orca的编排功能仍是实验性的，参数会变化：请始终以当前的帮助为准。",
    orcaSteps: (slug) => [
      "运行`orca skills get orchestration --full`，使用它当前列出的参数。",
      "创建运行：`orca orchestration run-create --objective \"<概要>\" --json`。",
      `每一步：\`orca orchestration task-create --task-title "第N步：<标题>" --spec "$(cat .promptea/flows/${slug}/tasks/step-N.md)" --json\`。记下每个任务的id。`,
      `只有当上一行所有任务都收到结果为\`succeeded\`的\`worker_done\`后，才开始下一行：\`orca orchestration worker-start --task <id> --worktree new-child --name ${slug}-step-N --agent <代理> --json\`。`,
      "循环等待结果：`orca orchestration check --wait --types worker_done,escalation,question --json`。",
      `带验证的步骤：在分派依赖它的步骤之前，用\`orca orchestration gate-create\`创建一个gate（“第N步通过检查”）；运行\`.promptea/flows/${slug}/tasks/check-N.md\`（由你或一个执行者完成）并解决该gate。`,
      "全部完成后，询问用户是否要创建PR。",
    ],
    orcaAgent: "每一步的代理：推荐AI是Claude时用`claude`，其他情况用`codex`（非代码步骤两者都可以完成）。",
    setupIntro: "在代码仓库根目录创建以下文件，内容必须完全一致。不要修改其他任何内容。",
    setupAppendAgents: (path) => `然后，这是唯一的其他改动：把\`${path}\`的内容追加到代码仓库根目录的AGENTS.md末尾。如果AGENTS.md不存在就新建。不要删除或替换其中已有的任何内容；如果已经有带相同promptea-flow标记的区块，只替换那个区块。`,
    setupEnd: "完成后，列出你创建的文件。",
  },
};
