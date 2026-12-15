# Política TTL de Firestore: que los documentos vencidos se borren solos

Estado al 14/12/2026: **aplicada** en las cinco colecciones de abajo (`agent_audits`, `agent_audit_quota`, `ai_quota` y `telemetry_events` ACTIVE; `mcp_submission_days` creada el 14/12 con el OK del dueño, en CREATING hasta pasar a ACTIVE). Los pasos quedan para un proyecto nuevo o para deshacerla.

## Qué resuelve

Cuatro colecciones guardan documentos con fecha de vencimiento. El código ya los trata como vencidos (una auditoría vencida responde "no existe"; un contador de otro día no se lee), pero **nadie los borra**: se acumulan para siempre. Una política TTL hace que Firestore los borre solo.

| Colección | Qué guarda | Campo | Vence |
|---|---|---|---|
| `agent_audits` | Una auditoría de Agent-Ready: resultado, plan y progreso | `expiresAt` | 14 días después de crearse (`SESSION_TTL_DAYS` en `lib/agentReady/session.ts`) |
| `agent_audit_quota` | Contador diario de escaneos por visitante (hash del IP) y total del día | `expiresAt` | 2 días después del último escaneo contado (`lib/agentReady/store.ts`) |
| `ai_quota` | Contador diario de pedidos a la IA por visitante y función | `expiresAt` | 2 días después del día del contador (`lib/ai/budgetStore.ts`) |
| `mcp_submission_days` | Contador diario de envíos al directorio de MCPs, total y por visitante (v2.1.0) | `expiresAt` | 3 días después del último envío del día (`lib/mcps/server.ts`) |

En las cuatro, `expiresAt` se escribe como **Timestamp** de Firestore, que es el tipo que la política TTL exige. No hace falta cambiar código.

`telemetry_events` también escribe `expiresAt` (`lib/telemetry/server.ts`). Queda fuera de este cambio; conviene revisar en la consola si ya tiene política y, si no, sumarla con el mismo comando.

## Cómo funciona una política TTL (lo que hay que saber)

- Se define por **grupo de colección + campo**. Firestore borra cada documento cuyo campo ya pasó.
- **No es inmediata**: el borrado ocurre normalmente dentro de las 24 horas posteriores al vencimiento. Por eso el código sigue verificando la fecha; la política es limpieza, no control de acceso.
- Los borrados por TTL **se cobran como borrados comunes**. Con el volumen actual (cientos de documentos por día como mucho) entra en la capa gratuita.
- No borra subcolecciones. Ninguna de estas cuatro las tiene.
- Al activarla, la política pasa por el estado `CREATING` (minutos u horas) antes de `ACTIVE`, y ahí empieza a borrar también el atraso acumulado.
- Se puede desactivar en cualquier momento. **Lo ya borrado no se recupera.**

## Antes de aplicar: comprobar que nada vigente se borre

Lo único que se borraría son documentos con `expiresAt` en el pasado. Para confirmarlo, en la consola de Firebase → Firestore → cada colección, filtrar por `expiresAt` menor que ahora y revisar que sean auditorías de hace más de 14 días y contadores de días anteriores.

## Aplicar

Opción A, por consola (recomendada si es la primera vez):

1. Consola de Google Cloud → Firestore → **Tiempo de vida (TTL)** → **Crear política**.
2. Grupo de colección: `agent_audits`. Campo de marca de tiempo: `expiresAt`. Crear.
3. Repetir con `agent_audit_quota`, `ai_quota` y `mcp_submission_days`.

Opción B, con `gcloud` (PowerShell). Reemplazar `PROYECTO` por el id del proyecto de Firebase (el `project_id` de la cuenta de servicio de Promptea):

```powershell
gcloud firestore fields ttls update expiresAt --collection-group=agent_audits --enable-ttl --project=PROYECTO --async
```

```powershell
gcloud firestore fields ttls update expiresAt --collection-group=agent_audit_quota --enable-ttl --project=PROYECTO --async
```

```powershell
gcloud firestore fields ttls update expiresAt --collection-group=ai_quota --enable-ttl --project=PROYECTO --async
```

```powershell
gcloud firestore fields ttls update expiresAt --collection-group=mcp_submission_days --enable-ttl --project=PROYECTO --async
```

Hace falta el permiso `datastore.indexes.update` (rol *Cloud Datastore Index Admin* u *Owner*).

## Verificar

```powershell
gcloud firestore fields ttls list --project=PROYECTO
```

Las tres tienen que figurar con `ttlConfig.state: ACTIVE` (al principio `CREATING`). A las 24 a 48 horas, repetir el filtro de "Antes de aplicar": no deberían quedar documentos vencidos de más de un día.

## Deshacer

```powershell
gcloud firestore fields ttls update expiresAt --collection-group=agent_audits --disable-ttl --project=PROYECTO
```

Lo mismo para las otras dos. Desactivar frena los borrados futuros; no restaura nada.

## Opcional: sacar el índice de `expiresAt`

Firestore indexa cada campo por defecto, y un índice sobre un campo de tiempo que siempre crece concentra escrituras. Ninguna consulta de Promptea filtra ni ordena por `expiresAt` (revisado el 28/11/2026), así que se puede eximir el campo del índice automático en Firestore → Índices → Campo único → Agregar exención. Con el volumen actual no hace diferencia; es higiene.

## Por qué no está en `firestore.indexes.json`

Se podría declarar en `fieldOverrides` con `"ttl": true` y aplicar con `firebase deploy --only firestore:indexes`. No se hizo porque ese archivo hoy declara un solo índice y un deploy desde él ofrece borrar los índices de producción que no figuran ahí. Antes de pasar a ese camino hay que traer los índices reales al archivo (`firebase firestore:indexes`).
