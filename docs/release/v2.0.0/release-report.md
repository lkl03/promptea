# Promptea v2.0.0: reporte de la versión

Fecha: 2026-12-03. Rama `claude/promptea-home-dots-redesign-ae672f`, sobre la 1.9.3 (`e32da98`), un solo PR. Nada está mergeado ni desplegado.

Lo pidió el dueño después de la 1.9.3: Promptea ya no es solo «analizar un prompt», y el sitio tiene que mostrarlo. La versión pasa a 2.0.0 porque cambian a la vez la portada, la navegación, el tema y el Flujo.

## 0. En una línea

La portada es el logo con una burbuja por función, la barra se reduce a cuatro entradas, hay un solo tema («Pure Glass», gris oscuro con vidrio y movimiento), el logo es nuevo, todas las secciones se adaptaron y el Flujo pasa a la v2: validaciones por rama, edición, regenerar o dividir un paso, ejemplos y exportación a Claude Code, Codex y Orca.

## 1. Alcance

### Diseño
- **Un solo tema, Pure Glass** (`pureglass`): escala de grises (base `#0e0e10`, no negro), vidrio translúcido y acento casi blanco. Se fuerza con `forcedTheme` de next-themes y se escribe en el servidor en `<html class="pureglass" data-theme="pureglass">`. Cualquier valor guardado se migra a `pureglass` antes del primer pintado.
- **Aqua, Metro y Glass se retiran, no se borran:** su CSS pasó tal cual a `app/styles/legacy/` (se sigue importando, pero nunca coincide), `lib/themes.ts` los registra como `RETIRED_THEMES`, y `ThemeToggle.tsx`, `GlassEnhancer.tsx` y `AnimatedBackground.tsx` quedan en el repo sin referencias.
- **Capa de movimiento** (`components/motion/`), toda apagada con `prefers-reduced-motion`:
  - un fondo animado de baja resolución (`Backdrop`);
  - burbujas en un canvas que esquivan el texto y las tarjetas (`Bubbles`);
  - cursor propio solo con puntero fino (`Cursor`); en los campos de texto queda el nativo;
  - scroll suave con Lenis (`SmoothScroll`), con `data-lenis-prevent` en los scrolls internos;
  - apariciones al hacer scroll con un solo atributo, `data-reveal`, que maneja GSAP ScrollTrigger. El contenido se ve sin JavaScript: el estado oculto existe solo bajo `html.motion-ok`;
  - hover magnético en los botones principales y en las burbujas de la portada.
- **Logo nuevo** (`components/brand/`): el nombre en minúscula y más fino (Space Grotesk 400 desde la segunda pasada, sección 10; dibujado como glifos SVG con `scripts/brand/build-wordmark-glyphs.mjs`) y una mascota SVG animada, el único color de la marca. Sus animaciones en reposo corren solo en el logo de la portada y por unos pocos ciclos; los logos de la barra y del pie tienen la entrada, el salto al pasar el mouse y el saludo. `BrandMascotHop.tsx` se borró.
- **Todas las secciones adaptadas:** Analizador, Elegir IA, Flujo, Agent-Ready, IA al Día, Benchmarks, Modelos, Prompts, Guías, Glosario, Biblioteca, Cómo funciona, Acerca de, Metodología, Historial de versiones y Compartir. Los títulos de las herramientas comparten `.page-title` y el selector de modo usa etiquetas cortas en el teléfono.

### Portada y navegación
- **La portada es el hub:** el logo es el único `<h1>`, y de él salen líneas que se dibujan hacia una burbuja por función. El Analizador es la principal; Recursos es un botón que abre Prompts, Guías, Modelos, Glosario y Biblioteca. Todas son enlaces reales en el HTML del servidor.
- **Debajo del hub:** la barra de prompt (la entrada rápida al Analizador, con `toolname="analyze_prompt"` y WebMCP), la tira de noticias y el newsletter.
- **Salen de la portada:** las últimas notas, el adelanto de Benchmarks, el bloque de Agent-Ready y el feed de X. Los componentes quedan.
- **Tarjetas de cada burbuja:** aparecen con hover o foco, se pueden recorrer con el mouse y se cierran con Escape. Las animaciones del hub se pausan cuando sale de pantalla. En el teléfono las burbujas cuelgan de una línea vertical.
- **Barra:** una píldora de vidrio flotante con Herramientas ▾ · IA al Día · Benchmarks · Recursos ▾, el selector de idioma y un menú para el teléfono que se cierra cuando el foco sale de él. Son botones de despliegue, no menús ARIA, y sus enlaces están en el HTML del servidor. No hay selector de tema.
- **Pie:** el mapa completo del sitio, con un botón para volver arriba.

### Flujo v2
- **Validaciones:** cada paso que cierra una rama lleva una validación (de 2 a 4 criterios y un prompt de revisión) pegada a su tarjeta; no es un paso más.
- **Edición:** reordenar dentro de una fila en el árbol y una lista de edición que solo ofrece posiciones válidas; agregar, quitar y editar pasos, hasta 8.
- **Regenerar o dividir un paso** (`POST /api/flow/step`): tiene su propio cupo, `flow_step`, de 30 por visitante por día (`AI_FLOW_STEP_USER_DAILY_LIMIT`).
- **6 ejemplos armados** (`/flow?example=<id>`): `prompt-chaining`, `code-feature`, `research-decision`, `sales-proposal`, `data-analysis` y `blog-post`. Se enlazan desde las guías que les corresponden y no usan IA ni cupo.
- **Biblioteca:** un flujo se guarda solo con un clic explícito, en la pestaña Flujos nueva.
- **Exportación:** Markdown (un .md o el portapapeles), Claude Code, Codex y Orca (experimental), como .zip o como «copiar prompt de instalación». Promptea escribe los prompts y los archivos; no corre ningún agente.
- **Telemetría nueva:** `Flow Exported`, `Flow Edited`, `Flow Saved` y `Flow Example Opened`.

