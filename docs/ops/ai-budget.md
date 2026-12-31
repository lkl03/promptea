# Claude en Promptea: tope de gasto y costos (v1.8.9)

Cómo se usa la API de Anthropic sin pasar nunca de USD 100 por mes, qué cuesta cada uso y qué tiene que configurar el dueño.

## 1. Dónde se usa Claude

| Uso | Ruta | Modelo por defecto | ¿Desde cuándo? |
| --- | --- | --- | --- |
| Planificar el **Flujo de prompts** | `POST /api/flow` | Claude Haiku 5.5 (`claude-haiku-5-5`) | v1.8.9 |
| Reescribir el prompt optimizado (refinador) | `POST /api/analyze` | Claude Haiku 5.5, como respaldo de Groq | v1.8.0 |
| Segunda opinión del puntaje (juez, opcional) | `POST /api/analyze` | el mismo de la cadena | v1.8.0, apagado salvo `PROMPT_JUDGE_ENABLED=1` |
| Resumen ejecutivo del **informe de Agent-Ready** | `POST /api/agent-ready/report` | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | v1.9.1 |
| Sugerir las tools en el **creador de MCPs** | `POST /api/mcps/suggest` | Claude Haiku 5.5 (`AI_MCP_MODEL`) | v2.1.0 |

Todas pasan por `lib/ai/claude.ts`, que es el único código que llama a la API. El ruteo de cada paso del flujo a "la mejor IA" **no** usa Claude: lo hace el matcher determinístico de "Elegir la mejor IA".

## 2. Cómo funciona el tope

1. **Clave**: sin `ANTHROPIC_API_KEY` no hay llamadas; con `AI_FEATURES_ENABLED=0` tampoco (interruptor de apagado).
2. **Reserva del peor caso** antes de llamar (`lib/ai/pricing.ts`): cada byte de entrada se cuenta como un token de escritura de caché (la tarifa de entrada más cara) y se suma el `max_tokens` completo de salida (incluye el razonamiento). Un token nunca es menos de un byte, así que el costo real siempre queda por debajo.
3. **Una transacción de Firestore** (`lib/ai/budgetStore.ts`) lee el mes, el día y el contador del visitante y solo reserva si nada se pasa:
   - mes: `AI_MONTHLY_BUDGET_USD` × `AI_BUDGET_SAFETY_RATIO` (por defecto 100 × 0,9 = **USD 90**);
   - día: `AI_DAILY_BUDGET_USD` (por defecto USD 90 ÷ 15 = **USD 6**), para que un día raro no se coma el mes;
   - visitante (hash del IP, nunca el IP) por día UTC: **12 flujos** (`AI_USER_DAILY_LIMIT`), **40 reescrituras** (`AI_REFINE_USER_DAILY_LIMIT`) y **6 resúmenes de informe** (`AI_REPORT_USER_DAILY_LIMIT`). Desde v2.0.0 también **30 reescrituras de un paso del flujo** (`AI_FLOW_STEP_USER_DAILY_LIMIT`), y desde v2.1.0 **5 sugerencias de tools** (`AI_MCP_TOOLS_USER_DAILY_LIMIT`). Desde v2.2.0, **10 llamadas de «Probar los dos prompts»** (`AI_PROMPT_TEST_USER_DAILY_LIMIT`), que son 5 pruebas porque cada prueba corre dos prompts;
   - función, para todos juntos por día UTC (v2.1.0): **300 sugerencias de tools** (`AI_MCP_TOOLS_DAILY_LIMIT`), así muchos visitantes juntos no gastan el día que comparten las demás funciones. Desde v2.2.0, también **400 llamadas de «Probar los dos prompts»** (`AI_PROMPT_TEST_DAILY_LIMIT`, 200 pruebas): la prueba más grande que acepta el endpoint reserva unos USD 0,0034, así que el tope del día es de USD 0,67 como mucho, y una prueba típica cuesta unos USD 0,0005. El contador está en el documento del día, que la reserva ya lee.
