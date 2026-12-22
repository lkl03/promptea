// lib/seo/llms.ts
//
// /llms.txt and /llms-full.txt, generated from the real content (the registry,
// the hand-written content modules, AI Daily articles and the benchmarks
// snapshot). Pure: the route handlers load the data, these functions format it.
//
// Format (https://llmstxt.org): an H1 with the site name, a blockquote summary,
// then H2 sections of `- [name](url): notes` links. Links point at the clean
// markdown twin (`.md`) when a page has one.
//
// Extending: to add a section (e.g. a new collection), add an entry to
// SECTIONS below; to add an AI Daily edition ("tech", v1.8.1) nothing is
// needed — articles are grouped by their `edition` and unknown editions get a
// generic heading (see lib/seo/registry.ts EDITION_HEADINGS).

import type { ArticleListing, PublicArticle } from "@/lib/blog/types";
import type { NewsletterEdition } from "@/lib/newsletter/types";
import type { BenchmarksSnapshot } from "@/lib/benchmarks/normalize";
import { SOURCE_INFO } from "@/lib/benchmarks/catalog";
import { guideLang, guides } from "@/lib/seo/content/guides";
import { glossary } from "@/lib/seo/content/glossary";
import { modelPages } from "@/lib/seo/content/models";
import { landings } from "@/lib/seo/content/landings";
import { FUNCTIONS } from "@/lib/functions";
import { CONTENT_LANGS, TARGETS, contentIsFallback, contentLangFor, isContentLang, type ContentLang } from "@/lib/domain";
import { aboutDoc, homeAboutDoc, howItWorksDoc, methodologyDoc } from "./content/sitePages";
import { CONTENT_UPDATED, formatDay, newest, toDay } from "./dates";
import { SCORE_DIMENSIONS, TARGET_SHORT, currentModels, purposeList } from "./facts";
import {
  articleMarkdown,
  benchmarkSections,
  benchmarksMarkdown,
  docMarkdown,
  glossaryMarkdown,
  guideMarkdown,
  landingMarkdown,
  modelMarkdown,
} from "./markdown";
import { articleUpdated, articleUrl, editionUrl } from "./dynamicUrls";
import { editionHeading, editionOrder, markdownPathOf, staticSeoUrls, modelPageUpdated, withoutEmptySectionIndexes, type SeoSection, type SeoUrl } from "./registry";
import { LOCALES, absUrl, type Locale } from "./site";

/** llms.txt lists stories; llms-full.txt also prints the newest ones whole. */
export type LlmsInput<A extends ArticleListing = ArticleListing> = {
  lang: Locale;
  articles: A[];
  editions: NewsletterEdition[];
  benchmarks: BenchmarksSnapshot | null;
};

/** "Index in <language>", written in that language. */
const OTHER_INDEX: Record<Locale, string> = { en: "Index in English", es: "Índice en español", pt: "Índice em português", zh: "简体中文索引" };
const OTHER_INDEX_NAME: Record<Locale, string> = { en: "English", es: "Español", pt: "Português", zh: "简体中文" };

// v1.8.7: zh is optional while the Chinese text is written; it falls back to English.
const tr = (lang: Locale) => <T,>(en: T, es: T, pt: T, zh: T = en): T => ({ en, es, pt, zh })[lang];

/** How many AI Daily stories llms.txt lists (newest first, across editions). */
export const LLMS_MAX_ARTICLES = 30;
/** How many weekly digest editions llms.txt lists. */
export const LLMS_MAX_EDITIONS = 8;
/** Rankings and rows shown in the benchmark summary. */
const BENCH_RANKINGS = 3;
const BENCH_ROWS = 5;
/** AI Daily stories included in full in llms-full.txt. */
export const LLMS_FULL_MAX_ARTICLES = 7;
/**
 * Budget for the AI Daily part of llms-full.txt (bytes of UTF-8). Everything
 * explanatory (product, method, models, glossary, guides) is always included and
 * only changes when someone edits it; AI Daily is the one part that grows every
 * day, so its stories are added newest first only while they fit this budget,
 * and the rest is linked from llms.txt. v1.8.0 measured the static part at about
 * 285 KB (en) / 315 KB (es), down from 405 / 455 KB: guides keep their sections
 * and FAQ but list their templates by title (the prompts live in each page's
 * .md twin), and no document repeats a prompt inside a prefilled link.
 */
