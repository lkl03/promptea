// lib/prompts/packs/code.ts
//
// v2.1.0 — the Code prompt pack's templates, moved out of
// app/[lang]/prompts/code/page.tsx so the page and the promptea-mcp package read
// the same data. Every prompt is in the four interface languages.

import type { PackTemplate } from "./types";

export const CODE_TEMPLATES: PackTemplate[] = [
  {
    id: "code-debugging-with-reproducible-steps",
    title: {
      es: "Debugging con pasos reproducibles",
      en: "Debugging with reproducible steps",
      pt: "Depuração com passos reproduzíveis",
      zh: "带可复现步骤的调试",
    },
    target: "gpt",
    purpose: "code",
    prompt: {
      es: `Estoy teniendo este bug:

Contexto:
- Stack: [Next.js / Node / Python / etc.]
- Entorno: [local/prod]
- Qué espero:
- Qué pasa:

Logs:
[pegá logs]

Código mínimo:
[pegá snippet]

Necesito:
1) hipótesis más probable
2) pasos para reproducir
3) fix (con diff/snippet)
4) edge cases
Si falta algo, preguntame 1–3 cosas antes.`,
      en: `I’m hitting this bug:

Context:
- Stack: [Next.js / Node / Python / etc.]
- Environment: [local/prod]
- Expected:
- Actual:

Logs:
[paste logs]

Minimal code:
[paste snippet]

I need:
1) most likely hypothesis
2) repro steps
3) fix (diff/snippet)
4) edge cases
If missing info, ask 1–3 questions first.`,
      pt: `Estou com este bug:

Contexto:
- Stack: [Next.js / Node / Python / etc.]
- Ambiente: [local/produção]
- O que eu esperava:
- O que acontece:

Logs:
[cole os logs]

Código mínimo:
[cole o trecho]

Preciso de:
1) a hipótese mais provável
2) passos para reproduzir
3) correção (com diff/trecho de código)
4) casos de borda
Se faltar informação, faça de 1 a 3 perguntas antes.`,
      zh: `我遇到了这个bug：

背景：
- 技术栈：[Next.js / Node / Python / 等]
- 环境：[本地/生产]
- 预期结果：
- 实际结果：

日志：
[粘贴日志]

最小代码：
[粘贴代码片段]

我需要：
1）最可能的原因假设
2）复现步骤
3）修复方案（附diff/代码片段）
4）边界情况
如果缺少信息，先问我1–3个问题。`,
    },
  },
  {
    id: "code-code-review-with-criteria",
    title: { es: "Code review con criterios", en: "Code review with criteria", pt: "Code review com critérios", zh: "按明确标准进行代码审查" },
    target: "claude",
    purpose: "code",
    prompt: {
      es: `Revisá este código:

[pegá código]

Evaluá:
- Correctitud
- Seguridad
- Performance
- Legibilidad
- Tests faltantes

Devolvé:
- issues priorizados
- fixes concretos (snippets)
- checklist de tests`,
      en: `Review this code:

[paste code]

Evaluate:
- Correctness
- Security
- Performance
- Readability
- Missing tests

Return:
- prioritized issues
- concrete fixes (snippets)
- test checklist`,
      pt: `Revise este código:

[cole o código]

Avalie:
- Correção
- Segurança
- Desempenho
- Legibilidade
- Testes que faltam

Retorne:
- problemas priorizados
- correções concretas (trechos de código)
- checklist de testes`,
      zh: `审查这段代码：

[粘贴代码]

评估：
- 正确性
- 安全性
- 性能
- 可读性
- 缺失的测试

返回：
- 按优先级排列的问题
- 具体的修复方案（代码片段）
- 测试清单`,
    },
  },
  {
    id: "code-feature-design-step-plan",
    title: {
      es: "Diseño de feature (plan por pasos)",
      en: "Feature design (step plan)",
      pt: "Design de funcionalidade (plano em passos)",
      zh: "功能设计（分步计划）",
    },
    target: "gemini",
    purpose: "code",
    prompt: {
      es: `Quiero implementar: [feature]
Restricciones: [tiempo, stack, límites]
Usuarios: [quién lo usa]

Proponé:
- arquitectura simple
- endpoints/módulos
- modelo de datos
- casos borde
- plan por pasos`,
      en: `I want to implement: [feature]
Constraints: [time, stack, limits]
Users: [who uses it]

Propose:
- simple architecture
- endpoints/modules
- data model
- edge cases
- step plan`,
      pt: `Quero implementar: [funcionalidade]
Restrições: [prazo, stack, limites]
Usuários: [quem vai usar]

Proponha:
- arquitetura simples
- endpoints/módulos
- modelo de dados
- casos de borda
- plano em passos`,
      zh: `我想实现：[功能]
约束：[时间、技术栈、限制]
用户：[谁会使用]

请给出：
- 简单的架构
- 接口/模块
- 数据模型
- 边界情况
- 分步计划`,
    },
  },
  {
    id: "code-refactor-with-clear-goals",
    title: {
      es: "Refactor con objetivos claros",
      en: "Refactor with clear goals",
      pt: "Refatoração com objetivos claros",
      zh: "目标明确的重构",
    },
    target: "deepseek",
    purpose: "code",
    prompt: {
      es: `Refactorizá este código con estos objetivos:
- reducir complejidad
- mejorar nombres
- separar responsabilidades
- mantener comportamiento (no romper API)

Código:
[pegá código]

Devolvé:
- explicación breve
- diff/snippets
- tests sugeridos`,
      en: `Refactor this code with goals:
- reduce complexity
- improve naming
- separate responsibilities
- keep behavior (don’t break API)

Code:
[paste code]

Return:
- brief explanation
- diff/snippets
- suggested tests`,
      pt: `Refatore este código com os objetivos:
- reduzir a complexidade
- melhorar os nomes
- separar responsabilidades
- manter o comportamento (sem quebrar a API)

Código:
[cole o código]

Retorne:
- explicação breve
- diff/trechos de código
- testes sugeridos`,
      zh: `按以下目标重构这段代码：
- 降低复杂度
- 改进命名
- 分离职责
- 保持行为不变（不破坏API）

代码：
[粘贴代码]

返回：
- 简要说明
- diff/代码片段
- 建议补充的测试`,
    },
  },
  {
    id: "code-write-tests-unit-integration",
    title: {
      es: "Escribir tests (unit + integration)",
      en: "Write tests (unit + integration)",
      pt: "Escrever testes (unitários + integração)",
      zh: "编写测试（单元测试和集成测试）",
    },
    target: "gpt",
    purpose: "code",
    prompt: {
      es: `Necesito tests para este módulo:

Stack: [jest/vitest/etc.]
Código:
[pegá código]

Pedime:
- qué casos cubrir (lista)
- tests unitarios (snippets)
- 1–2 tests de integración
- cómo correrlos`,
      en: `I need tests for this module:

Stack: [jest/vitest/etc.]
Code:
[paste code]

Provide:
- cases to cover (list)
- unit tests (snippets)
- 1–2 integration tests
- how to run them`,
      pt: `Preciso de testes para este módulo:

Stack: [jest/vitest/etc.]
Código:
[cole o código]

Entregue:
- casos a cobrir (lista)
- testes unitários (trechos de código)
- 1 ou 2 testes de integração
- como executá-los`,
      zh: `我需要为这个模块编写测试：

技术栈：[jest/vitest/等]
代码：
[粘贴代码]

请提供：
- 需要覆盖的用例（列表）
- 单元测试（代码片段）
- 1–2个集成测试
- 运行方法`,
    },
  },
  {
    id: "code-performance-diagnose-optimize",
    title: {
      es: "Performance: diagnóstico + optimización",
      en: "Performance: diagnose + optimize",
      pt: "Desempenho: diagnosticar + otimizar",
      zh: "性能：诊断与优化",
    },
    target: "grok",
    purpose: "code",
    prompt: {
      es: `Tengo un problema de performance.

Contexto:
- app: [web/api]
- síntoma: [latencia/CPU/memoria]
- métricas: [p95, RPS, etc.]

Código/logs:
[pegá]

Dame:
- hipótesis por impacto
- cómo medir (profiling)
- fixes y tradeoffs`,
      en: `I have a performance issue.

Context:
- app: [web/api]
- symptom: [latency/CPU/memory]
- metrics: [p95, RPS, etc.]

Code/logs:
[paste]

Give me:
- hypotheses by impact
- how to measure (profiling)
- fixes and tradeoffs`,
      pt: `Tenho um problema de desempenho.

Contexto:
- app: [web/api]
- sintoma: [latência/CPU/memória]
- métricas: [p95, RPS, etc.]

Código/logs:
[cole aqui]

Quero:
- hipóteses por impacto
- como medir (profiling)
- correções e trade-offs`,
      zh: `我遇到了一个性能问题。

背景：
- 应用：[web/api]
- 症状：[延迟/CPU/内存]
- 指标：[p95、RPS等]

代码/日志：
[粘贴]

请给我：
- 按影响大小排列的原因假设
- 如何测量（性能分析）
- 修复方案及其利弊权衡`,
    },
  },
];
