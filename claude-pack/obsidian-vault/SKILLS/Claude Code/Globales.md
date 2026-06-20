# Globales — Skills y Agentes

> Activos en cualquier proyecto.
> Parte de [[index|Claude Code — Índice]].

---

## Skills custom (`~/.claude/skills/`)

### `caveman`

Modo de comunicación ultra-comprimido. Elimina artículos, relleno y cortesías manteniendo precisión técnica. Reduce tokens ~75%.

| Parámetro | Valor |
|-----------|-------|
| Activa con | `/caveman`, inicio de sesión (SessionStart hook) |
| Niveles | `lite` · `full` (defecto) · `ultra` |
| Desactivar | `"stop caveman"` / `"normal mode"` |

---

### `find-skills`

Descubre e instala skills del ecosistema `skills.sh`.

| Parámetro | Valor |
|-----------|-------|
| Activa con | "¿hay skill para X?", "busca skill para X" |
| CLI | `npx skills find` · `npx skills add` · `npx skills update` |
| Explorar | https://skills.sh/ |

---

## Plugin: `claude-mem` — thedotmack v13.6.0

Memoria persistente entre sesiones. Guarda contexto en `~/.claude/projects/<proyecto>/memory/`.

### Memoria y contexto

| Skill | Comando | Acción |
|-------|---------|--------|
| `learn-codebase` | `/learn-codebase` | Indexa el repo completo (~5 min) |
| `mem-search` | `/mem-search <q>` | Busca en memorias guardadas |
| `smart-explore` | `/smart-explore` | Exploración del codebase con contexto |
| `pathfinder` | `/pathfinder` | Encuentra ficheros relevantes para una tarea |
| `knowledge-agent` | `/knowledge-agent` | Agente de conocimiento sobre el codebase |

### Informes y actividad

| Skill | Comando | Acción |
|-------|---------|--------|
| `standup` | `/standup` | Resumen de actividad reciente (standup diario) |
| `timeline-report` | `/timeline-report` | Informe de actividad por rango de fechas |
| `weekly-digests` | `/weekly-digests` | Resumen semanal de trabajo |
| `babysit` | `/babysit` | Monitoriza trabajo en progreso |

### Planificación y ejecución

| Skill | Comando | Acción |
|-------|---------|--------|
| `make-plan` | `/make-plan` | Plan de implementación con contexto del repo |
| `do` | `/do` | Ejecuta tareas con contexto de memoria |
| `oh-my-issues` | `/oh-my-issues` | Gestión de issues con contexto |
| `version-bump` | `/version-bump` | Automatiza bumps de versión |

### Documentación

| Skill | Comando | Acción |
|-------|---------|--------|
| `design-is` | `/design-is` | Documenta decisiones de diseño |
| `wowerpoint` | `/wowerpoint` | Genera presentaciones desde contexto |
| `how-it-works` | `/how-it-works` | Explica el funcionamiento del plugin |

---

## Agentes built-in

| Agente | Uso |
|--------|-----|
| `claude` | Catch-all general |
| `Explore` | Búsqueda de ficheros/símbolos — "quick" / "medium" / "very thorough" |
| `general-purpose` | Investigación multi-step, búsquedas complejas |
| `Plan` | Diseño de planes de implementación |
| `claude-code-guide` | Preguntas sobre Claude Code CLI, API, Agent SDK |
| `statusline-setup` | Configura el statusline badge de caveman mode |

---

## Skills built-in

### Código y calidad

| Skill | Comando | Acción |
|-------|---------|--------|
| `code-review` | `/code-review [low\|medium\|high\|ultra]` | Revisión; `ultra` = multi-agente cloud |
| `simplify` | `/simplify` | Reuso, simplificación, eficiencia |
| `security-review` | `/security-review` | Revisión de seguridad (OWASP) |
| `verify` | `/verify` | Ejecuta la app y verifica que el cambio funciona |
| `run` | `/run` | Lanza la app del proyecto |
| `init` | `/init` | Inicializa `CLAUDE.md` con documentación del codebase |
| `systematic-debugging` | `/systematic-debugging` | Debugging paso a paso |
| `diagnose` | `/diagnose` | Diagnóstico de problemas |

### Flujos de desarrollo

| Skill | Comando | Acción |
|-------|---------|--------|
| `test-driven-development` | `/test-driven-development` | Flujo TDD |
| `subagent-driven-development` | `/subagent-driven-development` | Desarrollo con subagentes paralelos |
| `finishing-a-development-branch` | `/finishing-a-development-branch` | Checklist antes de cerrar rama |
| `using-git-worktrees` | `/using-git-worktrees` | Flujo con git worktrees |
| `writing-plans` / `executing-plans` | `/writing-plans` · `/executing-plans` | Planificación e implementación |
| `requesting-code-review` / `receiving-code-review` | — | Flujos de revisión de código |
| `fewer-permission-prompts` | `/fewer-permission-prompts` | Allowlist para reducir prompts de permisos |

### Aprendizaje y productividad

| Skill | Comando | Acción |
|-------|---------|--------|
| `estudioFran` | `/estudioFran` | Aprendizaje profundo: cada paso con su PORQUÉ, mapa mental |
| `grill-me` | `/grill-me` | Modo examen/quiz |
| `brainstorming` | `/brainstorming` | Generación de ideas |
| `caveman-stats` | `/caveman-stats` | Métricas reales de tokens y ahorro de la sesión |

### Documentos y diseño

| Skill | Comando | Acción |
|-------|---------|--------|
| `anthropic-skills:pdf` | — | Leer y analizar PDFs |
| `anthropic-skills:docx` | — | Leer y analizar documentos Word |
| `anthropic-skills:pptx` | — | Leer y analizar presentaciones PowerPoint |
| `anthropic-skills:xlsx` | — | Leer y analizar hojas Excel |
| `frontend-design` / `web-design-guidelines` | — | Diseño frontend y UI |

### Configuración y sistema

| Skill | Comando | Acción |
|-------|---------|--------|
| `update-config` | `/update-config` | Modifica `settings.json` (hooks, permisos, env vars) |
| `keybindings-help` | `/keybindings-help` | Personaliza `~/.claude/keybindings.json` |
| `loop` | `/loop [intervalo] <cmd>` | Ejecuta comando en bucle. Ej: `/loop 5m /standup` |
| `schedule` | `/schedule` | Crea agentes cloud en cron schedule |
| `anthropic-skills:skill-creator` | — | Crear y optimizar skills nuevas |
| `claude-api` | `/claude-api` | Referencia API Anthropic (modelos, precios, parámetros) |
| `using-superpowers` | `/using-superpowers` | Referencia de todas las capacidades disponibles |

---

## Hook global

| Hook | Fichero | Evento | Efecto |
|------|---------|--------|--------|
| `caveman-mode.ps1` | `~/.claude/hooks/` | `SessionStart` | Activa caveman mode full en cada sesión |