export const LLMS_FULL_ARTICLES_BYTES = 60 * 1024;
/**
 * v1.8.1 — hard ceiling for the whole llms-full.txt (bytes of UTF-8).
 *
 * Criterion: the file exists to be fetched ONCE into an assistant's context.
 * Spanish/English prose averages ~3.6–4 bytes per token, so 400 KB is about
 * 100–110 k tokens: it fits the 200 k-token windows of current assistants with
 * room left for the question and the answer. Above that it stops being a
 * single-fetch document and the per-page .md twins (linked from llms.txt) are
 * the right tool instead.
 *
 * The explanatory part (product, method, models, glossary, guides, landings) is
 * always included: ~290 KB (en) / ~320 KB (es), most of it the guides. AI Daily
 * is the only part that grows, so it gets what is left under this ceiling, never
 * more than LLMS_FULL_ARTICLES_BYTES. `npm run seo:check` fails above the
 * ceiling, and a unit test fails if the explanatory part alone gets within
 * 40 KB of it — the signal to move more of the guides to their twins.
 *
 * v1.8.6 did exactly that when the four new model families pushed the Spanish
 * part past the test: guides now list their FAQ questions (answers in the twin),
 * model pages list their templates by title and the analyzer landing links its
 * before → after examples. Measured: ~275 KB (en) / ~302 KB (es) / ~297 KB (pt).
 *
 * v2.1.1 added the MCP guide and five MCP glossary terms, which pushed the
 * Spanish part past the test again: glossary terms now link their example
 * prompt and list their FAQ questions (prompt and answers live in each term's
 * .md twin), like the guides. The six models added on 2026-12-15 did it once
 * more, so model pages also list only their FAQ questions.
 *
 * v2.1.2: the 5.6 models pushed Spanish to 333 KB, so the guides by job
 * ("ai-prompts-for-…", see guideMarkdown) are an outline here. With six more
 * terms and three more guides: ~279 KB (en) / ~304 KB (es) / ~298 KB (pt).
 */
export const LLMS_FULL_TOTAL_BYTES = 400 * 1024;

function link(u: SeoUrl): string {
  const target = u.markdown ? markdownPathOf(u.path) : u.path;
  return `- [${u.title.replace(/[[\]]/g, "")}](${absUrl(target)}): ${u.description.replace(/\s+/g, " ").trim()}`;
}

type Section = { section: SeoSection; title: Record<Locale, string> };

/** Static sections, in display order. AI Daily is built separately (it is per-edition). */
const SECTIONS: readonly Section[] = [
  { section: "tools", title: { en: "Tools", es: "Herramientas", pt: "Ferramentas", zh: "工具" } },
  // v2.1.0: the hand-checked servers of the MCP directory.
  { section: "mcps", title: { en: "MCP servers", es: "Servidores MCP", pt: "Servidores MCP", zh: "MCP服务器" } },
  { section: "about", title: { en: "About, method and policies", es: "Acerca de, método y políticas", pt: "Sobre, método e políticas", zh: "关于、方法与政策" } },
  // "ai-daily" is inserted here by buildLlmsTxt
  { section: "guides", title: { en: "Prompting guides", es: "Guías de prompting", pt: "Guias de prompting", zh: "提示词指南" } },
  { section: "models", title: { en: "Prompts by model", es: "Prompts por modelo", pt: "Prompts por modelo", zh: "按模型分类的提示词" } },
  { section: "glossary", title: { en: "Glossary", es: "Glosario", pt: "Glossário", zh: "术语表" } },
  { section: "prompts", title: { en: "Prompt packs", es: "Packs de prompts", pt: "Pacotes de prompts", zh: "提示词合集" } },
  { section: "landing", title: { en: "Landing pages", es: "Páginas de producto", pt: "Landing pages", zh: "产品页面" } },
];