### Contenido, SEO y GEO
- **Cómo funciona** se reescribió con una parte por función. Las preguntas frecuentes se actualizaron («¿Promptea es gratis?» lista los cuatro usos de IA y qué pasa en cada límite) y hay un enlace a la metodología.
- **Una sola lista de funciones**, `lib/functions.ts`, alimenta el hub, la barra, el pie, Cómo funciona, Acerca de, `llms.txt` / `llms-full.txt` y el `featureList` del JSON-LD. Flujo y Agent-Ready ya no faltan en ninguno.
- **Metodología:** una sección nueva, «Cómo se calcula el puntaje de Agent-Ready» (`#agent-ready`). Los chequeos, las categorías, los puntos básicos y nuevos y la sesión de 14 días se leen del código. El resumen del informe de Agent-Ready se suma a los usos de un LLM.
- **Fechas de contenido** actualizadas en `lib/seo/dates.ts` para la portada, Cómo funciona, Acerca de, Metodología y Flujo.

## 2. Decisiones

- **Rutas, no subdominios.** Cada función sigue en `https://www.promptea.me/{lang}/{función}`. Pasar a `analyzer.promptea.me` y similares costaría mucho y no daría nada en SEO:
  - **Un solo origen:** `getSiteUrl()`, `absUrl()`, `metadataBase`, los `@id` del JSON-LD, el sitemap y `seo-check` (que exige «todas las URL comparten un origen») dan por hecho un origen. Con subdominios habría que reescribir canónicas y hreflang entre hosts (4 idiomas × 7 hosts).
  - **Descubrimiento de agentes:** `robots.txt`, `llms.txt`, `.well-known/*` (catálogo de API, ARD, server card del MCP, Agent Skills) y la clave de IndexNow son por host. Habría que replicarlos en cada subdominio o los subdominios sacarían peor puntaje en lo que mide el propio Agent-Ready de Promptea.
  - **Estado del cliente:** la Biblioteca, el traspaso de la portada al Analizador, el estado del newsletter, el tema y el id de sesión de la telemetría viven en Web Storage, que es por origen. Se perderían o se duplicarían en cada salto entre subdominios.
  - **Autoridad del dominio:** Google trata los subdominios casi como sitios aparte. Un dominio joven repartiría sus señales y el Analizador perdería los enlaces internos de IA al Día y de las guías.
  - Si marketing quiere una URL corta, `promptea.me/analyzer` ya redirige a `/{idioma}/analyzer`. Un subdominio podría ser solo una redirección 301, sin contenido.
- **Un solo tema, sin borrar los viejos.** El dueño pidió que Aqua, Metro y Glass queden en el código pero sin forma de llegar a ellos. Por eso los tests de contraste y de temas siguen leyendo sus bloques, y volver a uno es un cambio de `ACTIVE_THEME` y de `Providers.tsx`.
- **Glisse no se carga.** Estaba previsto para la barra, los menús y el hub, pero ningún componente de Glisse llegó a la versión: el vidrio es la receta en CSS de los primitivos. Su hoja de estilos (112 KB, 916 selectores `.lg-*`) bloqueaba el render en todas las páginas sin usarse, así que se sacó del layout. Quedan la dependencia y el bloque de tokens `--lg-*`, que fija `themes.test.ts`.
- **Las funciones viven en TypeScript, no en los diccionarios** (`lib/functions.ts`, los cuatro idiomas juntos): el orden, los nombres y la línea de cada función se cambian en un solo lugar. Un test exige que el nombre sea igual a `dict.nav[navKey]`.
- **El cupo de regenerar o dividir es aparte** (`flow_step`, 30 por día), para que editar un flujo no gaste los 12 flujos diarios.
- **Orca va como experimental:** su CLI de orquestación es experimental y no importa archivos de tareas. La exportación es un brief para su agente coordinador más una especificación por tarea.
- **La exportación a Codex no pisa el AGENTS.md del repo:** la sección va en `.promptea/flows/<slug>/AGENTS.section.md` y el prompt de instalación la agrega al final del AGENTS.md existente. Ningún formato escribe un `AGENTS.md` ni un `CLAUDE.md` en la raíz.
- **El video del recorrido se oculta** (`SHOWCASE.available = false` en `lib/showcase.ts`) hasta grabarlo de nuevo: mostraba la interfaz vieja, clara y aqua. `encode.mjs` lo vuelve a activar al codificar una grabación nueva.

## 3. Mapa de archivos

Entran 167 archivos modificados y 56 entradas nuevas (archivos o carpetas). Los grupos:

