# v2.1.1: costos y uso

Qué lee, escribe y llama cada parte nueva. Los números salen del código de esta rama: ninguno se midió en producción (no hubo acceso a las métricas de Firestore del proyecto). Las reglas de v2.1.0 siguen en `lib/__tests__/mcps.costs.test.ts` y este documento parte de [`docs/release/v2.1.0/costs.md`](../v2.1.0/costs.md).

## 1. Lo nuevo de v2.1.1

| Parte | Firestore | Vercel | IA / terceros |
| --- | --- | --- | --- |
| MCP Lab (`/mcps/new`): lienzo, bloques, vista previa, zip | 0 lecturas, 0 escrituras | 0 funciones: página estática, todo corre en el navegador | 0 |
| «Sugerir bloques con IA» en el Lab | igual que en v2.1.0: 3 lecturas + 5 escrituras por llamada | 1 función | 1 llamada a Haiku, con los mismos topes (5 por cliente y 300 en total por día) |
| Modal «¿Qué es un MCP?» | 0 | 1 evento de Analytics al abrir | 0 |
| Filtro por cliente y niveles de compatibilidad | 0 (se filtra en el navegador) | 0 | 0 |
| 12 servidores semilla más (20) | 0: viven en el código | 0 | 0 |
| Clientes Gemini CLI y ChatGPT | 0 | 0 | 0 |
| Botón «Compartir esta sección» y `mcp.promptea.me` | 0 | 1 redirección por visita al subdominio | 0 |
| Portada: «¿Querés empezar fácil?» | 0 | 0 | 0 |
| Dictado por voz en la portada | lo mismo que el dictado del analizador | 1 función por grabación (`/api/transcribe`, ya existente) | 1 transcripción; topes actuales: 8 por minuto y 60 por día por cliente |
| Guía y glosario de MCP (6 páginas × 4 idiomas) | 0 | 0 funciones: páginas estáticas | 0 |
| Pase de modelos y seis modelos nuevos | 0: el registro vive en el código | 0 | 0: Promptea escribe el prompt para el modelo elegido, no lo llama |
| Nueve servidores marcados «Probado por Promptea» | 0 | 0 | 0 en producción: la prueba se corrió una sola vez en la PC |
| Blog → X (apagado) | 0 | 0 mientras `BLOG_X_AUTOPOST` no sea `on` | 0 |

Ninguna parte nueva abre listeners ni carga el SDK de Firestore en el navegador.

## 2. Estimación de Firestore del MCP Hub completo

Sin cambios respecto de v2.1.0, porque v2.1.1 no agrega lecturas ni escrituras:

| Acción | Lecturas | Escrituras |
| --- | --- | --- |
| Ver `/mcps` o el detalle de un servidor semilla | 0 por visita | 0 |
| Listado de la comunidad | 1 consulta por hora como mucho (caché de 1 h, compartida por los 4 idiomas) | 0 |
| Detalle de un MCP de la comunidad | 1 por hora por cada slug que alguien abra | 0 |
| Enviar un MCP | 2 | 2 |
| Sugerencia con IA | 3 | 5 |
| Revisión (interna) | hasta 50 el listado; 1 la decisión | 1 la decisión |

**Peor caso por día, con todos los topes al máximo:** 40 envíos (80 lecturas + 80 escrituras) y 300 sugerencias (900 lecturas + 1.500 escrituras), más unas 24 consultas del listado. Entra holgado en la capa gratuita (50.000 lecturas y 20.000 escrituras por día).

Con el directorio de 20 semillas, un MCP recién aprobado queda en la página 2 del listado (12 por página). Los datos de todas las tarjetas siguen viajando en la página: ~12 KB hoy.

## 3. Blog → X vía Buffer (implementado, apagado)

Qué hace si se enciende: después de guardar una historia **nueva y publicada**, la ruta de publicación manda una llamada a Buffer que deja un post en inglés (título, link con UTM y hasta dos hashtags) en el canal de X.

| Qué | Dato |
| --- | --- |
| Para encenderlo | `BLOG_X_AUTOPOST=on`, más `BUFFER_API_KEY` (ya existe, es la del feed de X) y `BUFFER_X_CHANNEL_ID`. Si falta algo, no corre. |
| Modo | por defecto suma el post a la cola de Buffer (sale en el próximo horario libre). `BLOG_X_AUTOPOST_MODE=now` lo publica al instante. |
| Costo en plata | US$0: el plan gratis de Buffer incluye la API. |
| Límites de Buffer (plan gratis, leídos el 15/12/2026) | 150 pedidos cada 15 min, 600 por día y 1.000 por canal cada 30 días, compartidos entre todas las claves y conexiones MCP de la cuenta. Una historia = 1 pedido. |
| Uso esperado | 1 a 3 pedidos por día (edición diaria, Tech y «extra»): menos de 100 por mes. |
| Firestore | 0 lecturas, 0 escrituras. |
| Vercel | la llamada corre después de responder (`after`), con timeout de 6 s. |
| Secretos | no usa ni lee `BLOG_PUBLISH_SECRET`; no hay secretos nuevos. |

Riesgos:

- **Nunca se probó contra la API real**, porque probarlo publica. La mutación sigue el ejemplo de la documentación de Buffer, pero su referencia marca `assets` y `needsApproval` como obligatorios y los ejemplos no los mandan. Conviene una primera prueba mirando Buffer.
- **Límite diario de publicaciones de X/Buffer:** la documentación no da el número del plan gratis. Si Buffer rechaza un post, queda una línea `[blog/x] announce { ok: false, reason }` en el log y la historia se publica igual.
- **Duplicados:** un reintento de la misma historia devuelve `already_published` y no postea. Si una historia se despublica y se vuelve a publicar con otro slug, postea otra vez.
- **Se suma a los tweets semanales** que ya salen por Buffer: con las dos cosas activas habría más posts por semana en la cuenta.
- **280 caracteres:** el título se corta en una palabra entera si no entra; el link y los hashtags se conservan.
- **Correcciones:** si después se corrige el título de una historia, el post ya encolado o publicado no cambia.

## 4. Pendiente de v2.1.0 que sigue igual

- Los límites por minuto viven en la memoria de cada instancia; los diarios están en Firestore.
- Política TTL de `mcp_submission_days` y `ai_quota`: pasos en [`docs/ops/firestore-ttl.md`](../../ops/firestore-ttl.md).
