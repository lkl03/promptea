# Promptea v2.1.0 «MCP Hub»: reporte de la versión

Fecha: 2026-12-14. Rama `feat/v2.1.0-mcp-hub`, sobre `main` en la 2.0.0, un solo PR en seis commits (uno por parte). Nada está mergeado, desplegado ni publicado en npm.

## 0. En una línea

El MCP de Agent-Ready ya no se cuelga, hay un paquete `promptea-mcp` local listo para npm (sin publicar), un directorio de servidores MCP con envío moderado a mano, un creador que descarga un servidor MCP en TypeScript, y MCPs pasa a ser una función más del sitio.

## 1. Las seis partes

| Parte | Commit | Qué trae |
| --- | --- | --- |
| 1. El MCP ya no se cuelga | `dcc36bd` | Plazos en cada llamada a Firestore (8 s) y en cada tool (20 s; `recheck` 50 s, escaneo 40 s), respaldo de 55 s en `/api/mcp/[session]` y un error JSON-RPC por cada id abierto. Un test reproduce el cuelgue con firebase-admin real contra un socket que no contesta. |
| 2. Paquete `promptea-mcp` | `e61ee69` | `packages/promptea-mcp`: servidor MCP local (stdio) con `analyze_prompt`, `list_templates`, `get_template` y la auditoría de Agent-Ready (`audit_site`, `get_audit`, `list_fixes`, `get_fix`, `mark_fix_done`, `recheck`). Reusa los módulos del sitio empaquetados con esbuild; las 36 plantillas pasaron a `lib/prompts/packs/` sin cambiar las 24 páginas prerenderizadas. Licencia MIT solo del paquete. |
| 3. Directorio | `c885a0b` | `/mcps` con búsqueda, filtros y paginado en la URL; `/mcps/[slug]` con la config de 6 clientes; `/mcps/submit` que lee el repo desde el navegador; `POST /api/mcps/submit` con zod, filtro de bots, honeypot, límites por minuto y topes diarios; revisión manual con `MCP_REVIEW_SECRET`. 8 semillas. |
| 4. Creador | `daa92b9` | `/mcps/new` en tres pasos; proyecto TypeScript con el SDK oficial v2, zod y stdio; zip armado en el navegador; sugerencias de tools con IA opcionales (cupo propio `mcp_tools`); prompt para terminarlo en Claude Code en 4 idiomas; un test compila el proyecto generado y le habla por stdio. |
| 5. Costos y uso | `04078fa` | Tope global de 300 sugerencias por día, timeout de la sugerencia acotado a 25 s, `costs.md` con cada lectura, escritura y llamada, y `mcps.costs.test.ts` que fija esas reglas. |
| 6. Terminación | este commit | MCPs como función del sitio (portada, barra, pie, «Cómo funciona», `llms.txt`, JSON-LD), sitemap con el directorio, el creador y cada semilla en 4 idiomas, arreglos de las capturas, e2e en Chrome real, README, CHANGELOG y versión 2.1.0. |

## 2. Parte 6 en detalle

### Sitio, SEO y GEO
- **MCPs es una función** de `lib/functions.ts` (tier `tools`, ícono de enchufe, insignia «Nuevo», que deja de tener Flujo). De ahí salen la burbuja de la portada, la barra lateral, el pie, «Cómo funciona», «Acerca de», `llms.txt` y el `featureList` del JSON-LD. Etiqueta «MCPs» (en chino «MCP»).
- **Sitemap y `llms.txt`:** `/mcps`, `/mcps/new` y las 8 semillas en en, es, pt y zh, con título, descripción y fecha (`lib/seo/dates.ts`). `/mcps/submit` queda afuera y con noindex a propósito. Las descripciones de página se recortan a 160 caracteres.
- **«Cómo funciona»** suma una parte de MCPs (cuándo usarlo, qué te llevás, cuatro pasos) y su FAQ «¿Promptea es gratis?» cuenta cinco usos de IA, con lo que pasa al llegar al límite del creador.
- **Metadata y OG:** cada página del directorio tiene título, descripción, canonical, `hreflang` y la imagen OG y de X del idioma (`pageMetadata`).

