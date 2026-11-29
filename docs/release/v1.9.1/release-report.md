# Promptea v1.9.1: reporte de release

**Agent-Ready como un recorrido, un informe ejecutivo que se guarda como PDF, Agent-Ready destacado en la home, y lo que mostró producción después de la 1.9.0.**

Fecha: 28/11/2026. Ocho PRs, uno por tema, más este. **Nada está mergeado ni desplegado, y no se tocó ninguna configuración de producción.**

## 0. Resumen

| PR | Etapa | Qué trae | Base |
| --- | --- | --- | --- |
| #69 | 1 | La home termina donde termina el footer (urgente) | `main` |
| #70 | 5 | Server card en `.well-known`, Agent Skills, WebMCP, imágenes decorativas, gemelo de `/blog`, 404 de markdown en `/blog/tech` | `main` |
| #71 | 6 | Documentación de la política TTL de Firestore | `main` |
| #75 | (hallazgo) | El cupo diario de escaneos ya no se cruza con una ráfaga | `main` |
| #72 | 2 | Agent-Ready: vuelta de UI, UX y motion | `main` |
| #73 | 3 | Informe ejecutivo exportable a PDF | #72 |
| #74 | 4 | Agent-Ready destacado en la home, con el lugar del video | #73 |
| Este | release | Versión 1.9.1, CHANGELOG, README y este reporte | `main` |

**Orden de merge:** #69, #70, #71 y #75 en cualquier orden; después #72, #73 y #74 en ese orden (al mergear cada uno, cambiar la base del siguiente a `main` antes de mergearlo); este al final.

Las siete ramas más esta se integraron en una rama local (`integration/v1.9.1`, sin subir) para verificar todo junto: **se integran sin conflictos** en ese orden. Los resultados de la sección 3 son de esa integración.

**Pasan a la 1.9.2** (decidido por el dueño el 28/11): el Flujo v2 (etapa 7) y el paquete npm (etapa 8). No se empezó ninguna de las dos.

## 1. Lo que decidió el dueño durante la sesión

| Tema | Decisión |
| --- | --- |
| Dirección de la vuelta de Agent-Ready | Las tres ideas juntas: el escaneo se convierte en el puntaje, los dos lectores como escenario principal, cartas y cierre tipo terminal |
| Cómo se genera el PDF | En el navegador (diálogo de impresión), con el resumen guardado en la sesión |
| Agent Skills y WebMCP | Entran los dos |
| Flujo v2 y paquete npm | Pasan a la 1.9.2 |

## 2. Qué se hizo, etapa por etapa

### Etapa 0. Puesta al día

`D:\Claude\promptea` estaba 9 commits atrás de `origin/main`, con el árbol limpio: se actualizó con `git pull --ff-only`. El worktree viejo `D:\Claude\promptea-v190` **no se borró**: espera la confirmación del dueño. Durante la sesión sirvió para capturar el "antes" y para comparar contra `main`; ya no hace falta.

### Etapa 1. El scroll de la home (#69)

- **Reproducido en producción**: unos 2.300 px vacíos debajo del footer, en los tres temas, a 375 y a 1280 px. También en `/blog` a 1280 px (160 px).
- **Causa**: no eran los fondos ni la tarjeta del newsletter (los dos son `position: fixed`). Cada post del feed de X lleva una fecha oculta para lectores de pantalla (`.sr-only`, posición absoluta), y la caja con scroll del feed no era su bloque contenedor. Esas cajas quedaban ubicadas contra la página y estiraban el documento.
- **Arreglo**: una línea de CSS (`position: relative` en la caja). Inyectando la regla en producción: 2.351 px de más pasan a 0.
- **Chequeo nuevo**: `scripts/release/scroll-end.mjs` falla si el documento es más alto que el final del footer y señala el elemento que lo estira.

### Etapa 2. Agent-Ready: UI, UX y motion (#72)

Misma función y mismos datos.

- **El escaneo se convierte en el puntaje.** Un anillo de 21 segmentos, uno por chequeo y tan largo como los puntos que vale; se llena durante el escaneo y el número se asienta en su centro. Con teclado es una sola parada (flechas, y Enter lleva a la carta del hallazgo).
- **Dos lectores, un escenario.** El sitio en vivo y lo que lee un agente, a todo el ancho, con una lente que se arrastra, se mueve con flechas o con tres botones.
- **El costo de leer la página** pasa a ser el titular.
- **Cartas de una línea**, con el detalle a demanda.
- **Cierre tipo terminal**, con el progreso del agente al lado.
- Guía de cinco pasos; las secciones de texto, plegadas.