| Área | Archivos |
| --- | --- |
| Tema y estilos | `app/globals.css` (ahora solo importa), `app/styles/{tokens,base,primitives,chrome,brand,motion,i18n-zh}.css`, `app/styles/sections/*.css` (una por sección), `app/styles/legacy/{aqua,metro,glass}.css`, `lib/themes.ts`, `components/Providers.tsx`, `app/[lang]/layout.tsx`, `app/manifest.ts` |
| Movimiento | `components/motion/{Backdrop,Bubbles,Cursor,Magnetic,MagneticField,Reveal,SmoothScroll}.tsx`, `components/motion/motion.ts` |
| Marca | `components/brand/{LogoMotion,Mascot,Wordmark}.tsx`, `components/brand/wordmarkGlyphs.ts`, `components/BrandLogo.tsx`, `app/fonts/space-grotesk-latin-{300,400}-normal.woff2`, `scripts/brand/build-wordmark-glyphs.mjs` |
| Funciones | `lib/functions.ts` (nuevo); lo leen `components/TopBar.tsx`, `components/Footer.tsx`, el hub, `lib/seo/llms.ts`, `lib/seo/jsonld.ts`, `lib/seo/pageGraphs.ts` y `lib/seo/content/*` |
| Portada | `app/[lang]/page.tsx`, `components/home/hub/{Hub,HubGroup,HubIcon,HubMotion}.tsx`, `components/home/hub/geometry.ts`, `components/newsletter/NewsletterJoin.tsx`, `lib/seo/content/homePage.ts` |
| Barra y pie | `components/TopBar.tsx`, `components/LanguageSwitcher.tsx`, `components/Footer.tsx`, `components/footer/BackToTop.tsx` (`FooterWordmark.tsx` se borró en la segunda pasada) |
| Flujo v2 | `lib/flow/{brief,checks,copy,edit,examples,placeholder,stepPlan,stepPrompt}.ts`, `lib/flow/export/{index,claudeCode,codex,orca,refs,slug,zip}.ts`, `lib/flow/{types,layout,plan,prompt,markdown}.ts`, `components/flow/{FlowBox,FlowTree,FlowEditor,FlowEdges,FlowExport,FlowStaticTree,StepMenu}.tsx`, `components/flow/hooks.ts`, `app/api/flow/step/route.ts`, `app/api/flow/example/route.ts`, `lib/ai/budget.ts`, `lib/analytics/productEvents.ts` |
| Biblioteca | `lib/library/{flows,flowsClientStore}.ts`, `components/library/{FlowsPanel,FlowEntryCard,LibraryView}.tsx` |
| Secciones | las páginas de `app/[lang]/*`, `components/analyzer/*`, `components/matcher/*`, `components/agentReady/*`, `components/benchmarks/*` (más `BenchSubnav`, `ProviderMark`, `SectionHead`), `components/blog/*`, `components/prompts/*` (`PromptPackView`, `ResourceHero`), `components/results/*`, `components/newsletter/*` |
| Contenido y SEO | `lib/seo/content/{howItWorksPage,docShared}.ts` (nuevos), `lib/seo/content/{sitePages,flowContent,toolPages,guides,models}.ts`, `lib/seo/{registry,dates,llms,jsonld,pageGraphs}.ts`, `app/[lang]/how-it-works/{page,HowItWorksIndex}.tsx`, `lib/showcase.ts` |
| Textos | `app/[lang]/dictionaries/{es,en,pt,zh}.json` (`nav`, `hub`, `flow`, `changelog.v200`; se quitó `howItWorksPage`, que ya no se leía) |
| Versión | `package.json`, `package-lock.json` (con `gsap`, `lenis` y `glisse`), `lib/version.ts`, `CHANGELOG.md`, `app/[lang]/changelog/page.tsx`, `README.md` |
| Scripts de QA | `scripts/release/{sweep,xfeed-check,ambient-check}.mjs` y otros, adaptados a la portada nueva y a un solo tema |

## 4. Tests que cambiaron a propósito

Base antes de empezar (1.9.3): 109 archivos y 2.289 tests. Ahora: 121 archivos y 2.510 tests, con los 8 del emulador omitidos como siempre.

| Test | Qué cambió y por qué |
| --- | --- |
| `themes.test.ts` | `pureglass` es el tema activo; Aqua, Metro y Glass siguen registrados como retirados; los oscuros son Metro y Pure Glass; el script de migración lleva todo a `pureglass`; `Providers.tsx` usa `forcedTheme`. Antes fijaba tres temas seleccionables y el modo del sistema. |
| `a11y.accentContrast.test.ts` | Suma el contraste AA de Pure Glass: cada tinta, el acento y los colores de estado sobre el fondo, el vidrio y los paneles casi opacos, más las insignias y la píldora principal. Lee el CSS dividido. |
| `home.v181.test.ts` | Orden nuevo de la portada (hub con el `<h1>`, barra de prompt, enlace a Cómo funciona, tira de noticias, newsletter); los bloques de la 1.x salen de la portada pero sus archivos quedan; el hub lista todas las funciones como enlaces; la tira de noticias va debajo del logo. |
| `xfeed.test.ts` | El feed de X ya no está en la portada (no hay columna lateral); el newsletter sigue, debajo de la tira. |
| `ai.budget.test.ts` | Los cupos por visitante suman `flow_step: 30`. |
| `flow.plan.test.ts` | El plan tiene 4.000 tokens de salida (eran 3.500) para los criterios de cada paso; el Markdown lista los criterios de los pasos validados y termina con el brief; un plan con IA es v2. |
| `api-flow-route.spec.ts` | La respuesta es un plan v2 con claves estables, validaciones y criterios. |
| `analytics.productEvents.spec.ts` | Los cuatro eventos nuevos del Flujo y sus valores cerrados. |
| `a11y.scrollableTemplates.test.ts` | Los seis packs de prompts renderizan `PromptPackView`, así que los cuadros con scroll se revisan ahí, una vez. |
| `i18n.locales.test.ts` | Revisa también los archivos nuevos sin seguimiento en git y saltea los borrados, para cubrir el código tal como está en disco. |
| `i18n.zh.test.ts`, `overlay.surfaces.test.ts`, `benchmarks.v181.test.ts` | Leen todas las hojas de estilo con `lib/__tests__/helpers/css.ts` en vez de solo `globals.css`. Las reglas que fijan no cambiaron. |

**Nuevos:** `functions.test.ts`, `motion.layer.test.ts`, `share.card.tones.test.ts`, `library.flows.test.ts`, `api-flow-step-route.spec.ts` y `flow.{brief,checks,copy,edit,examples,export,step}.test.ts`.

## 5. QA

### Chequeos

| Qué | Resultado |
| --- | --- |
| `vitest`, `tsc`, `eslint` | Verde después de la última ronda de arreglos y de nuevo con este reporte (sección 9) |
| `next build` | **No se corrió** en esta pasada. Lo corre el preview de Vercel del PR |

### Barridos en un navegador real (puppeteer contra el server de desarrollo con datos de prueba, `:3050`)

