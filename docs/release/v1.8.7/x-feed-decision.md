# v1.8.7 — De dónde sale el feed de X

Fecha: 2026-11-16 · Decisión: **Buffer como fuente principal, oEmbed público de X como respaldo opcional, y la tarjeta con markup propio renderizada en el servidor.** Código: `lib/social/` y `components/home/XFeed.tsx`.

> **Actualizado en la v2.1.6 (2026-12-27).** La caché pasó de 2 a 6 horas y ahora es una sola para todo el sitio. El motivo y los números están en [Límite de Buffer e incidente del 20/12](#límite-de-buffer-e-incidente-del-2012-v216), al final.

## El problema

La tarjeta "Seguinos en X" (home y AI Daily) usaba un widget de Elfsight desde la v1.8.1. Antes se usaba el embed oficial de X, que dejó de renderizar. El widget de Elfsight:

- carga ~165 KB de JavaScript de un tercero en cada página con la tarjeta, más imágenes de `twimg.com`;
- está en el plan **gratis**: 200 vistas por mes. El 2026-11-16 llevaba 141/200 (se reinicia el 10/12). Al llegar al límite deja de mostrar posts, y Elfsight empuja a un plan pago;
- no se puede rastrear (el contenido no está en el HTML) ni funciona sin JavaScript;
- ya mostró errores propios en inglés en las tres versiones del sitio (v1.8.3).

## Lo que se evaluó (en el orden pedido)

| Opción | Costo | Robustez | Términos | Secretos | Mantenimiento | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| **Buffer API** (`api.buffer.com`, GraphQL) | US$0. El plan gratis incluye la API: 1 clave, 150 llamadas cada 15 min, 600 por día, 1.000 por mes por canal. Las comparten todas las claves y las conexiones MCP de la cuenta. El 2026-11-16 el uso de 30 días era 72/1.000. | Alta. API pública y documentada. Las publicaciones **enviadas** traen `text`, `sentAt` y `externalLink`, el enlace al post en X. Se verificó en solo lectura con la integración de Buffer: el último post enviado devolvió `externalLink: https://x.com/1683587543692877825/status/2121986625492160994`. | Uso propio de nuestros datos con la API oficial de Buffer. | Una clave de cuenta (`BUFFER_API_KEY`), solo en el servidor. | Ninguno: el dueño ya publica por Buffer, y la tarea `promptea-weekly-tweets` agenda 7 posts por semana. | **Elegida** |
| **oEmbed público de X** (`publish.x.com/oembed?url=…&omit_script=1`) | US$0, sin cuenta ni clave | Media. Se probó con un post real: devuelve JSON con autor y un `<blockquote>` con el texto y el **día** (sin hora). Los enlaces llegan acortados (`t.co`) y X pega el enlace a la palabra anterior. Leemos solo los datos y nunca cargamos `widgets.js`. | Es el endpoint público de X para embeber posts. Usamos sus datos con nuestro markup. | Ninguno | Alto: necesita una lista de URLs (`X_FEED_POST_URLS`) que alguien mantenga, y un cambio de variable necesita redeploy. | **Respaldo** si Buffer no está configurado o falla |
| **API de X** (pago por uso) | Hoy no hay plan gratis: créditos prepagos. Leer posts propios ("Owned Reads", `GET /2/users/{id}/tweets` con contexto de usuario) cuesta US$0,001 por post, deduplicado por día UTC. Con ~10 posts por día sale ~US$0,30 por mes. | Alta, es la fuente oficial. | Oficial | App de desarrollador, tokens de usuario (OAuth) y una tarjeta guardada con créditos y auto-recarga | Hay que crear la app y los tokens, comprar créditos y vigilar el saldo | **No por ahora.** Cuesta poco, pero exige alta de pago y tokens para algo que Buffer da gratis. Queda como alternativa si un día se publica en X sin pasar por Buffer. |
| Scraping de `x.com`, `syndication.twitter.com/srv/timeline-*`, Nitter / puentes RSS, cookies o tokens de la sesión del dueño en el servidor | — | Frágiles: X los rompe sin aviso | Contrarios a los términos de X o con credenciales personales en el servidor | — | — | **Descartadas** |

Precios de X leídos en docs.x.com/x-api/getting-started/pricing el 2026-11-16, en solo lectura. No se creó ninguna app, clave ni pago.

## Cómo quedó

- **Fuente enchufable** (`lib/social/feed.ts`): tipo `XPost { id, url, text, createdAt, dateOnly? }`. Fuentes en `lib/social/sources/buffer.ts` y `oembed.ts`, con `fetch` inyectado para los tests. El cableado está en `lib/social/server.ts`: Buffer → oEmbed → nada.
- **Caché** (v2.1.6): el resultado, tanto posts como falla, se guarda en el data cache de Next, con una entrada por ventana fija de 6 h, y lo comparten todas las páginas, rutas e idiomas. Son 4 llamadas por día, ~120 por mes. Hasta la v2.1.5 la ventana era de 2 h y este documento calculaba ~12 llamadas por día, pero eran hasta 24. La organización de Buffer se busca una vez por semana, o nunca si se define `BUFFER_ORGANIZATION_ID`.
- **Saneamiento**: solo enlaces de estado de `x.com`/`twitter.com`, reconstruidos en forma canónica (`https://x.com/<handle>/status/<id>`). El texto es plano: sin caracteres de control ni de dirección bidi, con 600 caracteres como máximo, y React lo renderiza como texto. Solo se convierten en enlace las URLs `https`, los `#hashtags` y las `@menciones`, y abren en una pestaña nueva con `rel="noopener noreferrer nofollow"`. No hay imágenes de terceros. Se muestran hasta 10 posts, del más nuevo al más viejo.
- **Tarjeta**: es un componente de servidor. Muestra la lista con fecha relativa localizada y un enlace "Ver en X" en cada post, una caja de altura fija (420 px) con scroll interno, y un botón principal relleno "Seguinos en X" junto a otro transparente con `@promptea_me`. El navegador no hace ningún pedido a X ni a terceros. Sin fuente, o si la fuente falla, la tarjeta muestra una frase y el botón al perfil, nunca un error.
- **Privacidad**: `/privacy` lo explica en los tres idiomas. Ninguna clave llega al navegador, a un log ni a una clave de caché.

## Qué tiene que hacer el dueño

1. **Crear la clave de Buffer** (la pestaña queda abierta): publish.buffer.com → Settings → API → **Personal Access → + New Key**. Copiá la clave.
2. **Cargarla en Vercel** → Settings → Environment Variables → `BUFFER_API_KEY` (Production y Preview, tipo Sensitive) → **Redeploy**. No hace falta nada más. `BUFFER_ORGANIZATION_ID` es opcional y ahorra una llamada por semana.
3. **Elfsight**: no hay suscripción paga que cancelar (plan gratis, 141/200 vistas). Después de desplegar la v1.8.7, borrá el widget "Untitled Twitter Feed" desde dash.elfsight.com → My Apps (pestaña abierta) para que nadie lo vuelva a cargar. No es urgente: la v1.8.7 ya no lo pide.

Sin la clave, la tarjeta funciona igual y muestra el CTA al perfil.

## Límite de Buffer e incidente del 20/12 (v2.1.6)

**El límite.** El plan gratis permite 1.000 pedidos cada 30 días. Los comparten la clave del sitio y todas las conexiones MCP de la cuenta, así que lo que gasta el sitio se lo saca a la rutina que agenda los tweets.

**Qué pasó.** El domingo 2026-12-20 la rutina `promptea-weekly-tweets` recibió un 429 porque el cupo estaba agotado. No se programó ningún tweet y nadie recibió un aviso.

**Por qué el sitio gastaba el doble.** Next arma la clave de `unstable_cache` con el texto compilado de la función. El bundler compila `lib/social/server.ts` una vez para las páginas y otra para las rutas, con nombres distintos, así que `/api/x-feed` y las páginas de AI Daily tenían cada una su caché de 2 h. En los logs de producción, entre el 26/12 06:31 y el 27/12 06:31 UTC, hubo 24 líneas `[x-feed]`: 12 de `/api/x-feed` y 12 del blog. Además, sin `BUFFER_ORGANIZATION_ID` cada refresco hacía un segundo pedido que no dejaba línea, porque una función cacheada dentro de otra nunca lee su caché.

| | Antes | v2.1.6 |
| --- | --- | --- |
| Feed de X | hasta 24 por día (48 sin `BUFFER_ORGANIZATION_ID`) | 4 por día |
| Búsqueda de la organización | con cada refresco, si falta la variable | 1 por semana, si falta la variable |
| Control de tweets del aviso diario | no existía | 1 por día, de lunes a sábado |
| En 30 días | ~720 (~1.440) | ~150 |

Aparte, cada deploy suma hasta 1 pedido (el build genera `/api/x-feed`), y cada nota que se anuncia en X suma otro si `BLOG_X_AUTOPOST` está prendido.

**Si Buffer falla.** La falla se guarda hasta la ventana siguiente y no se reintenta en cada visita. Mientras tanto la tarjeta muestra los últimos posts buenos de los 7 días anteriores, leídos de la misma caché. La primera visita de cada ventana espera la respuesta de Buffer (6 segundos como máximo). El JSON de `/api/x-feed` también se regenera cada 6 h, así que un post nuevo puede tardar unas 12 h en aparecer en la barra lateral.

**Cómo controlarlo.** Vercel → promptea → Logs, producción, buscar `[x-feed]`: tienen que ser 4 líneas por día, más una por deploy. El control de tweets deja una línea `[x-schedule]`.