### Arreglos que mostraron las capturas
- En el teléfono, un comando como `claude mcp add x -- npx -y paquete` se cortaba entre los dos guiones de `--`. `components/mcps/ShellText.tsx` envuelve cada palabra en un `span` que no se corta (`.mcp-tok`); el comando sigue cortando entre palabras.
- Los botones de copiar dicen «No se pudo copiar» si el portapapeles falla, en lugar de quedarse callados.
- Al enviar el formulario, el foco pasa a la confirmación.

### Pruebas nuevas
- `lib/__tests__/mcps.seo.test.ts` (15): MCPs es la única función «nueva», el directorio, el creador y cada semilla están en el sitemap en los 4 idiomas, `/mcps/submit` no, `llms.txt` tiene la sección y cada semilla, y el store se comparte entre copias del módulo.
- `scripts/release/mcp-e2e.mjs`: levanta `next start` sin Firestore ni claves de IA (`MCP_STORE=memory`, `AI_BUDGET_STORE=memory`, un `MCP_REVIEW_SECRET` al azar) y recorre en Chrome real, en en y es, escritorio y teléfono:
  - **listado:** 8 tarjetas, búsqueda, filtros, estado vacío y paginado en la URL;
  - **detalle:** pestañas por cliente, copiar, placeholders y ningún valor;
  - **formulario:** errores, autocompletado desde un repo simulado, envío, y moderación (el envío pendiente no aparece, la revisión sin secreto da 401, aprobar lo lista y su página da 200 como «no verificado»);
  - **creador:** los tres pasos, el zip descargado y leído, y la sugerencia con IA con la respuesta interceptada.
  
  Cada corrida usa un nombre de fixture único, porque `next start` guarda en disco la caché de datos y las páginas regeneradas.

## 3. Variables de entorno nuevas

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `MCP_REVIEW_SECRET` | para aprobar envíos | Secreto de 16+ caracteres para `/api/internal/mcps/review`. Sin ella la ruta responde 503 y no se puede aprobar nada; el resto del directorio funciona. |
| `AI_MCP_TOOLS_USER_DAILY_LIMIT` | no (5) | Sugerencias por visitante y día. |
| `AI_MCP_TOOLS_DAILY_LIMIT` | no (300) | Sugerencias de todos por día. |
| `AI_MCP_MODEL`, `AI_MCP_MAX_TOKENS`, `AI_MCP_TIMEOUT_MS` | no | Modelo (Haiku 5.5), tope de salida (1.800, máx. 4.000) y timeout (20 s, máx. 25 s). |

Las de desarrollo (`MCP_STORE=memory`, `MCP_DEV_FIXTURE=1`) se rechazan en Vercel o solo corren con `next dev`. Están en `.env.example`.

## 4. Costos

Detalle completo en [`costs.md`](./costs.md). En resumen:
- Ver el directorio, una ficha o usar el creador a mano: **0 lecturas de Firestore, 0 llamadas a IA, 0 funciones** (ISR y CDN).
- Un envío: 2 lecturas y 2 escrituras. Una sugerencia con IA: 3 lecturas, 5 escrituras y una llamada a Haiku (≈ US$0,0005; peor caso US$0,0017).
- En segundo plano: 1 consulta por hora para el listado y 1 por hora por cada ficha comunitaria que alguien abra.
- Peor caso por día con todos los topes al máximo: menos de US$0,50 de IA y dentro de la capa gratuita de Firestore.

## 5. QA

### Chequeos

Corridos el 2026-12-14 sobre el commit de la parte 6:

| Comando | Resultado |
| --- | --- |
| `npm run lint` | 0 errores, 0 avisos |
| `npm run typecheck` | 0 errores |
| `npm test` | **132 archivos, 2.656 tests**, verde; 1 archivo y 9 tests omitidos (el emulador de Firestore) |
| `npm run build` (con `.next/cache/fetch-cache` borrado antes) | sin errores; `/es/mcps` prerenderizado sin entradas de corridas anteriores |
| `node scripts/release/mcp-e2e.mjs --shots=docs/release/v2.1.0/shots` | **136 de 136**, 30 capturas |
| Portada en en y es, 1440 y 375 px | la burbuja de MCPs aparece, enlaza a `/{lang}/mcps` y no hay scroll lateral |
| Búsqueda de claves en `packages/promptea-mcp` y en el historial de esa carpeta | ninguna; la única coincidencia es la guarda del build que rechaza `process.env` |