| Barrido | Resultado |
| --- | --- |
| Verificación de v2 (`shots/v2-verify`) | **64 rutas × 2 anchos (1440 y 390 px), 128 cargas**: todas 200, un solo `<h1>` por página, sin desborde horizontal, sin texto oculto, sin apariciones pendientes después del scroll y sin errores de consola |
| `seo:check --quick` | **751 de 751** (robots, sitemap, llms, gemelos markdown, agentes, páginas clave, entrada por idioma, vistas pt y zh). Se volvió a correr después de los arreglos, con el mismo resultado |
| `i18n-qa` | **200 cargas, 0 fallas.** 6 notas en `/zh/benchmarks`: los nombres de modelos de los datos de prueba («Demo Southgate 1…») no tienen chino, como es de esperar |
| Revisión de código, accesibilidad, i18n, SEO y diseño | **30 hallazgos confirmados, los 30 arreglados** (sección 6). Cada arreglo visual o de teclado se comprobó en el navegador |

La verificación de v2 y el `i18n-qa` se corrieron antes de la última ronda de arreglos. Esa ronda se verificó caso por caso (sección 6) y con la suite completa.

### Lo que se midió en los arreglos
- **Mascota en reposo** en `/es/glossary`, 3 s sin tocar nada: 12 layouts y 12 recálculos de estilo, 0,088 s de tareas. Antes eran unos 218 y 0,54 s.
- **Hub fuera de pantalla:** con la página al final, solo siguen corriendo `hub-live` y la tira de noticias.
- **Regenerar o dividir mientras se edita:** con el pedido demorado 4 s, los 16 ítems del menú, el botón de edición y las manijas de arrastre quedan deshabilitados, y se vuelven a habilitar al terminar.
- **Títulos de las herramientas:** las cuatro páginas miden 72 px / 300 a 1440 y 40 px / 300 a 390.
- **Menú del teléfono** a 390 px: después de 12 Tab el foco llega al enlace de modo y el menú está cerrado.

### No verificado
- `next build` y el tamaño final de los bundles.
- Un teléfono real y un lector de pantalla real (cursor, Lenis y el hub en táctil).
- Las exportaciones abiertas en Claude Code, Codex y Orca reales: se probaron los archivos y los prompts, no la ejecución.
- `POST /api/flow/step` contra la API de Anthropic y el Firestore de producción: se probó con fetch inyectado y cupo en memoria.
- Rendimiento del fondo y las burbujas en máquinas lentas: se respetan `prefers-reduced-motion` y la pausa con la pestaña oculta, pero no se midió en hardware viejo.

## 6. Hallazgos de la revisión (todos arreglados)

| Id | Gravedad | Hallazgo | Arreglo |
| --- | --- | --- | --- |
| code-1 | alta | Regenerar o dividir aplicaba la respuesta a un plan renumerado | Bloqueo en todo el plan mientras hay un pedido; la respuesta se aplica solo si la numeración es la misma (`sameNumbering`) |
| code-2 | media | La exportación a Codex pisaba el AGENTS.md del usuario | La sección va en `.promptea/flows/<slug>/AGENTS.section.md` y se agrega al final |
| code-3 | media | La mascota en reposo costaba unos 75 recálculos por segundo en cada página | Animaciones en reposo solo en la portada y por pocos ciclos |
| code-4 | media | `glisse/styles.css` (112 KB) bloqueaba el render sin usarse | Se sacó del layout |
| code-5 | baja | El hub animaba sin parar aun fuera de pantalla | `HubMotion` pausa todo con `data-offscreen`; el pulso es un anillo con transform y opacity |
| code-7 | baja | `Flow Edited` se deduplicaba entre flujos | Se limpia al mostrar un plan nuevo |
| code-8, seo-8, visual-13 | baja | La versión seguía en 1.9.3 | 2.0.0 en todos lados, entrada en el changelog |
| a11y-i18n-1 | alta | El menú del teléfono quedaba abierto y tapaba el siguiente foco | Se cierra cuando el foco sale |
| a11y-i18n-2 | alta | Escape en cualquier lado mandaba el foco a Recursos | Solo actúa con el foco dentro del grupo; salir del grupo lo cierra |
| a11y-i18n-3 | alta | «Editar pasos» desde el menú dejaba el foco en `<body>` | El título del editor toma el foco |
| a11y-i18n-4 | media | Mover o quitar un paso perdía el foco y no se anunciaba | El foco sigue al paso y el resultado se anuncia |
| a11y-i18n-5 | media | Las tarjetas del hub tapaban otras etiquetas y no se podían cerrar | La del Analizador abre a la izquierda; se pueden recorrer y cerrar con Escape |
| a11y-i18n-6 | media | Puntajes en celdas destacadas de la matriz con 4,29:1 | `text-ink-muted` |
| a11y-i18n-7 | baja | Botones con `aria-pressed` y etiqueta cambiante | Se quitó `aria-pressed` |
| seo-1 | media | «¿Promptea es gratis?» decía mal qué usa IA y qué pasa en el límite | Lista los cuatro usos y la alternativa de cada uno |
| seo-2 | media | La metodología no tenía Agent-Ready | Sección `#agent-ready` y el uso de LLM del informe |
| seo-3 | media | Acerca de describía la 1.9 | Se arma desde `lib/functions.ts` |
| seo-4 | baja | La Biblioteca se describía solo con análisis | Menciona los flujos |
| seo-5 | baja | En chino, Benchmarks «ordenaba por fuente y fecha» | Corregido |
| seo-6 | baja | Decía que toda exportación baja un .zip | Markdown es un .md o el portapapeles |
| visual-2 | alta | Cómo funciona mostraba el video de la interfaz vieja | Video oculto con un aviso compacto hasta regrabarlo |
| visual-3 | alta | Las burbujas se veían a través de las tarjetas | Más selectores en `KEEP_OUT_SELECTOR` |
| visual-5 | media | Seis tamaños de título entre páginas hermanas | `.page-title` compartido |
| visual-7 | media | El selector de modo se partía en dos líneas en el teléfono | Etiquetas cortas debajo de `sm` |
| visual-8 | media | En Benchmarks el «26» quedaba más alto en el teléfono | `justify-content: flex-end` |
| visual-9 | media | El abanico de Recursos se pegaba a Benchmarks | Radio y ángulos nuevos |