Números: el resultado a 1280 px pasó de 4.206 a 3.020 px de alto (28% menos); la página en primera carga, de 2.438 a 1.147 px. **Sin dependencias nuevas**: JS 263 → 266 KB, CSS 19 → 22 KB, LCP igual (medido con `perf.mjs` contra un build de `main`).

Capturas del antes y el después en los tres temas: `docs/release/v1.9.1/shots/agent-ready/` (36 imágenes).

### Etapa 3. Informe ejecutivo en PDF (#73)

- Un botón en el resultado abre una hoja imprimible con la marca, el puntaje, el resumen ejecutivo, las prioridades, el plan y los 21 chequeos.
- El resumen lo escribe Claude por `lib/ai/claude.ts` (función `report`, 6 por visitante por día, Sonnet 5.5). **Costo estimado: USD 0,01 por informe**; con el tope de USD 90 alcanza para unos 9.000. Con Haiku 5.5 baja a USD 0,0005. Groq no se usa (ver `docs/ops/ai-budget.md`).
- Al modelo le llegan solo hechos derivados de la auditoría. **El texto de la página auditada no se le manda**, ni su dirección.
- Sin IA disponible el informe sale igual, con un resumen armado por reglas, y lo dice.
- Ejemplo generado por la prueba: `docs/release/v1.9.1/report/report-es.pdf`.

### Etapa 4. Agent-Ready en la home (#74)

Un bloque propio entre el cuadro de prompt y las noticias, con un marco 16:10. El video walkthrough se activa completando `lib/agentReady/walkthrough.ts`; el bloque mide lo mismo con la ilustración o con el video. No suma JavaScript a la home.

### Etapa 5. Lo que marcó producción (#70)

| Pendiente | Qué se hizo |
| --- | --- |
| Server card en `/.well-known/mcp/server-card.json` | Hecho. El escáner de Cloudflare valida la forma del borrador anterior (`serverInfo`, transporte, `capabilities`) y la spec mergeada (SEP-2127) usa otra; el documento lleva las dos. Verificado contra la guía y la card del propio escáner, no contra una corrida |
| Índice de Agent Skills | Hecho: `/.well-known/agent-skills/index.json` con `$schema` 0.2.0 y una skill real, `promptea-agent-ready` |
| WebMCP | Hecho en la home: atributos declarativos en el formulario y registro por script |
| `content.semantics` parcial en `/en` | Era un falso positivo del analizador: contaba las imágenes decorativas (`alt=""`) como imágenes sin alt. **Cambia la regla del puntaje para cualquier sitio** |
| Gemelo markdown de `/blog` | Hecho para `/es/blog` y `/en/blog` |
| DNS-AID | Solo explicado (abajo) |

**Bug encontrado de paso**: `/blog/tech` y `/blog/weekly` respondían 404 a quien pedía markdown. Está en producción hoy; lo corrige #70.

**DNS-AID.** Es un cambio de DNS, no de código. El escáner consulta registros `SVCB`/`HTTPS` en `_index._agents.promptea.me`, `_mcp._agents.promptea.me` y `_a2a._agents.promptea.me`, un `TXT` en `_index._agents`, y pide la zona firmada con DNSSEC. Ejemplo: `_mcp._agents.promptea.me. 3600 IN SVCB 1 www.promptea.me. alpn="mcp" port=443`. Recomendación: **no tocarlo por ahora**. El borrador de IETF (draft-mozleywilliams-dnsop-dnsaid-02) todavía no registra esos nombres, y el servidor MCP de Promptea es uno por auditoría, sin un endpoint fijo al que apuntar.

### Etapa 6. Política TTL de Firestore (#71)

`docs/ops/firestore-ttl.md` tiene los pasos exactos (consola o `gcloud`), cómo verificar y cómo deshacer. **No se aplicó**: es configuración de producción.

Diferencia con el pedido: hablaba de 14 días para las tres colecciones. En el código solo `agent_audits` vive 14 días; `agent_audit_quota` y `ai_quota` vencen a los 2 días. La política respeta la fecha que cada documento ya trae.

### Etapas 7 y 8

Pasan a la 1.9.2.

### Etapa 9. Prueba real del MCP

Contra el servidor local, con una auditoría real de wikipedia.org:

