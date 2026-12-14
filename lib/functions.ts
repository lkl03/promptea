// lib/functions.ts
//
// v2.0.0 — the single source of truth for what Promptea does.
//
// Promptea grew from "analyze a prompt" into a set of functions. Until v1.9
// that list lived in five places that drifted apart (the TopBar's NAV_LINKS,
// the footer's inline labels, the home's action cards, How It Works, llms.txt),
// so Flow and Agent-Ready were missing from some of them. From v2.0 every
// surface that lists the functions reads them from here:
//
//   - the home hub (logo + one dot per function; Resources fans out its
//     children; `dotPositions()` below lays the dots on an ellipse),
//   - the navbar (`tier` decides whether a function sits in "Tools ▾", is a
//     direct link on the bar, or sits in "Resources ▾"; NAV_LINKS in
//     components/TopBar.tsx is derived from FUNCTIONS),
//   - the footer sitemap, How It Works (a part per function) and the
//     llms / JSON-LD feature lists (`seoId` points at CORE_PAGES).
//
// Copy: `title` is the short name (identical to dict.nav[navKey]; test-enforced
// so the bar, the menus and the dots never disagree) and `body` is ONE line
// (≈ 40–80 characters) saying what the function gives you. Both are here, not
// in the JSON dictionaries, so the list, its order and its words change in one
// place; the dictionaries keep only the UI around them (hub.dots.aria, the badge,
// the Resources toggle). Spanish uses Argentine voseo like the rest of the UI.
//
// Pure data + pure functions: no React, safe on the server and the client.

import type { Lang } from "@/lib/domain";

export type FunctionId =
  | "analyzer"
  | "best-ai"
  | "flow"
  | "agent-ready"
  | "mcps"
  | "daily"
  | "benchmarks"
  | "resources"
  | "prompts"
  | "guides"
  | "models"
  | "glossary"
  | "library";

/** Keys of dict.nav that name a destination (the labels of NAV_LINKS). */
export type NavKey =
  | "analyzer"
  | "bestAi"
  | "flow"
  | "agentReady"
  | "mcps"
  | "daily"
  | "benchmarks"
  | "prompts"
  | "guides"
  | "models"
  | "glossary"
  | "library";

/**
 * Where a function lives in the navbar:
 * - "tools"     inside the "Tools ▾" menu (Analyzer, Best AI, Flow, Agent-Ready, MCPs);
 * - "bar"       directly on the bar (AI Daily, Benchmarks; also the Resources group itself);
 * - "resources" inside the "Resources ▾" menu.
 */
export type FunctionTier = "tools" | "bar" | "resources";

type L = Readonly<Record<Lang, string>>;

export type PrompteaFunction = {
  id: FunctionId;
  /** Path without the locale ("/analyzer"); null for a pure group (Resources). */
  path: string | null;
  /** Label key in dict.nav; absent only for groups. */
  navKey?: NavKey;
  /** CORE_PAGES id (lib/seo/registry.ts) holding the page's SEO description; null = no indexable page. */
  seoId: string | null;
  tier: FunctionTier;
  /** The main function (Analyzer): the largest dot, nearest the logo; carries the prompt box. */
  primary?: true;
  /** A small "new" marker for functions that changed a lot in this version. */
  badge?: "new";
  title: L;
  body: L;
  children?: readonly PrompteaFunction[];
};

