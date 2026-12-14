// lib/prompts/packs/marketing.ts
//
// v2.1.0 — the Marketing prompt pack's templates, moved out of
// app/[lang]/prompts/marketing/page.tsx so the page and the promptea-mcp package read
// the same data. Every prompt is in the four interface languages.

import type { PackTemplate } from "./types";

export const MARKETING_TEMPLATES: PackTemplate[] = [
  {
    id: "marketing-landing-hero-bullets-cta",
    title: {
      es: "Landing hero + bullets + CTA",
      en: "Landing hero + bullets + CTA",
      pt: "Hero de landing + bullets + CTA",
      zh: "落地页首屏 + 要点 + CTA",
    },
    target: "gpt",
    purpose: "marketing",
    prompt: {
      es: `Producto: [qué es]
Audiencia: [para quién]
Dolor: [dolor]
Propuesta de valor: [valor]
Tono: [profesional/cancha/divertido]

Escribí:
- 5 headlines
- 5 subheadlines
- 6 bullets de beneficios (sin promesas falsas)
- 3 CTAs`,
      en: `Product: [what it is]
Audience: [who it’s for]
Pain: [pain]
Value prop: [value]
Tone: [professional/friendly/playful]

Write:
- 5 headlines
- 5 subheadlines
- 6 benefit bullets (no false promises)
- 3 CTAs`,
      pt: `Produto: [o que é]
Público: [para quem]
Dor: [dor]
Proposta de valor: [valor]
Tom: [profissional/amigável/descontraído]

Escreva:
- 5 títulos
- 5 subtítulos
- 6 bullets de benefícios (sem promessas falsas)
- 3 CTAs`,
      zh: `产品：[是什么]
受众：[面向谁]
痛点：[痛点]
价值主张：[价值]
语气：[专业/亲和/轻松有趣]

请写：
- 5个主标题
- 5个副标题
- 6条利益点（不做虚假承诺）
- 3个CTA`,
    },
  },
  {
    id: "marketing-google-ads-search-by-intent",
    title: {
      es: "Google Ads (Search) por intención",
      en: "Google Ads (Search) by intent",
      pt: "Google Ads (Search) por intenção",
      zh: "按搜索意图组织的Google Ads（搜索广告）",
    },
    target: "gemini",
    purpose: "marketing",
    prompt: {
      es: `Producto: [qué es]
País/idioma: [es/en]
Objetivo: leads

Generá:
- 15 keywords long-tail
- 5 grupos por intención
- 3 RSA por grupo (títulos + descripciones)
- negativas sugeridas`,
      en: `Product: [what it is]
Country/language: [es/en]
Goal: leads

Generate:
- 15 long-tail keywords
- 5 intent-based groups
- 3 RSAs per group (headlines + descriptions)
- suggested negatives`,
      pt: `Produto: [o que é]
País/idioma: [pt/es/en]
Objetivo: leads

Gere:
- 15 palavras-chave de cauda longa
- 5 grupos por intenção
- 3 RSAs por grupo (títulos + descrições)
- palavras-chave negativas sugeridas`,
      zh: `产品：[是什么]
国家/语言：[zh/en]
目标：获取潜在客户（leads）

生成：
- 15个长尾关键词
- 5个按搜索意图划分的广告组
- 每组3条RSA（标题 + 描述）
- 建议的否定关键词`,
    },
  },
  {
    id: "marketing-cold-email-short-and-human",
    title: { es: "Email frío (corto y humano)", en: "Cold email (short and human)", pt: "Cold e-mail (curto e humano)", zh: "开发信（简短、有人情味）" },
    target: "claude",
    purpose: "marketing",
    prompt: {
      es: `A quién: [rol / industria]
Problema: [problema]
Prueba: [evidencia si hay]
Oferta: [demo / free tool]

Escribí:
- 3 asuntos
- email <=120 palabras
- follow-up 48hs después
Sin exagerar ni vender humo.`,
      en: `To: [role / industry]
Problem: [problem]
Proof: [evidence if any]
Offer: [demo / free tool]

Write:
- 3 subject lines
- email <=120 words
- follow-up after 48h
No hype, no exaggerated claims.`,
      pt: `Para: [cargo / setor]
Problema: [problema]
Prova: [evidência, se houver]
Oferta: [demo / ferramenta grátis]

Escreva:
- 3 assuntos
- e-mail com até 120 palavras
- follow-up depois de 48h
Sem hype, sem afirmações exageradas.`,
      zh: `收件人：[职位 / 行业]
问题：[问题]
证明：[证据（如有）]
提议：[演示 / 免费工具]

请写：
- 3个邮件主题
- 邮件正文不超过120字
- 48小时后的跟进邮件
不要炒作，不要夸大其词。`,
    },
  },
  {
    id: "marketing-positioning-core-messaging",
    title: {
      es: "Posicionamiento (mensaje central)",
      en: "Positioning (core messaging)",
      pt: "Posicionamento (mensagem central)",
      zh: "定位（核心信息）",
    },
    target: "gpt",
    purpose: "marketing",
    prompt: {
      es: `Producto: [qué es]
Competidores: [lista]
Audiencia: [para quién]

Armá:
- propuesta de posicionamiento (1 frase)
- 3 mensajes clave
- 3 objeciones + respuestas
- 10 claims “seguros” (sin promesas fuertes)`,
      en: `Product: [what it is]
Competitors: [list]
Audience: [who it’s for]

Create:
- positioning statement (1 sentence)
- 3 key messages
- 3 objections + answers
- 10 safe claims (no big promises)`,
      pt: `Produto: [o que é]
Concorrentes: [lista]
Público: [para quem]

Crie:
- declaração de posicionamento (1 frase)
- 3 mensagens-chave
- 3 objeções + respostas
- 10 afirmações seguras (sem grandes promessas)`,
      zh: `产品：[是什么]
竞争对手：[列表]
受众：[面向谁]

请制作：
- 定位陈述（1句话）
- 3条核心信息
- 3个常见异议及回应
- 10条稳妥的宣传说法（不做夸大承诺）`,
    },
  },
  {
    id: "marketing-x-content-thread-single-posts",
    title: {
      es: "Contenido para X (hilo + posts sueltos)",
      en: "X content (thread + single posts)",
      pt: "Conteúdo para o X (thread + posts avulsos)",
      zh: "X内容（推文串 + 单条帖子）",
    },
    target: "grok",
    purpose: "marketing",
    prompt: {
      es: `Producto: [qué es]
Audiencia: [para quién]
Tono: directo y claro

Generá:
- 1 hilo de 6 tweets (educativo, no venta dura)
- 5 tweets sueltos (hooks distintos)
- CTA suave al final`,
      en: `Product: [what it is]
Audience: [who it’s for]
Tone: direct and clear

Generate:
- 1 thread of 6 tweets (educational, not hard-sell)
- 5 single tweets (different hooks)
- soft CTA at the end`,
      pt: `Produto: [o que é]
Público: [para quem]
Tom: direto e claro

Gere:
- 1 thread de 6 posts (educativa, sem venda agressiva)
- 5 posts avulsos (ganchos diferentes)
- CTA suave no final`,
      zh: `产品：[是什么]
受众：[面向谁]
语气：直接、清晰

生成：
- 1个由6条推文组成的推文串（以科普为主，不硬推销）
- 5条单独的推文（开头钩子各不相同）
- 结尾放一个温和的CTA`,
    },
  },
  {
    id: "marketing-a-b-hooks-10-variations",
    title: { es: "A/B test de hooks (10 variantes)", en: "A/B hooks (10 variations)", pt: "Ganchos A/B (10 variações)", zh: "A/B测试开头钩子（10个变体）" },
    target: "deepseek",
    purpose: "marketing",
    prompt: {
      es: `Contexto:
- producto: [qué es]
- promesa (realista): [beneficio]
- audiencia: [para quién]
- canal: [landing / ads / tiktok / X]

Dame 10 hooks distintos:
- 3 curiosidad
- 3 dolor
- 2 comparación
- 2 contrarian
Sin claims falsos.`,
      en: `Context:
- product: [what it is]
- realistic promise: [benefit]
- audience: [who]
- channel: [landing / ads / tiktok / X]

Give 10 different hooks:
- 3 curiosity
- 3 pain
- 2 comparison
- 2 contrarian
No false claims.`,
      pt: `Contexto:
- produto: [o que é]
- promessa realista: [benefício]
- público: [quem]
- canal: [landing / anúncios / tiktok / X]

Entregue 10 ganchos diferentes:
- 3 de curiosidade
- 3 de dor
- 2 de comparação
- 2 contraintuitivos
Sem afirmações falsas.`,
      zh: `背景：
- 产品：[是什么]
- 现实可行的承诺：[好处]
- 受众：[面向谁]
- 渠道：[落地页 / 广告 / tiktok / X]

给出10个不同的开头钩子：
- 3个制造好奇
- 3个戳中痛点
- 2个做对比
- 2个反常识
不要虚假宣传。`,
    },
  },
];