| Paso | Resultado |
| --- | --- |
| `claude mcp add --transport http promptea-audit <dirección>` (el comando de la página) | Agregado |
| `claude mcp list` | `promptea-audit … ✔ Connected` |
| `initialize`, `tools/list`, `get_audit` y `list_fixes` por JSON-RPC directo | Responden: las cinco herramientas, puntaje 32, nivel `invisible`, 17 arreglos en orden |
| Pedirle a Claude Code que llame `get_audit` y `list_fixes` | **No se pudo**: `OAuth session expired`. Falta que el dueño corra `claude` y `/login` |
| `claude mcp remove promptea-audit` | Sacado; la configuración quedó como estaba |

Es decir: Claude Code se conecta al servidor y el servidor responde bien al protocolo, pero la llamada conducida por el agente quedó sin hacer.

### Hallazgo: el cupo de escaneos (#75)

`npm run test:firestore` fallaba de forma intermitente (1 de 4 corridas en `main`). No era el test: con una ráfaga de reservas simultáneas Firestore aborta transacciones por el bloqueo del contador del día, y una reserva abortada deja pasar el escaneo. Una ráfaga podía superar el tope de 25 por visitante. **Viene de la 1.9.0.** Ahora las reservas de una instancia corren en fila: 6 de 6 corridas en verde.

## 3. Verificación (sobre la integración de todas las ramas)

| Chequeo | Resultado |
| --- | --- |
| `npm run lint` | En verde |
| `npm run typecheck` | En verde |
| `npm test` | **2.250 pasan**, 8 omitidos (son los del emulador), 106 archivos |
| `npm run test:firestore` | **8 de 8** |
| `npm run build` | En verde |
| `npm run seo:check` (build local) | **1.104 de 1.104** |
| `scripts/release/scroll-end.mjs` (build local, 20 rutas, Glass, 375 y 1280 px) | **40 de 40** |
| `scripts/release/audit.mjs` (build local) | **500 cargas, sin hallazgos** (CLS 0, sin desborde) |
| `scripts/release/a11y-check.mjs` (build local) | **133 pasan, 0 fallan** (3 avisos conocidos de contraste en Metro y Glass, decisión del dueño en la 1.8.5) |
| `scripts/release/i18n-qa.mjs` (build local) | **280 cargas, 0 fallos** |
| `scripts/release/agent-ready-qa.mjs` (servidor de desarrollo) | **38 de 38** |
| `scripts/release/agent-ready-report.mjs` (servidor de desarrollo) | **23 de 23** |

Registros: `docs/release/v1.9.1/logs/`.

