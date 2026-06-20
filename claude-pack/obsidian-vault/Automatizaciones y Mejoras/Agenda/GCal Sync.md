# SincronizaciÃ³n Google Calendar

Sync bidireccional entre la carpeta `AGENDA/` del Vault y Google Calendar, implementado en `gcal-sync.ps1`.

---

## Arquitectura

```
gcal-sync.ps1
â”œâ”€â”€ OAuth2 (Google API)
â”‚   â”œâ”€â”€ Primera vez: abre navegador â†’ autoriza â†’ guarda refresh_token en gcal-token.json
â”‚   â””â”€â”€ Siguientes: refresh automÃ¡tico silencioso
â”œâ”€â”€ PULL: GCal â†’ ficheros gcal-YYYY-MM-DD-*.md
â””â”€â”€ PUSH: ficheros agenda-local â†’ eventos en GCal (con color asignado)
```

**Archivos:**
- Script: `AGENDA\gcal-sync.ps1`
- Token: `AGENDA\gcal-token.json` âš ï¸ **NO compartir / NO subir a git** (contiene refresh_token)

---

## Uso

```powershell
# Sync completo (30 dÃ­as por defecto)
powershell.exe -ExecutionPolicy Bypass -File "...\gcal-sync.ps1"

# Sync ventana personalizada
powershell.exe -ExecutionPolicy Bypass -File "...\gcal-sync.ps1" -DiasAnticipacion 60
```

Via skill Claude Code: `/gcal-sync`

---

## PULL: GCal â†’ AGENDA

1. Obtiene lista completa de calendarios del usuario (fallback a `primary` si falla)
2. Para cada calendario, descarga eventos en ventana `[hoy, hoy+DiasAnticipacion]`
3. Deduplica por `gcal-id` en caso de eventos en mÃºltiples calendarios
4. Por cada evento de GCal:
   - Si ya existe un `.md` con ese `gcal-id`: actualiza solo si `ev.updated > md.LastWriteTime`
   - Si no existe: crea `YYYY-MM-DD-gcal-titulo-kebab.md` con frontmatter completo
5. **Borrado de huÃ©rfanos**: si un `.md` de GCal tiene un `gcal-id` que ya no existe en Calendar (evento borrado/movido fuera de ventana), borra el fichero local

**Frontmatter generado en pull:**
```yaml
---
fecha: 2026-06-22
hora: 10:30              # solo si el evento tiene hora (no day-all-day)
titulo: MecÃ¡nico con JosÃ©
tipo: personal           # inferido del tÃ­tulo
prioridad: media
source: google-calendar
calendario: Personal     # nombre del calendario de origen
gcal-id: abc123xyz       # ID Ãºnico del evento en GCal
---
```

---

## PUSH: AGENDA â†’ GCal

1. Escanea todos los `.md` con `source: agenda-local` **sin** `gcal-id`
2. Crea el evento en Google Calendar (primary) con color asignado por tipo/keyword
3. Escribe el `gcal-id` devuelto + `source: agenda-local` al frontmatter del fichero
4. **ProtecciÃ³n file-lock**: si el fichero estÃ¡ abierto en Obsidian al intentar escribir, borra el evento reciÃ©n creado en GCal (rollback) y avisa â€” evita duplicados en el siguiente sync

**ActualizaciÃ³n de colores**: tambiÃ©n parchea el color (`PATCH colorId`) en todos los eventos ya subidos (`agenda-local` con `gcal-id`), para mantener coherencia si cambiÃ³ el tipo.

---

## Colores asignados (coherencia popup â†” GCal)

Los mismos keywords controlan el color en el popup HTA y en Google Calendar:

| Keyword en tÃ­tulo | GCal colorId | Color visible |
|---|---|---|
| medico, dentista, doctor, hospital, cita, salud, farmacia, vacuna, mecanico | `1` | Tomato (rojo) |
| examen, exam, uni, universidad, clase, estudio, tfg, tfm, actividades | `10` | Grape (morado) |
| tipo: reunion | `8` | Blueberry (azul oscuro) |
| tipo: tarea | `4` | Banana (amarillo) |
| tipo: personal | `5` | Sage (verde) |
| resto | `9` | Lavender (default) |

---

## OAuth2 â€” ConfiguraciÃ³n

- **Client ID**: `REDACTED_GOOGLE_CLIENT_ID`
- **Redirect URI**: `http://127.0.0.1:42813/callback` (listener local temporal)
- **Scope**: `https://www.googleapis.com/auth/calendar` (lectura + escritura + lista de calendarios)
- **Token storage**: `gcal-token.json` â€” solo guarda `refresh_token`; el access_token se renueva en cada ejecuciÃ³n

Primera vez: script abre el navegador, el usuario autoriza, Google redirige al listener local en `:42813`, el script extrae el `code`, lo intercambia por tokens, guarda el refresh_token.

---

## Inferencia automÃ¡tica de tipo

El campo `tipo` se infiere del tÃ­tulo si no estÃ¡ especificado:

| Keyword en tÃ­tulo | tipo asignado |
|---|---|
| reunion, meeting, call, llamada, sync, standup | `reunion` |
| entregar, informe, review, deploy, release | `tarea` |
| medico, dentista, doctor, gym, cena, cumple | `personal` |
| resto | `recordatorio` |

---

## Multi-calendario

El script obtiene todos los calendarios visibles en la cuenta. Cada evento traÃ­do incluye el campo `calendario: <nombre>` en el frontmatter. Si la lista de calendarios falla (permisos), hace fallback a `primary` con aviso.

---

## RelaciÃ³n con Agenda Personal

Ver [[Agenda Personal]] para el sistema de popup, notify, watcher y Task Scheduler que consume los ficheros generados por este sync.