## 7. Problemas conocidos y pendientes

- **El video del recorrido** está oculto hasta regrabarlo en Pure Glass (`npm run showcase:record` y `showcase:encode`).
- **`glisse` sigue en `package.json`** y no se usa en runtime; el bloque `--lg-*` de `tokens.css` también queda (lo fija `themes.test.ts`). Se puede quitar cuando se decida que no se va a usar, o importar su CSS dentro del componente que lo use.
- **El meta y el subtítulo de la Biblioteca** (`dict.library`) no mencionan los flujos; el resto del texto sí.
- **Los componentes que salieron de la portada** (`LatestDaily`, `BenchmarksTeaser`, `AgentReadyFeature`) y los del sistema de temas viejo quedan en el repo sin usarse, a propósito.
- **El paquete npm de Agent-Ready** sigue pendiente; no es parte de esta versión.
- **Las 6 notas de i18n** en `/zh/benchmarks` vienen de los datos de prueba; en producción los nombres son los reales.
- **Quien había elegido Aqua, Metro o Glass** pasa a Pure Glass sin opción de volver. Es lo que se pidió.

## 8. Despliegue y vuelta atrás

### Despliegue
1. Revisar el PR y su preview de Vercel (el build corre ahí; instala `gsap`, `lenis` y `glisse`).
2. En el preview, mirar a mano: la portada en escritorio y en el teléfono, el menú del teléfono, un flujo con un paso regenerado y uno dividido, una exportación de cada tipo, la pestaña Flujos de la Biblioteca y una página con `prefers-reduced-motion` activado.
3. Mergear. No hay variables de entorno nuevas obligatorias; `AI_FLOW_STEP_USER_DAILY_LIMIT` es opcional (30 por defecto). Los cupos de `flow_step` van a `ai_quota` como los demás, con su `expiresAt`.
4. Después del deploy:
   - `BASE_URL=https://www.promptea.me npm run seo:check`;
   - escanear promptea.me en `/es/agent-ready` y confirmar que sigue en 100;
   - mirar en Vercel Analytics que lleguen los cuatro eventos nuevos del Flujo;
   - grabar de nuevo el video del recorrido y activarlo.

### Vuelta atrás
- **Revertir el commit del merge** en `main` y desplegar. Vuelve todo a la 1.9.3: los tres temas, el selector, la portada y la barra anteriores y el Flujo v1. No hay migraciones de datos que deshacer.
- **Qué pasa con lo que quedó en los navegadores:**
  - el tema guardado es `pureglass`; el script de la 1.9.3 lo borra y la persona vuelve al tema del sistema (Aqua o Metro), no al que tenía antes de la 2.0;
  - los flujos guardados en la pestaña Flujos quedan en localStorage y la 1.9.3 los ignora; vuelven si se vuelve a la 2.0.
- **Si solo hiciera falta volver a un tema viejo**, no hace falta revertir: el CSS sigue en `app/styles/legacy/` y alcanza con cambiar `ACTIVE_THEME` en `lib/themes.ts`, el `forcedTheme` de `Providers.tsx` y el script de migración del layout.

## 9. Chequeos de esta pasada

Corridos en el worktree el 2026-12-03, después de escribir este reporte:

| Comando | Resultado |
| --- | --- |
| `npx vitest run lib/__tests__/version.sync.test.ts` | **9 de 9** |
| `npx vitest run` | **121 archivos, 2.510 tests**, verde; 1 archivo y 8 tests omitidos (el emulador de Firestore) |
| `npx tsc --noEmit` | 0 errores |
| `npx eslint .` | 0 errores, 0 avisos |
| `seo:check --quick` contra `:3050` | **751 de 751** |

## 10. Segunda pasada (2026-12-06)

Ajustes pedidos por el dueño después de ver el preview. Sigue siendo v2.0.0, sin publicar.

### Qué cambió
- **Nombre del logo, un paso más grueso:** Space Grotesk Regular 400 en lugar de Light 300. El script acepta `--weight=300|400|500`. La caja casi no cambia (4578×863), así que `GAP` y `MASCOT_H` quedan igual. Capturas: `wordmark-400-*.png` y `wordmark-500-*.png`.
- **Mascota:**
  - Arreglo: desaparecía medio segundo después de pasarle el mouse. Al terminar el salto, la animación de entrada volvía a coincidir y arrancaba desde opacidad 0. `LogoMotion` ahora marca la entrada como terminada.
  - Rediseño para un sitio gris: en reposo está en escala de grises y pasa a verde menta con hover, con foco de teclado y durante 2,6 s después de un toque. En el logo de la portada mantiene un movimiento tranquilo (sube y baja, parpadea, saluda cada 8 s). Con `prefers-reduced-motion` no se mueve nada.
  - Costo: ahora es una pila de capas HTML (un SVG por parte móvil) animadas solo con transform y opacity. Los layouts en reposo de la portada bajaron de unos 75 por segundo a 0,2.