4. **Liquidación** después de la respuesta: se reemplaza la reserva por el costo real que informa `response.usage`. Si Anthropic contestó con error (4xx, 429, 5xx, 529) se devuelve todo, porque no se factura. Si fue un timeout o se cortó la conexión, **queda cobrada la reserva**, porque Anthropic pudo haberla procesado. El libro mayor solo puede contar de más.
5. **Falla cerrado**: si Firestore no está configurado o la transacción falla, no se llama a Claude.
6. **Sin IA para bots**: los crawlers y clientes automatizados (User-Agent) y los pedidos sin cabecera `Origin` reciben el plan básico. `/api/flow` además rechaza pedidos de otros sitios y limita a 6 por minuto por cliente.
7. **Cada llamada** va sin reintentos del SDK, con timeout (25 s el flujo, 10 s el refinador), `max_tokens` acotado (3.500 el flujo, 4.096 el refinador, 400 el juez) y el prompt de sistema estático marcado para caché.

Cuando se corta, la app sigue funcionando: el Flujo muestra el plan básico del motor y un aviso, y el analizador devuelve su versión determinística.

Periodos en UTC, como la facturación de Anthropic. El mes nuevo empieza en cero solo.

## 3. Costos (precios de la API de Anthropic, verificados el 22/11/2026)

| Modelo | Entrada | Salida | Lectura de caché | Escritura de caché (5 min) |
| --- | --- | --- | --- | --- |
| Claude Haiku 5.5 | USD 0,10 / MTok | USD 0,50 / MTok | USD 0,01 | USD 0,125 |
| Claude Sonnet 5.5 | USD 2 / MTok | USD 10 / MTok | USD 0,10 | USD 2,50 |
| Claude Opus 5.5 | USD 4 / MTok | USD 20 / MTok | USD 0,20 | USD 5 |

Haiku 5.5 cobra USD 0,50 / 2,50 si el prompt supera 100.000 tokens; Promptea limita la tarea a 4.000 caracteres, muy por debajo.

**Por flujo (Haiku 5.5, estimado):** ~1.100 tokens de sistema (en caché después del primer pedido de cada 5 minutos), ~300 de tarea y reglas, ~1.500–2.500 de salida. **≈ USD 0,001 por flujo**; el peor caso que se reserva es ≈ USD 0,0025.

| Con USD 90 al mes alcanza para | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
| --- | --- | --- | --- |
| Flujos (≈ 2.000 tokens de salida) | ~80.000 | ~4.000 | ~2.000 |
| Reescrituras del analizador (≈ 600 de salida) | ~150.000 | ~9.000 | ~4.500 |
| Resúmenes de informe (≈ 650 de salida) | ~180.000 | ~9.000 | ~4.500 |

**Por informe de Agent-Ready (Sonnet 5.5, estimado, v1.9.1):** ~1.800 tokens de sistema (las reglas y el catálogo de los 21 chequeos, en caché después del primer pedido de cada 5 minutos), ~1.300 de hechos de la auditoría y ~650 de salida. **≈ USD 0,01 por informe** (USD 0,014 el primero de cada ventana de caché). Con Haiku 5.5 (`AI_REPORT_MODEL=claude-haiku-5-5`) baja a ≈ USD 0,0005. Es una estimación a partir de los tamaños del prompt: no se midió contra la API real.

Dos cosas acotan ese gasto además del tope general: el resumen escrito con IA **se guarda en la sesión** de la auditoría (uno por idioma), así que reabrir el informe no vuelve a llamar al modelo hasta que el sitio se re-escanea; y cada visitante tiene 6 por día.

**Qué recibe el modelo:** solo hechos derivados de la auditoría (puntaje, nivel, stack, puntos por categoría, y de cada chequeo su id, estado, puntos, código de resultado y los valores numéricos de su evidencia). **No recibe** el texto de la página auditada, ni su título, ni sus encabezados, ni su dirección. La respuesta se valida contra un esquema y contra la propia auditoría; si no pasa, el informe usa el resumen armado por reglas y lo dice.

**Por qué Sonnet acá y no Haiku:** es un texto corto que alguien reenvía a su equipo o a su cliente, y un centavo por informe entra holgado en el tope. Si el volumen crece, `AI_REPORT_MODEL` lo cambia sin tocar código. **Groq no se usa** para esto: el ahorro frente a Haiku sería de décimas de centavo, y sumaría un segundo proveedor fuera del libro mayor de gasto.