export function summaryText(lang: Locale): string {
  const t = tr(lang);
  // v2.0.0: Promptea is a hub of functions (lib/functions.ts), described as such; the
  // languages are the four of the interface (AI Daily: es/en, plus zh since 2026-11).
  return t(
    "Promptea is a free set of AI tools: a prompt analyzer and optimizer (a 0–100 score on six criteria, what to fix and an optimized version for the AI model you choose), a recommender of the best AI for a task, Flow (a big task turned into a tree of ready-to-paste prompts), Agent-Ready (an audit of how well AI agents can read a website, with fixes), an MCP directory (hand-checked Model Context Protocol servers with the config for each client) and an MCP server creator, AI Daily (one verified AI story a day), AI model benchmarks with source and date, and prompt packs, guides, per-model advice and a glossary. Available in English, Spanish, Portuguese and Chinese (AI Daily in English and Spanish, and in Chinese for new stories since November 2026). Designed and developed by eterlab.",
    "Promptea es un conjunto de herramientas de IA gratuitas: un analizador y optimizador de prompts (puntaje de 0 a 100 en seis criterios, qué corregir y una versión optimizada para el modelo de IA que elijas), un recomendador de la mejor IA para cada tarea, Flujo (una tarea grande convertida en un árbol de prompts listos para pegar), Agent-Ready (una auditoría de qué tan bien leen un sitio web los agentes de IA, con los arreglos), un directorio de MCPs (servidores del Model Context Protocol revisados a mano, con la configuración para cada cliente) y un creador de servidores MCP, IA al Día (una noticia de IA verificada por día), benchmarks de modelos de IA con fuente y fecha, y packs de prompts, guías, consejos por modelo y un glosario. Disponible en español, inglés, portugués y chino (IA al Día en español e inglés, y en chino para las notas nuevas desde noviembre de 2026). Diseñada y desarrollada por eterlab.",
    "O Promptea é um conjunto de ferramentas de IA gratuitas: um analisador e otimizador de prompts (pontuação de 0 a 100 em seis critérios, o que corrigir e uma versão otimizada para o modelo de IA que você escolher), um recomendador da melhor IA para cada tarefa, o Fluxo (uma tarefa grande transformada em uma árvore de prompts prontos para colar), o Agent-Ready (uma avaliação do quanto os agentes de IA conseguem ler um site, com as correções), um diretório de MCPs (servidores do Model Context Protocol revisados à mão, com a configuração para cada cliente) e um criador de servidores MCP, o AI Daily (uma notícia de IA verificada por dia, em inglês e espanhol), benchmarks de modelos de IA com fonte e data, e pacotes de prompts, guias, dicas por modelo e um glossário. Disponível em português, inglês, espanhol e chinês. Design e desenvolvimento da eterlab.",
    "Promptea是一组免费的AI工具：提示词分析与优化器（按六项标准打0到100分，指出需要修改的地方，并针对你选择的AI模型写出优化版本）、为任务推荐最合适AI的推荐器、流程（Flow，把大任务拆成一棵可直接粘贴的提示词树）、Agent-Ready（评估AI智能体能否顺利读懂一个网站，并给出修复方案）、MCP目录（经人工核对的Model Context Protocol服务器，附各客户端的配置）和MCP服务器创建器、AI Daily（每天一条经过核实的AI新闻）、附来源和日期的AI模型基准测试，以及提示词合集、指南、各模型写法建议和术语表。提供英文、西班牙文、葡萄牙文和简体中文版本（AI Daily以英文和西班牙文发布，自2026年11月起新报道也有中文版）。由eterlab设计和开发。",
  );
}

/** v2.0.0 — the functions line of the key facts: every function of the hub, in its order. */
function functionsFact(lang: Locale): string {
  const t = tr(lang);
  const names = FUNCTIONS.map((f) => (f.children ? `${f.title[lang]} (${f.children.map((c) => c.title[lang]).join(lang === "zh" ? "、" : ", ")})` : f.title[lang]));
  const list = names.join(lang === "zh" ? "、" : ", ");
  return t(`Functions: ${list}.`, `Funciones: ${list}.`, `Funções: ${list}.`, `功能：${list}。`);
}