- **Burbujas del fondo fuera del hub:** el hub es una zona "calma" (`data-bubbles-calm`). Las burbujas se desvanecen del todo antes de entrar y no reaccionan al mouse mientras está sobre el hub.
- **Abanico de Recursos:** se abre con hover y queda abierto mientras el mouse viaja hasta una píldora (un puente invisible más 380 ms de gracia). Un click lo fija. Tab y Escape funcionan. La tarjeta de cada píldora aparece en un único lugar debajo del abanico, sin tapar a las siguientes. Las píldoras ya no tienen el efecto magnético, que las corría de debajo del mouse. En el teléfono los enlaces del árbol miden 44 px de alto.
- **Tira de noticias:** pasó de abajo de la barra de prompt a la fila de la barra de navegación, solo en la portada: barra a la izquierda y "Últimas noticias de IA" a la derecha. En el teléfono va a la izquierda del botón de menú, con un punto en lugar del texto. En el resto de las páginas la barra sigue centrada y no hay tira. Si no hay titulares de las últimas 72 horas, la barra queda centrada.
- **Barras de scroll:** finas y translúcidas, a tono con Pure Glass, en la página y en todos los scrolls internos. Usan `::-webkit-scrollbar` donde existe y `scrollbar-color` / `scrollbar-width` en el resto (Firefox). Las propiedades estándar se declaran solo donde no existen los pseudo-elementos de WebKit, porque en Chromium los apagan.
- **Pie:** se quitó el "promptea" gigante (`components/footer/FooterWordmark.tsx` y su CSS).
- **Página para agentes de IA** (`/{lang}/agents`, `lib/seo/content/agentsPage.ts`), en los cuatro idiomas:
  - Contenido: qué es Promptea, cómo leerlo en markdown, qué puede llamar un programa (`GET /api/benchmarks` y su OpenAPI, el servidor MCP de una auditoría de Agent-Ready, la herramienta WebMCP `analyze_prompt`, los documentos `.well-known`), qué es solo para personas y cómo citar.
  - Para personas: una píldora debajo de la barra de prompt ("¿Sos un agente? Entrá acá") y un enlace en el pie.
  - Para programas: una línea al principio de `llms.txt` y su gemelo en la lista, `softwareHelp` en el JSON-LD de SoftwareApplication, la cabecera `Link: </{lang}/agents>; rel="service-doc"` en todas las páginas, el sitemap, el gemelo `/{lang}/agents.md` y `Accept: text/markdown`.
  - No se copia en `llms-full.txt`: ese archivo tiene un presupuesto de tamaño (el español quedaba en 331 KB contra un tope de 330) y la página describe el sitio, no es contenido.
- **Prototipo de barra lateral** (`components/nav-preview/`): una columna de iconos que se expande con hover, foco o al fijarla, y un panel deslizable en el teléfono. Existe solo con `next dev` o en un build hecho con `NEXT_PUBLIC_NAV_PREVIEW=1` (se activa con `?nav=sidebar` o con el selector "Preview"). En cualquier otro build `next.config.ts` resuelve el módulo a un componente vacío: se comprobó que el build de producción no contiene su código ni su CSS.

### Decisiones
- **Mascota: combinación de las dos propuestas.** Gris en reposo para que no compita con el contenido en un sitio monocromo, y verde menta como respuesta al hover para que el color siga siendo de la marca. El movimiento permanente queda solo en el logo grande de la portada, donde es el protagonista; en la barra y el pie solo hay entrada, salto y saludo.
- **Navegación: se recomienda mantener la barra superior.** El sitio tiene cuatro entradas de primer nivel, que entran cómodas en una píldora. La barra lateral ocupa 68 px permanentes de ancho en todas las páginas, compite con el hub de la portada (que ya es el mapa de funciones) y en el teléfono termina siendo el mismo menú desplegable. Conviene revisarlo si las funciones de primer nivel pasan de siete u ocho, o si aparecen secciones con sub-navegación propia.
- **Entrada para agentes como enlace fijo, no flotante.** Ya hay una píldora flotante (el newsletter); una segunda taparía contenido en el teléfono. Un enlace en el HTML del servidor es además lo que un agente encuentra.

### Tests que cambiaron a propósito
- `home.v181.test.ts`: la tira va antes del hub y el enlace a la página de agentes va después de "Cómo funciona".
- **Nuevo:** `agentsPage.test.ts` (la página, dónde se anuncia, que sus enlaces existen y que el prototipo no entra en producción).

### Chequeos de la segunda pasada (2026-12-06)

| Comando | Resultado |
| --- | --- |
| `npx tsc --noEmit` | 0 errores |
| `npx eslint .` | 0 errores, 0 avisos |
| `npx vitest run` | **122 archivos, 2.515 tests**, verde; 1 archivo y 8 tests omitidos (el emulador de Firestore) |
| `npx next build` | OK; `/[lang]/agents` generada en los cuatro idiomas |
| `seo-check.mjs` completo contra `next start` (`:3060`, datos de prueba) | **1.114 de 1.114** |
| Barrido con puppeteer, 20 rutas × 1440 y 390 (`:3050`) | sin errores de consola, sin desborde horizontal, un solo `<h1>` |
| Sin JavaScript y con `prefers-reduced-motion` (portada, agentes, analizador, IA al Día) | contenido visible en los 16 casos |

### No verificado en esta pasada
- Firefox y Safari reales: las barras de scroll se probaron solo en Chromium. La rama de Firefox usa las propiedades estándar.
- El reporte PDF de Agent-Ready con una auditoría real: se comprobó en modo impresión que la mascota sale en color, no un PDF completo.
- Quedan unos 75 recálculos de estilo por segundo en la portada en reposo. Vienen de las animaciones del hub, que ya estaban; no de la mascota. No se tocó.

Capturas de esta pasada: `.claude/shots-iter2/` (carpeta local, fuera del repo).

## 11. Tercera pasada (2026-12-08)

Ajustes del dueño después de la segunda revisión. Sigue siendo v2.0.0, sin publicar. Reemplaza partes de la sección 10: la mascota gris en reposo, la recomendación de mantener la barra superior y la píldora de agentes en la portada.

### Qué cambió
- **La barra lateral es la navegación** (`components/SideNav.tsx`, `app/styles/sidenav.css`). Reemplaza a la píldora superior. Es una columna de iconos de 68 px que se abre con hover, foco o al fijarla, y un panel deslizable por debajo de 1024 px. Ya no hay flag, alias ni carpeta `components/nav-preview/`. `components/TopBar.tsx` queda en el repo sin renderizar (de ahí siguen saliendo `NAV_LINKS` y el tipo del diccionario).
  - Al pie de la barra: el enlace a X y "Hecho por eterlab" (`nav.madeBy`, cuatro idiomas).
  - El idioma salió de la barra: es una píldora de vidrio a la derecha de la fila superior, al lado de la tira de noticias en la portada.
