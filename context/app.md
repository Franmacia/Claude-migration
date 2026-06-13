# App TableTop Magic

## Ruta anterior

`C:\Users\fmaciaal\Documents\Codex\2026-06-12\partidas-de-magic`

Si se trabaja en esa app:

1. `work/module-index.md`
2. `work/code-map.md`
3. Solo el modulo afectado
4. `work/handoff-next-conversation.md` solo si falta detalle

## Reglas tecnicas

- App local `file://`.
- Sin npm, sin servidor, sin imports ES.
- Sin red automatica.
- Editar con `apply_patch`.
- Mantener LF salvo que el fichero concreto use CRLF.
- Validar JS tocado con `node --check app\archivo.js`.

## Arquitectura

- `app/main.js`: DOM, eventos, render, localStorage y File System Access.
- `app/card-database.js`: catalogo, normalizacion e hidratacion de cartas.
- `app/card-ui.js`: proxies visuales y expansion hover.
- `app/deck-engine.js`: decklists, robo y barajado RNG.
- `app/state-core.js`: estado inicial y normalizacion.
- `app/command-engine.js`: comandos JSON y movimientos por zonas.
- `app/rules-engine.js`: turnos, fases, prioridad, pila, timing y acciones jugables.
- `app/card-analyzer.js`: analisis local/cacheado al exportar/guardar.
- `app/library-search.js`: busquedas en biblioteca, filtros y carrusel.
- `database/cards.json`: catalogo local.
- `database/card-engine-index.json`: indice generado de analisis.
- `work/tabletop-state.json`: estado sincronizable.

## Estado funcional

- Prepartida, carga de mazos, mano inicial y mulligan.
- Mesa visual Commander.
- Mano del usuario visible y manos rivales ocultas.
- Biblioteca oculta.
- Campo, cementerio, exilio, mando, pila, cartas vistas y log.
- Modo edicion como fallback.
- Cartas proxy con expansion hover.
- Motor visual de juego.
- Acciones por fase, prioridad y pila.
- Busqueda en biblioteca con modal/carrusel.
- Analisis local al exportar/guardar.

## Motor de reglas

- Detecta jugador activo, prioridad, fase y pila.
- Robo de turno con `turnDrawnKey`.
- Tierra por turno con `landPlayedKey`.
- Sugiere acciones desde mano, cementerio, exilio, mando y campo.
- Detecta flash/destello, flashback, escape, jump-start, unearth, madness, foretell, plot, suspend, adventure y patrones similares.
- Pendiente: validacion completa de costes de mana.

## Analisis local

Modulo: `app/card-analyzer.js`.

- Se ejecuta en Exportar, Paquete Codex y Guardar carpeta.
- Genera `state.cardEngineIndex`, `state.pendingCardLookups` y `database/card-engine-index.json`.
- Detecta triggers, habilidades activadas, habilidades de mana, search/shuffle, reveal, destinos de biblioteca, removal, counter, proteccion, robo y mana.
- No debe llamar a internet.

## UX

- No usar popup grande para detalle normal de carta.
- Detalle por expansion hover.
- Modal/carrusel aceptado para busqueda en biblioteca.
- No anadir botones nuevos si el flujo puede integrarse en controles existentes.
- Interfaz automatizada y eficiente.

## Proximos pasos

1. Probar visualmente busqueda en biblioteca con fetch/tutor real.
2. Hacer que `rules-engine` use `cardEngineIndex`.
3. Mejorar prioridad: contar pases y resolver pila cuando todos pasen.
4. Mejorar acciones de rivales sin revelar informacion oculta.
5. Mejorar validacion de mana/costes.

## Validaciones

- JavaScript: `node --check app\archivo.js`.
- JSON: parsear `database/cards.json`, `card-schema.json`, `database/card-engine-index.json` y `work/tabletop-state.json`.
- Auditoria de red: buscar `fetch(`, `XMLHttpRequest`, `script/link http` e imports externos.

