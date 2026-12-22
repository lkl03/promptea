# v2.1.3 — informe

Fecha: 2026-12-22.

## Qué cambia

| Tema | Estado |
| --- | --- |
| «Probado por Promptea» | De 9 servidores en Claude Code a 13 de 20 en Claude Code y Codex CLI. Registro: [`mcp-tests.md`](./mcp-tests.md). La ficha dice en qué clientes y cuándo, y aclara que no es una auditoría de seguridad. |
| Script de prueba | `scripts/release/mcp-clients.mjs` repite la prueba con la config que muestra el directorio. |
| Dictado | Arreglado: si se cancelaba mientras el navegador pedía permiso, el micrófono se abría y empezaba a grabar igual. |
| MCP Lab en tablets | Arreglado: entre 760 y 1099 px, la columna de bloques tapaba la vista previa y sus clics. |
| Directorio | `git` suma `git_diff_summary`; `chrome-devtools` pasa a 38 herramientas. |

## Qué se probó

- **Dictado en la portada:** en Chrome, con una frase grabada, de punta a punta en producción: graba, transcribe y pasa el texto al prompt.
- **Motor de Safari (WebKit):** 16 páginas en desktop, iPhone y iPad, sin errores ni desbordes; diálogo, Lab y analizador.

## Qué quedó sin probar

- **Un celular físico y el Safari de Apple.** WebKit de Playwright en Windows es el mismo motor, pero no trae micrófono: el dictado en Safari no se probó.
- **Firefox:** el de Playwright no arranca en esta PC.
- **Siete servidores MCP:** piden cuenta, clave o Docker, o no arrancaron. Detalle en el registro.