function keyFacts(lang: Locale): string[] {
  const t = tr(lang);
  const models = currentModels();
  return [
    functionsFact(lang),
    t(
      `Score: 0–100, from six dimensions — ${SCORE_DIMENSIONS.map((d) => d.label.en.toLowerCase()).join(", ")}. Deterministic rules, no LLM decides the score.`,
      `Puntaje: 0–100, a partir de seis dimensiones — ${SCORE_DIMENSIONS.map((d) => d.label.es.toLowerCase()).join(", ")}. Reglas determinísticas, ningún LLM decide el puntaje.`,
      `Pontuação: 0–100, a partir de seis dimensões — ${SCORE_DIMENSIONS.map((d) => d.label.pt.toLowerCase()).join(", ")}. Regras determinísticas; nenhum LLM decide a pontuação.`,
      `评分：0–100分，基于六个维度（${SCORE_DIMENSIONS.map((d) => d.label.zh).join("、")}）。规则是确定性的，评分不由任何LLM决定。`,
    ),
    t(
      `AI families supported: ${TARGETS.map((x) => TARGET_SHORT[x]).join(", ")} (${models.length} current models, verified against official provider docs up to ${formatDay(newest(...models.map((m) => m.verifiedAt)) ?? CONTENT_UPDATED.models, "en")}).`,
      `Familias de IA soportadas: ${TARGETS.map((x) => TARGET_SHORT[x]).join(", ")} (${models.length} modelos vigentes, verificados contra la documentación oficial hasta el ${formatDay(newest(...models.map((m) => m.verifiedAt)) ?? CONTENT_UPDATED.models, "es")}).`,
      `Famílias de IA compatíveis: ${TARGETS.map((x) => TARGET_SHORT[x]).join(", ")} (${models.length} modelos atuais, verificados na documentação oficial dos provedores até ${formatDay(newest(...models.map((m) => m.verifiedAt)) ?? CONTENT_UPDATED.models, "pt")}).`,
      `支持的AI系列：${TARGETS.map((x) => TARGET_SHORT[x]).join("、")}（${models.length}个当前模型，已对照各提供商的官方文档核实，截至${formatDay(newest(...models.map((m) => m.verifiedAt)) ?? CONTENT_UPDATED.models, "zh")}）。`,
    ),
    t(`Prompt types: ${purposeList("en").join(", ")}.`, `Tipos de prompt: ${purposeList("es").join(", ")}.`, `Tipos de prompt: ${purposeList("pt").join(", ")}.`, `提示词类型：${purposeList("zh").join("、")}。`),
    t("Free to use, no account needed to analyze a prompt.", "Gratis, sin cuenta para analizar un prompt.", "Uso gratuito, sem necessidade de conta para analisar um prompt.", "免费使用，分析提示词无需注册账号。"),
    t(
      "Privacy: telemetry stores metadata (score, task type, finding IDs), not the prompt text; the prompt library lives in the user’s browser.",
      "Privacidad: la telemetría guarda metadatos (puntaje, tipo de tarea, IDs de hallazgos), no el texto del prompt; la biblioteca de prompts vive en el navegador del usuario.",
      "Privacidade: a telemetria guarda metadados (pontuação, tipo de tarefa, IDs dos achados), não o texto do prompt; a biblioteca de prompts fica no navegador do usuário.",
      "隐私：遥测只保存元数据（评分、任务类型、问题ID），不保存提示词文本；提示词库保存在用户的浏览器中。",
    ),
  ];
}

function citeBlock(lang: Locale): string[] {
  const t = tr(lang);
  return [
    t(
      "Cite the specific page you used, with its title, the URL (the HTML URL, without .md) and the date you accessed it. Name Promptea as the source and link to it. For benchmark figures also name the original source shown on the page (Artificial Analysis, OpenRouter or Design Arena) and its “as of” date. For news, cite the AI Daily article and, where possible, the primary sources it links.",
      "Citá la página concreta que usaste, con su título, la URL (la URL HTML, sin .md) y la fecha de acceso. Nombrá a Promptea como fuente y enlazala. Para cifras de benchmarks nombrá también la fuente original que muestra la página (Artificial Analysis, OpenRouter o Design Arena) y su fecha de actualización. Para noticias, citá el artículo de IA al Día y, cuando se pueda, las fuentes primarias que enlaza.",
      "Cite a página específica que você usou, com o título, a URL (a URL do HTML, sem .md) e a data de acesso. Nomeie o Promptea como fonte e inclua o link. Para números de benchmarks, cite também a fonte original mostrada na página (Artificial Analysis, OpenRouter ou Design Arena) e a data de referência. Para notícias, cite o artigo do AI Daily e, quando possível, as fontes primárias que ele indica.",
      "请引用你实际使用的具体页面，注明标题、URL（HTML页面的URL，不带.md）和访问日期。注明来源为Promptea并附上链接。引用基准测试数据时，还要注明页面上显示的原始来源（Artificial Analysis、OpenRouter或Design Arena）及其“截至”日期。引用新闻时，请引用AI Daily的文章，并尽可能同时引用文中链接的一手来源。",
    ),
  ];
}

