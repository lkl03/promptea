# Promptea v1.9.2: reporte de la versión

Fecha: 2026-12-02. Rama `feat/v1.9.2-analyzer-live-view`, un solo PR.

Lo pidió el dueño el 02/12:

- que el lado "lo que ve una persona" de Agent-Ready vuelva a mostrar el sitio;
- sumar eterlab.co y una o dos referencias más a los sitios sugeridos;
- explicar qué mide el puntaje y por qué no usa IA;
- revisar el hotfix de Firestore (#81, #82) y buscar otras llamadas indiscriminadas.

## 0. En una línea

El lado de la persona muestra el sitio en vivo o, si el sitio no se deja incrustar, su propio HTML dibujado sin JavaScript. Hay cinco sitios sugeridos que cubren toda la escala. Un resultado abierto ya no lee su sesión entera cada 8 s para siempre. Las rutas públicas que escriben en Firestore tienen límite y dejan afuera a los bots, y un test rompe el build si aparece una ruta nueva sin protección.

**Pasan a la 1.9.3:** el Flujo v2 y el paquete npm, que el reporte de la 1.9.1 había puesto en la 1.9.2. Esta versión tomó el número; el contenido planeado no cambió.

## 1. Qué mide el puntaje (para tener a mano)

Son 21 chequeos deterministas; sus pesos suman 100. Un chequeo que pasa vale su peso entero, uno a medias vale la mitad y uno que falla vale 0. Los niveles son invisible (< 40), legible (< 60), amigable (< 80) y listo (≥ 80).

| Categoría | Peso | Chequeos |
| --- | --- | --- |
| Contenido | 25 | texto sin JS 12, semántica 6, meta 4, peso del HTML 3 |
| Markdown | 20 | negociación `Accept: text/markdown` 10, gemelo `.md` 7, `rel=alternate` 3 |
| Datos estructurados | 20 | JSON-LD 8, tipos 7, Open Graph/Twitter 5 |
| API | 15 | catálogo 4, OpenAPI 3, MCP 5, WebMCP 2, Agent Skills 1 |
| Bots | 10 | robots.txt 3, reglas para bots de IA 4, Content-Signal 3 |
| Descubrimiento | 10 | sitemap 4, `Link` headers 3, llms.txt 3 |

Mide señales de que un agente puede leer y usar el sitio, no la calidad del sitio. Escaneos de hoy, con el motor de esta versión:

| Sitio | Puntaje | Dónde pierde |
| --- | --- | --- |
| promptea.me | 100 | (nada) |
| developers.cloudflare.com | 95 | tipos de schema (3,5), reglas para bots de IA (2) |
| eterlab.co | 87 | toda la categoría API: catálogo, OpenAPI, MCP, skills (13) |
| vercel.com | 83 | gemelo `.md` y `rel=alternate` (6,5), Content-Signal (3), MCP en el catálogo (2,5), WebMCP (2), reglas para bots de IA (2), HTML de 600 KB (1,5) |
| stripe.com | 56 | sin markdown (16,5), sin API para agentes (15), sin señales ni reglas para bots (5), sin `Link` headers (3), dos `h1` (3), HTML pesado (1,5) |

Promptea saca 100 porque la 1.9.0 implementó todos los chequeos que este verificador define, incluidos los emergentes (WebMCP, Content-Signal, catálogo de IA con MCP, Agent Skills). El número de Vercel cambia con su sitio: 87 el 01/12 y 83 hoy.

**Por qué el puntaje no usa IA:** es reproducible (el mismo sitio da el mismo número), no cuesta nada por escaneo y no se puede manipular con texto en la página. Tampoco expone el presupuesto de IA a cualquiera que escanee. La IA ya está donde suma: el resumen del informe ejecutivo (`lib/agentReady/reportAi.ts`, Sonnet 5.5, con tope de gasto, 6 por visitante por día, alrededor de USD 0,01). Recibe solo hechos derivados del puntaje.

## 2. Qué cambió

### Lo que ve una persona

**Antes:** el sitio en vivo solo aparecía si el sitio se deja incrustar, y la mayoría de los sitios conocidos no se deja (Promptea, Vercel y Stripe incluidos). Para esos quedaba un esquema. Además, el iframe en vivo tenía `loading="lazy"` y está bajo un recorte y una transformación, así que podía quedar en blanco.

**Ahora hay tres modos** (`lib/agentReady/preview.ts`):

1. **En vivo** cuando el sitio se deja incrustar.
2. **Render** cuando no se deja y su HTML trae contenido: ese HTML sin scripts, dibujado con `srcdoc` en un frame `sandbox=""`.
3. **Esquema** solo para apps que sin JavaScript no traen nada.

**De dónde sale el render:**

- En un escaneo nuevo viaja en el evento `done`: no hay pedido extra y no se guarda en la sesión.
- En una auditoría abierta después (un link compartido, una recarga) lo pide `GET /api/agent-ready/preview/<id>`. Está pensado para que no se pueda usar como proxy ni como fuente de costo:
  - solo para una sesión guardada, y la URL sale de la sesión;
  - solo desde páginas de este sitio (`Sec-Fetch-Site: same-origin`);
  - una lectura con máscara de campos;
  - límites de 12 pedidos por cliente y 10 por host por minuto;
  - caché de 10 minutos por instancia y 15 en el navegador;
  - el HTML vuelve como texto JSON, nunca como una página de este dominio.

### Sitios sugeridos

Quedaron `promptea.me`, `vercel.com`, `eterlab.co`, `developers.cloudflare.com` y `stripe.com`. Cubren la escala a propósito: ver a un tercero cerca de 100 (Cloudflare, 95) es lo que hace creíble el 100 de Promptea.

### Seguir un resultado abierto

**Antes:** cada resultado abierto leía de Firestore la sesión entera cada 8 s, sin fin, también en una pestaña olvidada. El hotfix #81 no lo tocaba: es otra colección (`agent_audits`).

**Ahora:**

- un vistazo con máscara de campos, de menos de 1 KB;
- el intervalo crece de 8 s a 60 s;
- se detiene a los 15 minutos sin cambios o con la pestaña oculta, y retoma al volver;
- lee la sesión entera solo si cambió.

### Escrituras públicas

| Ruta | Antes | Ahora |
| --- | --- | --- |
| `/api/telemetry` | sin límite, sin filtro de bots | 30/min por cliente; bots → 200 sin escribir |
| `/api/telemetry/session` | filtraba bots, sin límite | 10/min |
| `/api/telemetry/app` | filtraba bots, sin límite | 60/min |
| `/api/feedback` | sin límite, sin filtro de bots | 20/min; bots → 200 sin escribir |
| `/api/match` | sin límite; registraba un evento por llamada | 30/min; a los bots les responde (está en `openapi.json`) pero no registra |
| `/api/newsletter/unsubscribe` | sin límite | 20/min |

El límite es por instancia (`lib/rateLimit.ts`): frena un bucle o un script desde un cliente, pero no una ráfaga repartida entre muchas instancias. Para eso está la regla del firewall de Vercel (sección 5).

### Barandas

`lib/__tests__/firestore.guards.test.ts` falla si:

- un módulo fuera de la lista importa `listAllPublishedArticles`, que trae las historias de AI Daily completas;
- una ruta de `app/api` toca Firestore sin limitador, compuerta, secreto, cooldown o `revalidate`;
- el seguimiento de la sesión vuelve a `setInterval` o pierde sus topes.

### Detalles

- El pie de la vista de lectores cuenta las imágenes con alt igual que el puntaje, sin las decorativas. Era un pendiente de la 1.9.1.
- Vitest y ESLint ignoran los worktrees de `.claude/`. Vitest corría todo dos veces, más los tests de las dependencias del worktree (20 archivos "fallidos" que no eran del repo). `eslint` daba 1.428 errores, todos del worktree; el repo da 0.

## 3. QA del hotfix de Firestore (#81, #82)

Revisado y correcto:

- el listado de AI Daily sale de filas con máscara de campos en el caché de datos de Next (1 h, tag `blog-listings`), compartido entre instancias;
- la publicación expira el tag;
- las historias, las ediciones semanales y las imágenes OG son ISR;
- el health check lee 2 campos;
- robots.txt corta las permutaciones de filtros.

**Lo que queda leyendo documentos enteros** son los cargadores SEO: sitemap (`LIMIT 500`), llms (`LIMIT 200`), índice markdown y feeds (`LIMIT 150`). Están detrás de ISR o CDN, así que es alrededor del 5% del volumen viejo. Se puede llevar a máscara de campos más adelante; el test de barandas ya impide que una página nueva lea historias enteras.

## 4. Verificación

- `vitest run`: 108 archivos, 2.280 tests, todos pasan (1 archivo saltado, el del emulador de Firestore).
- `tsc --noEmit`, `eslint` y `next build` sin errores.
- **Navegador real** (puppeteer contra el server de desarrollo con el store en memoria; el panel del navegador de la app no tiene `IntersectionObserver`):
  - **vercel.com**, escaneo nuevo: modo render, el HTML llegó con el escaneo y el frame tiene `sandbox=""`.
  - **vercel.com**, al reabrir el link: modo render, con un pedido a `/preview/<id>` y vistazos `?view=peek` (dos en 20 s).
  - **eterlab.co**: en vivo en los dos casos, sin pedido de render.
- Hallazgo de la QA: con el server de desarrollo ya corriendo, el store en memoria vive en `globalThis`. El creado antes del cambio no tenía `peek` y respondía 503. En producción cada deploy arranca instancias nuevas; en desarrollo hay que reiniciar el server una vez.

Para desarrollo local, `.env.development.local` (en `.gitignore`) con `AGENT_AUDIT_STORE=memory` y `BLOG_DEV_FIXTURE=1` evita que `next dev` lea el Firestore de producción, que es lo que trae `.env.local`.

## 5. Pasos del dueño

1. **Alerta de presupuesto en Google Cloud** (proyecto `promptea-d9d73`): Billing → Budgets & alerts, por ejemplo USD 5 al mes, con avisos al 50, 90 y 100%. Es lo que hubiera avisado en noviembre.
2. **Regla de rate limit en el firewall de Vercel** para `/api/*`, por ejemplo 120 pedidos por minuto por IP. Cubre lo que el límite por instancia no ve.
3. Confirmar que las políticas TTL de `agent_audits` y `agent_audit_quota` figuran `ACTIVE` (pendiente de la 1.9.1).
