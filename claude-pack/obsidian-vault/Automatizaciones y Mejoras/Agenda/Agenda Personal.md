# Agenda Personal

Sistema de agenda basado en ficheros `.md` en la carpeta `AGENDA/` del Vault. Genera notificaciones Windows (toast + popup HTA) de forma automática, con integración bidireccional Google Calendar.

---

## Arquitectura general

```
AGENDA/
├── YYYY-MM-DD-titulo-kebab.md     ← un fichero por evento
├── agenda-popup.ps1               ← popup post-it HTA visual (mshta.exe)
├── agenda-notify.ps1              ← toast notifications Windows
├── agenda-watch.ps1               ← watcher: dispara popup 20min antes
└── gcal-sync.ps1                  ← sync bidireccional con Google Calendar
```

Todos los scripts usan `$PSScriptRoot` como directorio base — viven en `AGENDA/` y leen los `.md` del mismo directorio.

---

## Formato de evento

```yaml
---
fecha: 2026-06-20
hora: 16:30              # opcional; sin hora = evento de día completo
titulo: Algebra
tipo: reunion|tarea|recordatorio|personal
prioridad: alta|media|baja
source: agenda-local|google-calendar
gcal-id: <id>            # rellenado automáticamente por gcal-sync al hacer push
calendario: <nombre>     # rellenado por gcal-sync al hacer pull (multi-calendario)
---
Descripción opcional en cuerpo del fichero
```

Convención de nombre de fichero:
- Creados a mano: `YYYY-MM-DD-titulo-kebab.md`
- Traídos de GCal (pull): `YYYY-MM-DD-gcal-titulo-kebab.md`

---

## Scripts

### `agenda-popup.ps1` — Post-it HTA

Abre ventana post-it amarilla flotante (HTA via `mshta.exe`) con los eventos de los próximos N días. Siempre queda en primer plano.

```powershell
# Parámetros
-DiasAnticipacion 7   # default: 7  (0 = solo hoy)
-Pantalla 1           # 0=portátil, 1=monitor central, 2=monitor derecha

# Uso manual
powershell.exe -ExecutionPolicy Bypass -File "...\agenda-popup.ps1" -DiasAnticipacion 0 -Pantalla 1
```

**Funcionalidades del popup:**
- Agrupa eventos por día con cabecera `HOY / MAÑANA / LUN 15/06`
- Dot de color por tipo/keyword (ver tabla abajo)
- Badge `!` rojo para prioridad alta
- Estado temporal (solo eventos de hoy con hora definida):
  - `past` → opacidad 0.45 + tachado (evento ya pasó)
  - `next` → fondo amarillo + negrita (próximo evento)
  - `future` → estilo normal
- Titlebar arrastrable (drag con `onmousedown`)
- Botón `×` para cerrar
- Sonido `Asterisk` al abrirse
- Se posiciona esquina superior derecha del monitor elegido

**Colores por tipo / keyword en título:**

| Keyword en título | Color | Hex |
|---|---|---|
| medic, dentist, mecanico, doctor, farmac, oftalmolog | Tomato (rojo) | `#D50000` |
| examen, exam, logica, algebra, tic, uni, clase, estudio, apuntes | Grape (morado) | `#8E24AA` |
| tipo: reunion | Blueberry (azul) | `#3F51B5` |
| tipo: tarea | Banana (amarillo) | `#F6BF26` |
| tipo: personal | Sage (verde) | `#33B679` |
| resto | Lavanda | `#7986CB` |

---

### `agenda-notify.ps1` — Toast Windows

Envía notificaciones toast de Windows con los eventos de hoy + N días. Toast resumen con todos los eventos + toasts individuales para eventos de hoy con prioridad `alta`.

```powershell
# Parámetros
-DiasAnticipacion 1   # default: 1

# Uso manual
powershell.exe -ExecutionPolicy Bypass -File "...\agenda-notify.ps1" -DiasAnticipacion 1
```

---

### `agenda-watch.ps1` — Watcher de eventos próximos

Corre cada 5 minutos via Task Scheduler. Comprueba si hay algún evento **hoy** con hora definida dentro de los próximos `VentanaMinutos` minutos. Si hay uno, lanza `agenda-popup.ps1 -DiasAnticipacion 0`.

```powershell
# Parámetros
-Pantalla 1            # default: 1 (monitor central)
-VentanaMinutos 20     # default: 20 (dispara si evento en ≤20 min)

# Uso manual
powershell.exe -ExecutionPolicy Bypass -File "...\agenda-watch.ps1"
```

Solo reacciona a eventos con `hora:` en el frontmatter. Eventos sin hora no disparan el watcher.

---

## Task Scheduler (automático)

| Tarea | Trigger | Script | Notas |
|---|---|---|---|
| `AgendaFran-DailyNotify` | Diario 08:00 | `agenda-notify.ps1` | Toast resumen del día |
| `AgendaFran-DailyPopup` | Diario 08:00 | `agenda-popup.ps1 -Pantalla 1` | Popup 7 días en monitor central |
| `AgendaFran-Watch` | Cada 5 min | `agenda-watch.ps1 -Pantalla 1` | Popup automático 20 min antes de evento |

Las tareas corren con la cuenta del usuario, sin ventana visible (`-WindowStyle Hidden`). No consumen tokens de Claude ni llaman a la API — son PowerShell puro.

---

## Skill Claude Code `/agenda`

Archivo: `C:\Users\fmaciaal\.claude\skills\agenda\SKILL.md`

**Modos disponibles:**

| Comando | Acción |
|---|---|
| `/agenda` | Muestra eventos hoy + 7 días |
| "recuérdame X el viernes" | Crea fichero `.md` con frontmatter |
| "notifica ahora" | Ejecuta `agenda-notify.ps1` |
| "muestra popup" | Ejecuta `agenda-popup.ps1` |
| `/gcal-sync` | Ejecuta `gcal-sync.ps1` (sync bidireccional) |

---

## Añadir evento manualmente (Obsidian)

Crear fichero en `AGENDA/` con nombre `YYYY-MM-DD-titulo-kebab.md` y frontmatter del formato arriba. El popup, notify y watch lo recogen en la siguiente ejecución. Si se quiere subir a GCal, usar `source: agenda-local` sin `gcal-id` y ejecutar `/gcal-sync`.

---

## Dependencias

- `mshta.exe` — incluido en Windows, lanza el HTA
- `System.Windows.Forms` — para detectar pantallas disponibles
- `Windows.UI.Notifications` — para toast notifications
- `System.Web` — para parsing OAuth en gcal-sync
