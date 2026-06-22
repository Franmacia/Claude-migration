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
- **Hardening Codex review**: `claude-pack/` queda fuera del repo y en `.gitignore`; sin llamadas Anthropic automaticas desde navegador; IA rival roba con `draw`; busqueda multi-pick baraja al final; `each opponent searches` excluye al controlador.
- **Counterspells**: `spell-resolver` detecta "counter target spell" y `command-engine` soporta `counterStack` para mover el objeto contrarrestado de pila a cementerio.

## Arquitectura objetivo (decidida jun-2026)

> **IMPORTANTE para Codex:** la app JS actual NO se tira. Es especificacion viva a portar.
> El plan es migrar gradualmente a este stack mientras la app sigue funcionando.

**Vision:** app para Fran y colegas — testear mazos en solitario + partidas Commander,
con multijugador casero (Fran como host). Nucleo: agente IA que aprende el estilo de
cada jugador e imita para simulaciones de testeo fieles (mas que XMage, cuya IA es
heuristica).

**Stack decidido:**
- Backend: **Spring Boot (Java 21)** — motor de reglas con estado + orquesta IA.
- Frontend: **Angular + TypeScript** — tablero, zonas, pila visual.
- Tiempo real: **Spring WebSocket + STOMP** (rooms = partidas).
- BD: **SQLite → Postgres** si crece.
- IA: **Claude API** via servicio backend (perfil jugador como contexto; MatchRecorder
  graba partidas → destila perfil, NO entrena modelo).
- Auth: ninguna al inicio, room por codigo. Despliegue: PC de Fran + tunel (Tailscale/ngrok).

**Insight clave:** NO construir motor de Magic completo (30.000 cartas como XMage).
Construir motor de **vuestros mazos** (cientos de cartas) → reduce problema ~100x.

**Rechazado:** Node/Express (tablero libre sin motor OK, pero aqui hay motor de reglas → Java justificado).

**Fases por riesgo:**
- F0: esqueleto Spring Boot + Angular arrancando.
- F1: motor de vuestros mazos (lo mas caro, hacerlo primero).
- F2: tablero jugable en solitario.
- F3: agente juega legal (sin imitar).
- F4: aprende e imita estilo del jugador (Claude API).
- F5: multijugador.

**Recomendado antes de montar infra:** prototipo desechable de F4 en la app JS actual
(validar que Claude juega una silla imitando estilo con el estado JSON actual).

**Reparto agentes:** Claude (arquitectura, motor, IA, refactors) · Codex (CRUD, DTOs,
componentes, tests) · ChatGPT (apoyo puntual). Sync via HANDOFF.md.

---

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

3. ~~Efectos de hechizos~~ HECHO (commit 5f9829d — incluye hardening Codex + var-redecl fixes):
   - `app/spell-resolver.js`: nuevo módulo MagicSpellResolver.
   - `resolveTopStackAuto` llama a `applyEffects` tras mover la carta.
   - Produccion local: sin llamadas Anthropic automaticas desde navegador; backend futuro hara IA segura.
   - Heurística regex cubre draw, daño, destroy, exile, bounce,
     board wipe, tokens, contadores, reanimar, discard, mill y counterspell basico.
   - Para rivales usa `pickThreat` en vez de window.prompt.
4. Hacer que `rules-engine` use `cardEngineIndex`. BLOQUEADO: el indice esta vacio
   hasta que el usuario exporte/guarde (database/card-engine-index.json = {}).
5. Mejorar acciones de rivales sin revelar info oculta.
   - Codex: Draw rival respeta `turnDrawnKey`; Combat rival gira criaturas, aplica dano basico, y suma dano de comandante.
6. Validar mana/costes (M8 — bloque 2 pendiente).
   - Codex: tierras con varias opciones preguntan un solo color; targets de hechizos/habilidades muestran opciones numeradas cuando se pueden inferir.

### Proximas tareas (por prioridad, para Codex)