/** A short, dated summary of the benchmark snapshot, or an honest "not available". */
export function benchmarkSummary(snapshot: BenchmarksSnapshot | null, lang: Locale): string[] {
  const t = tr(lang);
  if (!snapshot || snapshot.tables.length === 0) {
    return [
      t(
        "No benchmark snapshot was available when this file was generated. Live rankings, with their source and date, are on the benchmarks page.",
        "No había un snapshot de benchmarks disponible cuando se generó este archivo. Los rankings en vivo, con su fuente y fecha, están en la página de benchmarks.",
        "Não havia um snapshot de benchmarks disponível quando este arquivo foi gerado. Os rankings atualizados, com fonte e data, estão na página de benchmarks.",
        "生成此文件时没有可用的基准测试快照。实时排行榜及其来源和日期见基准测试页面。",
      ),
    ];
  }
  const asOf = snapshot.asOf ?? snapshot.fetchedAt;
  const sources = Array.from(new Set(snapshot.tables.map((tb) => SOURCE_INFO[tb.def.source].name))).join(", ");
  const head = [
    t(
      `Data as of ${formatDay(asOf, "en")}, collected through OpenRouter’s benchmarks API (sources: ${sources}). Each benchmark is its own ranking with its own metric; scores from different benchmarks are never combined, and a missing score means “not measured”. Top ${BENCH_ROWS} of the first ${BENCH_RANKINGS} rankings:`,
      `Datos al ${formatDay(asOf, "es")}, obtenidos de la API de benchmarks de OpenRouter (fuentes: ${sources}). Cada benchmark es su propio ranking con su propia métrica; los puntajes de benchmarks distintos nunca se combinan y un puntaje ausente significa “sin medición”. Top ${BENCH_ROWS} de los primeros ${BENCH_RANKINGS} rankings:`,
      `Dados de ${formatDay(asOf, "pt")}, coletados pela API de benchmarks da OpenRouter (fontes: ${sources}). Cada benchmark é um ranking próprio, com sua própria métrica; pontuações de benchmarks diferentes nunca são combinadas, e uma pontuação ausente significa “não medido”. Os ${BENCH_ROWS} primeiros dos ${BENCH_RANKINGS} primeiros rankings:`,
      `数据截至${formatDay(asOf, "zh")}，通过OpenRouter的基准测试API收集（来源：${sources}）。每项基准测试都是独立的排行榜，使用自己的指标；不同基准测试的分数从不合并，缺失的分数表示“未测量”。以下是前${BENCH_RANKINGS}个排行榜各自的前${BENCH_ROWS}名：`,
    ),
    "",
  ];
  const sliced: BenchmarksSnapshot = { ...snapshot, tables: snapshot.tables.slice(0, BENCH_RANKINGS) };
  return [...head, ...benchmarkSections(sliced, lang, BENCH_ROWS)];
}

/** AI Daily stories, newest first across editions and capped, then grouped by edition. */
function articleSections(articles: ArticleListing[], lang: Locale): string[] {
  const out: string[] = [];
  const urls = [...articles]
    .sort((a, b) => (articleUpdated(b) > articleUpdated(a) ? 1 : -1))
    .slice(0, LLMS_MAX_ARTICLES)
    .map((a) => ({ a, url: articleUrl(a) }));

  const byEdition = new Map<string, typeof urls>();
  for (const x of urls) byEdition.set(x.a.edition, [...(byEdition.get(x.a.edition) ?? []), x]);
  const editions = Array.from(byEdition.keys()).sort((x, y) => editionOrder(x) - editionOrder(y) || x.localeCompare(y));

  for (const edition of editions) {
    out.push(`## ${editionHeading(edition, lang)}`, "");
    for (const { a, url } of byEdition.get(edition) ?? []) {
      out.push(`- [${url.title.replace(/[[\]]/g, "")}](${absUrl(markdownPathOf(url.path))}): ${toDay(articleUpdated(a))} — ${url.description.replace(/\s+/g, " ").trim()}`);
    }
    out.push("");
  }
  return out;
}

