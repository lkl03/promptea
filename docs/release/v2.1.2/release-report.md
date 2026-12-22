# v2.1.2: informe de la versión

Rama `feat/v2.1.2-polish`, 22/12/2026, sobre v2.1.1 más el ahorro de lecturas de Firestore (#93).

## 1. QA de v2.1.0 y v2.1.1

«Anda» quiere decir probado en Chrome contra el build local. En producción solo se hicieron lecturas: ningún envío ni cambio.

| Función | Estado | Detalle |
| --- | --- | --- |
| Directorio `/mcps` | Anda | Lista, búsqueda, paginado, URL compartible y ficha con configuración para copiar. |
| Filtros | Andaban con fallas, corregido | Los desplegables no mostraban la flecha, «Transporte» decía «Todas» y había una categoría sin servidores. |
| Compatibilidad por cliente | Anda | Tres niveles; ChatGPT muestra solo servidores remotos. |
| Sumar un MCP, con revisión | Anda en local | Leer repositorio, enviar, duplicados, límite por minuto, aprobar y publicar. En producción solo se vio que la revisión rechaza pedidos sin clave. |
| MCP Lab | **Fallaba en mobile, corregido** | Con bloques cargados la página pasaba de 375 a 514 px y se veía achicada. En desktop anda: bloques, orden por teclado, código, prompt y zip. |
| Modal «¿Qué es un MCP?» | Anda | Teclado, foco y Escape. El lugar para el video sigue vacío. |
| «Probado por Promptea» | A medias | 9 de 20 servidores, y solo en Claude Code. No se repitieron las pruebas en esta versión. |
| `mcp.promptea.me` | Anda | Redirige en producción a `/en/mcps` y `/es/mcps`. |
| Compartir la sección | Anda | Copia el enlace y avisa. |
| Modelos nuevos de v2.1.1 | Andan | Ya hay más nuevos: ver la parte 2. |
| MiniMax-M4 por defecto | Anda | Al elegir MiniMax en el analizador aparece MiniMax-M4. |
| Dictado en la portada | Sin probar | Necesita un micrófono y una transcripción paga. |
| Blog → X | Apagado | Sin cambios. |

El e2e daba verde con el error del Lab porque medía contra un ancho que crecía junto con la página. Ahora mide bien, y también se corrigió el mismo cálculo en `xfeed-check.mjs`.

## 2. Qué entra

| Parte | Resultado |
| --- | --- |
| Precios de las APIs | Página nueva `/models/pricing` en 4 idiomas, con fuente y fecha por precio. También figura en la ficha de cada modelo. |
| Modelos | Claude Opus 5.6 y Sonnet 5.6, Gemini Helium, GPT-6.1 Terra y Doubao Seed 2.2 Turbo. Opus 5.6 y Gemini Helium pasan a ser los de su familia por defecto. Detalle en [`models-verification.md`](./models-verification.md). |
| Recursos | 3 guías y 6 términos de glosario, en 4 idiomas. |
| SEO | Datos estructurados en las fichas de MCP y listas en los índices, títulos más claros, enlaces entre modelos, precios, guías y glosario, y todo en sitemap, `llms.txt` y markdown. |
| MCP Hub | Servidores parecidos y enlaces para aprender en cada ficha. En mobile los filtros ocupan menos. |
| Monetización | Solo análisis: [`docs/monetization-2026-12.md`](../../monetization-2026-12.md). |

## 3. Verificación

| Chequeo | Resultado |
| --- | --- |
| `npx eslint .` | sin errores ni avisos |
| `npx tsc --noEmit` | limpio |
| `npx vitest run` | 137 archivos y 2797 tests en verde; 9 tests salteados (emulador de Firestore) |
| `npm run build` | termina bien, sin credenciales |
| `mcp-e2e.mjs` | 153 de 153 |
| `npm run seo:check` | 1330 de 1330 |
| `a11y-check.mjs` | 74 de 74, después de actualizar el script, que buscaba el menú anterior a v2.0.0 |
| `sweep.mjs`, 46 páginas en español a 1440 y 375 px | 0 hallazgos |

No se probó:

- Las reglas de Firestore (`npm run test:firestore`), que necesitan el emulador. Esta versión no las toca.
- El envío y la aprobación de un MCP en producción.
- Un teléfono real: mobile se probó emulado.
- Safari y Firefox.

## 4. Pendientes del dueño

- **Envíos de MCP:** Analytics registró 4 «MCP Submitted» desde EE. UU. Puede haber envíos esperando revisión; no se miró la cola.
- **Precios:** revisar la tabla más o menos una vez por mes. El cambio de Gemini del 1/1/2027 se aplica solo.
- **Modelos:** Kimi K3.2 Flash salió el 22/12 y todavía no está en la API.
- **Traducciones:** falta que alguien nativo revise pt y zh, incluido lo nuevo.
- **Monetización:** decidir si se avanza con la fase 1 y confirmar el plan de Vercel.