### Capturas

`docs/release/v2.1.0/shots/`, de la última corrida del e2e: `{en,es}-{1440,375}-{directory,directory-empty,detail,submit-errors,creator-1,creator-2,creator-3}.jpg`, y `es-{1440,375}-detail-community.jpg`, la ficha de un envío aprobado durante la corrida.

### No verificado
- **La sugerencia con IA contra la API real:** el e2e intercepta la respuesta. Los tests de la ruta cubren el cupo, el tope global, el timeout y el formato.
- **`npx -y promptea-mcp`:** no anda hasta que el paquete se publique. Los tests del paquete prueban el CLI construido por stdio.
- **El directorio con Firestore real:** el e2e corre en memoria. El build local sí leyó Firestore de producción (solo lectura) porque `.env.local` tiene credenciales, y encontró 0 aprobados.

## 6. Pendientes y decisiones del dueño

1. **`MCP_REVIEW_SECRET` en Vercel** (Production), antes de anunciar el formulario. Sin ella los envíos se guardan pero no se pueden aprobar.
2. **Publicar `promptea-mcp` en npm**, si lo querés. No se publicó. Revisá antes la licencia MIT del paquete: el repo es público y no tiene licencia en la raíz, así que hoy el MIT del paquete es la única licencia explícita.
3. **Políticas TTL** de `mcp_submission_days` (3 días) y `ai_quota` (2 días), opcionales. Pasos en [`docs/ops/firestore-ttl.md`](../../ops/firestore-ttl.md).
4. **Revisión nativa** de los textos nuevos en pt y zh.
5. **23 vulnerabilidades de `npm audit`** que ya estaban en `main`; esta versión no las toca.

## 7. Problemas conocidos

- **Los límites por minuto viven en la memoria de cada instancia**, como en el resto de Promptea. Los topes diarios están en Firestore y valen para todas.
- **La página del listado lleva todas las tarjetas.** Si el directorio pasa de unas 200 entradas, conviene filtrar del lado del servidor.
- **Los bots reciben un 200 falso** en el envío y no se guarda nada, como en el resto de las rutas con filtro de bots.
- **Las entradas de la comunidad no están en el sitemap** todavía; solo las semillas. Una ficha de la comunidad sin verificar lleva noindex, porque su texto es del autor y Promptea no lo revisó a fondo; al marcarla `verified` se indexa, pero sigue fuera del sitemap.
- **El ejemplo del creador está en inglés** en los 4 idiomas, porque es código que se va a publicar.
- **El cartel «¿Sos un agente?»** tapa una tarjeta en escritorio hasta que se cierra. Es del sitio, no de esta versión.

## 8. Despliegue y vuelta atrás

### Despliegue
1. Revisar el PR y su preview de Vercel.
2. En el preview, mirar a mano: `/es/mcps` en escritorio y teléfono, una ficha con cada cliente, el formulario con un repo real (no hace falta enviarlo), el creador hasta el zip, y la portada con la burbuja nueva.
3. Cargar `MCP_REVIEW_SECRET` en Vercel y mergear. Las demás variables son opcionales.
4. Después del deploy:
   - `BASE_URL=https://www.promptea.me npm run seo:check`;
   - un envío de prueba propio, aprobarlo con `POST /api/internal/mcps/review`, ver que aparece y después rechazarlo o borrarlo;
   - confirmar en Vercel Analytics que lleguen los eventos de copiar y descargar.

### Vuelta atrás
Revertir el commit del merge y desplegar. Vuelve todo a la 2.0.0. Los envíos que hayan quedado en `mcp_servers` y `mcp_submission_days` no molestan: la 2.0.0 no los lee, y se pueden borrar a mano. El arreglo del cuelgue (parte 1) también se va; si hubiera que conservarlo, revertir solo las partes 3 a 6.