0. ~~**M6 — Prioridad/pila automatica**~~ HECHO (commit 55696b9):
   - State machine ya estaba (priorityPassCount + reset en pushToStack/resolveTop/advancePhase).
   - Claude anadio fila "Ventana X/N" en panel motor (rules-engine.windowText).
   - Claude anadio reset defensivo en advanceTurn.
   - Auto-pass rival via ai-rival.decide ya retornaba passPriority.

   Spec original (referencia):

   Spec:
   - PROBLEMA: `passPriority` resuelve pila si "todos pasan" pero no hay
     contador de pases por ventana ni reset al anadir objeto a pila.
   - LIMITE: sin split-second; sin habilidades activadas en respuesta IA;
     solo prioridad turn-based + resolucion top-of-stack.
   - FICHEROS: `app/rules-engine.js`, `app/command-engine.js`, `app/main.js`.
   - EDGE CASES:
     - Anadir a pila resetea pases a 0 y prioridad vuelve al lanzador.
     - Pila vacia + todos pasan -> avanzar fase.
     - Rival en prioridad sin accion legal -> auto-pass via `ai-rival`.
   - EXITO: lanzar hechizo -> ronda de pases -> resolver -> siguiente
     ventana, sin click manual salvo respuesta real.

   Reparto:
   - **Claude (yo):** state machine de prioridad en `rules-engine.js`
     (contador de pases, reset al push de pila, hook de resolucion) +
     integracion con `spell-resolver` para disparar `applyEffects` al
     resolver top-of-stack.
   - **Codex:** en `command-engine.js` anadir comandos `pass`,
     `respond`, `holdPriority` (o equivalentes); boton "Pasar prioridad"
     en `main.js` (reusar controles existentes, no anadir si encaja);
     log de ventana actual en panel de log; auto-pass del rival via
     heuristica existente de `ai-rival` cuando no haya accion legal.

   Orden sugerido: Claude commitea state machine + hook primero;
   Codex enchufa comandos y UI sobre esa base. Coordinar via HANDOFF.

1. ~~**Grafo de orquestacion en repo**~~ HECHO (commit 61a5026):
   `database/app-graph.json` + `tools/build-app-graph.js`. Fuente de verdad
   en repo. Vault puede espejar para navegacion personal de Fran.

2. **M8 — Validacion de mana/costes** — Claude bloque principal HECHO (commit a6047db):
   - `MagicCardRules.parseCostSymbols/canPayCost/spendCost` centraliza parser.
   - Phyrexian symbols (`{W/P}`) cuentan como color en `canPayCost`.
   - `{X}` prompt al castear, valor guardado en stack entry (`xValue`).
   - `detectAlternativeCosts(data)` devuelve kicker/flashback/buyback/overload/entwine/additional.
   - **Codex pendiente:** UI para ofrecer costes alternativos detectados antes de lanzar
     (mostrar lista, sumar al coste base si elige). Hook: `MagicCardRules.detectAlternativeCosts`.
   - **Codex pendiente:** mostrar X en log de pila ("Lanza Fireball con X=3").

3. **action-orchestrator seam (use-now)** — commit pendiente:
   - `app/action-orchestrator.js`: `MagicActionOrchestrator.listLegalActions(state, actorId, context)`.
   - Devuelve `[{ id, type, label, source, sourceIndex, canAfford, manaCost }]`.
   - Tests TDD en `tests/action-orchestrator.test.js` (10 casos).
   - **Migracion pendiente:**
     - `rules-engine.playablePlayerActions` -> consumir listLegalActions.
     - `ai-rival.decideHeuristic` -> consumir listLegalActions y filtrar por canAfford.
     - `ai-style-prototype` -> incluir lista de acciones legales en el packet IA.

4. **M7 — IA rival fina** (ya hay base):
   - Combat basico, draw, auto-pass OK.
   - Pendiente: heuristica para responder a pila (contraspell, removal),
     timing instant-speed, no jugar tierras suboptimo, threat assessment
     real (no solo conteo).
   - Reparto: Claude motor decision; Codex comandos JSON.

5. **M5 — Filtros complejos en busqueda de biblioteca** (`library-search.js`):
   - Chaos Warp completo: shuffle permanente + reveal top + poner en campo.
   - Filtros "mana value >= N lands", "different names", "up to X".
   - Efectos multijugador: oponente busca / cada jugador busca.

6. **Prototipo F4 (IA imita estilo) en la app JS actual** — antes de montar infra Spring.
   - Serializar `tabletop-state.json` como contexto para Claude API.
   - Prompt: "Juega como [rival] con este estilo conocido. Estado actual: {...}. Devuelve accion JSON."
   - Valida viabilidad antes de invertir en backend nuevo.
   - INICIADO: `app/ai-style-prototype.js` genera prompt manual al copiar estado si la prioridad es de un rival.
   - `app/command-engine.js` acepta respuestas JSON con wrapper/fence markdown, texto alrededor, comando unico, alias `pass`/`enginePassPriority` y aplica `commands`.
   - Guardarrail: el prompt manual prohibe mover cartas desde mano/biblioteca; `moveCard` exige `card` o `index`.
   - Limitacion consciente: prompt manual oculta manos; backend Spring futuro podra enviar mano privada del actor a Claude sin exponer API key en navegador.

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