Con el tráfico real de noviembre (~400 visitantes por semana, ~25 análisis por semana) el gasto esperado es **menos de USD 1 por mes**. El tope existe para el caso raro (un pico, un bot que pasa los filtros), no para el uso normal.

**Por sugerencia de tools en el creador de MCPs (Haiku 5.5, v2.1.0):** ~2.800 bytes de sistema (en caché), ~840 de esquema, la idea (1.200 caracteres como mucho) y ~900 tokens de salida. **≈ US$0,0005 por sugerencia**; el peor caso que se reserva es ≈ US$0,0017. Con el tope de 300 por día, el creador no pasa de ≈ US$0,50 por día. Detalle por visita en [`docs/release/v2.1.0/costs.md`](../release/v2.1.0/costs.md).

**Por qué Haiku 5.5:** dividir una tarea en pasos y escribir prompts claros es trabajo de redacción estructurada, no de razonamiento difícil, y la salida va validada contra un esquema. Haiku cuesta 20 veces menos que Sonnet en salida. Sonnet 5.5 queda como opción (`AI_FLOW_MODEL=claude-sonnet-5-5`) si la calidad no alcanza; Opus no se justifica para esto.

## 4. Dónde más aporta la IA (propuesta)

1. **Refinador del analizador con Claude primero** (`REFINER_PROVIDERS=anthropic,groq`): hoy Claude es solo respaldo de Groq (`llama-3.3-70b`). Con Haiku 5.5 la reescritura cuesta ≈ USD 0,0005 y sigue pasando por el control de calidad. Es la mejora más directa de la función más usada.
2. **Juez para análisis de baja confianza** (`PROMPT_JUDGE_ENABLED=1`): 400 tokens de salida como máximo, solo cuando el motor duda.
3. Más adelante: preguntas de seguimiento con IA en "Elegir la mejor IA", o un flujo que se pueda "afinar" (regenerar un paso). Cada una sumaría una `feature` al libro mayor con su propio cupo por visitante.

## 5. Qué tiene que hacer el dueño

1. **Crear la clave** en console.anthropic.com → API keys, idealmente en un **workspace propio para Promptea**.
2. **Segunda barrera:** en la consola de Anthropic, poner un **límite de gasto mensual** a ese workspace (por ejemplo USD 100) y, si está disponible, una alerta de uso al 50 % y al 80 %. Así, aunque hubiera un error en el código, Anthropic corta antes.
3. **Cargar en Vercel** (Settings → Environment Variables, entorno Production, tipo Sensitive): `ANTHROPIC_API_KEY`. Opcionales, con sus valores por defecto: `AI_MONTHLY_BUDGET_USD=100`, `AI_BUDGET_SAFETY_RATIO=0.9`. Después, **Redeploy**.
4. **Opcional:** en Firestore, una política TTL sobre el campo `expiresAt` de la colección `ai_quota`, para que los contadores diarios por visitante se borren solos. Pasos exactos, junto con las colecciones de Agent-Ready: [firestore-ttl.md](./firestore-ttl.md).
5. **Mirar el gasto:** `curl -H "Authorization: Bearer <ROUTINE_HEALTH_SECRET>" https://www.promptea.me/api/internal/ai/usage`. La factura real está en la consola de Anthropic; el número de Promptea es igual o mayor.

## 6. Datos que se guardan

- `ai_budget/{AAAA-MM}`: gasto en micro-dólares, pedidos, tokens (entrada, salida, caché) por función y por modelo. `ai_budget/{AAAA-MM}/days/{AAAA-MM-DD}`: gasto y pedidos del día, y desde v2.1.0 los pedidos por función (`byFeature.{función}.requests`).
- `agent_audits/{id}.reports.{idioma}` (v1.9.1): el resumen ejecutivo escrito con IA para el informe de esa auditoría, con el modelo y la fecha del escaneo que describe. Vence con la auditoría (14 días) y se borra si el sitio se re-escanea.
- `ai_quota/{día}_{función}_{hash}`: un contador por visitante (hash SHA-256 truncado del IP, el mismo de los límites de `/api/analyze`), con `expiresAt` a los 2 días.
- **No** se guarda la tarea, el prompt ni el plan. Anthropic procesa el texto según su política de la API.