- **Tira de noticias:** sin cambios de contenido. Va desde la barra lateral (o el botón de menú en el teléfono) hasta la píldora de idioma.
- **Mascota siempre verde menta.** Se quitó el gris en reposo. Cada hover o toque la pasa al tono siguiente (naranja, violeta, azul, rosa: un filtro de tono sobre el mismo dibujo), sigue rotando mientras el mouse está encima y vuelve al verde al salir. El movimiento tranquilo corre ahora en todos los logos y se pausa fuera de pantalla.
- **Nombre del logo:** cada letra toma un color propio mientras el mouse está sobre ella y vuelve al blanco. Solo CSS.
- **El verde menta es el color de la atención** (`app/styles/accent.css`, tokens `--mint*` y `--ring`). Marca el foco de teclado, el campo donde se escribe, lo seleccionado (pestañas, chips, la página actual) y lo que está bajo el mouse (un borde, un subrayado, una flecha, un icono), en todas las secciones. El gris sigue siendo el motivo: superficies, texto y botones principales no cambian. Es un solo archivo, importado al final, para ajustarlo en un lugar.
- **Hub de la portada:** al pasar el mouse o el foco por una burbuja, su icono se pone verde (solo el icono).
- **Entrada para agentes:** salió de la portada. Flota en la esquina inferior izquierda de todas las páginas (el newsletter ocupa la derecha). Es un enlace del HTML del servidor, se puede ocultar, se corre al llegar al pie y en el teléfono es solo el icono (`components/agents/AgentsPill.tsx`).
- **"Cómo funciona":** pasó de un enlace chico debajo de la barra de prompt a "¿Primera vez en Promptea? Descubrí cómo funciona", una píldora en la fila del título de la barra de prompt.

### Tests que cambiaron a propósito
- `home.v181.test.ts`: la navegación es la barra lateral; nuevo orden de lectura de la portada.
- `agentsPage.test.ts`: la píldora flotante, que no queda nada del prototipo, el acento verde y los tonos de la mascota.

### Chequeos de la tercera pasada (2026-12-08)

| Comando | Resultado |
| --- | --- |
| `npx tsc --noEmit` | 0 errores |
| `npx eslint .` | 0 errores, 0 avisos |
| `npx vitest run` | **122 archivos, 2.520 tests**, verde; 1 archivo y 8 tests omitidos |
| `npx next build` | OK |
| `seo-check.mjs` completo contra `next start` (`:3060`) | **1.114 de 1.114** |
| Barrido con puppeteer, 20 rutas × 1440 y 390 (`:3050`) | sin errores de consola, sin desborde horizontal, un solo `<h1>` |

### Pendiente y no verificado
- Sin JavaScript, el panel de navegación no se puede abrir en el teléfono. Los mismos enlaces están en el pie y en el hub de la portada.
- Firefox y Safari reales siguen sin probarse.
- `components/TopBar.tsx` y sus reglas en `chrome.css` quedan sin uso; se pueden borrar cuando la barra lateral esté confirmada.

Capturas de esta pasada: `.claude/shots-iter3/` (carpeta local, fuera del repo).

## 12. Cuarta pasada (2026-12-08)

Ajustes del dueño después de la tercera revisión. Sigue siendo v2.0.0, sin publicar. Reemplaza partes de la sección 11: los tonos de la mascota, el lugar de la píldora de agentes y de la invitación a «Cómo funciona», y el botón de pausa de la tira de noticias.

### Qué cambió
- **Paleta aprobada** (`lib/brand/palette.ts`, tokens `--pal-1` a `--pal-8`). Los ocho colores que toman las letras del logo (menta, naranja, violeta, azul, rosa, amarillo, turquesa, coral) son ahora la paleta de la marca. Es una sola lista, reflejada en CSS y controlada por un test.
- **Mascota.** Rota sola entre los colores de la paleta: uno al azar cada pocos segundos, nunca el que ya tiene. El dibujo se pinta desde un único color (`--m-c`), así que cada tono es el color exacto de la paleta (antes era un filtro aproximado) y el cambio es gradual. El salto y el saludo solo se disparan con el mouse (o un toque) sobre la mascota. Las letras conservan su ola y su color por letra.
- **Color al pasar el mouse** (`components/motion/HoverTint.tsx`, `app/styles/accent.css`). Lo que está bajo el mouse toma un color de la paleta, distinto cada vez. Sin JavaScript, el hover usa el color de acento (menta). El foco de teclado y lo seleccionado siguen en el acento, para que el estado no parpadee.
  - **Hub de la portada:** el icono, el borde y el brillo del vidrio de cada burbuja toman el color. También los hijos de Recursos (borde, brillo, punto y nombre).
  - Lo mismo en los enlaces de la barra lateral, las píldoras de la fila superior, las píldoras flotantes y el enlace de la tira de noticias.
- **Personalizar** (`components/customize/CustomizePanel.tsx`, `lib/prefs.ts`, `app/styles/customize.css`). Una píldora junto a la de idioma, con tres opciones:
  - burbujas del fondo, sí o no;
  - tipografía: la de Promptea, la del sistema, Lora (con serifa), Atkinson Hyperlegible (alta legibilidad) o JetBrains Mono;
  - color al pasar el mouse: toda la paleta al azar, un color fijo, o ninguno.
  - Se guarda solo en `localStorage` del navegador y se aplica antes del primer pintado. No se envía nada a ningún servidor.
  - Las dos tipografías nuevas están alojadas en el sitio (`app/fonts`, licencia OFL) y no se precargan: el archivo se descarga recién cuando alguien la elige o abre el panel.
