# Code map local

Objetivo: tocar menos codigo por tarea y ahorrar contexto.

## Entrada

- `app/index.html`: estructura estatica y orden de scripts locales.
- `app/styles.css`: front visual: layout, tablero, proxies visuales y expansion hover de cartas.
- `app/main.js`: pegamento local: estado vivo, carga/guardado, render principal, eventos y acciones.
- `app/card-database.js`: back local de cartas: catalogo base, normalizacion, hidratacion, tipos/subtipos y URLs informativas.
- `app/card-ui.js`: UI pura de cartas: tonos por zona, iniciales, botones pequenos y detalle expandido.
- `app/deck-engine.js`: parser de decklists, resumen de mazo, random por seed, barajado aleatorio y robo base.
- `app/state-core.js`: estado base, jugadores y normalizacion de estado persistido.
- `app/command-engine.js`: comandos JSON de Codex y movimientos por zonas.
- `app/rules-engine.js`: motor visual/logico de turno, fases, prioridad, pila y acciones sugeridas.
- `app/card-analyzer.js`: analisis local de cartas al exportar/guardar; genera `cardEngineIndex` y `pendingCardLookups`.
- `app/library-search.js`: busquedas en biblioteca, filtros legales y carrusel de seleccion.

## Separacion front/back

- Front: `index.html`, `styles.css`, `card-ui.js` y funciones `render*` en `main.js`.
- Back local: `card-database.js`, `deck-engine.js`, `state-core.js`, `command-engine.js`, `rules-engine.js`, `card-analyzer.js` y `library-search.js`.
- Pegamento: `main.js` conecta DOM, localStorage, File System Access API y motor local.

## Si hay que cambiar...

- Proxy visual de carta, hover, texto expandido, botones pequeños de carta:
  mirar primero `app/card-ui.js` y despues el bloque `.mtg-card*` en `app/styles.css`.
- Zonas, jugadores, vida, turno, prioridad, pila, mano o render de mesa:
  mirar `app/main.js` desde `render()` hasta `renderLog()`.
- Turnos, fases, prioridad, pila o acciones legales sugeridas:
  mirar primero `app/rules-engine.js`.
- Datos visibles de cartas, tipos, subtipo, rareza, imagen local o Scryfall informativo:
  mirar primero `app/card-database.js` y despues `database/cards.json`.
- Analisis de interacciones, triggers, busquedas, barajados o cola moderada de consultas:
  mirar primero `app/card-analyzer.js` y `database/card-engine-index.json`.
- Parser de mazos, barajado, robo base o random por seed:
  mirar primero `app/deck-engine.js`.
- Movimientos manuales, acciones de botones y comandos Codex:
  mirar primero `app/command-engine.js`; para botones manuales mirar `actionMap` en `app/main.js`.
- Datos de cartas:
  mirar `database/cards.json` y `app/card-database.js`.
- Estado inicial/local:
  mirar `work/tabletop-state.json` y `app/state-core.js`.

## Checks baratos por tipo

- Cambio JS: `node --check` solo de los scripts tocados.
- Cambio JSON: parsear solo los JSON tocados.
- Cambio offline/red: buscar llamadas de red, scripts/css remotos e imports ES.
