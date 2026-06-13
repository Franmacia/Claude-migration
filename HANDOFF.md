# Handoff rapido - TableTop Magic

Lee esto primero. Si falta detalle, abre `context/README.md` y desde ahi solo el bloque necesario.

## Modo de trabajo

- Responder en espanol.
- Ahorrar tokens: leer solo el modulo/documento necesario para la tarea.
- App local `file://`: sin npm, sin servidor, sin imports ES.
- Sin red automatica. Scryfall solo en consultas exactas y moderadas si aporta.
- Editar con `apply_patch`.
- Mantener LF salvo que el fichero existente use CRLF.
- Validar JS tocado con `node --check app\archivo.js`.

## Donde esta el contexto por bloques

- `context/README.md`: indice de bloques. Leerlo si este handoff no basta.
- `PROJECT_CONTEXT.md`: legado/respaldo. Evitarlo salvo emergencia.

## App anterior, si aplica

Ruta anterior:

`C:\Users\fmaciaal\Documents\Codex\2026-06-12\partidas-de-magic`

Si se trabaja en esa app, leer en este orden:

1. `work/module-index.md`
2. `work/code-map.md`
3. Solo el modulo afectado
4. `work/handoff-next-conversation.md` solo si falta detalle

## Arquitectura minima de la app

- `app/main.js`: DOM, eventos, render, guardado.
- `app/rules-engine.js`: turnos, fases, prioridad, pila, acciones legales.
- `app/library-search.js`: buscar en biblioteca, filtros, carrusel.
- `app/card-analyzer.js`: indice local de efectos.
- `database/cards.json`: catalogo.
- `work/tabletop-state.json`: estado sincronizable.

## Cambios recientes

- **Fase B2** (commit 1df58d3): card-rules.js como modulo compartido; corrige bug Land→cementerio.
- **Parser decklists** (commit c46c369): acepta exports directos de Moxfield, Goldfish, Scryfall y MTGO sin conversion manual.

## Estado y prioridades

La app ya tenia: prepartida, carga de mazos, mulligan, mesa Commander, zonas, mano visible/oculta, pila, log, modo edicion, hover de cartas, acciones por fase/prioridad, busqueda en biblioteca y analisis local.

Pendiente tecnico, por prioridad:

1. ~~Probar/afinar busqueda en biblioteca~~ HECHO (commit 1a51455):
   - 10 fetchlands modernos + Fabled Passage, Evolving Wilds, Terramorphic Expanse
     en catalogo built-in de card-database.js
   - Path to Exile, Chaos Warp, Demonic Tutor, Vampiric Tutor en built-in
   - Chaos Warp regex corregido en inferSpecialLibrarySearch
   - searchPlayerForEffect pregunta interactivamente si no identifica al jugador
   - Vampiric Tutor: shuffleFirst=true (baraja antes de colocar en tope)
   - Drag & drop entre zonas (commit 08c1e13) + tapped con rotate(90deg)
   - passPriority auto-resuelve pila/avanza fase cuando todos pasan

2. ~~Fase B2: modulo card-rules.js~~ HECHO (commit 1df58d3):
   - card-rules.js cargado primero en el loader de index.html.
   - rules-engine.js: permanentTypes local (BUG sin Land) + isPermanent eliminados;
     3 call sites usan window.MagicCardRules.isPermanent.
   - library-search.js: funciones isPermanent y manaValue locales eliminadas;
     call sites usan window.MagicCardRules.*
   - Bug corregido: tierras que resolvian desde la pila van ahora al campo de batalla.

3. Hacer que `rules-engine` use `cardEngineIndex`. BLOQUEADO: el indice esta vacio
   hasta que el usuario exporte/guarde (database/card-engine-index.json = {}).
4. Mejorar acciones de rivales sin revelar info oculta.
5. Validar mana/costes.

## UX acordada

- No popup grande para detalle normal de carta.
- Detalle por hover/expansion.
- Modal/carrusel si para busqueda en biblioteca.
- Evitar botones nuevos si el flujo encaja en controles existentes.

## Simulacion Commander

- Mesa objetiva: sin focus artificial al usuario.
- Threat assessment por estado real.
- No robar conveniente ni anadir cartas fuera de listas.
- Oponentes juegan a ganar.
- No dar ayuda estrategica salvo reglas si se pregunta.
- Mostrar estado, pila, ventanas y opciones legales numeradas.
- Decir mana abierto en ventanas relevantes.

## Rutas rapidas

- Codigo/app: `context/app.md`; si es busqueda en biblioteca, tambien `context/library-search.md`.
- Partida Commander: `context/simulation.md` + `context/commander-game.md`.
- Mazos/listas: `context/decks.md`.
- Hilos/rutas historicas: `context/sources.md`.
