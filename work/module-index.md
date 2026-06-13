# Module index

Uso: leer este archivo primero y abrir solo el modulo indicado.

## Front

- `app/index.html`: orden de scripts locales y estructura estatica.
- `app/styles.css`: layout visual, mesa, paneles, proxies de carta y hover.
- `app/card-ui.js`: construccion visual de cartas y detalle expandido.
- `app/main.js` render: desde `render()` hasta `renderLog()`.

## Back local

- `app/card-database.js`: datos/hidratacion de cartas, tipo, subtipo, rareza, imagen local, URL informativa.
- `app/deck-engine.js`: parsear decklists, resumir mazos, barajar con RNG, robo base.
- `app/state-core.js`: estado inicial, jugadores, normalizacion del estado cargado.
- `app/command-engine.js`: comandos JSON de Codex, mover cartas entre zonas, pila, tap/untap, vida, mana y prioridad.
- `app/rules-engine.js`: turno, fases, prioridad, resolucion de pila y acciones jugables desde mano/cementerio/exilio/mando/campo.
- `app/card-analyzer.js`: analisis local cacheable de cartas al exportar/guardar.
- `app/library-search.js`: busquedas en biblioteca, filtros de fetch/tutor/transmute/cycling y carrusel de seleccion.

## Pegamento

- `app/main.js`: localStorage, File System Access API, eventos DOM, acciones de botones, render y sincronizacion.
- `work/tabletop-state.json`: estado externo sincronizable.
- `database/cards.json`: catalogo local ampliable.
- `database/deck-cards.json`: resumen local de cartas por mazo.

## Rutas rapidas

- Cambiar como se ve una carta: `card-ui.js` + bloque `.mtg-card*` en `styles.css`.
- Cambiar datos mostrados de una carta: `card-database.js` + `database/cards.json`.
- Cambiar analisis cacheado de mazos/cartas: `card-analyzer.js` + `database/card-engine-index.json`.
- Cambiar robo/barajado/mulligan: `deck-engine.js` y despues `actionMap` en `main.js`.
- Cambiar comandos para jugar con Codex: `command-engine.js`.
- Cambiar motor de turno, reglas visibles, timing, pila o jugabilidad por zonas: `rules-engine.js`.
- Cambiar busquedas en biblioteca, filtros de fetch/tutor/transmute/cycling o carrusel de seleccion: `library-search.js` y estilos `.library-search-*`.
- Cambiar pantalla/mesa/paneles: funciones `render*` en `main.js` + `styles.css`.
- Cambiar estado inicial o carga de estado viejo: `state-core.js`.
