# Migracion completa - Partidas de Magic

Directorio del proyecto:
`C:\Users\fmaciaal\Documents\Codex\2026-06-12\partidas-de-magic`

## Objetivo

Crear una alfa local/offline llamada **Partidas de Magic** para jugar partidas de Commander MTG con Codex como motor, juez y gestor de mesa. La app no pretende ser todavia un producto completo: es una mesa visual local para que el usuario pueda jugar en descansos desde el PC de empresa.

Prioridad absoluta: bajo perfil en PC de empresa.

- Sin npm.
- Sin servidor local.
- Sin instalaciones.
- Sin llamadas de red automaticas.
- Sin API keys.
- Sin descargas de imagenes.
- La app se abre directamente como `file://.../app/index.html`.

## Rol de Codex en la partida

Codex debe llevar la partida como motor/juez:

- Baraja y roba desde decklists cerradas.
- Mantiene biblioteca oculta y persistente.
- Gestiona pila, prioridad, turnos, fases, acciones de rivales y estado de mesa.
- Evalua amenaza internamente, sin focus artificial al usuario.
- Pregunta al usuario solo cuando tenga una respuesta legal/relevante.
- Presenta estado claro, mana abierto, pila, ventanas de interaccion y opciones legales numeradas.
- No da ayuda estrategica salvo reglas si el usuario pregunta.
- Usa enlaces de Scryfall solo para cartas nuevas, relevantes, poco conocidas o si el usuario lo pide.

La app es un visor/tabletop sincronizable, no un formulario lleno de botones. Los botones manuales quedan como fallback en `Modo edicion`.

## Preferencias UX del usuario

- Interfaz limpia, tipo videojuego/tabletop.
- No mostrar botones innecesarios durante partida normal.
- No mostrar en tarjetas superiores:
  - Amenaza.
  - Biblioteca.
  - Mano.
- Amenaza se mantiene solo como memoria interna para Codex.
- Biblioteca debe permanecer oculta para evitar informacion/trampas.
- Mano ya tiene su panel/zona.
- Mostrar siempre mana abierto.
- Usar nombres completos de cartas, no abreviaturas.
- Las cartas deben verse como proxies bonitas.
- Si no hay imagen local, usar proxy visual.
- El usuario quiere que al pasar el raton por una carta esta se expanda en el mismo sitio, de forma elegante y no exagerada, mostrando mas informacion.
- El usuario NO quiere un popup/modal grande para el detalle de carta.

## Estado actual de la app

Archivos principales:

- `app/index.html`
- `app/main.js`
- `app/styles.css`
- `app/README.md`
- `work/tabletop-state.json`
- `database/cards.json`
- `database/deck-cards.json`
- `database/card-schema.json`
- `assets/card-images/README.md`

La app tiene:

- Pantalla inicial de prepartida.
- Configuracion de formato:
  - todos contra todos.
  - dos cabezas.
- Nivel de mesa:
  - 6.
  - 7.
  - 8.
- Dificultad de rivales:
  - relajada.
  - equilibrada.
  - exigente.
- Nombres de rivales manuales o aleatorios.
- Carga de mazos desde `.txt`.
- Mano inicial y mulligan solo en prepartida.
- Al entrar al tablero desaparece la prepartida.
- Tabletop con jugadores, vida, comandante, mana abierto, campo, mano del usuario, mano oculta de rivales, cementerio, exilio, mando, pila, cartas vistas y log.
- `Modo edicion` para mostrar controles manuales.
- Boton `Carpeta` para conectar carpeta con File System Access API si el navegador lo permite.
- Boton `Sincronizar` para leer `work/tabletop-state.json` y `database/*.json`.
- Guardado local/offline.

## Base de datos local

`database/cards.json` es el catalogo local. Cada carta puede tener:

