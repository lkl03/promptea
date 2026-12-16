# v2.1.1: informe de la versión

Rama `feat/v2.1.1-mcp-lab`, 15/12/2026. Siete partes sobre v2.1.0.

## Qué se hizo

| Parte | Resultado |
| --- | --- |
| 1. Lema y compartir | «Tu hub diario de herramientas de IA» en todo el sitio (el `<title>` de la portada no cambia). Botón «Compartir esta sección» y soporte para `mcp.promptea.me`. |
| 2. MCP Lab | El creador pasa a ser un lienzo de bloques con arrastrar y soltar, tarjeta por herramienta, vista previa con resultado, código y prompt, y una guía de pasos. |
| 3. Directorio | Modal «¿Qué es un MCP?» con recorrido animado y lugar para un video. Clientes Gemini CLI y ChatGPT. Compatibilidad por cliente en tres niveles. 12 servidores más (20). Nueve están marcados «Probado por Promptea» en Claude Code, con registro en [`mcp-tests.md`](./mcp-tests.md). |
| 4. Portada | «¿Querés empezar fácil?» como tarjeta con más jerarquía y dictado por voz. |
| 5. Recursos y modelos | Guía «MCP explicado» y cinco términos de glosario en 4 idiomas. Seis modelos nuevos (GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Neon, Qwen4 Max, GLM-5.4 y MiniMax-M4), defaults al día en GPT, Qwen, GLM y MiniMax, y el resto revisado contra páginas oficiales: [`models-verification.md`](./models-verification.md). |
| 6. Blog → X | Implementado detrás de `BLOG_X_AUTOPOST`, apagado. |
| 7. Cierre | Versión 2.1.1, changelog en 4 idiomas, documentación y verificación. |

## Verificación

| Chequeo | Resultado |
| --- | --- |
| `npm run lint` | sin errores ni avisos |
| `npx tsc --noEmit` | limpio |
| `npx vitest run` | 136 archivos y 2744 tests en verde; 1 archivo salteado (emulador de Firestore) |
| `npm run build` | termina bien |
| `node scripts/release/mcp-e2e.mjs` (Chrome real contra `next start`) | 153 de 153 |
| MCPs con Claude Code 2.1.346 | 9 de 10 conectaron, listaron sus herramientas y respondieron una llamada de solo lectura |
| Capturas a 1440 y 390 | 12 pantallas en [`shots/`](./shots), sin scroll horizontal en ninguna |

No se probó:

- La grabación y transcripción real del dictado en la portada (el botón aparece y usa la ruta que ya existía).
- El post de Blog → X contra la API real de Buffer.
- La copia al portapapeles del botón de compartir en un navegador con permisos reales.
- La redirección de `mcp.promptea.me` en producción: se probó en local con el encabezado `Host`. El dominio ya responde, pero hasta el deploy de esta versión muestra el sitio de siempre.
- Los otros 11 servidores del directorio. `time` se probó y no instaló en la PC (`git` y `fetch` usan la misma dependencia); los demás piden una cuenta, una clave u otro programa. Ninguno dice «Probado por Promptea».

## Pendientes del dueño

- **Bio de X (@Promptea_me):** texto propuesto: «Your daily hub of AI tools: prompt analyzer, best AI for each task, MCP directory + MCP Lab, AI Daily and benchmarks. Free. promptea.me».
- **Blog → X:** decidir si se enciende y con qué modo (cola o al instante). Ver riesgos en [`costs.md`](./costs.md).
- **Video del explicador:** el modal ya acepta uno (`MCP_EXPLAINER_VIDEO` en `components/mcps/explainCopy.ts`). Propuesta: 40 a 60 segundos, los mismos cuatro pasos de la animación con una instalación real en Claude Code.
- **Modelos:** antes del 14/01/2027, cuando OpenAI apaga GPT-4.1, GPT-4o y GPT-4o mini, conviene otra revisión.
- **De v2.1.0, sin cambios:** política TTL y revisión nativa de pt y zh.

## Hecho fuera del repo

- `mcp.promptea.me` agregado al proyecto de Vercel y verificado. No hizo falta un registro DNS: el comodín `*` de la zona, que maneja Vercel, ya lo cubre.
- `NEXT_PUBLIC_MCP_SHARE_URL=https://mcp.promptea.me` en Production y Preview. Toma efecto en el próximo build de cada entorno.
- `MCP_REVIEW_SECRET` ya figura en Production y Preview.

## Servidores que no entraron al directorio

Notion (local), Sentry, Stripe, Supabase, Terraform, Hugging Face, Elasticsearch y Serena: su README no lista las herramientas o el repositorio cambió de lugar o quedó obsoleto. MarkItDown entró, con la aclaración de que necesita `pip install markitdown-mcp`.
