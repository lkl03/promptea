// lib/prompts/packs/study.ts
//
// v2.1.0 — the Study prompt pack's templates, moved out of
// app/[lang]/prompts/study/page.tsx so the page and the promptea-mcp package read
// the same data. Every prompt is in the four interface languages.

import type { PackTemplate } from "./types";

export const STUDY_TEMPLATES: PackTemplate[] = [
  {
    id: "study-learn-a-topic-from-scratch",
    title: { es: "Entender un tema desde cero", en: "Learn a topic from scratch", pt: "Aprender um assunto do zero", zh: "从零开始学一个主题" },
    target: "gpt",
    purpose: "study",
    prompt: {
      es: `Estoy estudiando: [tema]
Nivel: [secundario/universidad]
Objetivo: entenderlo para poder explicarlo.

Explicá:
1) intuición (idea central)
2) definición formal
3) ejemplo resuelto
4) errores comunes
5) 5 preguntas tipo examen con respuesta breve
Si falta info, haceme hasta 3 preguntas.`,
      en: `I’m studying: [topic]
Level: [high school/university]
Goal: understand it well enough to explain it.

Explain:
1) intuition (core idea)
2) formal definition
3) worked example
4) common mistakes
5) 5 exam-style questions with short answers
If info is missing, ask up to 3 questions.`,
      pt: `Estou estudando: [assunto]
Nível: [ensino médio/faculdade]
Objetivo: entender bem o suficiente para explicar.

Explique:
1) intuição (ideia central)
2) definição formal
3) exemplo resolvido
4) erros comuns
5) 5 questões no estilo de prova, com respostas curtas
Se faltar informação, faça até 3 perguntas.`,
      zh: `我正在学习：[主题]
水平：[高中/大学]
目标：理解到能讲给别人听的程度。

请讲解：
1）直观理解（核心思想）
2）正式定义
3）一道完整的例题
4）常见错误
5）5道考试风格的题目，附简短答案
如果缺少信息，最多问我3个问题。`,
    },
  },
  {
    id: "study-summary-mind-map-flashcards",
    title: {
      es: "Resumen + mapa mental + flashcards",
      en: "Summary + mind map + flashcards",
      pt: "Resumo + mapa mental + flashcards",
      zh: "摘要 + 思维导图 + 记忆卡片",
    },
    target: "gemini",
    purpose: "study",
    prompt: {
      es: `Texto/Apuntes:
[pegá acá]

Hacé:
- resumen en 10 bullets
- mapa mental (lista jerárquica)
- 12 flashcards (Q/A)
Mantené el idioma en español.`,
      en: `Notes/Text:
[paste here]

Do:
- 10-bullet summary
- mind map (hierarchical list)
- 12 flashcards (Q/A)
Keep the output in English.`,
      pt: `Anotações/Texto:
[cole aqui]

Faça:
- resumo em 10 tópicos
- mapa mental (lista hierárquica)
- 12 flashcards (P/R)
Mantenha a saída em português.`,
      zh: `笔记/文本：
[粘贴到这里]

请完成：
- 10条要点的摘要
- 思维导图（层级列表）
- 12张记忆卡片（问/答）
输出请使用中文。`,
    },
  },
  {
    id: "study-7-day-study-plan-with-mini-quizzes",
    title: {
      es: "Plan de estudio 7 días (con mini-tests)",
      en: "7-day study plan (with mini-quizzes)",
      pt: "Plano de estudos de 7 dias (com miniquizzes)",
      zh: "7天学习计划（含小测验）",
    },
    target: "claude",
    purpose: "study",
    prompt: {
      es: `Materia: [materia]
Fecha de examen: [fecha]
Tiempo diario disponible: [minutos]
Dificultades: [temas que cuestan]

Armame un plan de 7 días con:
- objetivos por día
- ejercicios sugeridos
- mini-test diario (5 preguntas)
- repaso espaciado`,
      en: `Subject: [subject]
Exam date: [date]
Daily time available: [minutes]
Difficult topics: [topics]

Create a 7-day plan with:
- daily objectives
- suggested exercises
- daily mini-quiz (5 questions)
- spaced repetition`,
      pt: `Matéria: [matéria]
Data da prova: [data]
Tempo disponível por dia: [minutos]
Tópicos difíceis: [tópicos]

Monte um plano de 7 dias com:
- objetivos diários
- exercícios sugeridos
- miniquiz diário (5 questões)
- repetição espaçada`,
      zh: `科目：[科目]
考试日期：[日期]
每天可用时间：[分钟]
难点：[主题]

请制定一个7天计划，包括：
- 每天的目标
- 建议的练习
- 每日小测验（5道题）
- 间隔重复`,
    },
  },
  {
    id: "study-oral-exam-prep",
    title: { es: "Preparación para examen oral", en: "Oral exam prep", pt: "Preparação para prova oral", zh: "口试准备" },
    target: "grok",
    purpose: "study",
    prompt: {
      es: `Tema: [tema]
Nivel: [nivel]

Simulá un examen oral:
- haceme 10 preguntas crecientes en dificultad
- esperá mi respuesta (yo respondo)
- corregime y decime qué mejorar (breve y claro)
Empezá con la primera pregunta.`,
      en: `Topic: [topic]
Level: [level]

Simulate an oral exam:
- ask 10 questions increasing in difficulty
- wait for my answer (I will answer)
- correct me and tell me what to improve (brief and clear)
Start with question 1.`,
      pt: `Assunto: [assunto]
Nível: [nível]

Simule uma prova oral:
- faça 10 perguntas com dificuldade crescente
- espere a minha resposta (eu vou responder)
- corrija e diga o que melhorar (de forma breve e clara)
Comece pela pergunta 1.`,
      zh: `主题：[主题]
水平：[水平]

模拟一场口试：
- 问我10个难度递增的问题
- 等我回答（我会作答）
- 纠正我，并告诉我哪里需要改进（简明扼要）
从第1题开始。`,
    },
  },
  {
    id: "study-graduated-exercises-solutions",
    title: {
      es: "Ejercicios graduados + solución",
      en: "Graduated exercises + solutions",
      pt: "Exercícios graduados + soluções",
      zh: "分级练习 + 答案",
    },
    target: "deepseek",
    purpose: "study",
    prompt: {
      es: `Tema: [tema]
Objetivo: practicar hasta dominar.

Dame:
- 6 ejercicios (de fácil → difícil)
- para cada ejercicio: pista (opcional)
- soluciones completas al final
- checklist de errores comunes`,
      en: `Topic: [topic]
Goal: practice until mastery.

Give me:
- 6 exercises (easy → hard)
- for each: optional hint
- full solutions at the end
- checklist of common mistakes`,
      pt: `Assunto: [assunto]
Objetivo: praticar até dominar.

Quero:
- 6 exercícios (fácil → difícil)
- para cada um: dica opcional
- soluções completas no final
- checklist de erros comuns`,
      zh: `主题：[主题]
目标：反复练习，直到掌握。

请给我：
- 6道练习题（易 → 难）
- 每道题：可选的提示
- 最后附上完整解答
- 常见错误检查清单`,
    },
  },
  {
    id: "study-language-learning-routine-corrections",
    title: {
      es: "Aprender idioma (rutina + corrección)",
      en: "Language learning (routine + corrections)",
      pt: "Aprender idiomas (rotina + correções)",
      zh: "语言学习（日常练习 + 纠错）",
    },
    target: "gpt",
    purpose: "study",
    prompt: {
      es: `Quiero practicar [idioma] 15 min por día.
Nivel actual: [A2/B1/etc.]
Objetivo: [conversación/examen/vocabulario técnico]

Armá:
- rutina diaria 15 min
- 10 frases útiles del día
- mini-ejercicio (traducción o completar)
- pedime 3 respuestas y corregime`,
      en: `I want to practice [language] 15 minutes per day.
Current level: [A2/B1/etc.]
Goal: [conversation/exam/technical vocabulary]

Build:
- daily 15-min routine
- 10 useful phrases of the day
- mini exercise (translation or fill-in)
- ask me for 3 answers and correct me`,
      pt: `Quero praticar [idioma] 15 minutos por dia.
Nível atual: [A2/B1/etc.]
Objetivo: [conversação/prova/vocabulário técnico]

Monte:
- rotina diária de 15 min
- 10 frases úteis do dia
- miniexercício (tradução ou completar lacunas)
- peça 3 respostas minhas e corrija`,
      zh: `我想每天练习15分钟[语言]。
当前水平：[A2/B1/等]
目标：[会话/考试/专业词汇]

请安排：
- 每天15分钟的练习流程
- 每天10个实用句子
- 小练习（翻译或填空）
- 让我回答3道题，然后纠正我`,
    },
  },
];
