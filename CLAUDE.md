# TableTop Magic — reglas de trabajo

> Claude Code lo autocarga. `AGENTS.md` (Codex) refleja estas reglas. Punto de traspaso: `HANDOFF.md`.

## Arranque eficiente

1. Leer **`HANDOFF.md`** primero — estado real y próximos pasos.
2. Si el estado de hitos/decisiones no está claro, leer el vault:
   - `C:\Users\fmaciaal\OneDrive - NTT DATA EMEAL\Documentos\Fran Vault\1 Projects\Tabletop Magic.md` — hitos, módulos, decisiones arquitectónicas.
   - `C:\Users\fmaciaal\OneDrive - NTT DATA EMEAL\Documentos\Fran Vault\AI\projects\TableTop Magic - Agent Graph.md` — grafo de módulos, seams, loading order.
3. Si falta detalle técnico: `context/README.md` (índice) → solo el bloque necesario.
4. **No** leer `PROJECT_CONTEXT.md`: legado/respaldo.
5. Responder en **español**.

## Commands

```bash
node --check app/<archivo>.js   # validar sintaxis JS
node tools/build-app-graph.js   # regenerar grafo de dependencias
node tests/action-orchestrator.test.js   # suite TDD action-orchestrator
node tests/card-rules.test.js            # suite TDD card-rules
```

No hay build, no hay npm. App corre directamente en navegador vía `file://`.

## Structure

- `app/main.js` — DOM, eventos, render, guardado
- `app/rules-engine.js` — turnos, fases, prioridad, pila, acciones legales
- `app/card-rules.js` — parser mana, canPayCost, isPermanent, detectAlternativeCosts (**cargado primero en index.html**)
- `app/action-orchestrator.js` — fuente única de acciones legales (`listLegalActions`)
- `app/library-search.js` — búsqueda en biblioteca, filtros, carrusel
- `app/spell-resolver.js` — efectos de hechizos al resolver pila
- `app/command-engine.js` — parsea comandos texto/JSON del motor/IA
- `app/ai-rival.js` / `app/ai-style-prototype.js` — IA rival heurística y prototipo Claude
- `database/cards.json` — catálogo de cartas
- `work/tabletop-state.json` — estado de partida
- Detalle completo: `@context/app.md`

## Rules

- **IMPORTANT:** App es `file://` — sin npm, sin servidor, sin imports ES. No cambiar arquitectura sin decisión explícita.
- **IMPORTANT:** `card-rules.js` debe cargarse **antes** que cualquier otro módulo en `index.html`. Orden roto = `window.MagicCardRules` undefined en el resto.
- `card-rules.js` es la fuente de verdad para `isPermanent`, `manaValue`, `parseCostSymbols`. No duplicar en otros módulos.
- `action-orchestrator.listLegalActions` es la fuente de verdad para acciones legales. Migrar callers que calculen acciones por su cuenta.
- Fin de línea: LF salvo que el fichero existente use CRLF. Respetar el del fichero.
- Preferir `Edit` puntual sobre reescritura completa.
- Validar JSON tocado: parsearlo.
- Red: no usar automáticamente. Scryfall solo en consultas exactas y moderadas.

## Gotchas

- **`cardEngineIndex` está vacío** hasta que el usuario exporte/guarde. `database/card-engine-index.json = {}` en repo limpio. No confiar en él como fuente de datos.
- **Casting desde graveyard/exile requiere keywords** Oracle específicas (flashback, escape, jump-start... para graveyard; foretell, plot, suspend... para exile). Sin keyword → acción ilegal. Ver `zoneCastGate` en `action-orchestrator.js`.
- **`parseCostSymbols` necesita regex estricto** `^[0-9]+$`. Sin él, símbolos vacíos producen `NaN` que propaga silencioso.
- **API key de Anthropic NO va en el frontend** (guardarrail activo en `ai-style-prototype.js`). El prompt se copia al portapapeles para uso manual. Backend Spring futuro la gestionará.
- **`moveCard` exige `card` o `index`** — nunca mover sin identificar la carta concreta.
- **Tierras resuelven desde pila al campo de batalla**, no al cementerio. Bug histórico en `rules-engine.js` corregido vía `MagicCardRules.isPermanent`.

## Spec antes de implementar (features complejas)

Aplicar cuando la feature toca >2 módulos O cambia flujo de juego.

```
PROBLEMA: qué falla o falta (1 línea)
LÍMITE: qué NO cubre esta implementación
FICHEROS: módulos afectados
EDGE CASES: ≤3 casos límite clave
ÉXITO: condición verificable de que funciona
```

Features triviales (bugfix puntual, texto, estilo) → directo al código.

## UX acordada

- Detalle de carta por hover/expansión, no popups grandes.
- Modal/carrusel solo para flujos complejos (buscar en biblioteca).
- No añadir botones nuevos si el flujo encaja en controles existentes.

## Al terminar la sesión

1. Actualizar `HANDOFF.md` con estado real y próximos pasos.
2. Sincronizar vault — editar estas notas para que reflejen el estado actual:
   - **`Fran Vault/1 Projects/Tabletop Magic.md`**: marcar hitos completados `[x]`, mover ítems de Pendiente a Hecho, añadir módulos nuevos a la tabla de arquitectura, registrar decisiones nuevas.
   - **`Fran Vault/AI/projects/TableTop Magic - Agent Graph.md`**: actualizar "Estado real" con fecha y cambios del día.
   - **`Fran Vault/AI/AI Handoffs.md`**: actualizar pendientes transferibles entre agentes.
3. Si hay decisión arquitectónica estable, añadirla también a `Fran Vault/AI/AI Decisions.md`.

## graphify

This project has a knowledge graph at `graphify-out/`.

- Codebase questions → `graphify query "<question>"` first.
- Relationships → `graphify path "<A>" "<B>"`.
- Concepts → `graphify explain "<concept>"`.
- After editing code → `graphify update .` to keep graph current.
- Broad review → `graphify-out/GRAPH_REPORT.md` (último recurso).