- **Portada.** «¿Primera vez en Promptea? Descubrí cómo funciona» es una línea de texto centrada entre la tira de noticias y el hub. En el teléfono, la tira de noticias tiene su propia fila debajo de la fila superior.
- **Tira de noticias.** Se quitó el botón de pausa. En su lugar, «Ver todas» lleva a IA al Día. Los titulares se siguen pausando con el mouse encima o con el foco de teclado.
- **Píldora de agentes.** Abajo a la derecha, justo arriba de la del newsletter (mide lo que muestra el newsletter y se ubica por encima). Por debajo de 1280 px es solo el icono.
- **Pie de la barra lateral.** Las cinco últimas publicaciones de Promptea en X, el enlace para seguir, el crédito y «© año Promptea · versión». Las publicaciones salen del mismo feed en caché que la tarjeta de IA al Día: sin scripts de X y sin llamadas extra a Buffer. Se ven con la barra abierta y una pantalla de al menos 820 px de alto.

### Verificación
| Chequeo | Resultado |
| --- | --- |
| `tsc --noEmit` | sin errores |
| `eslint .` | sin errores |
| `vitest run` | 123 archivos, 2.534 tests en verde |
| `next build` | compila |
| `scripts/seo-check.mjs` contra `next start` | 1114 de 1114 |
| Recorrido de 20 rutas a 1440 y 390 px | sin errores de consola, sin desborde horizontal, un solo `h1` |
| Capturas | `.claude/shots-iter4/` (portada, barra abierta, hover del hub y de Recursos, mascota en cuatro momentos, panel Personalizar, 390, 768 y 1024 px) |

### Limitaciones conocidas
- La tira de noticias ya no tiene un control de pausa para pantallas táctiles. Se detiene con `prefers-reduced-motion`.
- (Resuelto en la quinta pasada, sección 13) Los tonos de la mascota dependían de `oklch(from …)` y `@property`; ahora son colores fijos.
- Sin JavaScript no hay color aleatorio (el hover usa el menta) ni panel de personalización.
- No se probó en Firefox ni en Safari.
- El chequeo funcional completo de cada sección (bugs, contenido desactualizado, costos) queda para el paso siguiente, antes del release.

## 13. Quinta pasada y chequeo previo al release (2026-12-09)

### Ajustes visuales
| Pedido | Qué se hizo |
| --- | --- |
| Mascotas sincronizadas | Un solo reloj en `LogoMotion`: portada, barra lateral y pie cambian al mismo color en el mismo momento. |
| Mascota negra en barra y pie | No se pudo reproducir en Chrome. Se quitó la causa probable: los tonos ya no se calculan en el navegador (`oklch(from …)` sobre una propiedad animada); son once colores fijos por tono en `brand.css`. |
| Icono "e" de eterlab | Eliminado; queda el texto "Hecho por eterlab". |
| Puntitos del cursor | Toman el color del hover. |
| Dot de Recursos | Icono, borde y brillo con el mismo color, también abierto. |
| Otro motivo de fondo | Personalizar ofrece burbujas, ondas o degradados, además del interruptor. Solo CSS. |
| Orden de las píldoras | Idioma primero, Personalizar a la derecha. |

### Costos y abuso
| Hallazgo | Estado |
| --- | --- |
| Feeds RSS leían 150 notas de Firestore por pedido | Corregido: XML en caché una hora. |
| `/api/transcribe` sin límite real delante de Groq | Corregido: mismo origen, sin bots, 8 por minuto y 60 por día por cliente. |
| Llamadas a Groq sin tope de salida | Corregido: `max_tokens`. |
| `/api/analyze` y `/api/analyze-llm` llamaban al modelo pago desde cualquier script | Corregido: solo mismo origen y sin bots. |
| Alta al newsletter desde cualquier script | Corregido: mismo origen y sin bots. Sin doble opt-in todavía. |
| El feed de X en el layout volvía ISR de 2 h a todas las páginas | Corregido: ruta estática `/api/x-feed`. |
| Límites de uso en memoria por instancia | Pendiente: necesita un almacén compartido. |
| `/api/share/card` sin límite de renders | Pendiente. |
| Sitemap y llms leen notas completas | Pendiente (acotado por ISR). |

Para revisar en las consolas, fuera del código: límite de gasto en Groq, `BUFFER_ORGANIZATION_ID` y `BUFFER_API_KEY` solo en Producción en Vercel, políticas TTL de Firestore.

### Contenido desactualizado
- Corregido: privacidad (almacenamiento del navegador, publicaciones de X, flujos guardados), línea del historial sobre la "barra de navegación", foco de "Volver arriba", descripción del video en Cómo funciona.
- Pendiente: las imágenes para compartir (Open Graph) muestran el logo y los colores anteriores; el README describe la barra superior y los temas viejos; los videos de v1.7.0 siguen en `public/showcase/` (no se muestran); componentes y CSS sin uso (`TopBar`, `ThemeToggle`, temas legacy); la privacidad no menciona Google Ads ni Vercel Analytics; la fecha "Publicado: 2026-12-03" del historial.

### Prueba funcional (dev, 1440 px)
| Sección | Resultado |
| --- | --- |
| Analizador | Analiza y devuelve puntaje, prompt optimizado, riesgos y recomendaciones. |
| Elegir IA | Devuelve la recomendación. |
| Flujo | Divide la tarea en pasos. |
| Agent-Ready | Escanea `example.com` y muestra puntaje, lectores y hallazgos. |
| 16 páginas de contenido, una nota, feeds, sitemap, llms.txt, 404 | Cargan, un solo `h1`, sin errores de consola. |

No se probó: dictado por voz (sin clave de Groq en local), alta real al newsletter y feedback (escriben en producción), Firefox y Safari.

### Día del release (2026-12-09)
- Hecho: imágenes para compartir con el logo nuevo sobre fondo oscuro; fecha del historial 2026-12-09; README al día; eliminados los componentes sin uso, los videos de v1.7.0 y los logos WebP viejos.
- Queda: reglas CSS de los componentes eliminados (no afectan), doble opt-in del newsletter, límites de uso en un almacén compartido.