export const FUNCTIONS: readonly PrompteaFunction[] = [
  {
    id: "analyzer",
    path: "/analyzer",
    navKey: "analyzer",
    seoId: "analyzer",
    tier: "tools",
    primary: true,
    title: { es: "Analizador", en: "Analyzer", pt: "Analisador", zh: "分析器" },
    body: {
      es: "Puntuá tu prompt de 0 a 100 y llevate una versión optimizada.",
      en: "Score your prompt 0–100 and get an optimized version.",
      pt: "Pontue seu prompt de 0 a 100 e receba uma versão otimizada.",
      zh: "为提示词打0–100分，并获得优化版本。",
    },
  },
  {
    id: "best-ai",
    path: "/best-ai",
    navKey: "bestAi",
    seoId: "best-ai",
    tier: "tools",
    title: { es: "Elegir IA", en: "Best AI", pt: "Melhor IA", zh: "选择AI" },
    body: {
      es: "Contanos tu tarea y te decimos qué modelo conviene, y por qué.",
      en: "Describe your task and we tell you which model fits, and why.",
      pt: "Descreva sua tarefa e dizemos qual modelo combina, e por quê.",
      zh: "描述你的任务，我们告诉你哪个模型最合适，以及为什么。",
    },
  },
  {
    id: "flow",
    path: "/flow",
    navKey: "flow",
    seoId: "flow",
    tier: "tools",
    title: { es: "Flujo", en: "Flow", pt: "Fluxo", zh: "流程" },
    body: {
      es: "Convertí una tarea grande en un árbol de prompts, con la mejor IA por paso.",
      en: "Turn a big task into a tree of prompts, with the best AI for each step.",
      pt: "Transforme uma tarefa grande em uma árvore de prompts, com a melhor IA por etapa.",
      zh: "把大任务拆成一棵提示词树，并为每一步推荐最合适的AI。",
    },
  },
  {
    id: "agent-ready",
    path: "/agent-ready",
    navKey: "agentReady",
    seoId: "agent-ready",
    tier: "tools",
    title: { es: "Agent-Ready", en: "Agent-Ready", pt: "Agent-Ready", zh: "Agent-Ready" },
    body: {
      es: "¿Los agentes de IA pueden leer tu sitio? Puntaje y arreglos.",
      en: "Can AI agents read your site? A score and the fixes.",
      pt: "Os agentes de IA conseguem ler seu site? Nota e correções.",
      zh: "AI智能体能读懂你的网站吗？评分与修复方案。",
    },
  },
  {
    // v2.1.0: the MCP Hub (directory, submissions and the creator at /mcps/new).
    id: "mcps",
    path: "/mcps",
    navKey: "mcps",
    seoId: "mcps",
    tier: "tools",
    badge: "new",
    title: { es: "MCPs", en: "MCPs", pt: "MCPs", zh: "MCP" },
    body: {
      es: "Encontrá servidores MCP para tu agente o creá el tuyo en minutos.",
      en: "Find MCP servers for your agent, or create your own in minutes.",
      pt: "Encontre servidores MCP para o seu agente ou crie o seu em minutos.",
      zh: "为你的智能体找到MCP服务器，或几分钟内自建一个。",
    },
  },
  {
    id: "daily",
    path: "/blog",
    navKey: "daily",
    seoId: "blog",
    tier: "bar",
    title: { es: "IA al Día", en: "AI Daily", pt: "AI Daily", zh: "AI Daily" },
    body: {
      es: "Una noticia de IA verificada por día, con sus fuentes.",
      en: "One verified AI story a day, with its sources.",
      pt: "Uma notícia de IA verificada por dia, com as fontes.",
      zh: "每天一条经过核实的AI新闻，附带来源。",
    },
  },
  {
    id: "benchmarks",
    path: "/benchmarks",
    navKey: "benchmarks",
    seoId: "benchmarks",
    tier: "bar",
    title: { es: "Benchmarks", en: "Benchmarks", pt: "Benchmarks", zh: "基准测试" },
    body: {
      es: "Rankings de modelos por categoría, con fuente y fecha.",
      en: "Model rankings by category, with source and date.",
      pt: "Rankings de modelos por categoria, com fonte e data.",
      zh: "按类别排列的模型排名，注明来源和日期。",
    },
  },
  {
    id: "resources",
    path: null,
    seoId: null,
    tier: "bar",
    title: { es: "Recursos", en: "Resources", pt: "Recursos", zh: "资源" },
    body: {
      es: "Prompts, guías, modelos, glosario y tu biblioteca.",
      en: "Prompts, guides, models, glossary and your library.",
      pt: "Prompts, guias, modelos, glossário e sua biblioteca.",
      zh: "提示词、指南、模型、术语表和你的提示词库。",
    },
    children: [
      {
        id: "prompts",
        path: "/prompts",
        navKey: "prompts",
        seoId: "prompts",
        tier: "resources",
        title: { es: "Prompts", en: "Prompts", pt: "Prompts", zh: "提示词" },
        body: {
          es: "Packs listos para copiar, por propósito.",
          en: "Copy-ready packs, by purpose.",
          pt: "Pacotes prontos para copiar, por propósito.",
          zh: "按用途整理、可直接复制的提示词合集。",
        },
      },
      {
        id: "guides",
        path: "/guides",
        navKey: "guides",
        seoId: "guides",
        tier: "resources",
        title: { es: "Guías", en: "Guides", pt: "Guias", zh: "指南" },
        body: {
          es: "Cómo escribir mejores prompts, paso a paso.",
          en: "How to write better prompts, step by step.",
          pt: "Como escrever prompts melhores, passo a passo.",
          zh: "一步步教你写出更好的提示词。",
        },
      },
      {
        id: "models",
        path: "/models",
        navKey: "models",
        seoId: "models",
        tier: "resources",
        title: { es: "Modelos", en: "Models", pt: "Modelos", zh: "模型" },
        body: {
          es: "Cómo promptear cada modelo, con plantillas.",
          en: "How to prompt each model, with templates.",
          pt: "Como escrever prompts para cada modelo, com templates.",
          zh: "各模型的提示词写法，附模板。",
        },
      },
      {
        id: "glossary",
        path: "/glossary",
        navKey: "glossary",
        seoId: "glossary",
        tier: "resources",
        title: { es: "Glosario", en: "Glossary", pt: "Glossário", zh: "术语表" },
        body: {
          es: "Los términos del prompting, con ejemplos.",
          en: "Prompting terms, with examples.",
          pt: "Os termos de prompting, com exemplos.",
          zh: "提示词术语，附示例。",
        },
      },
      {
        id: "library",
        path: "/library",
        navKey: "library",
        // noindex page (robots index:false), not in CORE_PAGES.
        seoId: null,
        tier: "resources",
        title: { es: "Biblioteca", en: "Library", pt: "Biblioteca", zh: "提示词库" },
        body: {
          es: "Tus análisis y flujos guardados, solo en tu navegador.",
          en: "Your saved analyses and flows, kept only in your browser.",
          pt: "Suas análises e fluxos salvos, só no seu navegador.",
          zh: "你保存的分析记录和流程，只保存在你的浏览器里。",
        },
      },
    ],
  },
];

