# Hilo de lanzamiento de Agent-Ready en X

Un hilo de 6 tweets en @Promptea_me, programado en Buffer para el **martes 1/12/2026 a las 12:30 (ART)**. El dueño lo aprobó el 29/11/2026. Es un hilo y no 6 tweets sueltos porque la semana del 30/11 ya tenía los 7 tweets de la rutina semanal (`weekly-tweets-routine.md`) y el plan de Buffer admite 10 posts programados. En Buffer, un hilo cuenta como un solo post.

El tweet suelto del viernes 4/12 que escribió la rutina sobre Agent-Ready ("AI agents read websites now…") queda como recordatorio.

## Enlaces y medición

Los tweets 1 y 6 llevan el mismo enlace, con el formato de `lib/analytics/utm.ts` (el tipo es `feature`):

```
https://www.promptea.me/en/agent-ready?utm_source=x&utm_medium=social&utm_campaign=tweets-2026-11-30&utm_content=feature
```

El resultado se ve en Vercel → Analytics → UTM Parameters, campaña `tweets-2026-11-30`, `utm_content=feature`. Esa misma fila suma el tweet de `/flow` del lunes y el de Agent-Ready del viernes. Para separar el hilo, se filtra la página `/en/agent-ready` y el día 1/12.

## Números y de dónde salen

- "Most agents fetch HTML and do not run JavaScript": está en el texto de la propia página.
- 12 pedidos, 21 chequeos, 6 categorías, sin IA en el puntaje, 14 días, Claude Code, Codex y Cursor: `docs/release/v1.9.0/release-report.md`, sección 2.
- promptea.me pasó de 68 a 100: 68 en la v1.9.0 (sección 1), 94 después de esa versión y 100 en producción el 29/11 (`docs/release/v1.9.1/release-report.md`, sección 7).
- isitagentready.com pasó de 25 (Nivel 1) al Nivel 4: v1.9.0, sección 1, y v1.9.1, sección 7. El puntaje numérico del Nivel 4 no está registrado en el repo, así que el hilo no lo da.

## Capturas

Se sacaron de producción el 29/11/2026: inglés, tema Glass, 1280 px a 2x. El popup del newsletter quedó oculto y el id privado de la auditoría aparece tapado como `<your-audit-id>`. Las capturas 1, 2, 3 y 6 son de un escaneo de promptea.me. La 4 y la 5 son de example.com (el dominio de ejemplo de IANA), porque promptea.me no tiene nada para arreglar. Las capturas están en `agent-ready-launch/`.

| # | Captura | Qué muestra |
| --- | --- | --- |
| 1 | `1-canvas.jpg` | El lienzo: "Is your site ready for AI agents?" |
| 2 | `2-scanning.jpg` | El escaneo en vivo: los 12 pedidos y el anillo de 21 |
| 3 | `3-readers.jpg` | "Same page, two readers" y el costo: HTML ~37.621, texto ~2.177, markdown ~386 tokens |
| 4 | `4-plan.jpg` | Los hallazgos con sus puntos y un plan de 3 arreglos |
| 5 | `5-agent.jpg` | "Let your agent fix it": Claude Code, Codex, Cursor y el avance 0/20 |
| 6 | `6-promptea-100.jpg` | promptea.me, 100 de 100, los 21 chequeos aprobados |

## Los textos

El largo cuenta cada URL como 23 caracteres, igual que X.

**1/6 (277)**

```
AI agents already visit your site. Most of them fetch the HTML and never run JavaScript.

So what do they actually read?

Agent-Ready, new on Promptea: drop in a URL, get a score out of 100 and a fix plan. Free, no account.

https://www.promptea.me/en/agent-ready?utm_source=x&utm_medium=social&utm_campaign=tweets-2026-11-30&utm_content=feature

#AI #AItools #BuildInPublic
```

**2/6 (223)**

```
How it works:

• 12 requests to your site
• 21 deterministic checks, no AI in the scoring
• 6 areas: text without JavaScript, markdown, structured data, API and MCP, bot access, discovery

Same site, same score, every time.
```

**3/6 (195)**

```
Same page, two readers.

Left: what a person sees.
Right: what an agent reads.

Below, what it costs to read in tokens: the raw HTML, the text alone and the markdown version, if the site has one.
```

**4/6 (163)**

```
Each finding shows how many points it's worth.

Drag the ones you care about into a plan and put them in order.

That order is what your coding agent follows next.
```

**5/6 (252)**

```
Then the scan doesn't end at a report.

The audit is saved for 14 days with its own MCP server. One command connects Claude Code, Codex or Cursor.

Your agent reads each fix with its code and an acceptance test, implements it in your repo and rechecks.
```

**6/6 (209)**

```
We ran it on promptea.me first and applied its own fixes:

• Agent-Ready: 68 → 100
• Cloudflare's isitagentready.com: 25 (Level 1) → Level 4

Check yours:

https://www.promptea.me/en/agent-ready?utm_source=x&utm_medium=social&utm_campaign=tweets-2026-11-30&utm_content=feature

#AI #AItools #ClaudeAI #SaaS
```