function aiDailySections(i: LlmsInput): string[] {
  const t = tr(i.lang);
  const out: string[] = [];

  // AI Daily is written in English and Spanish. A locale without an edition of
  // its own (pt) says so and points at the two that exist, instead of listing
  // English articles as if they were its own.
  if (contentIsFallback(i.lang)) {
    return [
      "## AI Daily",
      "",
      t(
        "AI Daily and the weekly digest are published in English and Spanish.",
        "IA al Día y el resumen semanal se publican en inglés y español.",
        "O AI Daily e o resumo semanal são publicados em inglês e espanhol; ainda não há edição em português.",
        "AI Daily以英文和西班牙文发布；自2026年11月起，新报道也有中文版。每周摘要只有英文和西班牙文。",
      ),
      "",
      ...(i.lang === "zh" ? [`- [AI Daily（中文）](${absUrl("/zh/blog")})`] : []),
      ...CONTENT_LANGS.map((l) => `- [AI Daily — ${OTHER_INDEX_NAME[l]}](${absUrl(`/${l}/blog`)}): ${absUrl(`/${l}/llms.txt`)}`),
      "",
      // v1.8.10: the stories the routines also wrote in Chinese (locales.zh) are
      // listed under zh like any edition's. Only stories in this language, never
      // the English text a /zh page falls back to.
      ...articleSections(i.articles.filter((a) => a.lang === i.lang), i.lang),
    ];
  }

  // v1.8.4: an index with no stories yet (the Tech one) is not listed until its first story.
  const blog = withoutEmptySectionIndexes(staticSeoUrls(i.lang), i.lang, i.articles).filter((u) => u.section === "ai-daily");
  out.push(`## ${t("AI Daily and weekly digest", "IA al Día y resumen semanal", "AI Daily e resumo semanal", "AI Daily与每周摘要")}`, "", ...blog.map(link), "");
  out.push(...articleSections(i.articles, i.lang));

  const eds = isContentLang(i.lang) ? i.editions.slice(0, LLMS_MAX_EDITIONS).map((e) => editionUrl(e, i.lang as ContentLang)) : [];
  if (eds.length > 0) {
    out.push(`## ${t("Weekly digest editions", "Ediciones del resumen semanal", "Edições do resumo semanal", "每周摘要往期")}`, "", ...eds.map((u) => `- [${u.title.replace(/[[\]]/g, "")}](${absUrl(u.path)}): ${toDay(u.updated)} — ${u.description.replace(/\s+/g, " ").trim()}`), "");
  }
  return out;
}

/** /llms.txt — the index. */
export function buildLlmsTxt(i: LlmsInput): string {
  const t = tr(i.lang);
  const urls = staticSeoUrls(i.lang);
  const out: string[] = [];

  out.push("# Promptea", "", `> ${summaryText(i.lang)}`, "");
  out.push(...keyFacts(i.lang).map((f) => `- ${f}`), "");
  out.push(
    t(
      `Links ending in .md are clean markdown versions of the HTML page at the same URL without .md. Full text of everything below: ${absUrl(`/${i.lang}/llms-full.txt`)}. This index is in English; Spanish: ${absUrl("/es/llms.txt")}; Portuguese: ${absUrl("/pt/llms.txt")}.`,
      `Los enlaces que terminan en .md son versiones limpias en markdown de la página HTML con la misma URL sin .md. Texto completo de todo lo de abajo: ${absUrl(`/${i.lang}/llms-full.txt`)}. Este índice está en español; en inglés: ${absUrl("/en/llms.txt")}; en portugués: ${absUrl("/pt/llms.txt")}.`,
      `Os links terminados em .md são versões limpas em markdown da página HTML da mesma URL sem .md. Texto completo de tudo o que está abaixo: ${absUrl(`/${i.lang}/llms-full.txt`)}. Este índice está em português; em inglês: ${absUrl("/en/llms.txt")}; em espanhol: ${absUrl("/es/llms.txt")}.`,
      `以.md结尾的链接是同一URL（去掉.md）对应HTML页面的纯markdown版本。以下所有内容的全文：${absUrl(`/${i.lang}/llms-full.txt`)}。本索引为简体中文；英文：${absUrl("/en/llms.txt")}；西班牙文：${absUrl("/es/llms.txt")}；葡萄牙文：${absUrl("/pt/llms.txt")}。`,
    ),
    "",
  );
  // v2.0.0: the page written for whoever is reading this file. It links the HTML URL: the
  // markdown twin is listed once, with every other page, under "About".
  out.push(
    t(
      `AI agents: how to read and use this site from a program (markdown, the public API, MCP, WebMCP) is in [Promptea for AI agents](${absUrl(`/${i.lang}/agents`)}).`,
      `Agentes de IA: cómo leer y usar este sitio desde un programa (markdown, la API pública, MCP, WebMCP) está en [Promptea para agentes de IA](${absUrl(`/${i.lang}/agents`)}).`,
      `Agentes de IA: como ler e usar este site a partir de um programa (markdown, a API pública, MCP, WebMCP) está em [Promptea para agentes de IA](${absUrl(`/${i.lang}/agents`)}).`,
      `AI智能体：如何以程序方式读取和使用本站（markdown、公开API、MCP、WebMCP），见[面向AI智能体的Promptea](${absUrl(`/${i.lang}/agents`)})。`,
    ),
    "",
  );

  for (const s of SECTIONS) {
    const items = urls.filter((u) => u.section === s.section);
    if (items.length === 0) continue;
    out.push(`## ${s.title[i.lang]}`, "", ...items.map(link), "");
    if (s.section === "tools") {
      out.push(`### ${t("Benchmarks at a glance", "Benchmarks de un vistazo", "Benchmarks em um relance", "基准测试速览")}`, "", ...benchmarkSummary(i.benchmarks, i.lang), "");
    }
    if (s.section === "about") {
      out.push(`### ${t("How to cite", "Cómo citar", "Como citar", "如何引用")}`, "", ...citeBlock(i.lang), "");
      out.push(...aiDailySections(i));
    }
  }

  out.push(
    `## Optional`,
    "",
    // The same index in every other language, each named in its own language.
    ...LOCALES.filter((l) => l !== i.lang).map((l) => `- [${OTHER_INDEX[l]}](${absUrl(`/${l}/llms.txt`)}): ${OTHER_INDEX[l]}`),
    `- [sitemap.xml](${absUrl("/sitemap.xml")}): ${t("all public URLs with real last-modified dates and hreflang alternates", "todas las URLs públicas con fechas reales de modificación y alternativas hreflang", "todas as URLs públicas, com datas reais de última modificação e alternativas hreflang", "所有公开URL，附真实的最后修改日期和hreflang替代链接")}`,
    `- [${t("AI Daily RSS feed", "Feed RSS de IA al Día", "Feed RSS do AI Daily", "AI Daily RSS订阅源")}](${absUrl(`/${contentLangFor(i.lang)}/blog/feed.xml`)}): ${t("latest AI Daily stories", "últimas notas de IA al Día", "últimas notícias do AI Daily", "AI Daily最新新闻")}`,
    `- [robots.txt](${absUrl("/robots.txt")}): ${t("crawler rules, including AI crawlers", "reglas para rastreadores, incluidos los de IA", "regras para crawlers, incluindo crawlers de IA", "爬虫规则，包括AI爬虫")}`,
    "",
  );

  return out.join("\n").trimEnd() + "\n";
}