Corridas anteriores, por rama: `scroll-end.mjs` en las cuatro homes más `/benchmarks`, `/blog` y `/prompts`, tres temas por cuatro anchos, 84 de 84 (rama de #69, servidor de desarrollo); `audit.mjs` 500 cargas sin hallazgos, `a11y-check.mjs` 133 de 133 e `i18n-qa.mjs` 280 cargas sin fallos (rama de #72, build).

## 4. Lo que quedó sin verificar

1. **Nada se probó en producción después de los cambios.** Todo corrió en local.
2. **Que isitagentready.com acepte la server card, el índice de skills y WebMCP.** Solo se puede correr con el sitio desplegado. Las formas salen de la documentación del escáner y de sus propios archivos.
3. **El puntaje propio de promptea.me después de los cambios.** Debería subir de 94 a 100 (3 puntos por semántica, 2 por WebMCP, 1 por skills), pero el auditor no escanea `localhost`.
4. **Una llamada real a Claude para el resumen del informe.** En local no hay clave. El camino con IA se probó con el proveedor simulado; el costo por informe y la calidad del texto son estimaciones.
5. **La llamada a `get_audit` y `list_fixes` conducida por Claude Code** (login vencido).
6. **Arrastrar y soltar con mouse y con dedo** en el tablero: no tiene prueba automática. La lógica de `@dnd-kit` no se tocó.
7. **Lectores de pantalla reales, Safari y Firefox.** Las pruebas corrieron en Chrome; se revisaron roles, nombres y foco.
8. **El marco de la home con un video real** (todavía no hay archivo).
9. **El gemelo de `/blog` con notas reales**: en local no hay base de datos; el formato con notas está cubierto por tests.
10. **El arreglo del cupo contra Firestore real**: solo con el emulador.
11. `scroll-end.mjs` sobre la integración corrió en un tema y dos anchos (contra el build tarda unos 17 s por página); la matriz completa de tres temas por cuatro anchos corrió solo en la rama de #69.

## 5. Lo que tiene que hacer el dueño

1. **Revisar y mergear** en el orden de la sección 0.
2. **Después del deploy**, correr contra producción: `BASE_URL=https://www.promptea.me npm run seo:check`, `node scripts/release/scroll-end.mjs --base=https://www.promptea.me`, un escaneo de promptea.me en `/agent-ready` y una corrida en isitagentready.com.
3. **Confirmar la política TTL** (`docs/ops/firestore-ttl.md`): se aplica con tres comandos o desde la consola.
4. **Confirmar si se borra** el worktree `D:\Claude\promptea-v190`.
5. **Renovar el login** de la CLI (`claude`, después `/login`) para cerrar la prueba del MCP.
6. **Opcional**: `AI_REPORT_MODEL=claude-haiku-5-5` en Vercel si se prefiere el informe a USD 0,0005 en lugar de USD 0,01.
7. Cuando esté el video walkthrough, completar `lib/agentReady/walkthrough.ts`.

## 6. Para la 1.9.2

- Flujo v2 (etapa 7) y paquete npm v0.1 (etapa 8), enteros.
- El cupo de escaneos todavía puede fallar abierto si la ráfaga llega repartida entre varias instancias a la vez (#75 lo explica).
- Detalle chico: la línea "0/3 imágenes con texto alternativo" de la vista de lectores sigue contando las decorativas como si les faltara alt; el puntaje ya no.
- `scroll-end.mjs` tarda unos 17 s por página contra un build de producción; convendría que no espere a que la red quede en silencio.

## 7. Después del merge: resultados en producción (29/11/2026)

El dueño pidió mergear todo, probar en producción y correr los pasos pendientes. Los ocho PRs se mergearon en el orden de la sección 0 (#73 y #74 necesitaron traer `main` a su rama después del squash del anterior; se verificaron con lint, typecheck y tests antes de mergear). Producción quedó en la 1.9.1.

| Prueba en producción | Resultado |
| --- | --- |
| `seo:check` | 1.522 de 1.522 (la primera corrida dio 1.521: un falso positivo del chequeo, corregido en #77) |
| `scroll-end.mjs` (4 homes, `/blog`, `/agent-ready`; 3 temas; 375 y 1280 px) | 42 de 42 |
| Auditoría propia de promptea.me | **100 de 100**, los 21 chequeos pasan (antes 94) |
| isitagentready.com | **Nivel 4, Agent-Integrated**. Pasan server card, Agent Skills, WebMCP, catálogo ARD, catálogo de API, markdown, señales de contenido. No pasan DNS-AID, A2A, OAuth, `auth.md` y búsqueda para agentes (ninguno aplica hoy a Promptea) |
| `/blog/tech` y `/blog/weekly` pidiendo markdown | 200 con HTML (antes 404) |
| Informe con IA | Funciona: Sonnet 5.5, resumen coherente con los datos. Costo medido de la primera llamada: USD 0,015 (sin caché; 2.491 tokens de sistema, 1.593 de entrada, 587 de salida) |
| Servidor MCP | Claude Code lo agrega y conecta; `get_audit` y `list_fixes` responden por JSON-RPC; se sacó de la configuración |

**Un problema encontrado y corregido (#77):** en la primera prueba Claude respondió bien y la validación rechazó la respuesta, así que el informe salió con el resumen por reglas. La validación ahora recorta lo que es solo largo y descarta prioridades sueltas en lugar de tirar toda la respuesta, y deja en el log el motivo cuando rechaza. Después del deploy el informe salió escrito por la IA.

**Pasos pendientes, hechos:**

- **Política TTL de Firestore** (proyecto `promptea-d9d73`): `ai_quota` y `telemetry_events` ya la tenían activa; se crearon las de `agent_audits` y `agent_audit_quota` (quedaron en estado `CREATING`, pasan a `ACTIVE` solas).
- **Worktree `D:\Claude\promptea-v190`**: borrado. Su único archivo propio, `.env.prod.off`, era una copia idéntica del `.env.local` del checkout principal.

**Sigue pendiente:**

- La llamada a las herramientas del MCP conducida por Claude Code: el login de la CLI sigue vencido (`claude`, después `/login`).
- Confirmar en uno o dos días que las dos políticas TTL nuevas figuran `ACTIVE` (`gcloud firestore fields ttls list --project=promptea-d9d73`).
- Detalles del texto que escribe la IA en español: trata de "usted" (el sitio usa voseo) y en una frase escribió "La site". Se puede ajustar en el prompt de sistema.
- El costo real por informe quedó arriba de la estimación (USD 0,015 la primera llamada, contra USD 0,014 estimado; con caché debería bajar a unos USD 0,01).
