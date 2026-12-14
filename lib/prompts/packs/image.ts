// lib/prompts/packs/image.ts
//
// v2.1.0 — the Image prompt pack's templates, moved out of
// app/[lang]/prompts/image/page.tsx so the page and the promptea-mcp package read
// the same data. Every prompt is in the four interface languages.

import type { PackTemplate } from "./types";

export const IMAGE_TEMPLATES: PackTemplate[] = [
  {
    id: "image-product-e-commerce-style",
    title: { es: "Producto (foto tipo e-commerce)", en: "Product (e-commerce style)", pt: "Produto (estilo e-commerce)", zh: "产品图（电商风格）" },
    target: "gpt",
    purpose: "image",
    prompt: {
      es: `Generá una imagen de producto:
- producto: [qué es]
- material: [material]
- color: [color]
- fondo: blanco limpio
- iluminación: softbox, sombras suaves
- encuadre: 3/4 view + variante frontal
- estilo: hiperrealista
- relación de aspecto: 1:1

Dame 3 variantes con cambios sutiles.`,
      en: `Generate a product image:
- product: [what]
- material: [material]
- color: [color]
- background: clean white
- lighting: softbox, soft shadows
- framing: 3/4 view + front variant
- style: hyper-realistic
- aspect ratio: 1:1

Give 3 variants with subtle changes.`,
      pt: `Gere uma imagem de produto:
- produto: [o quê]
- material: [material]
- cor: [cor]
- fundo: branco limpo
- iluminação: softbox, sombras suaves
- enquadramento: vista 3/4 + variante frontal
- estilo: hiper-realista
- proporção: 1:1

Entregue 3 variantes com mudanças sutis.`,
      zh: `生成一张产品图：
- 产品：[是什么]
- 材质：[材质]
- 颜色：[颜色]
- 背景：干净的纯白色
- 光线：柔光箱，柔和阴影
- 构图：3/4视角 + 正面变体
- 风格：超写实
- 宽高比：1:1

给出3个只有细微差别的变体。`,
    },
  },
  {
    id: "image-editorial-illustration-style",
    title: {
      es: "Ilustración estilo editorial",
      en: "Editorial illustration style",
      pt: "Estilo de ilustração editorial",
      zh: "编辑插画风格",
    },
    target: "claude",
    purpose: "image",
    prompt: {
      es: `Ilustración editorial:
- tema: [tema]
- estilo: tinta + acuarela suave
- paleta: [colores]
- composición: sujeto a la izquierda, espacio negativo a la derecha
- mood: [mood]
- textura: papel
- relación de aspecto: 4:5

Incluí 2 variantes de composición.`,
      en: `Editorial illustration:
- topic: [topic]
- style: ink + soft watercolor
- palette: [colors]
- composition: subject left, negative space right
- mood: [mood]
- texture: paper grain
- aspect ratio: 4:5

Include 2 composition variants.`,
      pt: `Ilustração editorial:
- tema: [tema]
- estilo: nanquim + aquarela suave
- paleta: [cores]
- composição: sujeito à esquerda, espaço negativo à direita
- clima: [clima]
- textura: grão de papel
- proporção: 4:5

Inclua 2 variantes de composição.`,
      zh: `编辑插画：
- 主题：[主题]
- 风格：墨线 + 柔和水彩
- 配色：[颜色]
- 构图：主体在左，右侧留白
- 氛围：[氛围]
- 质感：纸张纹理
- 宽高比：4:5

包含2种构图变体。`,
    },
  },
  {
    id: "image-character-turnaround",
    title: { es: "Personaje (turnaround)", en: "Character (turnaround)", pt: "Personagem (turnaround)", zh: "角色设计（三视图）" },
    target: "gpt",
    purpose: "image",
    prompt: {
      es: `Diseñá un personaje:
- descripción: [edad, rasgos, ropa]
- estilo: animación moderna (limpio)
- 3 poses: frontal, perfil, espalda
- expresión: 3 emociones
- fondo: gris neutro
- relación de aspecto: 16:9

Evitá texto en la imagen.`,
      en: `Design a character:
- description: [age, traits, outfit]
- style: modern animation (clean)
- 3 poses: front, side, back
- expression: 3 emotions
- background: neutral gray
- aspect ratio: 16:9

Avoid text in the image.`,
      pt: `Crie um personagem:
- descrição: [idade, traços, roupa]
- estilo: animação moderna (limpa)
- 3 poses: frente, perfil, costas
- expressão: 3 emoções
- fundo: cinza neutro
- proporção: 16:9

Evite texto na imagem.`,
      zh: `设计一个角色：
- 描述：[年龄、特征、服装]
- 风格：现代动画（简洁）
- 3个姿势：正面、侧面、背面
- 表情：3种情绪
- 背景：中性灰
- 宽高比：16:9

图中不要出现文字。`,
    },
  },
  {
    id: "image-youtube-style-thumbnail-no-text",
    title: {
      es: "Thumbnail estilo YouTube (sin texto)",
      en: "YouTube-style thumbnail (no text)",
      pt: "Thumbnail estilo YouTube (sem texto)",
      zh: "YouTube风格缩略图（无文字）",
    },
    target: "gemini",
    purpose: "image",
    prompt: {
      es: `Necesito una thumbnail:
- tema: [tema]
- estilo: alto contraste, nítido
- sujeto: [quién/qué]
- fondo: simple, con profundidad
- lighting: rim light
- relación de aspecto: 16:9
- NO texto (lo agrego después)

Dame 4 variantes con diferentes composiciones.`,
      en: `I need a thumbnail:
- topic: [topic]
- style: high contrast, sharp
- subject: [who/what]
- background: simple with depth
- lighting: rim light
- aspect ratio: 16:9
- NO text (I’ll add later)

Give 4 variants with different compositions.`,
      pt: `Preciso de uma thumbnail:
- tema: [tema]
- estilo: alto contraste, nítido
- sujeito: [quem/o quê]
- fundo: simples, com profundidade
- iluminação: luz de recorte
- proporção: 16:9
- SEM texto (eu adiciono depois)

Entregue 4 variantes com composições diferentes.`,
      zh: `我需要一张缩略图：
- 主题：[主题]
- 风格：高对比度，清晰锐利
- 主体：[谁/什么]
- 背景：简洁且有纵深感
- 光线：轮廓光
- 宽高比：16:9
- 不要文字（我之后自己加）

给出4个构图不同的变体。`,
    },
  },
  {
    id: "image-cinematic-landscape",
    title: { es: "Paisaje cinematográfico", en: "Cinematic landscape", pt: "Paisagem cinematográfica", zh: "电影感风景" },
    target: "grok",
    purpose: "image",
    prompt: {
      es: `Paisaje cinematográfico:
- lugar: [descripción]
- hora: golden hour
- atmósfera: niebla ligera
- lente: 35mm, profundidad de campo suave
- detalle: elementos en primer plano
- estilo: cine, color grading teal/orange sutil
- relación de aspecto: 21:9`,
      en: `Cinematic landscape:
- place: [description]
- time: golden hour
- atmosphere: light fog
- lens: 35mm, soft depth of field
- detail: foreground elements
- style: cinema, subtle teal/orange grading
- aspect ratio: 21:9`,
      pt: `Paisagem cinematográfica:
- lugar: [descrição]
- horário: golden hour
- atmosfera: neblina leve
- lente: 35mm, profundidade de campo suave
- detalhe: elementos em primeiro plano
- estilo: cinema, color grading teal/orange sutil
- proporção: 21:9`,
      zh: `电影感风景：
- 地点：[描述]
- 时间：黄金时刻
- 氛围：薄雾
- 镜头：35mm，柔和的景深
- 细节：前景元素
- 风格：电影感，轻微的青橙色调色
- 宽高比：21:9`,
    },
  },
  {
    id: "image-icon-set-ui-illustration",
    title: {
      es: "Icon set / UI illustration",
      en: "Icon set / UI illustration",
      pt: "Conjunto de ícones / ilustração de UI",
      zh: "图标集 / UI插画",
    },
    target: "deepseek",
    purpose: "image",
    prompt: {
      es: `Diseñá un set de íconos:
- tema: [tema]
- estilo: outline limpio, 2px
- consistencia: mismo grid y radio
- fondo: transparente
- relación de aspecto: 1:1 por ícono

Dame 12 íconos distintos (describilos).`,
      en: `Design an icon set:
- theme: [theme]
- style: clean outline, 2px
- consistency: same grid and radius
- background: transparent
- aspect ratio: 1:1 per icon

Provide 12 different icons (describe them).`,
      pt: `Crie um conjunto de ícones:
- tema: [tema]
- estilo: contorno limpo, 2px
- consistência: mesma grade e mesmo raio
- fundo: transparente
- proporção: 1:1 por ícone

Entregue 12 ícones diferentes (descreva cada um).`,
      zh: `设计一套图标：
- 主题：[主题]
- 风格：简洁线性，2px
- 一致性：相同的网格和圆角
- 背景：透明
- 宽高比：每个图标1:1

提供12个不同的图标（逐一描述）。`,
    },
  },
];