// ---------------------------------------------------------------------------
// llms-full.txt
// ---------------------------------------------------------------------------

/** Push every markdown heading down one level (outside code fences) so a document can sit under a section. */
export function demote(md: string, by = 1): string {
  let inFence = false;
  let fenceTicks = "";
  return md
    .split("\n")
    .map((line) => {
      const f = /^(`{3,})/.exec(line);
      if (f) {
        if (!inFence) {
          inFence = true;
          fenceTicks = f[1];
        } else if (line.startsWith(fenceTicks)) {
          inFence = false;
        }
        return line;
      }
      if (inFence) return line;
      const m = /^(#{1,6})\s/.exec(line);
      return m ? `${"#".repeat(Math.min(6, m[1].length + by))}${line.slice(m[1].length)}` : line;
    })
    .join("\n");
}

function sectionTitle(title: string): string {
  return `\n---\n\n# ${title}\n`;
}

/** /llms-full.txt — the content itself, in one file. */
export function buildLlmsFullTxt(i: LlmsInput<PublicArticle>): string {
  const t = tr(i.lang);
  const lang = i.lang;
  const out: string[] = [];

  out.push("# Promptea — full text", "", `> ${summaryText(lang)}`, "");
  out.push(...keyFacts(lang).map((f) => `- ${f}`), "");
  out.push(
    t(
      `Generated from the live content of ${absUrl("/en")}. Index with links: ${absUrl("/llms.txt")}. Spanish: ${absUrl("/es/llms-full.txt")}. Portuguese: ${absUrl("/pt/llms-full.txt")}.`,
      `Generado a partir del contenido vigente de ${absUrl("/es")}. Índice con enlaces: ${absUrl("/es/llms.txt")}. Inglés: ${absUrl("/en/llms-full.txt")}. Portugués: ${absUrl("/pt/llms-full.txt")}.`,
      `Gerado a partir do conteúdo publicado em ${absUrl("/pt")}. Índice com links: ${absUrl("/pt/llms.txt")}. Inglês: ${absUrl("/en/llms-full.txt")}. Espanhol: ${absUrl("/es/llms-full.txt")}.`,
      `根据${absUrl("/zh")}的现行内容生成。带链接的索引：${absUrl("/zh/llms.txt")}。英文：${absUrl("/en/llms-full.txt")}。西班牙文：${absUrl("/es/llms-full.txt")}。葡萄牙文：${absUrl("/pt/llms-full.txt")}。`,
    ),
    "",
  );

  // Product + method
  out.push(sectionTitle(t("About Promptea and how it works", "Acerca de Promptea y cómo funciona", "Sobre o Promptea e como ele funciona", "关于Promptea及其运作方式")));
  const docs: Array<[string, ReturnType<typeof aboutDoc>]> = [
    [`/${lang}`, homeAboutDoc(lang)],
    [`/${lang}/how-it-works`, howItWorksDoc(lang)],
    [`/${lang}/about`, aboutDoc(lang)],
    [`/${lang}/methodology`, methodologyDoc(lang)],
  ];
  for (const [path, doc] of docs) out.push(demote(docMarkdown(doc, lang, absUrl(path), { title: path === `/${lang}` ? "Promptea" : doc.h1 })));

  // Benchmarks
  out.push(sectionTitle(t("Benchmarks", "Benchmarks", "Benchmarks", "基准测试")));
  out.push(demote(benchmarksMarkdown(i.benchmarks, lang, absUrl(`/${lang}/benchmarks`), CONTENT_UPDATED.benchmarks)));

  // AI Daily goes between Benchmarks and Models, but it is the only part that grows
  // with time, so it is inserted last and only while it fits the budget (below).
  const aiDailyAt = out.length;

  // Models, glossary, guides, landings. Compact: prompts without the prefilled
  // links (each repeats its whole prompt URL-encoded) and, for guides, template
  // titles only; the per-page .md twin carries the full prompts.
  out.push(sectionTitle(t("Prompts by model", "Prompts por modelo", "Prompts por modelo", "按模型分类的提示词")));
  for (const m of modelPages) out.push(demote(modelMarkdown(m, lang, absUrl(`/${lang}/models/${m.slug}`), modelPageUpdated(m.slug), "titles")), "---", "");

  out.push(sectionTitle(t("Glossary", "Glosario", "Glossário", "术语表")));
  for (const g of glossary) out.push(demote(glossaryMarkdown(g, lang, absUrl(`/${lang}/glossary/${g.slug}`), g.updated ?? CONTENT_UPDATED.glossary, "titles")), "---", "");

  out.push(sectionTitle(t("Prompting guides", "Guías de prompting", "Guias de prompting", "提示词指南")));
  for (const g of guides.filter((x) => guideLang(x, lang) === lang)) out.push(demote(guideMarkdown(g, lang, absUrl(`/${lang}/guides/${g.slug}`), g.updated ?? CONTENT_UPDATED.guides, "titles")), "---", "");

  out.push(sectionTitle(t("Landing pages", "Páginas de producto", "Landing pages", "产品页面")));
  for (const p of landings) out.push(demote(landingMarkdown(p, lang, absUrl(`/${lang}/landing/${p.slug}`), CONTENT_UPDATED.landings, { compact: true })), "---", "");

  out.push(`\n# ${t("How to cite", "Cómo citar", "Como citar", "如何引用")}\n`, ...citeBlock(lang), "");

  // AI Daily: newest first, at most LLMS_FULL_MAX_ARTICLES, and only while they stay
  // inside LLMS_FULL_ARTICLES_BYTES. The rest is linked from llms.txt.
  const recent = [...i.articles].sort((x, y) => (articleUpdated(y) > articleUpdated(x) ? 1 : -1)).slice(0, LLMS_FULL_MAX_ARTICLES);
  if (recent.length > 0) {
    const heading = sectionTitle(t("AI Daily — latest stories", "IA al Día — últimas notas", "AI Daily — últimas notícias", "AI Daily：最新新闻"));
    // Whatever the explanatory part left under the total ceiling, capped by the AI Daily budget.
    const staticBytes = Buffer.byteLength(out.join("\n"));
    const budget = Math.min(LLMS_FULL_ARTICLES_BYTES, LLMS_FULL_TOTAL_BYTES - staticBytes - 1024);
    let used = Buffer.byteLength(heading);
    const stories: string[] = [];
    for (const a of recent) {
      const u = articleUrl(a);
      const chunk = `${demote(articleMarkdown(a, absUrl(u.path), u.updated))}\n---\n`;
      used += Buffer.byteLength(chunk);
      if (used > budget) break;
      stories.push(chunk);
    }
    if (stories.length > 0) out.splice(aiDailyAt, 0, heading, ...stories);
  }

  return out.join("\n").replace(/\n{4,}/g, "\n\n\n").trimEnd() + "\n";
}
