# Claude Pack — TableTop Magic

Configuración portable de Claude Code para continuar el proyecto desde otro PC
(p. ej. tu equipo personal). Excluye todo lo de TELEKOM/trabajo y el historial de
sesiones.

## Qué contiene

```
claude-pack/
├── README.md              ← este fichero
├── global/
│   ├── CLAUDE.md          ← instrucciones globales (caveman mode, etc.)
│   ├── settings.json      ← hooks, tema, statusline, plugins habilitados
│   ├── skills/            ← 29 skills (caveman, mtg-commander, agenda, etc.)
│   └── hooks/             ← caveman + session-health (JS/PS portables)
├── project-memory/        ← memoria del proyecto Magic (MEMORY.md + notas)
├── chats.zip              ← historial de conversaciones (sin TELEKOM)
├── claude-mem-data.zip    ← base de datos de memoria claude-mem (observaciones)
└── obsidian-vault/        ← vault Obsidian "Fran Vault" (sin TELEKOM)
```

**NO incluye** (a propósito):
- Agente `sas-style-consistency` y carpeta `TELEKOM/` del vault (trabajo).
- Chats de proyectos `C--TELEKOM-*` (trabajo).
- `cache/` de claude-mem (493 MB, regenerable) ni el índice vectorial
  `chroma/` (se reconstruye, ver paso 5).
- Plugin `claude-mem` en sí (se reinstala vía marketplace, ver paso 5).

## Instalación en el PC personal

> Sustituye `<TU-USUARIO>` por tu usuario de Windows del PC personal.
> En el PC de origen el usuario es `fmaciaal`.

### 1. Clonar el repo del proyecto

```powershell
git clone https://github.com/Franmacia/Tabletop-Magic.git
```

La app es local `file://` — no necesita npm ni servidor. Abre `app/index.html`.

### 2. Copiar la config global a `~/.claude/`

```powershell
$pack = "<ruta-al-repo-clonado>\claude-pack\global"
$dst  = "$env:USERPROFILE\.claude"
Copy-Item "$pack\CLAUDE.md"     "$dst\CLAUDE.md"     -Force
Copy-Item "$pack\settings.json" "$dst\settings.json" -Force
Copy-Item "$pack\skills"        "$dst\skills"        -Recurse -Force
Copy-Item "$pack\hooks"         "$dst\hooks"         -Recurse -Force
```

### 3. Ajustar rutas absolutas (IMPORTANTE)

Estos ficheros referencian `C:\Users\fmaciaal\...`. Reemplaza `fmaciaal` por
`<TU-USUARIO>`:

- `~/.claude/settings.json` — rutas de los hooks y la statusline.
- `~/.claude/skills/gcal-sync/SKILL.md` — ruta al vault de Obsidian (personal).
- `~/.claude/skills/agenda/SKILL.md` — ruta al vault (personal).

Reemplazo rápido en settings.json:

```powershell
(Get-Content "$env:USERPROFILE\.claude\settings.json") `
  -replace 'fmaciaal', $env:USERNAME |
  Set-Content "$env:USERPROFILE\.claude\settings.json" -Encoding utf8
```

### 4. Memoria del proyecto

La memoria vive bajo una carpeta cuyo nombre codifica la ruta absoluta del
proyecto, así que el nombre será distinto en tu PC. Cópiala a:

```
~/.claude/projects/<slug-de-la-ruta-del-proyecto-clonado>/memory/
```

El `<slug>` lo genera Claude Code la primera vez que abres el proyecto: arranca
Claude una vez en la carpeta clonada, sal, y verás la carpeta creada bajo
`~/.claude/projects/`. Copia ahí el contenido de `project-memory/`.

### 5. Historial de chats, claude-mem y Obsidian

**Chats** (`chats.zip`) — descomprime dentro de `~/.claude/projects/`. Cada
carpeta codifica la ruta absoluta original; los chats de Magic/Vault apuntaban a
rutas `OneDrive - NTT DATA EMEAL` del PC de trabajo. Sirven como archivo
histórico aunque el slug no coincida con la ruta del PC personal.

**claude-mem** (la parte "importantísima" — tus observaciones acumuladas):

1. Instala el plugin:
   ```
   /plugin marketplace add thedotmack
   /plugin install claude-mem@thedotmack
   ```
2. Cierra Claude Code (para que el worker de claude-mem no tenga la BD abierta).
3. Descomprime `claude-mem-data.zip` en `~/.claude-mem/`, sobrescribiendo
   `claude-mem.db*` y `settings.json`.
4. Reconstruye el índice vectorial (no se incluye, es regenerable). Arranca
   Claude y ejecuta el reindex de claude-mem (`/mem-search` → reprime, o el
   comando de rebuild del corpus del plugin). Esto recrea `chroma/` desde la BD.

**Obsidian** (`obsidian-vault/`) — cópialo donde quieras tener el vault en el PC
personal y ábrelo desde Obsidian como "Abrir carpeta como almacén". Incluye su
`.obsidian/` (config y plugins). Las skills `agenda`/`gcal-sync` esperan el vault
en una ruta concreta: ajústala en sus `SKILL.md` (ver paso 3).

### 6. Dependencias de los hooks

Los hooks de caveman usan Node. Si fallan, instala sus deps:

```powershell
cd "$env:USERPROFILE\.claude\hooks"
npm install
```

## Verificación

1. Abre Claude Code en la carpeta del proyecto clonado.
2. La statusline debe mostrar el estado de caveman.
3. Escribe `/caveman` o pide "modo caveman" → debe activarse.
4. Lee `HANDOFF.md` del proyecto para el estado y los próximos pasos.

## Notas

- Mantén `HANDOFF.md` como punto de sync entre Claude y Codex.
- `AGENTS.md` (raíz del repo) refleja las mismas reglas para Codex.
- Reglas de comunicación: español de España, modo caveman por defecto.
