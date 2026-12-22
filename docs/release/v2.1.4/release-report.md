# v2.1.4 — informe

Fecha: 2026-12-22.

## Qué cambia

Antes, cada MCP enviado quedaba en espera hasta que una persona lo aprobara. Ahora pasa controles automáticos y se publica en el momento en «Hechos por la comunidad».

## Qué se controla

| Control | Qué evita |
| --- | --- |
| Repositorio público con README que hable de MCP | Envíos vacíos o de otra cosa |
| El paquete, la imagen o la URL figura en el README de la rama principal | Usar un repositorio conocido con un paquete o un servidor ajeno |
| El paquete existe, no está dado de baja y es del mismo dueño de GitHub | Paquetes inventados o de otro |
| Sin reportes de malware en OSV para esa versión | Paquetes maliciosos conocidos |
| Solo npx, bunx, uvx o docker, sin consola ni montajes de disco | Comandos que escondan otra cosa |
| Texto sin instrucciones para la IA | Prompt injection en la descripción o las herramientas |
| Nombre distinto al de un servidor verificado | Suplantación |

Se repiten todos los días. Lo que deja de pasar sale del directorio. Si un servicio no responde, no se publica ni se saca nada.

## Qué no se controla

**Nadie lee el código.** Un paquete nuevo con malicia que todavía nadie reportó puede pasar. Por eso la ficha avisa que Promptea no revisó el código, lleva la etiqueta «Comunidad», no se indexa en buscadores y se puede reportar.

## Qué se probó

- Con servicios reales: 19 de los 20 servidores verificados pasan. El otro, MarkItDown, usa un programa ya instalado, que no se puede controlar. Siete envíos tramposos, los siete rechazados.
- Tests nuevos de cada control, del envío y del control diario.
- `mcp-e2e.mjs`: rechazo con motivo, publicación, sección, filtro, y salida y vuelta con el control diario.

## Límites

- Quedan afuera los servidores que se instalan clonando el repositorio (`node archivo.js`, `python script.py`): tienen que publicar un paquete o una imagen.
- El control diario usa `CRON_SECRET`, que ya usa la alerta de rutinas.
- Costo: una lectura más por envío y, por día, una por cada envío guardado (máximo 550) y una escritura por cada uno controlado (máximo 60).

## Volver atrás

Revertir el merge. Lo ya publicado sigue visible: la versión anterior también muestra los `approved`.
