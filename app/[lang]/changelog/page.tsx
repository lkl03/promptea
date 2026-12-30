import { getDictionary, hasLocale } from "../dictionaries";
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { isContentLang, pick, toLang, type Lang } from "@/lib/domain";
import ResourceHero from "@/components/prompts/ResourceHero";

/** v1.8.7: the h1 and the <title> say the same thing in each language (it was "Changelog" in all). */
const changelogTitle = (l: Lang) => pick(l, { es: "Historial de versiones", en: "Changelog", pt: "Histórico de versões", zh: "更新日志" });

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  return pageMetadata({
    lang: l,
    path: `/${l}/changelog`,
    title: changelogTitle(l),
    description: pick(l, {
      es: "Historial completo de versiones de Promptea: nuevas guías SEO, mejoras del analizador de prompts y correcciones de producto.",
      en: "Full version history for Promptea: new SEO guides, prompt analyzer improvements, and product fixes.",
      pt: "Histórico completo de versões do Promptea: novos guias, melhorias no analisador de prompts e correções do produto.",
      zh: "Promptea的完整版本历史：新的SEO指南、提示词分析器改进和产品修复。",
    }),
  });
}

export default async function ChangelogPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const isEs = lang === "es";
  const olderInEnglish = !isContentLang(lang);
  const dict = await getDictionary(lang);

  return (
    <main className="rs-page" data-width="narrow">
      <JsonLd data={registryPageGraph(lang, `/${lang}/changelog`, {})} />
      <ResourceHero
        lang={lang}
        crumbs={[{ label: changelogTitle(lang) }]}
        title={changelogTitle(lang)}
        lede={pick(lang, {
          es: "Todo lo que cambió en Promptea, versión por versión: funciones nuevas, mejoras y correcciones.",
          en: "Everything that changed in Promptea, release by release: new features, improvements and fixes.",
          pt: "Tudo o que mudou no Promptea, versão por versão: novos recursos, melhorias e correções.",
          zh: "Promptea的每一次更新：新功能、改进和修复，按版本列出。",
        })}
      />

      {/* v2.0.0: one timeline. Each release is a .changelog-entry; its version is the
          h2 "text-lg font-medium" that lib/__tests__/version.sync.test.ts reads — a new
          release copies the newest entry, class string included, onto the top. */}
      <div className="changelog-list">

      {/* v2.2.0 */}
      <div className="changelog-entry" id="v2-2-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.2.0</h2>
          <div className="changelog-entry-date">{dict.changelog.v220.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v220.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.8 */}
      <div className="changelog-entry" id="v2-1-8" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.8</h2>
          <div className="changelog-entry-date">{dict.changelog.v218.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v218.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.7 */}
      <div className="changelog-entry" id="v2-1-7" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.7</h2>
          <div className="changelog-entry-date">{dict.changelog.v217.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v217.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.6 */}
      <div className="changelog-entry" id="v2-1-6" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.6</h2>
          <div className="changelog-entry-date">{dict.changelog.v216.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v216.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.5 */}
      <div className="changelog-entry" id="v2-1-5" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.5</h2>
          <div className="changelog-entry-date">{dict.changelog.v215.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v215.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.4 */}
      <div className="changelog-entry" id="v2-1-4" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.4</h2>
          <div className="changelog-entry-date">{dict.changelog.v214.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v214.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.3 */}
      <div className="changelog-entry" id="v2-1-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.3</h2>
          <div className="changelog-entry-date">{dict.changelog.v213.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v213.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.2 */}
      <div className="changelog-entry" id="v2-1-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.2</h2>
          <div className="changelog-entry-date">{dict.changelog.v212.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v212.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.1 */}
      <div className="changelog-entry" id="v2-1-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.1</h2>
          <div className="changelog-entry-date">{dict.changelog.v211.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v211.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.1.0 */}
      <div className="changelog-entry" id="v2-1-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.1.0</h2>
          <div className="changelog-entry-date">{dict.changelog.v210.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v210.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v2.0.0 */}
      <div className="changelog-entry" id="v2-0-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v2.0.0</h2>
          <div className="changelog-entry-date">{dict.changelog.v200.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v200.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.9.3 */}
      <div className="changelog-entry" id="v1-9-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.9.3</h2>
          <div className="changelog-entry-date">{dict.changelog.v193.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v193.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.9.2 */}
      <div className="changelog-entry" id="v1-9-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.9.2</h2>
          <div className="changelog-entry-date">{dict.changelog.v192.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v192.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.9.1 */}
      <div className="changelog-entry" id="v1-9-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.9.1</h2>
          <div className="changelog-entry-date">{dict.changelog.v191.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v191.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.9.0 */}
      <div className="changelog-entry" id="v1-9-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.9.0</h2>
          <div className="changelog-entry-date">{dict.changelog.v190.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v190.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.9 */}
      <div className="changelog-entry" id="v1-8-9" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.9</h2>
          <div className="changelog-entry-date">{dict.changelog.v189.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v189.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.8 */}
      <div className="changelog-entry" id="v1-8-8" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.8</h2>
          <div className="changelog-entry-date">{dict.changelog.v188.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v188.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.7 */}
      <div className="changelog-entry" id="v1-8-7" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.7</h2>
          <div className="changelog-entry-date">{dict.changelog.v187.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v187.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.6 */}
      <div className="changelog-entry" id="v1-8-6" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.6</h2>
          <div className="changelog-entry-date">{dict.changelog.v186.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v186.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.5 */}
      <div className="changelog-entry" id="v1-8-5" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.5</h2>
          <div className="changelog-entry-date">{dict.changelog.v185.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v185.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.4 */}
      <div className="changelog-entry" id="v1-8-4" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.4</h2>
          <div className="changelog-entry-date">{dict.changelog.v184.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v184.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.3 */}
      <div className="changelog-entry" id="v1-8-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.3</h2>
          <div className="changelog-entry-date">{dict.changelog.v183.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v183.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.2 */}
      <div className="changelog-entry" id="v1-8-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.2</h2>
          <div className="changelog-entry-date">{dict.changelog.v182.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v182.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.1 — the card's text lives in the dictionaries (dict.changelog), so a new locale needs no change here */}
      <div className="changelog-entry" id="v1-8-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.1</h2>
          <div className="changelog-entry-date">{dict.changelog.v181.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v181.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* v1.8.0 */}
      <div className="changelog-entry" id="v1-8-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.8.0</h2>
          <div className="changelog-entry-date">{dict.changelog.v180.released}</div>
        </div>

        <ul className="changelog-entry-list">
          {dict.changelog.v180.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* Everything from v1.7.3 down was written in Spanish and English only (inline, before the
          cards moved to the dictionaries). A language added later (pt) reads the English text and
          is told so; the wrapper carries lang="en" so the markup does not claim otherwise. */}
      {olderInEnglish ? (
        <p role="note" data-content-lang-notice className="changelog-notice">
          {dict.changelog.olderNotice}
        </p>
      ) : null}

      <div className="changelog-group" lang={olderInEnglish ? "en" : undefined}>
      {/* v1.7.3 */}
      <div className="changelog-entry" id="v1-7-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.7.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 05-11-2026" : "Released: 2026-11-05"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para analizar a la competencia, con perfiles armados solo a partir de fuentes públicas, una tabla comparativa justa y opciones de posicionamiento que citan la evidencia que las respalda."
              : "New guide: AI prompts for competitor analysis, with profiles built only from public sources, a fair comparison table and positioning options that quote the evidence behind them."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para procedimientos (SOP), para convertir cómo trabaja tu equipo en pasos claros, encontrar los huecos antes de publicarlos y pasarlos a un checklist."
              : "New guide: AI prompts for SOPs, to turn how your team works into clear steps, find the gaps before you publish them and turn them into a checklist."}
          </li>
          <li>
            {isEs
              ? "Con lector de pantalla, cada botón “Abrir en Promptea” de las páginas de modelos ahora dice qué plantilla abre."
              : "With a screen reader, each “Open in Promptea” button on the model pages now says which template it opens."}
          </li>
        </ul>
      </div>

      {/* v1.7.2 */}
      <div className="changelog-entry" id="v1-7-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.7.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 29-10-2026" : "Released: 2026-10-29"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: cómo probar un mismo prompt en ChatGPT, Claude, Gemini, Grok y DeepSeek, con criterios escritos de antemano, casos difíciles y plantillas para evaluar las respuestas sin saber qué modelo las escribió."
              : "New guide: how to test one prompt across ChatGPT, Claude, Gemini, Grok and DeepSeek, with criteria written up front, hard test cases and templates to grade answers without knowing which model wrote them."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para reportes de estado, para convertir notas y tickets en una actualización semanal o un resumen ejecutivo sin avances inventados ni riesgos perdidos."
              : "New guide: AI prompts for status reports, to turn notes and tickets into a weekly update or an executive summary without invented progress or dropped risks."}
          </li>
          <li>
            {isEs
              ? "Las guías de traducción y de salida estructurada ahora recomiendan modelos actuales en lugar de “modelos clase GPT-4”."
              : "The translation and structured-output guides now recommend current models instead of “GPT-4 class” models."}
          </li>
          <li>
            {isEs
              ? "Con lector de pantalla, cada botón “Abrir en Promptea” de las guías ahora dice qué plantilla abre."
              : "With a screen reader, each “Open in Promptea” button in the guides now says which template it opens."}
          </li>
        </ul>
      </div>

      {/* v1.7.1 */}
      <div className="changelog-entry" id="v1-7-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.7.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 22-10-2026" : "Released: 2026-10-22"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: ¿qué tan largo tiene que ser un prompt? Cómo darte cuenta si el tuyo es demasiado corto o demasiado largo, qué recortar y cómo ordenar un prompt largo, con plantillas para ampliarlo o achicarlo."
              : "New guide: how long should a prompt be? How to tell whether yours is too short or too long, what to cut and how to organize a long prompt, with templates to expand or trim it."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para presentaciones, para armar la estructura slide por slide, convertir un documento en slides sin inventar datos y ensayar con las preguntas que probablemente te hagan."
              : "New guide: AI prompts for presentations, to build a slide-by-slide outline, turn a document into slides without invented data, and rehearse with the questions you’re likely to get."}
          </li>
          <li>
            {isEs
              ? "La guía de prompts multimodales ahora dice qué modelos actuales aceptan imágenes, PDF, audio o video."
              : "The multimodal prompts guide now lists which current models accept images, PDFs, audio or video."}
          </li>
          <li>
            {isEs
              ? "Las guías muestran mejor su ubicación dentro del sitio en los resultados de búsqueda."
              : "Guides now show their place in the site more reliably in search results."}
          </li>
        </ul>
      </div>

      {/* v1.7.0 */}
      <div className="changelog-entry" id="v1-7-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.7.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 09-10-2026" : "Released: 2026-10-09"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva página de inicio: las noticias de IA de las últimas 72 horas, el logo con nuestra mascota y cuatro accesos directos — Analizar prompt, Elegir la mejor IA, IA al día y Benchmarks — más un video que muestra la app en uso."
              : "New homepage: AI news from the last 72 hours, the logo with our mascot and four shortcuts — Analyze a prompt, Find the best AI, AI Daily and Benchmarks — plus a video of the app in use."}
          </li>
          <li>
            {isEs
              ? "El analizador ahora vive en /analyzer, con todo lo que hacía antes. Los enlaces viejos con un prompt precargado siguen funcionando."
              : "The analyzer now lives at /analyzer, with everything it did before. Old links with a prefilled prompt still work."}
          </li>
          <li>
            {isEs
              ? "Nueva página de Benchmarks: quién lidera cada benchmark, qué modelos están en la frontera y qué mide cada prueba, con fuente, fecha y métrica. Cada ranking usa su propia métrica: no hay un puntaje universal inventado."
              : "New Benchmarks page: who leads each benchmark, which models are at the frontier and what each test measures, with source, date and metric. Every ranking keeps its own metric: no invented universal score."}
          </li>
          <li>
            {isEs
              ? "El Resumen semanal ahora está dentro de IA al día, con el archivo de todas las ediciones y una página para compartir cada una. Arreglamos el error que mostraba “la primera edición se está preparando” aunque ya se habían enviado ediciones."
              : "The Weekly digest now lives inside AI Daily, with an archive of every edition and a shareable page for each one. We fixed the bug that showed “the first edition is being prepared” even though editions had already been sent."}
          </li>
          <li>
            {isEs
              ? "IA al día es más fácil de leer, y la suscripción al newsletter queda siempre a mano: al costado en la computadora y como una barra discreta en el celular."
              : "AI Daily is easier to read, and the newsletter signup is always at hand: in the side column on desktop and as a small bar on mobile."}
          </li>
          <li>
            {isEs
              ? "Nuevo tema Glass, con superficies translúcidas y el verde de la mascota; reemplaza a “Versión anterior”. Si usabas ese tema, ahora seguís el tema de tu sistema."
              : "New Glass theme, with translucent surfaces and the mascot’s green; it replaces “Old version”. If you used that theme, you now follow your system theme."}
          </li>
          <li>
            {isEs
              ? "Modelos actualizados: GPT-6.1 Sol, Claude Sonnet 5.5 y Claude Haiku 5.5, y los prompts para Claude Opus 5.5 siguen su guía oficial más reciente."
              : "Updated models: GPT-6.1 Sol, Claude Sonnet 5.5 and Claude Haiku 5.5, and prompts for Claude Opus 5.5 follow its latest official guide."}
          </li>
        </ul>
      </div>

      {/* v1.6.2 */}
      <div className="changelog-entry" id="v1-6-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.6.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 08-10-2026" : "Released: 2026-10-08"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para reuniones, para armar la agenda, sacar decisiones y tareas con responsable de una transcripción y redactar el seguimiento sin inventar compromisos."
              : "New guide: AI prompts for meetings, to build the agenda, pull decisions and owned action items from a transcript, and write the follow-up without inventing commitments."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para fórmulas de Excel y Google Sheets, con qué contarle al modelo sobre tu planilla, cómo verificar el resultado y plantillas para escribir, explicar y arreglar fórmulas."
              : "New guide: AI prompts for Excel and Google Sheets formulas, covering what to tell the model about your sheet, how to check the result, and templates to write, explain, and fix formulas."}
          </li>
          <li>
            {isEs
              ? "Guía de modelos de razonamiento actualizada para GPT-6, Claude Opus 5.5, Gemini, Grok 4.7 y DeepSeek, con cómo cada uno regula cuánto piensa. La página del generador de prompts para ChatGPT ahora nombra los modelos GPT-6 actuales."
              : "Reasoning models guide updated for GPT-6, Claude Opus 5.5, Gemini, Grok 4.7, and DeepSeek, including how each one controls how much it thinks. The ChatGPT prompt generator page now names the current GPT-6 models."}
          </li>
          <li>
            {isEs
              ? "Las guías ahora usan títulos de sección reales, así que los lectores de pantalla pueden saltar entre secciones, plantillas y preguntas frecuentes."
              : "Guides now use real section headings, so screen readers can jump between sections, templates, and FAQs."}
          </li>
        </ul>
      </div>

      {/* v1.6.1 */}
      <div className="changelog-entry" id="v1-6-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.6.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 01-10-2026" : "Released: 2026-10-01"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Guía de Perplexity actualizada: Sonar dejó de tener soporte el 27-09-2026, así que la guía ahora explica cómo elegir entre los presets fast, low, medium y high de la nueva Agent API, con los consejos de prompting de la propia Perplexity y plantillas renovadas."
              : "Perplexity guide updated: Sonar support ended on 2026-09-27, so the guide now explains how to pick between the new Agent API presets (fast, low, medium, and high), with Perplexity’s own prompting advice and refreshed templates."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: prompts de IA para email, para redactar desde bullets, resumir hilos largos y responder sin perder fechas, montos ni compromisos."
              : "New guide: AI prompts for email, to draft from bullet points, summarize long threads, and reply without losing dates, amounts, or commitments."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: cómo armar una biblioteca de prompts para tu equipo, con qué incluir en cada plantilla, cómo revisarla antes de compartirla y cuándo retirarla."
              : "New guide: how to build a prompt library for your team, covering what each template needs, how to review it before sharing, and when to retire it."}
          </li>
          <li>
            {isEs
              ? "Las páginas de cada modelo ahora muestran su propio título y descripción al compartirlas en redes sociales."
              : "Each model page now shows its own title and description when shared on social platforms."}
          </li>
        </ul>
      </div>

      {/* v1.6.0 */}
      <div className="changelog-entry" id="v1-6-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.6.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 24-09-2026" : "Released: 2026-09-24"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Catálogo de modelos verificado de nuevo contra la documentación oficial de cada proveedor: llegan Claude Opus 5.5 (el nuevo Claude por defecto) y Fable 5.1, GPT-6 Astra, Sol y Luna, Gemini 3.8 y 3.7 Flash, Grok 4.7, DeepSeek Flash (V4.1) y los presets de la Agent API de Perplexity. Los modelos reemplazados quedan como legacy, así que los links viejos siguen funcionando."
              : "Model catalog re-verified against each provider’s official documentation: Claude Opus 5.5 (the new default Claude) and Fable 5.1, GPT-6 Astra, Sol, and Luna, Gemini 3.8 and 3.7 Flash, Grok 4.7, DeepSeek Flash (V4.1), and Perplexity’s Agent API presets. Replaced models are kept as legacy, so old links keep working."}
          </li>
          <li>
            {isEs
              ? "Los prompts optimizados ahora siguen la guía oficial de prompting de cada modelo, no solo un consejo con su nombre. Para Claude Opus 5.5: la tarea completa de entrada con alcance y criterio de “terminado”, sin “pensá paso a paso” ni “revisá dos veces” (siempre razona y el esfuerzo se regula aparte), avisos claros en tareas de agente y restricciones de diseño concretas en trabajos de frontend."
              : "Optimized prompts now follow each model’s official prompting guidance, not just a tip with its name. For Claude Opus 5.5: the complete task up front with scope and a clear “done” criterion, no “think step by step” or “double-check” lines (it always reasons and effort is set separately), clear progress updates on agent tasks, and concrete design constraints for frontend work."}
          </li>
          <li>
            {isEs
              ? "Prompts de imagen terminados: pedí algo tan simple como “una mujer rubia mirando un paisaje” y Promptea escribe el prompt completo, listo para pegar, con composición, luz, paleta, estilo y relación de aspecto resueltos. Conserva todo lo que pediste, no inventa identidad, marcas ni texto, y adapta el vocabulario a foto, ilustración, 3D o diseño gráfico."
              : "Finished image prompts: ask for something as simple as “a blonde woman looking at a landscape” and Promptea writes the complete, paste-ready prompt with composition, light, palette, style, and aspect ratio resolved. It keeps everything you asked for, never invents identity, brands, or text, and adapts its vocabulary to photography, illustration, 3D, or graphic design."}
          </li>
          <li>
            {isEs
              ? "Promptea Semanal ya puede enviarse: generación semanal desde AI Daily, envío seguro que nunca repite un mail al mismo suscriptor, copia de prueba antes de cada envío real y desuscripción en un clic desde Gmail y Yahoo. El envío real se activa una vez completada la configuración de entrega."
              : "Promptea Weekly can now be sent: weekly generation from AI Daily, safe delivery that never mails the same subscriber twice, a test copy before every real send, and one-click unsubscribe from Gmail and Yahoo. Real delivery switches on once the delivery settings are completed."}
          </li>
        </ul>
      </div>

      {/* v1.5.3 */}
      <div className="changelog-entry" id="v1-5-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.5.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 24-09-2026" : "Released: 2026-09-24"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para investigación — dónde la IA agrega valor real en investigación (sintetizá texto que vos proporcionás, identificá brechas en argumentos, generá hipótesis, estructurá revisiones de literatura), qué no puede hacer la IA (recuperar o verificar fuentes, garantizar exactitud de citas), cómo obtener outputs confiables, y dos plantillas: análisis de brechas de literatura y extractor de resumen de lectura y afirmaciones clave."
              : "New guide: AI prompts for research — where AI adds genuine value in research (synthesize text you provide, identify argument gaps, generate hypotheses, structure literature reviews), what AI cannot do (retrieve or verify sources, guarantee citation accuracy), how to get reliable outputs, and two templates: a literature gap analysis and a reading summary and key claims extractor."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompting conversacional — por qué las respuestas de IA se degradan en conversaciones largas (límites de ventana de contexto, desviación de instrucciones, confusión de rol), técnicas para mantener el contexto (encabezados de sesión, repetir restricciones críticas, puntos de control numerados, correcciones explícitas, transferencias de contexto), cuándo abrir un nuevo chat, y dos plantillas: encabezado de sesión para trabajo multi-turno consistente y transferencia de contexto a una nueva sesión."
              : "New guide: Conversational prompting — why AI responses degrade in long conversations (context window limits, instruction drift, role confusion), techniques for maintaining context (session headers, repeating critical constraints, numbered checkpoints, explicit corrections, context handoffs), when to start a new chat, and two templates: a session header for consistent multi-turn work and a context handoff to a new session."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para diseño UX y de producto — dónde la IA realmente ayuda en diseño (variantes de microcopy, borradores de documentación de componentes, crítica de specs, criterios de aceptación, alternativas de diseño), qué no puede reemplazar (criterio visual, investigación de usuarios, diseño de interacción, alineación de marca), cómo briefear a la IA para tareas de diseño, y dos plantillas: variantes de microcopy UX y crítica de spec de diseño."
              : "New guide: AI prompts for UX and product design — where AI genuinely helps in design (microcopy variants, component documentation drafts, spec critique, acceptance criteria, design alternatives), what AI cannot replace (visual judgment, user research, interaction design, brand alignment), how to brief AI for design tasks, and two templates: a UX microcopy variants prompt and a design spec critique prompt."}
          </li>
          <li>
            {isEs
              ? "La página de índice de modelos ahora emite metadata Open Graph y Twitter Card propia — al compartir la página de modelos en redes sociales ahora se muestra el título y descripción específicos en lugar de los metadatos genéricos de la app."
              : "The models index page now emits page-specific Open Graph and Twitter Card metadata — sharing the models index on social platforms now shows the page title and description instead of the generic app metadata."}
          </li>
        </ul>
      </div>

      {/* v1.5.2 */}
      <div className="changelog-entry" id="v1-5-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.5.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 17-09-2026" : "Released: 2026-09-17"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Cómo hacer prompts para modelos de razonamiento — qué hace diferente a los modelos que piensan paso a paso (o3, Claude thinking, Gemini thinking), qué especificar vs. dejarle al modelo, por qué las instrucciones explícitas de proceso suelen ser contraproducentes, y dos plantillas: razonamiento complejo de varios pasos y análisis estructurado con justificación."
              : "New guide: How to prompt reasoning models — what makes chain-of-thought models (o3, Claude thinking, Gemini thinking) different, what to specify vs. leave to the model, why explicit step-by-step instructions are often counterproductive, and two templates: a complex multi-step reasoning prompt and a structured analysis prompt with justification."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para docentes y educadores — dónde la IA realmente ahorra tiempo de preparación (clases, rúbricas, feedback estudiantil, materiales diferenciados, generación de ejercicios), qué no puede hacer la IA en contextos educativos y qué siempre requiere revisión humana, y dos plantillas: esquema de clase y rúbrica de evaluación."
              : "New guide: AI prompts for teachers and educators — where AI genuinely saves teacher preparation time (lesson plans, rubrics, student feedback drafts, differentiated materials, exercise generation), what AI cannot do in educational contexts and what always requires human review, and two templates: a lesson plan outline and an assessment rubric."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Cómo reescribir un prompt para mejores resultados — un proceso de reescritura de cinco pasos (diagnosticá primero, un cambio a la vez, objetivo explícito, restricción negativa, agregá un ejemplo), los cuatro problemas estructurales más comunes en prompts, y dos plantillas: autocrítica y reescritura de prompt, y comparación lado a lado de outputs."
              : "New guide: How to rewrite a prompt for better results — a five-step rewriting process (diagnose first, one change at a time, explicit goal, negative constraint, add one example), the four most common structural problems in prompts, and two templates: a prompt self-critique and rewrite, and a side-by-side output comparison."}
          </li>
          <li>
            {isEs
              ? "Las páginas de términos del glosario ahora emiten metadata Open Graph y Twitter Card propia — al compartir un término en redes sociales ahora se muestra el título y descripción del término en lugar de los metadatos genéricos de la app. El mismo ajuste se había hecho para las guías en v1.2.2."
              : "Glossary term detail pages now emit page-specific Open Graph and Twitter Card metadata — sharing a glossary term on social platforms now shows the term title and description instead of the generic app metadata. The equivalent fix was made for guide pages in v1.2.2."}
          </li>
        </ul>
      </div>

      {/* v1.5.1 */}
      <div className="changelog-entry" id="v1-5-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.5.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 14-09-2026" : "Released: 2026-09-14"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "El formulario de suscripción al newsletter se reubica como una barra compacta debajo de los filtros en IA al Día — hacé clic en \"Suscribirme\" para expandir el formulario inline."
              : "The newsletter subscription CTA moves to a compact one-line bar below the AI Daily filter chips — click \"Subscribe\" to expand the inline form."}
          </li>
          <li>
            {isEs
              ? "Nuevo marquee en la homepage con enlace a Promptea Semanal."
              : "New homepage marquee pill linking to Promptea Weekly."}
          </li>
        </ul>
      </div>

      {/* v1.5.0 */}
      <div className="changelog-entry" id="v1-5-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.5.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 14-09-2026" : "Released: 2026-09-14"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "IA al Día ahora puede publicar dos historias por día — una edición matutina y la edición existente de la noche — con deduplicación cruzada entre ejecuciones y cinco nuevas categorías editoriales (código abierto, agentes, benchmarks, negocios, energía)."
              : "AI Daily can now publish two stories per day — a morning edition and the existing evening edition — with cross-run deduplication and five new editorial categories (open-source, agents, benchmarks, business, energy)."}
          </li>
          <li>
            {isEs
              ? "Promptea Semanal: nueva página de previsualización del newsletter semanal en /[lang]/weekly con resumen curado de las historias de IA más importantes de la semana, derivado del archivo de IA al Día."
              : "Promptea Weekly: new weekly newsletter preview page at /[lang]/weekly with a curated digest of the most important AI stories of the week, derived from the AI Daily archive."}
          </li>
          <li>
            {isEs
              ? "Suscripción al newsletter: formulario de captura de email con validación, consentimiento explícito, rate limiting, y hash SHA-256 para detección de duplicados. Los emails nunca aparecen en logs ni en telemetría."
              : "Newsletter subscription: email capture form with validation, explicit consent, rate limiting, and SHA-256 hashing for duplicate detection. Emails never appear in logs or telemetry."}
          </li>
          <li>
            {isEs
              ? "Infraestructura de envío de email preparada con Resend pero deshabilitada por defecto. El envío se activará en una versión futura cuando promptea.me esté verificado en Resend."
              : "Email delivery infrastructure built with Resend but disabled by default. Sending will be enabled in a future release once promptea.me is verified in Resend."}
          </li>
          <li>
            {isEs
              ? "Página de privacidad actualizada con la información sobre recolección de datos del newsletter."
              : "Privacy page updated with newsletter data collection disclosure."}
          </li>
        </ul>
      </div>

      {/* v1.4.7 */}
      <div className="changelog-entry" id="v1-4-7" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.7</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 10-09-2026" : "Released: 2026-09-10"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para desarrolladores de software — dónde la IA realmente ahorra tiempo a desarrolladores (code review, descripciones de PRs, debugging, documentación, explicación de código desconocido), qué no puede hacer la IA de forma confiable en desarrollo, y dos plantillas: prompt de code review y generador de descripción de PR."
              : "New guide: AI prompts for software developers — where AI genuinely saves developer time (code review, PR descriptions, debugging, documentation, explaining unfamiliar code), what AI cannot reliably do in development, and two templates: a code review prompt and a PR description generator."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompting negativo — por qué importan las restricciones negativas, las restricciones negativas más útiles (formato, tono, alcance del contenido, longitud, tipo de output), cómo escribir restricciones negativas que funcionen, y dos plantillas: prompt de reescritura con restricciones y email con restricciones de formato estrictas."
              : "New guide: Negative prompting — why negative constraints matter, the most useful negative constraints (format, tone, content scope, length, output type), how to write negative constraints that actually stick, and two templates: a constrained rewrite prompt and an email with strict format constraints."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para creadores de contenido — dónde encaja la IA en un flujo de contenido (ideación, guiones, reutilización, SEO, primeros borradores), cómo preservar la voz al usar IA, tipos de contenido donde la IA ahorra más tiempo, y dos plantillas: esquema de guión de video y reutilización de contenido en múltiples formatos."
              : "New guide: AI prompts for content creators — where AI fits in a content workflow (ideation, scripting, repurposing, SEO support, first drafts), how to preserve your voice when using AI, content types where AI saves the most time, and two templates: a video script outline and a content repurposing prompt."}
          </li>
          <li>
            {isEs
              ? "Mejora de accesibilidad en el anillo de puntuación: el contenedor del Quality Ring ahora tiene role='img' y aria-label con el puntaje y la etiqueta cualitativa, de modo que los lectores de pantalla anuncian '82% — Bueno' en lugar de ensamblar el puntaje a partir de fragmentos de texto."
              : "Accessibility improvement to the quality score ring: the QualityRing container now has role='img' and an aria-label with the score and qualitative label, so screen readers announce '82% — Good' instead of piecing the score together from text fragments."}
          </li>
        </ul>
      </div>

      {/* v1.4.6 */}
      <div className="changelog-entry" id="v1-4-6" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.6</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 03-09-2026" : "Released: 2026-09-03"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para equipos legales — dónde la IA ayuda genuinamente (redacción de cláusulas, revisión de documentos por temas específicos, resumen de jurisprudencia, extracción estructurada de contratos), qué no puede hacer la IA en el trabajo legal y qué verificar, y dos plantillas: primer borrador de cláusula contractual y revisión de contrato por riesgo específico."
              : "New guide: AI prompts for legal teams — where AI genuinely helps (clause drafting, document review for specific issues, case law summarization, structured data extraction from contracts), what AI cannot do in legal work and what to verify, and two templates: a contract clause first draft and a targeted contract review for a specific risk."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para equipos de finanzas — dónde la IA ahorra tiempo real (resumen de calls de resultados, comentarios de variaciones, análisis de estados financieros, comentarios para el directorio, documentación de modelos), qué no puede hacer la IA en finanzas y qué verificar, y dos plantillas: resumen estructurado de call de resultados y borrador de comentario de variaciones."
              : "New guide: AI prompts for finance teams — where AI saves real time (earnings call summaries, variance commentary drafting, financial statement analysis, board deck commentary, model documentation), what AI cannot do in finance and what to verify, and two templates: an earnings call structured summary and a variance commentary draft."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Ingeniería de contexto — qué es y cómo se diferencia de la ingeniería de prompts, patrones prácticos para contexto de alta calidad (orden, definición de términos, separar fondo de instrucción, restricciones negativas, recorte agresivo de documentos largos), y dos plantillas: contexto estructurado para tareas basadas en documentos y síntesis de múltiples documentos con presupuesto de contexto explícito."
              : "New guide: Context engineering — what it is and how it differs from prompt engineering, practical patterns for high-quality context (ordering, term definitions, separating background from instruction, negative constraints, aggressive trimming for long documents), and two templates: a structured context template for document tasks and a multi-document synthesis template with an explicit context budget."}
          </li>
          <li>
            {isEs
              ? "Mejora de accesibilidad en la barra de feedback: el campo de texto opcional para el motivo ahora tiene un aria-label — antes solo tenía placeholder, que los lectores de pantalla no anuncian como etiqueta."
              : "Accessibility improvement in the feedback bar: the optional reason text input now has an aria-label — it previously had only a placeholder, which screen readers do not announce as a label."}
          </li>
        </ul>
      </div>

      {/* v1.4.5 */}
      <div className="changelog-entry" id="v1-4-5" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.5</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 31-08-2026" : "Released: 2026-08-31"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para soporte al cliente — dónde encaja la IA en los flujos de soporte (respuestas a tickets, FAQs, resúmenes de escalación), cómo mantener las respuestas en la voz de tu marca, y dos plantillas: respuesta de primer contacto a ticket y resumen de escalación para traspaso a especialista."
              : "New guide: AI prompts for customer support — where AI fits in support workflows (ticket replies, FAQ drafting, escalation summaries), how to keep replies on-brand, and two templates: a first-response ticket reply and an escalation summary for specialist handoff."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts para output estructurado — los cinco modos de falla más comunes de los prompts de output estructurado (sin schema, filtración de prosa, campos inventados, estructura anidada incorrecta, formatos inconsistentes), los cuatro elementos de un prompt confiable, y dos plantillas: extracción de datos a JSON y tabla de comparación estructurada."
              : "New guide: Structured output prompting — the five most common reasons structured output prompts fail (no schema, prose leakage, hallucinated fields, nested-structure mismatch, inconsistent formats), the four elements of a reliable prompt, and two templates: data extraction to JSON and a structured comparison table."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para RRHH y reclutamiento — dónde la IA ahorra tiempo real (descripciones de puesto, preguntas de entrevista, resúmenes de evaluación), qué no puede hacer la IA en contratación y qué verificar, y dos plantillas: primer borrador de descripción de puesto y set estructurado de preguntas de entrevista."
              : "New guide: AI prompts for HR and recruiting — where AI saves real time (job descriptions, interview questions, evaluation summaries), what AI cannot do in hiring and what to verify, and two templates: a job description first draft and a structured interview question set."}
          </li>
          <li>
            {isEs
              ? "Fix: la guía 'Cómo escribir mejores prompts para Claude' (agregada en v1.4.4) tenía el mismo slug que la guía original de Claude de v1.1.4, así que su URL no cargaba. Ahora tiene su propio slug (better-prompts-for-claude) y es accesible."
              : "Fix: the 'How to write better prompts for Claude' guide (added in v1.4.4) shared a slug with the original Claude guide from v1.1.4, so its URL never resolved. It now has its own slug (better-prompts-for-claude) and is accessible."}
          </li>
        </ul>
      </div>

      {/* v1.4.4 */}
      <div className="changelog-entry" id="v1-4-4" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.4</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 20-08-2026" : "Released: 2026-08-20"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Plantillas de prompt para resumir — por qué la mayoría de los prompts de resumen fallan, qué los hace confiables, y dos plantillas: resumen de documento/artículo y resumen estructurado de notas de reunión con tablas de decisiones e ítems de acción."
              : "New guide: Prompt templates for summarization — why most summarization prompts fail, what makes one reliable, and two templates: a document/article summary and a structured meeting-notes summary with decision and action-item tables."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Cómo escribir mejores prompts para Claude — en qué se destaca Claude (contexto largo, instrucciones complejas, incertidumbre calibrada), cómo estructurar pedidos, y plantillas para análisis de documentos y edición que preserva la voz del autor."
              : "New guide: How to write better prompts for Claude — where Claude stands out (long context, complex instruction-following, calibrated uncertainty), how to structure requests, and templates for document analysis and voice-preserving editing."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para equipos de ventas — dónde encaja la IA en ventas (outreach, discovery, propuestas), cómo evitar outputs genéricos, y dos plantillas: email de primer contacto en frío y resumen ejecutivo de propuesta."
              : "New guide: AI prompts for sales teams — where AI fits in a sales workflow (outreach, discovery, proposals), how to avoid generic-sounding output, and two templates: a cold first-touch email and a proposal executive summary."}
          </li>
          <li>
            {isEs
              ? "Mejora de accesibilidad en el panel de resultados: los botones del toggle Mejorado/Original ahora tienen IDs de ARIA y controles correctamente vinculados al panel — los lectores de pantalla anuncian correctamente qué pestaña está activa."
              : "Accessibility improvement in the result panel: the Improved/Original toggle buttons now have proper ARIA ids, aria-controls, and aria-labelledby wiring — screen readers correctly announce which tab is active and which panel it controls."}
          </li>
        </ul>
      </div>

      {/* v1.4.3 */}
      <div className="changelog-entry" id="v1-4-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 13-08-2026" : "Released: 2026-08-13"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts para Perplexity — cuándo elegirlo sobre un modelo estático, cómo restringir tipos de fuentes, patrones para investigación del estado actual y comparaciones competitivas con datos en tiempo real."
              : "New guide: Prompts for Perplexity — when to choose it over a static model, how to constrain source types, patterns for current-state research, and competitive comparisons with live data."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Cómo depurar un prompt que da resultados malos — los seis modos de falla más comunes, un proceso de depuración de cinco pasos, y plantillas para auto-diagnóstico y comparación de outputs."
              : "New guide: How to debug a prompt that gives bad output — the six most common failure modes, a five-step debugging process, and templates for prompt self-diagnosis and output comparison."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para product managers — dónde la IA ahorra más tiempo (specs, síntesis, priorización, comunicación con stakeholders), cómo obtener output estructurado confiable, y plantillas para PRD simplificado y síntesis de entrevistas."
              : "New guide: AI prompts for product managers — where AI saves the most time (specs, synthesis, prioritization, stakeholder communication), how to get reliable structured output, and templates for lean PRD drafts and user-interview synthesis."}
          </li>
          <li>
            {isEs
              ? "El panel de resultados ahora tiene el botón de copiar en ambas pestañas — la vista del prompt original ya tiene su propio botón de copiar, igual que la vista del prompt mejorado."
              : "The result panel now has a copy button on both tabs — the original-prompt view now has its own copy button, symmetric with the improved-prompt view."}
          </li>
        </ul>
      </div>

      {/* v1.4.2 */}
      <div className="changelog-entry" id="v1-4-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 08-08-2026" : "Released: 2026-08-08"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "AI Daily ahora se abre con un buscador grande y a la vista, igual al de la página principal: entrás, escribís y listo, sin tener que pasar por un panel de opciones."
              : "AI Daily now opens with one big, obvious search box, the same one you use on the homepage: you arrive, you type, done — no panel of options to get past first."}
          </li>
          <li>
            {isEs
              ? "Los filtros por empresa, edición, categoría y fechas siguen estando y funcionan igual que antes, pero ahora quedan guardados en un control chiquito, sin ocupar la parte de arriba de la página."
              : "The filters by company, edition, category, and date are all still there and work exactly as before — they just tuck into a small control now instead of taking over the top of the page."}
          </li>
          <li>
            {isEs
              ? "La lista de notas se rediseñó en una sola columna, más ancha y más aireada: se lee de corrido, como un blog, y no como una grilla apretada."
              : "The article list was redesigned as a single, wider, airier column: it reads straight down like a blog instead of as a tight grid."}
          </li>
          <li>
            {isEs
              ? "Por ahora el índice muestra simplemente las notas más recientes primero. La nota “destacada” vuelve cuando el archivo sea lo bastante grande como para que destacar una signifique algo."
              : "For now the index simply shows the most recent stories first. The “featured” story comes back once the archive is big enough for singling one out to actually mean something."}
          </li>
        </ul>
      </div>

      {/* v1.4.1 */}
      <div className="changelog-entry" id="v1-4-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 08-08-2026" : "Released: 2026-08-08"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Ahora podés buscar en el archivo de AI Daily: escribís y busca en títulos, bajadas y etiquetas de todas las notas publicadas."
              : "You can now search the AI Daily archive: type and it looks across the headlines, decks, and tags of every published story."}
          </li>
          <li>
            {isEs
              ? "Filtros por empresa, tipo de edición, categoría y rango de fechas, más orden de más nuevo a más viejo o al revés. Cada combinación tiene su propia dirección web, así que la podés compartir o guardar en favoritos y funciona incluso sin JavaScript."
              : "Filters by company, edition type, category, and date range, plus newest-first or oldest-first sorting. Every combination has its own web address, so you can share it or bookmark it — and it works even with JavaScript off."}
          </li>
          <li>
            {isEs
              ? "Dos ediciones nuevas además de la nota diaria: los sábados, “la semana en resumen”, y los domingos, “qué mirar la semana que viene”. Cada una dice qué período cubre, y un sábado puede tener el resumen y además una noticia fuerte del día."
              : "Two new editions alongside the daily story: a Saturday “week in review” and a Sunday “what to watch next week”. Each one states the period it covers, and a Saturday can carry both the recap and a big story that broke that day."}
          </li>
          <li>
            {isEs
              ? "Notas sobre hechos de días anteriores, cuando las hay, salen claramente etiquetadas: se muestra la fecha del hecho, la fecha de publicación y el motivo por el que se publicó más tarde. Como máximo se puede volver 14 días atrás, y la rutina automática sigue publicando solo lo del día."
              : "When a story covers an earlier event, it says so plainly: you see the event date, the publication date, and the stated reason it ran late. It can only reach 14 days back, and the automated routine still publishes same-day news only."}
          </li>
          <li>
            {isEs
              ? "AI Daily pasó a estar más arriba en el menú, justo después de Elegir la mejor IA, y la página principal ahora presenta la sección."
              : "AI Daily moved up in the menu, right after Find the Best AI, and the homepage now introduces the section."}
          </li>
        </ul>
      </div>

      {/* v1.4.0 */}
      <div className="changelog-entry" id="v1-4-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.4.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 08-08-2026" : "Released: 2026-08-08"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva sección AI Daily (/blog): una nota por día sobre lo que pasó en IA, en español y en inglés, con índice propio y feed RSS por idioma."
              : "New AI Daily section (/blog): one story a day about what happened in AI, in Spanish and English, with its own index and an RSS feed per language."}
          </li>
          <li>
            {isEs
              ? "Cada nota muestra de dónde salió: fuentes con enlace, cuál es primaria y cuál secundaria, un bloque de “por qué importa”, los puntos clave y el tiempo estimado de lectura."
              : "Every article shows where it came from: linked sources marked primary or secondary, a “why this matters” block, key takeaways, and estimated reading time."}
          </li>
          <li>
            {isEs
              ? "Regla del mismo día: solo se publica si el hecho ocurrió ese mismo día (hora de Buenos Aires). Si no hay nada verificable, no sale nada — preferimos un día vacío antes que una nota recalentada."
              : "Same-day rule: a story only goes out if the event happened that same day (Buenos Aires time). If nothing verifiable happened, nothing is published — an empty day beats a warmed-over story."}
          </li>
          <li>
            {isEs
              ? "Correcciones visibles: si una nota se corrige después de publicarse, la corrección queda anotada en la nota con su fecha. No se edita en silencio."
              : "Visible corrections: if an article is corrected after publication, the correction is recorded on the article with its date. Nothing is edited silently."}
          </li>
          <li>
            {isEs
              ? "Publicación automática y segura: la rutina que arma la nota diaria publica por un canal firmado y con permisos mínimos, no puede publicar dos veces la misma nota, y deja registro de cada intento."
              : "Secure automated publishing: the routine that assembles the daily story publishes through a signed, least-privilege channel, cannot publish the same story twice, and logs every attempt."}
          </li>
          <li>
            {isEs
              ? "Historial de versiones al día otra vez: esta página se había quedado una versión atrás, así que recuperamos la ficha de v1.3.2 que faltaba."
              : "Version history back in sync: this page had fallen one release behind, so the missing v1.3.2 entry was restored."}
          </li>
        </ul>
      </div>

      {/* v1.3.2 */}
      <div className="changelog-entry" id="v1-3-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.3.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 06-08-2026" : "Released: 2026-08-06"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts para Kimi — cómo aprovechar su ventana de contexto grande para Q&A sobre documentos largos, síntesis de investigación multi-fuente y anclaje preciso en el documento."
              : "New guide: Prompts for Kimi — how to use its large context window for long-document Q&A, multi-source research synthesis, and precise document anchoring."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para análisis de datos — plantillas para generar SQL, identificar tendencias e interpretar resultados, con schema explícito para evitar nombres de columna inventados."
              : "New guide: AI prompts for data analysis — templates for SQL generation, trend identification, and data interpretation, with explicit schema to avoid hallucinated column names."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de IA para aprender — cómo usar la IA como tutor calibrado a tu nivel, el test de Feynman para chequear que entendiste, y armado de planes de estudio."
              : "New guide: AI prompts for learning — how to use AI as a tutor calibrated to your level, the Feynman test to check comprehension, and building study plans."}
          </li>
          <li>
            {isEs
              ? "Fix de sitemap: cuatro rutas públicas (/best-ai, /prompts/code, /prompts/image y /prompts/marketing) faltaban en sitemap.xml y ahora están incluidas."
              : "Sitemap fix: four public routes (/best-ai, /prompts/code, /prompts/image, and /prompts/marketing) were missing from sitemap.xml and are now included."}
          </li>
        </ul>
      </div>

      {/* v1.3.1 */}
      <div className="changelog-entry" id="v1-3-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.3.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 04-08-2026" : "Released: 2026-08-04"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Historial de versiones puesto al día: esta página ahora documenta v1.2.1, v1.2.2, v1.2.3 y v1.3.0, que faltaban desde julio."
              : "Version history caught up: this page now documents v1.2.1, v1.2.2, v1.2.3, and v1.3.0, which were missing since July."}
          </li>
          <li>
            {isEs
              ? "El botón de dictado por voz ahora tiene un texto al lado que explica para qué sirve, en ambos modos."
              : "The voice dictation button now has a short explainer next to it describing what it does, in both modes."}
          </li>
          <li>
            {isEs
              ? "El botón “¿Nuevo? Mirá cómo funciona →” ahora también aparece en Elegir la mejor IA, con una explicación paso a paso propia de ese modo (señales detectadas, puntaje determinístico, alternativas y el pase al optimizador)."
              : "The “New? See how it works →” button now also appears on Find the Best AI, with its own step-by-step explanation of that mode (detected signals, deterministic scoring, alternatives, and the handoff to the optimizer)."}
          </li>
          <li>
            {isEs
              ? "Retoques de copy en el modal de ayuda del analizador: los pasos ahora mencionan el dictado por voz y el conteo de pasos quedó correcto."
              : "Copy touch-ups in the analyzer help modal: the steps now mention voice dictation and the step count reads correctly."}
          </li>
        </ul>
      </div>

      {/* v1.3.0 */}
      <div className="changelog-entry" id="v1-3-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.3.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 04-08-2026" : "Released: 2026-08-04"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Promptea ahora tiene dos modos con rutas propias: Mejorar prompt (el analizador de siempre, evolucionado) y Elegir la mejor IA, una experiencia nueva que te dice qué IA conviene para el prompt que ya tenés."
              : "Promptea now has two route-addressable modes: Improve Prompt (the analyzer you know, evolved) and Find the Best AI, a new experience that tells you which AI fits the prompt you already have."}
          </li>
          <li>
            {isEs
              ? "Elegir la mejor IA usa un matcher 100% determinístico: detecta señales concretas en tu prompt (rutas de repo, pedidos de fuentes, JSON estricto, imágenes, traducción…), puntúa cada IA según capacidades verificadas contra documentación oficial, distingue entornos como Claude Code del chat común, y muestra puntaje, confianza, empates honestos, hasta 3 alternativas con sus contras y consejos que citan lo que encontró en tu texto."
              : "Find the Best AI runs a 100% deterministic matcher: it detects concrete signals in your prompt (repo paths, source requests, strict JSON, images, translation…), scores each AI against capabilities verified from official docs, distinguishes environments like Claude Code from plain chat, and shows a score, confidence, honest ties, up to 3 alternatives with trade-offs, and advice that cites what it found in your text."}
          </li>
          <li>
            {isEs
              ? "Con un clic, “Mejorar mi prompt para esta IA” pasa tu prompt completo al optimizador con la IA, el modelo y el propósito recomendados ya preseleccionados — sin copiar y pegar."
              : "One click on “Improve my prompt for this AI” transfers your full prompt to the optimizer with the recommended AI, model, and purpose preselected — no copy-paste."}
          </li>
          <li>
            {isEs
              ? "El prompt optimizado ya no arranca con el encabezado PROMPTEA: la versión, el modelo y el propósito ahora viven en la metadata del resultado. Cada tipo de tarea recibe su propia forma: los mensajes cortos quedan naturales, las tareas de repo llevan objetivo y validación, los pedidos de datos llevan schema y reglas — y un prompt que ya está bien vuelve casi intacto."
              : "The optimized prompt no longer starts with the PROMPTEA header: version, model, and purpose now live in result metadata. Each task type gets its own shape: short messages stay natural, repo tasks get objective and validation sections, data requests get schema and rules — and an already-good prompt comes back nearly untouched."}
          </li>
          <li>
            {isEs
              ? "Dictado por voz en ambos modos: grabás (hasta 2 minutos), lo transcribimos con Whisper vía Groq, y SIEMPRE revisás y editás el texto antes de usarlo. El audio nunca se guarda."
              : "Voice dictation in both modes: record (up to 2 minutes), we transcribe it with Whisper via Groq, and you ALWAYS review and edit the text before using it. Audio is never stored."}
          </li>
          <li>
            {isEs
              ? "Nuevos temas: Aqua (claro, estilo vidrio líquido con acentos Apple) y Metro (oscuro, fiel al Metro de Windows 8: azulejos planos, azure #0078D7, tipografía Segoe). El tema “Versión anterior” conserva el look previo para quien lo prefiera. La preferencia del sistema mapea a Aqua/Metro y los temas guardados viejos migran solos."
              : "New themes: Aqua (light, liquid-glass style with Apple accents) and Metro (dark, faithful to Windows 8 Metro: flat tiles, azure #0078D7, Segoe type). The “Old version” theme keeps the previous look for anyone who prefers it. System preference maps to Aqua/Metro and legacy saved themes migrate automatically."}
          </li>
          <li>
            {isEs
              ? "El feedback general ahora se envía desde un modal y se guarda de forma segura (sin tu prompt, sin email, sin identificadores crudos) en lugar de abrir tu cliente de correo. El feedback de utilidad del análisis sigue funcionando igual."
              : "General feedback is now sent from a modal and stored safely (without your prompt, email, or raw identifiers) instead of opening your email client. Analysis helpfulness feedback keeps working as before."}
          </li>
          <li>
            {isEs
              ? "Página de privacidad actualizada (voz y feedback), telemetría solo operativa y tipificada, y la suite de tests creció de 159 a 249 casos en 22 archivos."
              : "Updated privacy page (voice and feedback), typed operational-only telemetry, and the test suite grew from 159 to 249 cases across 22 files."}
          </li>
        </ul>
      </div>

      {/* v1.2.3 */}
      <div className="changelog-entry" id="v1-2-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.2.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 30-07-2026" : "Released: 2026-07-30"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Zero-shot prompting — cuándo funciona sin ejemplos y cuándo conviene pasar a few-shot, cómo arreglar resultados inconsistentes y las restricciones que hacen confiable un prompt de solo instrucciones."
              : "New guide: Zero-shot prompting — when instruction-only prompts work and when to switch to few-shot, how to fix inconsistent results, and the constraints that make them reliable."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts para GPT — plantillas con formato etiquetado, bloques de restricciones, ubicación de instrucciones en documentos largos y pedidos de auto-verificación."
              : "New guide: Prompts for GPT — labeled format templates, constraint block patterns, instruction placement for long documents, and self-verification requests."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de brainstorming con IA — técnicas para salir de las ideas genéricas: prohibir lo obvio, ángulos de diversidad forzada, combinaciones entre dominios y separar generación de evaluación."
              : "New guide: AI brainstorming prompts — techniques to escape generic ideas: banning the obvious, forced diversity angles, cross-domain combinations, and separating generation from evaluation."}
          </li>
          <li>
            {isEs
              ? "Fix de localización: el encabezado “Templates” en las páginas de guías ahora dice “Plantillas” en español."
              : "Localization fix: the “Templates” section heading on guide pages now correctly reads “Plantillas” in Spanish."}
          </li>
        </ul>
      </div>

      {/* v1.2.2 */}
      <div className="changelog-entry" id="v1-2-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.2.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 23-07-2026" : "Released: 2026-07-23"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompt chaining — cómo dividir tareas complejas en pasos secuenciales de IA, los tres patrones de encadenado (secuencial, con ramas, con loops) y sus modos de falla más comunes."
              : "New guide: Prompt chaining — how to break complex tasks into sequential AI steps, the three chaining patterns (sequential, branching, looping), and their most common failure modes."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de escritura con IA — los cinco elementos que un prompt de escritura necesita además del tema (audiencia, tono, formato, largo y lista de cosas a evitar) y técnicas de control de voz."
              : "New guide: AI writing prompts — the five elements a writing prompt needs beyond the topic (audience, tone, format, length, avoidance list) and voice-control techniques."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts multimodales — cómo escribir prompts cuando el input incluye imágenes, capturas o PDFs, con anclas espaciales y restricciones de formato de salida."
              : "New guide: Multimodal prompts — how to write prompts when the input includes images, screenshots, or PDFs, with spatial anchors and output format constraints."}
          </li>
          <li>
            {isEs
              ? "Las páginas de cada guía ahora emiten metadata Open Graph y Twitter Card propia, para mejores previews al compartir."
              : "Guide detail pages now emit page-specific Open Graph and Twitter Card metadata for better share previews."}
          </li>
        </ul>
      </div>

      {/* v1.2.1 */}
      <div className="changelog-entry" id="v1-2-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.2.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 16-07-2026" : "Released: 2026-07-16"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: System prompts — cómo escribir instrucciones persistentes para ChatGPT, Claude y Gemini que moldean todas las respuestas sin repetirte: persona, alcance, formatos por defecto y reglas de escalado."
              : "New guide: System prompts — how to write persistent instructions for ChatGPT, Claude, and Gemini that shape every response without repeating yourself: persona, scope, format defaults, and escalation rules."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de traducción con IA — plantillas que preservan sentido, tono y registro, con glosarios por dominio, preservación de formato y control del largo."
              : "New guide: AI translation prompts — templates that preserve meaning, tone, and register, with domain glossaries, format preservation, and length drift prevention."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de generación de imágenes — sujeto, estilo, composición, iluminación, paleta y restricciones negativas para resultados consistentes en DALL-E, Imagen y similares."
              : "New guide: Image generation prompts — subject, style, composition, lighting, palette, and negative constraints for consistent results in DALL-E, Imagen, and similar models."}
          </li>
          <li>
            {isEs
              ? "Las páginas de guías ahora emiten BreadcrumbList JSON-LD junto al FAQPage existente, habilitando migas de pan en los resultados de Google."
              : "Guide pages now emit BreadcrumbList JSON-LD alongside the existing FAQPage block, enabling breadcrumb paths in Google search results."}
          </li>
        </ul>
      </div>

      {/* v1.2.0 */}
      <div className="changelog-entry" id="v1-2-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.2.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 12-07-2026" : "Released: 2026-07-12"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Rediseño completo: nueva tipografía, cuatro temas (Día, Atardecer, Noche y Papel) con tokens semánticos y contraste AA, fondo ambiental calmo y bloques de prompt en fuente mono."
              : "Full redesign: new typography, four themes (Day, Dusk, Night, and Paper) built on semantic tokens with AA contrast, a calm ambient background, and monospace prompt blocks."}
          </li>
          <li>
            {isEs
              ? "Nuevo motor de refinamiento adaptativo: enruta cada prompt a una estrategia (mensaje corto, código, JSON estricto, tarea de agente, etc.), protege literales como URLs y rutas, valida el resultado con un quality gate y siempre cae al motor determinístico si algo falla."
              : "New adaptive refinement engine: routes each prompt to a strategy (short message, coding, strict JSON, agent task, etc.), protects literals like URLs and file paths, validates output through a quality gate, and always falls back to the deterministic engine on failure."}
          </li>
          <li>
            {isEs
              ? "Los prompts simples ya no reciben el andamiaje completo de secciones: la reescritura se adapta a la complejidad real del pedido."
              : "Simple prompts no longer receive the full section scaffold: the rewrite adapts to the request's real complexity."}
          </li>
          <li>
            {isEs
              ? "Comparación Mejorado/Original en el resultado, con resumen de qué cambió, supuestos y preguntas pendientes cuando corre el refinador con IA."
              : "Improved/Original comparison on the result, with a summary of what changed, assumptions, and open questions when the AI refiner ran."}
          </li>
          <li>
            {isEs
              ? "Catálogo de modelos verificado contra documentación oficial (12-07-2026): GPT-5.6, Claude Fable 5 / Opus 4.8 / Sonnet 5 / Haiku 4.5, Gemini 3.5 Flash y 3.1 Pro, Grok 4.5, DeepSeek V4, Kimi K2.6 y la familia Sonar. Los alias viejos quedan marcados como legacy."
              : "Model catalog verified against official docs (2026-07-12): GPT-5.6, Claude Fable 5 / Opus 4.8 / Sonnet 5 / Haiku 4.5, Gemini 3.5 Flash and 3.1 Pro, Grok 4.5, DeepSeek V4, Kimi K2.6, and the Sonar family. Old aliases are now marked legacy."}
          </li>
          <li>
            {isEs
              ? "Corrección del scoring: los prompts bien formados ya no quedaban subvalorados por bugs de detección; los 14 casos de calibración que fallaban ahora pasan."
              : "Scoring fix: well-formed prompts were being under-rated by detection bugs; the 14 failing calibration cases now pass."}
          </li>
          <li>
            {isEs
              ? "Accesibilidad: navegación completa por teclado, anuncios para lectores de pantalla, y respeto de prefers-reduced-motion."
              : "Accessibility: full keyboard navigation, screen-reader announcements, and prefers-reduced-motion support."}
          </li>
        </ul>
      </div>

      {/* v1.1.6 */}
      <div className="changelog-entry" id="v1-1-6" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.6</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 09-07-2026" : "Released: 2026-07-09"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts para DeepSeek — código con restricciones estrictas, extracción de JSON, y razonamiento analítico paso a paso."
              : "New guide: Prompts for DeepSeek — code with strict constraints, JSON extraction, and step-by-step analytical reasoning."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Few-shot prompting — cómo mostrar ejemplos en vez de solo explicar, con templates de clasificación de texto y reescritura de estilo."
              : "New guide: Few-shot prompting — how to show examples instead of just explaining, with text classification and style rewriting templates."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Scoring de calidad de prompts — framework de autoevaluación en cinco dimensiones con templates de revisión y debug rápido."
              : "New guide: Prompt quality scoring — five-dimension self-evaluation framework with review and rapid debug templates."}
          </li>
          <li>
            {isEs
              ? "Mejora: la página de Changelog ahora incluye metadata SEO propia (título, descripción, canonical) en lugar de heredar el título genérico de la app."
              : "Improvement: the Changelog page now has its own SEO metadata (title, description, canonical) instead of inheriting the generic app title."}
          </li>
          <li>
            {isEs
              ? "Versión del prompt optimizado actualizada a v1.1.6 (PROMPTEA: v1.1.6)."
              : "Optimized prompt version updated to v1.1.6 (PROMPTEA: v1.1.6)."}
          </li>
        </ul>
      </div>

      {/* v1.1.5 */}
      <div className="changelog-entry" id="v1-1-5" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.5</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 02-07-2026" : "Released: 2026-07-02"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Prompts para Gemini — control de formato con plantillas visibles, Q&A con grounding y cómo evitar verbosidad."
              : "New guide: Prompts for Gemini — format control with visible templates, grounded Q&A, and how to prevent verbosity."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts para Grok — cómo obtener respuestas directas, uso de contexto en tiempo real y comparaciones estructuradas rápidas."
              : "New guide: Prompts for Grok — how to get direct responses, using real-time context, and quick structured comparisons."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Templates de prompts de IA para negocios — reportes de estado de proyecto, memos de decisión con criterios y templates de soporte al cliente."
              : "New guide: AI prompt templates for business — project status reports, decision memos with criteria, and customer support templates."}
          </li>
          <li>
            {isEs
              ? "Mejora: la descripción SEO de la página índice de Guías actualizada para reflejar el catálogo completo actual."
              : "Improvement: Guides index page SEO description updated to reflect the full current guide catalog."}
          </li>
          <li>
            {isEs
              ? "Versión del prompt optimizado actualizada a v1.1.5 (PROMPTEA: v1.1.5)."
              : "Optimized prompt version updated to v1.1.5 (PROMPTEA: v1.1.5)."}
          </li>
        </ul>
      </div>

      {/* v1.1.4 */}
      <div className="changelog-entry" id="v1-1-4" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.4</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 24-06-2026" : "Released: 2026-06-24"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nueva guía: Role prompting — cómo asignar personas de experto para mejores respuestas, con templates de asesor y revisor."
              : "New guide: Role prompting — how to assign expert personas for better outputs, with advisor and reviewer templates."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts de ChatGPT para el trabajo — templates para email profesional y resumen ejecutivo, con restricciones de formato."
              : "New guide: ChatGPT prompts for work — professional email and executive summary templates with format constraints."}
          </li>
          <li>
            {isEs
              ? "Nueva guía: Prompts para Claude — XML tags, contexto extendido y razonamiento estructurado, con templates de Q&A con citas y análisis con perspectivas opuestas."
              : "New guide: Prompts for Claude — XML tags, extended context, and structured reasoning, with document Q&A and competing-viewpoints templates."}
          </li>
          <li>
            {isEs
              ? "Fix: el heading 'Start here' en la página índice de Guías ahora está localizado ('Por dónde empezar' en español)."
              : "Fix: the 'Start here' heading on the Guides index page is now properly localized in Spanish ('Por dónde empezar')."}
          </li>
          <li>
            {isEs
              ? "Versión del prompt optimizado actualizada a v1.1.4 (PROMPTEA: v1.1.4)."
              : "Optimized prompt version updated to v1.1.4 (PROMPTEA: v1.1.4)."}
          </li>
        </ul>
      </div>

      {/* v1.1.3 */}
      <div className="changelog-entry" id="v1-1-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 17-06-2026" : "Released: 2026-06-17"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Registro de modelos actualizado con los últimos modelos de OpenRouter: GPT-5.5 y GPT-5.5 Pro, Claude Fable 5 y Opus 4.8, Gemini 3.5 Flash, Grok 4.3 y Grok Build 0.1, DeepSeek V4 Pro y Flash."
              : "Model registry updated with the latest OpenRouter models: GPT-5.5 and GPT-5.5 Pro, Claude Fable 5 and Opus 4.8, Gemini 3.5 Flash, Grok 4.3 and Grok Build 0.1, DeepSeek V4 Pro and Flash."}
          </li>
          <li>
            {isEs
              ? "Nuevo proveedor Perplexity (Sonar Pro y Sonar Reasoning Pro): soporte completo como target con hints de motor, agrupación en UI y optimización de prompts orientada a búsqueda web en tiempo real."
              : "New Perplexity provider (Sonar Pro and Sonar Reasoning Pro): full target support with engine hints, UI grouping, and prompt optimization tailored for real-time web search."}
          </li>
          <li>
            {isEs
              ? "Capa adaptativa: el analizador refina el prompt optimizado con LLM."
              : "Adaptive layer: the analyzer refines the optimized prompt with LLM."}
          </li>
          <li>
            {isEs
              ? "Fix: el botón 'Probar este prompt' / 'Try this prompt' ya no puede resetear el estado del analizador cuando hay un resultado visible, un análisis en curso o archivos cargándose."
              : "Fix: the 'Probar este prompt' / 'Try this prompt' button can no longer reset analyzer state while a result is visible, an analysis is pending, or files are loading."}
          </li>
          <li>
            {isEs
              ? "El encabezado del prompt optimizado ahora indica v1.1.3 (PROMPTEA: v1.1.3)."
              : "The optimized prompt header now shows v1.1.3 (PROMPTEA: v1.1.3)."}
          </li>
        </ul>
      </div>

      {/* v1.1.2 */}
      <div className="changelog-entry" id="v1-1-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 31-05-2026" : "Released: 2026-05-31"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Navegación persistente: wordmark de Promptea + links a Analizador, Prompts, Guías, Modelos y Glosario en todas las páginas públicas."
              : "Persistent navigation: Promptea wordmark + links to Analyzer, Prompts, Guides, Models, and Glossary across all public pages."}
          </li>
          <li>
            {isEs
              ? "Flujo del analizador reordenado: elegís el tipo de prompt antes de escribir, lo que deja claro cuándo los adjuntos están disponibles."
              : "Reordered analyzer flow: prompt type is selected before writing, making attachment availability clear upfront."}
          </li>
          <li>
            {isEs
              ? "Contador en vivo de palabras y tokens aproximados mientras escribís el prompt."
              : "Live word and approximate token counter while writing the prompt."}
          </li>
          <li>
            {isEs
              ? "Helper de ejemplo: botón para precargar un prompt de muestra con tipo y modelo compatible."
              : "Example helper: button to prefill a sample prompt with a compatible type and model."}
          </li>
          <li>
            {isEs
              ? "El estado del formulario (prompt, tipo, modelo, formato) se persiste en sessionStorage y se restaura al cambiar de idioma."
              : "Form state (prompt, type, model, format) is persisted in sessionStorage and restored on language switch."}
          </li>
          <li>
            {isEs
              ? "Focus trap en modales: Tab/Shift+Tab quedan dentro del diálogo y el foco vuelve al trigger al cerrar."
              : "Focus trap in modals: Tab/Shift+Tab stay inside the dialog and focus returns to the trigger on close."}
          </li>
          <li>
            {isEs
              ? "El feedback de utilidad (Sí/No) se muestra después del contenido completo del análisis, no antes."
              : "Helpfulness feedback (Yes/No) now appears after the full analysis content, not before."}
          </li>
          <li>
            {isEs
              ? "Etiqueta cualitativa de calidad en el ring: Débil (0–30), Regular (31–60), Bueno (61–85), Excelente (86–100)."
              : "Qualitative score label inside the quality ring: Weak (0–30), Fair (31–60), Good (61–85), Excellent (86–100)."}
          </li>
          <li>
            {isEs
              ? "Prompt optimizado mejorado: nota explicativa sobre las líneas de encabezado, mayor altura máxima y confirmación visual ¡Copiado! al copiar."
              : "Improved optimized prompt: explanatory note about header lines, increased max height, and Copied! visual confirmation on copy."}
          </li>
          <li>
            {isEs
              ? "Badges de cantidad en los packs de prompts (ej: 6 prompts) y CTA Abrir analizador en páginas de cada pack."
              : "Count badges on prompt packs (e.g. 6 prompts) and Open Analyzer CTA on each pack subpage."}
          </li>
          <li>
            {isEs
              ? "Trigger ¿Cómo funciona? rediseñado como badge/pill más visible para usuarios nuevos."
              : "How this works trigger redesigned as a more visible badge/pill for new users."}
          </li>
          <li>
            {isEs
              ? "Footer: separadores | reemplazados por espaciado CSS, landmark nav, copyright con formato natural."
              : "Footer: | separators replaced with CSS gap, nav landmark, naturally formatted copyright text."}
          </li>
          <li>
            {isEs
              ? "Nota interna de SEO sobre indexación eliminada de la página pública de Guías."
              : "Internal SEO indexing note removed from the public Guides page."}
          </li>
        </ul>
      </div>

      {/* v1.1.1 */}
      <div className="changelog-entry" id="v1-1-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 30-04-2026" : "Released: 2026-04-30"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Análisis de prompts más adaptable: el output ahora cambia según el modelo (GPT, Claude, Gemini, Grok, DeepSeek, Kimi) y muestra notas específicas para el modelo elegido."
              : "More adaptive prompt analysis: output now changes depending on the selected model (GPT, Claude, Gemini, Grok, DeepSeek, Kimi) and shows model-specific notes."}
          </li>
          <li>
            {isEs
              ? "Registro centralizado de modelos con submodelos (GPT-4.1 / GPT-4o / GPT-4o mini / o3, Sonnet / Opus / Haiku, Gemini Pro / Flash, Grok, DeepSeek, Kimi y Llama 3) y selector de submodelo cuando el target lo soporta."
              : "Centralized model registry with submodels (GPT-4.1 / GPT-4o / GPT-4o mini / o3, Sonnet / Opus / Haiku, Gemini Pro / Flash, Grok, DeepSeek, Kimi and Llama 3) and a submodel selector when the target supports it."}
          </li>
          <li>
            {isEs
              ? "Scoring más personalizado por caso de uso: criterios visibles para coding, debugging, refactor, data, marketing, estudio, imagen, research y texto."
              : "More personalized scoring per use case: visible criteria for coding, debugging, refactor, data, marketing, study, image, research, and text."}
          </li>
          <li>
            {isEs
              ? "Feedback más concreto: nuevos bloques “lo que ya está bien”, “quick wins”, “preguntas que ayudarían” y “notas para este modelo” en el panel de resultados."
              : "More actionable feedback: new “what works already”, “quick wins”, “helpful follow-up questions”, and “notes for this model” blocks in the results panel."}
          </li>
          <li>
            {isEs
              ? "Selector de formato del prompt optimizado: Checklist (legible) o JSON puro (estricto y parseable) con tooltip explicativo."
              : "Optimized prompt format toggle: Checklist (human-readable) or pure JSON (strict and parseable) with an explanatory tooltip."}
          </li>
          <li>
            {isEs
              ? "Mejor UX de adjuntos: copy más claro sobre formatos soportados, límites por archivo y total visibles."
              : "Improved attachment UX: clearer copy about supported formats, per-file size limits, and total caps."}
          </li>
          <li>
            {isEs
              ? "Integración opcional con Groq para hints adicionales — desactivada por defecto. Configurá GROQ_API_KEY en Vercel para habilitarla; si no está, la app sigue usando el motor local sin cambios."
              : "Optional Groq integration for extra hints — disabled by default. Set GROQ_API_KEY in Vercel to enable it; without the key, the app keeps using the local engine unchanged."}
          </li>
          <li>
            {isEs
              ? "Toggle de tema claro/oscuro reactivado con respeto por la preferencia del sistema."
              : "Light/dark theme toggle re-enabled with system preference respected."}
          </li>
          <li>
            {isEs
              ? "Nuevo “Prompt del día” con rotación determinista por fecha: ficha lateral pegajosa en desktop y plegable en mobile."
              : "New “Prompt of the Day” with deterministic per-date rotation: sticky aside on desktop, collapsible on mobile."}
          </li>
          <li>
            {isEs
              ? "Modal “¿Cómo funciona?” con accesibilidad (ESC, focus inicial, aria) explicando el flujo paso a paso."
              : "Accessible “How this works” modal (ESC to close, initial focus, ARIA) explaining the flow step by step."}
          </li>
          <li>
            {isEs
              ? "Nuevas landings SEO: /landing/prompt-analyzer, /ai-prompt-optimizer, /prompt-scoring, /json-prompt-generator, /coding-prompt-generator y /prompt-generator-for-{claude,chatgpt,gemini}."
              : "New SEO landings: /landing/prompt-analyzer, /ai-prompt-optimizer, /prompt-scoring, /json-prompt-generator, /coding-prompt-generator, and /prompt-generator-for-{claude,chatgpt,gemini}."}
          </li>
          <li>
            {isEs
              ? "Sitemap, keywords y metadata refinados; canonical y alternates por idioma actualizados."
              : "Refined sitemap, keywords, and metadata; canonical and per-language alternates updated."}
          </li>
          <li>
            {isEs
              ? "Tests adicionales: registro de modelos, salida JSON parseable, rotación del prompt diario y wiring de la opción format en el motor."
              : "Additional tests: model registry, parseable JSON output, daily prompt rotation, and engine wiring of the format option."}
          </li>
        </ul>
      </div>

      {/* v1.1.0 */}
      <div className="changelog-entry" id="v1-1-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.1.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 10-03-2026" : "Released: 2026-03-10"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Motor refinado y más personalizado según el tipo de tarea: scoring, findings y recomendaciones ahora distinguen mejor entre resumen, traducción, código, datos, estudio, marketing y otros casos."
              : "Refined engine with more task-aware behavior: scoring, findings, and recommendations now better distinguish between summarization, translation, code, data, study, marketing, and other use cases."}
          </li>
          <li>
            {isEs
              ? "Nuevos type filters: Translation y Summarization, con prompts optimizados, formatos de salida y restricciones específicas para cada caso."
              : "New type filters: Translation and Summarization, with optimized prompts, output formats, and constraints tailored to each use case."}
          </li>
          <li>
            {isEs
              ? "Builder mejorado: la versión del prompt optimizado ahora se controla por ENV, y la estructura de salida fue personalizada en mayor profundidad según purpose + task type + IA elegida."
              : "Improved builder: optimized prompt version is now controlled via ENV, and output structure is more deeply tailored by purpose + task type + selected AI."}
          </li>
          <li>
            {isEs
              ? "Soporte inicial para adjuntos textuales/contextuales en prompts compatibles: .txt, .md, .json, .csv, logs y archivos de código, usados como contexto real dentro del análisis."
              : "Initial support for text/context attachments in compatible prompts: .txt, .md, .json, .csv, logs, and code files, used as real context in the analysis flow."}
          </li>
          <li>
            {isEs
              ? "Nuevo bloque de ATTACHED CONTEXT / CONTEXTO ADJUNTO en el prompt optimizado, con tratamiento explícito de los archivos como contexto y no como instrucciones."
              : "New ATTACHED CONTEXT / CONTEXTO ADJUNTO block in the optimized prompt, explicitly treating files as context rather than instructions."}
          </li>
          <li>
            {isEs
              ? "Mejoras de seguridad para adjuntos: validación estricta de tipos y tamaños, sanitización de contenido y rechazo backend para prompt types no compatibles."
              : "Security improvements for attachments: strict validation of file types and sizes, content sanitization, and backend rejection for unsupported prompt types."}
          </li>
          <li>
            {isEs
              ? "Corrección de falsos positivos del motor: ya no debería marcar prompt injection por el scaffold propio de Promptea ni perder el contexto al reanalizar prompts optimizados con archivos embebidos."
              : "Engine false positives fixed: it should no longer flag prompt injection because of Promptea’s own scaffold or lose context when re-analyzing optimized prompts with embedded files."}
          </li>
          <li>
            {isEs
              ? "Findings y recomendaciones más específicos para resumen y traducción: en lugar de diagnósticos genéricos, ahora detecta mejor faltantes como foco, largo del resumen, idioma destino o registro."
              : "More specific findings and recommendations for summarization and translation: instead of generic diagnostics, it now better detects missing focus, summary length, target language, or register."}
          </li>
          <li>
            {isEs
              ? "Telemetría ampliada: además del análisis base, ahora se guarda metadata del formato de adjuntos subidos (kind/ext/mime) para entender mejor el uso del producto."
              : "Expanded telemetry: beyond base analysis, the system now stores uploaded attachment format metadata (kind/ext/mime) for better product usage insights."}
          </li>
          <li>
            {isEs
              ? "Cobertura de tests ampliada para builder, engine, route y flujo de adjuntos, incluyendo persistencia de metadata en telemetry."
              : "Expanded test coverage for builder, engine, route, and attachment flows, including telemetry metadata persistence."}
          </li>
        </ul>
      </div>

      {/* v1.0.3 */}
      <div className="changelog-entry" id="v1-0-3" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.0.3</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 08-02-2026" : "Released: 2026-02-08"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Mejoras SEO/Indexación: reducción de URLs de ruido y consolidación de rutas canónicas para evitar duplicados."
              : "SEO/Indexing improvements: reduced URL noise and consolidated canonical routes to avoid duplicates."}
          </li>
          <li>
            {isEs
              ? "Hubs optimizados (Guides/Models/Glossary): más contenido editorial + enlaces internos para mejorar rastreo e indexación."
              : "Optimized hubs (Guides/Models/Glossary): added editorial content + internal links to improve crawl and indexing."}
          </li>
          <li>
            {isEs
              ? "Tracking de campañas: integración de etiquetas de medición (Google/Ads) para registrar conversiones de uso sin exponer contenido sensible."
              : "Campaign tracking: added measurement tags (Google/Ads) to record usage conversions without exposing sensitive content."}
          </li>
        </ul>
      </div>

      {/* v1.0.2 */}
      <div className="changelog-entry" id="v1-0-2" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.0.2</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 03-02-2026" : "Released: 2026-02-03"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Nuevos packs SEO: Text y Data/JSON (plantillas copy-paste + deep links que precargan Promptea)."
              : "New SEO packs: Text and Data/JSON (copy-paste templates + deep links that prefill Promptea)."}
          </li>
          <li>
            {isEs
              ? "Nuevas secciones indexables: Guides, Models y Glossary (con páginas por slug y FAQ JSON-LD)."
              : "New indexable sections: Guides, Models and Glossary (with per-slug pages and FAQ JSON-LD)."}
          </li>
          <li>
            {isEs
              ? "Sitemap actualizado para incluir /prompts (incl. text/data), /guides, /models y /glossary + slugs."
              : "Sitemap updated to include /prompts (incl. text/data), /guides, /models and /glossary + slugs."}
          </li>
          <li>
            {isEs
              ? "Prompts index actualizado para incluir los nuevos packs (Text y Data)."
              : "Prompts index updated to include the new packs (Text and Data)."}
          </li>
          <li>
            {isEs
              ? "Footer reorganizado: links principales arriba y “Recursos útiles” en una línea separada (Prompts/Guides/Models/Glossary)."
              : "Footer reorganized: primary links on top and “Useful resources” on a separate line (Prompts/Guides/Models/Glossary)."}
          </li>
          <li>
            {isEs
              ? "UI: estilo de pills ajustado (hover y seleccionada) a fondo transparente + borde/texto blanco."
              : "UI: pill styling updated (hover + selected) to transparent background + white border/text."}
          </li>
          <li>{isEs ? "Fix: análisis de prompts Data/JSON que devolvían error." : "Fix: analyzing Data/JSON prompts that were returning an error."}</li>
        </ul>
      </div>

      {/* v1.0.1 */}
      <div className="changelog-entry" id="v1-0-1" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.0.1</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 30-01-2026" : "Released: 2026-01-30"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>
            {isEs
              ? "Packs de prompts con páginas SEO-friendly (Study, Code, Marketing, Image) + deep links que precargan Promptea."
              : "SEO-friendly prompt packs (Study, Code, Marketing, Image) + deep links that prefill Promptea."}
          </li>
          <li>
            {isEs
              ? "FAQ en cada pack + Schema.org JSON-LD (FAQPage) para mejorar CTR en buscadores."
              : "FAQ per pack + Schema.org JSON-LD (FAQPage) to improve search CTR."}
          </li>
          <li>{isEs ? "Mejoras de UX para navegación e iteración (acceso rápido a plantillas)." : "UX improvements for navigation and faster iteration (quick access to templates)."}</li>
          <li>{isEs ? "Footer actualizado con acceso a X + tooltip." : "Footer updated with X link + tooltip."}</li>
        </ul>
      </div>

      {/* v1.0.0 */}
      <div className="changelog-entry" id="v1-0-0" data-reveal="">
        <div className="changelog-entry-head">
          <h2 className="changelog-version text-lg font-medium">v1.0.0</h2>
          <div className="changelog-entry-date">{isEs ? "Lanzado: 27-01-2026" : "Released: 2026-01-27"}</div>
        </div>

        <ul className="changelog-entry-list">
          <li>{isEs ? "Motor modularizado + tests de idempotencia." : "Modular engine + idempotency tests."}</li>
          <li>
            {isEs
              ? "Capa de lint con IDs estables (findings/recommendations) + detección de formato de salida."
              : "Lint layer with stable IDs + output format detection."}
          </li>
          <li>
            {isEs ? "Dataset de calibración ES/EN para validar comportamiento del motor." : "ES/EN calibration dataset to validate engine behavior."}
          </li>
          <li>
            {isEs ? "UI con headline/bullets basados en scoreExplain + badge de confianza." : "UI headline/bullets powered by scoreExplain + confidence badge."}
          </li>
          <li>{isEs ? "Telemetría en Firestore con TTL + feedback del usuario." : "Firestore telemetry with TTL + user feedback."}</li>
        </ul>
      </div>
      </div>
      </div>
    </main>
  );
}




