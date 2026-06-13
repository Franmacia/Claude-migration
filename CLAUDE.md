# TableTop Magic — reglas de trabajo

> Este fichero lo autocarga **Claude Code** en cada sesión.
> `AGENTS.md` (lo lee **Codex**) refleja estas mismas reglas.
> El punto de guardado compartido entre ambas herramientas es `HANDOFF.md`.

## Arranque eficiente (ahorrar tokens)

1. Leer **`HANDOFF.md`** primero.
2. Si falta detalle, leer `context/README.md` (índice) y abrir **solo** el bloque necesario de `context/`.
3. **No** leer `PROJECT_CONTEXT.md`: es legado/respaldo.
4. Leer solo los módulos necesarios para la tarea concreta. No releer ficheros ya vistos.
5. Responder en **español**.

## App (arquitectura mínima)

- App local `file://`: **sin npm, sin servidor, sin imports ES**, salvo decisión explícita de cambiar arquitectura.
- `app/main.js` DOM/eventos/render/guardado · `app/rules-engine.js` turnos/fases/prioridad/pila · `app/library-search.js` búsqueda en biblioteca · `app/card-analyzer.js` índice local de efectos.
- `database/cards.json` catálogo · `work/tabletop-state.json` estado.
- Detalle completo de módulos en `context/app.md`.

## Edición y validación

- Antes de editar un fichero existente: **comprobar y respetar su fin de línea** (LF salvo que el fichero ya use CRLF) y mantener indentación/estilo.
- Preferir `Edit` puntual sobre reescritura completa.
- Validar JS tocado: `node --check app\<archivo>.js`.
- Validar JSON tocado: parsear el archivo.

## Red

- **No** usar red automáticamente.
- Scryfall solo en consultas exactas y moderadas si aportan valor. Nada de descargas masivas.

## UX acordada

- Detalle normal de carta por **hover/expansión**, no popups grandes.
- Modal/carrusel solo para flujos complejos (p. ej. buscar en biblioteca).
- No añadir botones nuevos si el flujo encaja en controles existentes.

## Al terminar la sesión

- Actualizar `HANDOFF.md` con el estado y los próximos pasos (es el traspaso para la siguiente sesión, sea Codex o Claude).