- `name`
- `mana_cost`
- `type_line`
- `oracle_text`
- `rarity`
- `color_identity`
- `scryfall_url`
- `image.local_path`
- `image.remote_url`
- `image.status`
- `needs_data`
- `is_legendary`
- `supertypes`
- `card_types`
- `subtypes`
- `creature_type`
- `power`
- `toughness`

La app de empresa solo debe usar `image.local_path`. No debe usar imagenes remotas para pintar la mesa.

`assets/card-images/` existe para imagenes cacheadas localmente. La idea futura es descargar/cachear imagenes desde PC personal y copiar al PC de empresa.

## Deck activo del usuario

Archivo:
`decks/user_lord_nazgul.txt`

Comandante:
`Lord of the Nazgûl`

Cambios aplicados:

- Sale `Witch-king, Bringer of Ruin`; entra `Crippling Fear`.
- Sale `Negate`; entra `Lazotep Plating`.
- Sale `Shore Up`; entra `Plumb the Forbidden`.
- `Stock Up` se mantiene.

## Datos locales de Lord of the Nazgûl

Ya estan guardados en `database/cards.json` y como catalogo base en `app/main.js`.

- Nombre: `Lord of the Nazgûl`
- Coste: `{3}{U}{B}`
- Tipo: `Legendary Creature — Wraith Noble`
- Texto:
  - `Flying`
  - `Wraiths you control have protection from Ring-bearers.`
  - `Whenever you cast an instant or sorcery spell, create a 3/3 black Wraith creature token with menace. Then if you control nine or more Wraiths, Wraiths you control have base power and toughness 9/9 until end of turn.`
- Fuerza/resistencia: `4/3`
- Rareza: `rare`
- Identidad de color: `B`, `U`
- Scryfall: `https://scryfall.com/card/ltc/60/lord-of-the-nazg%C3%BBl`
- Imagen local: vacia.
- Estado imagen: `missing`.

## Cambio reciente que hay que modificar

Se implemento un modal/popup grande para ver detalle de carta:

- HTML: `#cardDetailModal`
- JS:
  - `showCardDetail`
  - `closeCardDetail`
  - click sobre `.mtg-card` abre modal
  - Escape cierra modal
- CSS:
  - `.card-detail-modal`
  - `.card-detail-panel`
  - `.card-detail-*`

El usuario NO quiere este popup grande.

## Siguiente tarea exacta

Sustituir el popup/modal por expansion elegante en la propia carta:

1. Eliminar o dejar sin uso el modal grande.
2. Al pasar el raton por cualquier `.mtg-card`, expandir la carta en el mismo sitio.
3. La expansion debe ser moderada, no enorme.
4. Debe funcionar en todas las cartas:
   - mano del usuario.
   - campo.
   - cementerio.
   - exilio.
   - mando.
   - pila.
5. La proxy base debe seguir mostrando:
   - nombre completo.
   - coste si existe.
   - arte local si existe o iniciales si no.
6. La expansion debe mostrar mas informacion:
   - tipo completo.
   - legendaria si aplica.
   - subtipo/arquetipo, por ejemplo `Wraith Noble`.
   - rareza.
   - fuerza/resistencia si existe.
   - texto de reglas si existe.
7. No mostrar la zona dentro de la carta base. Si hace falta, mostrarla solo como detalle secundario en expansion.
8. Mantener todo offline.
9. Validar:
   - `node --check app\main.js`
   - parsear JSON de `database/cards.json`, `database/card-schema.json`, `work/tabletop-state.json`
   - comprobar que no aparecen patrones de red:
     - `fetch(`
     - `XMLHttpRequest`
     - `<script src="http`
     - `<link rel="stylesheet" href="http`
     - `import `

## Instrucciones de trabajo

- Responder en espanol.
- Ser breve en explicaciones para ahorrar tokens.
- No leer historico largo de conversaciones.
- Usar este documento como fuente de contexto.
- Mirar solo los archivos necesarios.
- Usar `apply_patch` para ediciones manuales.
- Mantener line endings existentes.
- No usar red salvo peticion explicita.
- No intentar automatizar `file://` con Browser.

