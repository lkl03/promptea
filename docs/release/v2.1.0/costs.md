# v2.1.0 MCP Hub: costos y uso

Qué lee, escribe y llama cada parte nueva, cuánto cuesta por visita y qué la frena. Los números salen del código de esta rama. Ninguno se midió en producción. Las reglas que los sostienen están en `lib/__tests__/mcps.costs.test.ts`, así que un cambio que las rompa hace fallar los tests.

## 1. Por visita

| Acción | Firestore | Vercel | IA (Anthropic) |
| --- | --- | --- | --- |
| Ver `/mcps` (listado, filtros, páginas) | 0 | 0 funciones: página ISR servida desde la CDN | 0 |
| Ver `/mcps/[slug]` (detalle) | 0 | 0 funciones (ISR) | 0 |
| Copiar la configuración de un cliente | 0 | 1 evento de Vercel Analytics | 0 |
| Abrir `/mcps/new` y generar el proyecto a mano | 0 | 0: página estática, el zip se arma en el navegador | 0 |
| Descargar el zip | 0 | 1 evento de Analytics | 0 |
| "Sugerir tools con IA" (una llamada) | 3 lecturas + 5 escrituras (libro de gasto) | 1 función, hasta 20 s | 1 llamada a Haiku 5.5: ≈ US$0,0005 típico, US$0,0017 peor caso |
| Abrir `/mcps/submit` y autocompletar desde GitHub | 0 | 0: el navegador del visitante lee GitHub | 0 |
| Enviar un MCP | 2 lecturas + 2 escrituras | 1 función | 0 |
| Revisar un envío (interno, con secreto) | ≤ 50 lecturas el listado, 1 lectura + 1 escritura la decisión | 1 función | 0 |

Las páginas públicas no abren listeners en tiempo real (`onSnapshot`) y no cargan el SDK de Firestore en el navegador.

## 2. Lo que corre aunque nadie haga nada

- **Listado:** una consulta de tarjetas aprobadas por hora (`unstable_cache`, 1 h, etiqueta `mcp-directory`). Proyecta 11 campos y trae como mucho 500 documentos. Hoy hay 0 aprobados, así que cuesta 1 lectura por hora: unas 24 por día. Las 4 versiones de idioma comparten la misma entrada de caché.
- **Detalle:** una consulta de 1 documento por hora para cada MCP aprobado que alguien abra. Las 8 semillas viven en el código y no leen nada.
- **Slugs inventados:** un slug que no está en la lista en caché devuelve 404 sin consultar Firestore. Rastrear URLs al azar cuesta como mucho una invocación de función por URL.
- **Aprobar o rechazar** invalida la etiqueta. El siguiente visitante regenera la página con 1 consulta.

## 3. Topes

| Qué | Límite | Dónde |
| --- | --- | --- |
| Envíos por cliente (hash del IP) | 2 por minuto y 3 cada 10 minutos | `MCP_SUBMIT_LIMITS`, `app/api/mcps/submit/route.ts` |
| Envíos por día | 3 por cliente y 40 en total | `SUBMISSION_CLIENT_DAILY_CAP`, `SUBMISSION_DAILY_CAP`, en la transacción |
| Cuerpo del envío | 64 KB; mismo origen; sin bots | ruta de envío |
| Sugerencias por cliente | 4 por minuto | `MCP_SUGGEST_RATE_LIMIT` |
| Sugerencias por cliente por día | 5 | `AI_MCP_TOOLS_USER_DAILY_LIMIT` |
| **Sugerencias de todos por día (nuevo en la parte 5)** | 300 | `AI_MCP_TOOLS_DAILY_LIMIT` |
| Gasto de IA | US$6 por día y US$90 por mes, compartidos con el resto de Promptea | `AI_DAILY_BUDGET_USD`, `AI_MONTHLY_BUDGET_USD` × 0,9 |
| Cada llamada | `max_tokens` 1.800 (tope 4.000), timeout 20 s (tope 25 s, por debajo del `maxDuration` de 30 s), sin reintentos | `suggestCallConfig` |
| Cuerpo de la sugerencia | 8 KB; idea de 1.200 caracteres como mucho | ruta de sugerencias |
| Sin `Origin` o con User-Agent de bot | 0 llamadas a la IA, 0 operaciones en el libro de gasto | `llmAllowed` |

**Por qué el tope global de 300.** El cupo por cliente depende del IP. Muchos clientes juntos podían gastar el presupuesto diario que comparten el Flujo, el refinador y Agent-Ready. Con 300 sugerencias al día, el creador gasta como mucho unos US$0,50 por día en el peor caso (≈ US$0,15 en el típico), menos de un décimo del tope diario. Cuando se llega a 300, el creador muestra el aviso de presupuesto ("probá mañana") y se puede escribir las tools a mano. El contador vive en el documento del día que la reserva ya lee, así que no suma lecturas.

## 4. Peor caso por día (todos los topes al máximo)

| Origen | Firestore | IA |
| --- | --- | --- |
| Directorio | ~24 consultas, cada una de hasta 500 lecturas (12.000 lecturas, solo si hubiera 500 MCP aprobados) | 0 |
| Envíos | 40 × (2 lecturas + 2 escrituras) = 80 + 80, más 2 lecturas por cada intento rechazado por el tope | 0 |
| Sugerencias | 300 × (3 lecturas + 5 escrituras) = 900 + 1.500, más 3 lecturas por cada pedido rechazado por cupo | ≤ 300 × US$0,0017 ≈ US$0,50 |

Todo entra en la capa gratuita de Firestore (50.000 lecturas y 20.000 escrituras por día) aunque el directorio tuviera 500 entradas.

## 5. Límites conocidos

- **Los límites por minuto viven en la memoria de cada instancia**, como en el resto de Promptea (pendiente desde v2.0.0). Los topes diarios (envíos, cupo y tope global de IA, gasto) sí están en Firestore y valen para todas las instancias.
- **La página del listado lleva todas las tarjetas**, para que los filtros y la paginación (12 por página) funcionen sin pedidos. Cada tarjeta pesa ~0,6 KB: hoy son ~5 KB y con 500 serían ~300 KB sin comprimir. Si el directorio pasa de unas 200 entradas, conviene filtrar del lado del servidor.
- **Tiempo de función de las sugerencias:** no se midió contra la API real. Lo acota el timeout de 20 s.
- **Política TTL:** `mcp_submission_days.expiresAt` (3 días) y `ai_quota.expiresAt` (2 días) se escriben como Timestamp, listos para una política TTL. Sin ella, los documentos del día quedan (uno por día). Pasos en [`docs/ops/firestore-ttl.md`](../../ops/firestore-ttl.md).