/** A function that is a destination (has a path and a nav label). */
export type LinkFunction = PrompteaFunction & { path: string; navKey: NavKey };

const isLink = (f: PrompteaFunction): f is LinkFunction => f.path !== null && f.navKey !== undefined;

/**
 * Every destination in reading order, groups flattened (11 today): the tools,
 * AI Daily, Benchmarks, then the five resources.
 */
export function linkFunctions(): LinkFunction[] {
  const out: LinkFunction[] = [];
  const walk = (list: readonly PrompteaFunction[]) => {
    for (const f of list) {
      if (isLink(f)) out.push(f);
      if (f.children) walk(f.children);
    }
  };
  walk(FUNCTIONS);
  return out;
}

/** The destinations of one navbar tier, in order. */
export function functionsInTier(tier: FunctionTier): LinkFunction[] {
  return linkFunctions().filter((f) => f.tier === tier);
}

/** Look a function up by id (groups included). */
export function functionById(id: FunctionId): PrompteaFunction | undefined {
  const walk = (list: readonly PrompteaFunction[]): PrompteaFunction | undefined => {
    for (const f of list) {
      if (f.id === id) return f;
      const hit = f.children ? walk(f.children) : undefined;
      if (hit) return hit;
    }
    return undefined;
  };
  return walk(FUNCTIONS);
}

/** Localised href of a destination: `/es/analyzer`. */
export function functionHref(lang: Lang, f: { path: string }): string {
  return `/${lang}${f.path}`;
}

// ── Home hub layout ─────────────────────────────────────────────────────────

export type DotPosition = {
  /** Horizontal offset from the centre, in half-widths (−1 … 1 for radius 1). */
  x: number;
  /** Vertical offset from the centre, in half-heights (y grows downwards, like the screen). */
  y: number;
  /** Angle in degrees, screen convention: 0 = right, 90 = down, −90 = up. */
  angle: number;
  /** Radius factor applied to the ellipse (1, or `primaryRadius` for the primary dot). */
  radius: number;
};

export type DotLayoutOptions = {
  /** Index of the primary dot (Analyzer), placed at `startAngle`; −1 for none. Default 0. */
  primaryIndex?: number;
  /** Angle of the primary dot's slot, in degrees. Default −90 (straight above the logo). */
  startAngle?: number;
  /** Ellipse semi-axes in unit space. Defaults 1 and 1 (the caller maps x to half its width, y to half its height). */
  rx?: number;
  ry?: number;
  /** Radius factor for the primary dot: < 1 pulls it nearer the logo. Default 0.86. */
  primaryRadius?: number;
  /** Walk the ellipse clockwise on screen (default) or counter-clockwise. */
  clockwise?: boolean;
};

const round4 = (n: number) => {
  const r = Math.round(n * 1e4) / 1e4;
  return r === 0 ? 0 : r; // no "-0" in style strings
};

/**
 * Deterministic positions for `count` dots evenly spaced on an ellipse around
 * the logo. The primary dot takes the slot at `startAngle` and sits nearer
 * (`primaryRadius`); the others follow in list order. Values are rounded to 4
 * decimals so the server and the client print identical style strings (no
 * hydration mismatch). Pure: unit-tested in lib/__tests__/functions.test.ts.
 */
export function dotPositions(count: number, options: DotLayoutOptions = {}): DotPosition[] {
  const { primaryIndex = 0, startAngle = -90, rx = 1, ry = 1, primaryRadius = 0.86, clockwise = true } = options;
  if (!Number.isInteger(count) || count <= 0) return [];
  const hasPrimary = Number.isInteger(primaryIndex) && primaryIndex >= 0 && primaryIndex < count;
  const anchor = hasPrimary ? primaryIndex : 0;
  const step = (360 / count) * (clockwise ? 1 : -1);
  const out: DotPosition[] = [];
  for (let i = 0; i < count; i++) {
    const slot = (i - anchor + count) % count;
    const angle = startAngle + slot * step;
    const radius = hasPrimary && i === primaryIndex ? primaryRadius : 1;
    const rad = (angle * Math.PI) / 180;
    out.push({
      x: round4(Math.cos(rad) * rx * radius),
      y: round4(Math.sin(rad) * ry * radius),
      angle: round4(((angle % 360) + 540) % 360 - 180),
      radius,
    });
  }
  return out;
}

/** A position as CSS `left`/`top` percentages of the hub box (centre = 50 %). */
export function dotPercent(p: Pick<DotPosition, "x" | "y">): { left: string; top: string } {
  return { left: `${round4(50 + p.x * 50)}%`, top: `${round4(50 + p.y * 50)}%` };
}
