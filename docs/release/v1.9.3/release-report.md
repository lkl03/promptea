# Promptea v1.9.3: reporte de la versión

Fecha: 2026-12-02. Rama `feat/v1.9.3-score-tiers`, un solo PR.

Lo pidió el dueño el 02/12, después de la 1.9.2: separar el puntaje de Agent-Ready en dos partes, una de señales básicas y otra de señales nuevas. El objetivo es que el 100 de Promptea frente al 83 de Vercel se lea justo.

**Pasan a la 1.9.4:** el Flujo v2 y el paquete npm. Esta versión tomó el número; el contenido planeado no cambió.

## 0. En una línea

El puntaje sigue siendo el mismo, pero ahora se lee en dos partes. Las señales básicas valen 52 puntos y son estándares que la web usa hace años. Las señales nuevas valen 48 y son convenciones para agentes de 2023 en adelante. Vercel saca 83: 97 en las básicas y 67 en las nuevas.

## 1. El problema

Con los mismos 21 chequeos, promptea.me sacaba 100 y vercel.com 83. Se leía como «Promptea es mejor sitio que Vercel», y no es lo que el número mide:

- Promptea saca 100 porque la 1.9.0 implementó todos los chequeos, incluidos los emergentes: WebMCP, Content-Signal, catálogo de IA con MCP y Agent Skills.
- Vercel cumple todo lo establecido y todavía no adoptó esas convenciones.

Un solo número no podía decir eso.

## 2. Las dos partes

La línea la marca la antigüedad y la adopción de cada convención, no su importancia (`CHECK_TIER` en `lib/agentReady/weights.ts`).

| Parte | Puntos | Chequeos |
| --- | --- | --- |
| Señales básicas | 52 | texto sin JS 12, semántica 6, meta 4, peso del HTML 3, JSON-LD 8, tipos de schema 7, Open Graph 5, robots.txt 3, sitemap 4 |
| Señales nuevas | 48 | negociación de markdown 10, gemelo `.md` 7, `rel=alternate` 3, catálogo de API 4, OpenAPI 3, MCP 5, WebMCP 2, Agent Skills 1, reglas para bots de IA 4, Content-Signal 3, `Link` headers 3, llms.txt 3 |

**Cómo se calcula:**

- Cada parte se puntúa de 0 a 100 sobre sus propios puntos (`tierScores` en `lib/agentReady/score.ts`).
- El total, los niveles y las auditorías guardadas no cambian.
- La separación se calcula a partir de los chequeos cada vez que se lee, así que las auditorías de antes de la 1.9.3 también la muestran.

**OpenAPI y las reglas para bots de IA quedaron en señales nuevas**, aunque OpenAPI existe desde hace años y los user-agents de IA desde 2023. Lo que mide el chequeo es otra cosa:

- en OpenAPI, publicar la descripción de la API donde un agente la encuentra (`/openapi.json` o el catálogo de RFC 9727);
- en los bots, tener reglas explícitas para cada bot de IA.

Las dos son prácticas de la era de los agentes.

## 3. Los sitios sugeridos, en dos partes

Escaneos del 02/12; los números de cada parte salen de los mismos chequeos de la 1.9.2.

| Sitio | Total | Básicas | Nuevas |
| --- | --- | --- | --- |
| promptea.me | 100 | 100 | 100 |
| developers.cloudflare.com | 95 | 93 | 96 |
| eterlab.co | 87 | 100 | 73 |
| vercel.com | 83 | 97 | 67 |
| stripe.com | 56 | 91 | 18 |

**Lectura:** en lo básico los cinco están entre 91 y 100. La diferencia está en las señales nuevas, que casi ningún sitio tiene todavía. Que Cloudflare saque 96 en las nuevas muestra que se pueden tener sin ser Promptea.

## 4. Dónde se ve

- **Resultado** (`components/agentReady/TierSplit.tsx`, dentro de `ScoreStage`): dos tarjetas bajo el nivel. Cada una tiene su puntaje, sus puntos, una barra y una línea sobre qué cubre. Al pasar el mouse por una se iluminan sus segmentos en el anillo.
- **Hallazgos:** el detalle de cada tarjeta dice a qué parte pertenece su chequeo.
- **Informe PDF:**
  - las dos tarjetas bajo el nivel;
  - la tabla de los 21 chequeos marca los nuevos;
  - el resumen por reglas dice dónde está la brecha cuando las básicas están en 80 o más y las nuevas quedan 20 puntos o más abajo;
  - el resumen con IA recibe `tiers` y la parte de cada chequeo. Tiene la instrucción de no presentar una brecha en señales nuevas como una debilidad del sitio y de nombrar las partes como lo hace la interfaz en cada idioma.
- **MCP:** `get_audit` y `recheck` devuelven `tiers`, y cada chequeo trae su `tier`.
- **«Qué mide el puntaje» y su gemelo markdown:** dice cuánto vale cada parte y marca los chequeos nuevos.
- **Preguntas frecuentes:**
  - nueva: «¿Por qué el puntaje tiene dos partes?»;
  - «¿La auditoría usa IA?» ahora dice dónde escribe la IA: solo el resumen del informe PDF, a partir de los números del escaneo.

## 5. Verificación

- `lib/__tests__/agentReady.tiers.test.ts` fija:
  - qué chequeo va en cada parte, y 52 + 48 = 100;
  - los puntajes de los cinco sitios sugeridos;
  - que la separación funciona con auditorías viejas;
  - qué se le dice al modelo y qué escribe el resumen por reglas;
  - los textos en los cuatro idiomas.
- `agentReady.mcp.spec.ts` verifica `tiers` en `get_audit`.
- **Navegador real** (puppeteer contra el server de desarrollo):
  - **vercel.com en español, escritorio:** 83, básicas 97 (50,5/52) y nuevas 67 (32/48). Al pasar el mouse por las nuevas se iluminan sus 12 segmentos. El informe muestra las dos partes y el resumen por reglas dice dónde está la brecha.
  - **stripe.com en inglés, 390 px:** 56, básicas 91 y nuevas 18. Las tarjetas se apilan.

## 6. Pasos del dueño

Ninguno nuevo. Siguen abiertos los de la 1.9.2:

- la alerta de presupuesto en Google Cloud;
- la regla de rate limit en el firewall de Vercel;
- confirmar las TTL `ACTIVE`.

## 7. Hotfix del mismo día

Después del deploy, el dueño pidió dos cosas: corregir el resumen con IA y sumar los sitios de Anthropic y OpenAI para probar el puntaje.

**Resumen con IA.** El primer resumen en producción tenía dos problemas, y cada uno tiene ahora una regla en el prompt:

- escribió «Las Señales básicas», con la mayúscula de la etiqueta de la interfaz: ahora nombra las partes en minúscula en medio de la frase;
- escribió «17 puntos abiertos» cuando eran 17,5: ahora escribe los números exactos, sin redondear.

**Sitios sugeridos.** Se suman `anthropic.com` y `openai.com`.

| Sitio | Total | Básicas | Nuevas |
| --- | --- | --- | --- |
| anthropic.com | 39 | 71 | 4 |
| openai.com | 35 | 63 | 4 |

- Los hallazgos se verificaron a mano con curl. Ninguna de las dos portadas tiene:
  - JSON-LD ni tipos de schema;
  - llms.txt;
  - catálogo de API;
  - reglas por bot de IA (robots.txt solo trae `User-agent: *`);
  - markdown a pedido.
- Sus sitios de documentación sí tienen señales para agentes: `docs.claude.com` saca 69 y `developers.openai.com` 56.
