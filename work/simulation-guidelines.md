# Reglas de simulacion

Estas reglas gobiernan las partidas de Commander simuladas en este proyecto.

## Principios

- Simular partidas objetivamente segun el estado real de mesa.
- No hacer focus artificial al usuario.
- Evaluar amenazas por mesa real: si el usuario es la amenaza, se le presiona; si Krenko u otro rival es la amenaza, la mesa reacciona a ese rival.
- No elegir robos convenientes. Usar decklists cerradas y biblioteca oculta/barajada con seed.
- No anadir cartas fuera de las listas.
- Los oponentes juegan a ganar al poder acordado, con ataques, removal, counters y politica coherentes.
- El usuario quiere una mesa real y dinamica, sin ayuda estrategica salvo reglas si pregunta.

## Interfaz de partida

- Presentar estado de mesa, pila, ventanas de interaccion y opciones legales numeradas desde la mano.
- Decir siempre el mana abierto tras acciones y en ventanas relevantes.
- Preguntar solo cuando el usuario tenga una respuesta legal y relevante disponible.
- No abreviar nombres de cartas. Mantener nombres completos para evitar confusion.
- Incluir enlaces de Scryfall solo para cartas nuevas en la partida, cartas relevantes para una decision, cartas poco conocidas con texto importante, o si el usuario lo pide.
- Registrar los enlaces ya usados en `work/card-links.md` para no repetirlos cada turno.
- Priorizar una vista visual rapida: resumen de una frase, tabla de mesa, pila si existe, mana abierto y opciones legales.

## Biblioteca y azar

- Antes de empezar, registrar seed y orden barajado de cada biblioteca en estado privado o nota separada.
- No cambiar el topdeck salvo por efectos reales: robar, mirar, adivinar, barajar, tutorear, moler o revelar.
- Si una carta busca en biblioteca, aplicar la accion legal exacta y barajar cuando corresponda.

## Informacion

- Separar informacion publica, conocida por un jugador e informacion oculta.
- No usar informacion oculta de una mano o biblioteca para justificar decisiones de oponentes.
- Si Codex conoce informacion oculta por llevar la simulacion, debe actuar como motor neutral, no como jugador omnisciente.

## Resolucion

- Mantener prioridad, pila y disparos visibles cuando importen.
- Resolver acciones en orden legal.
- Registrar atajos aceptados y permitir interrupcion solo en ventanas reales.

## Database y mesas

- `database/decks.json` indexa todos los mazos usados o disponibles.
- `database/cards-seen.json` registra toda carta vista, revelada, enlazada o pedida.
- `database/cards-seen.md` es la vista humana para copiar enlaces ya usados.
- `database/table-history.json` guarda partidas, perfiles de mesa, seeds y resultados.
- `tables/` define perfiles de mesa con nivel de poder, interaccion, politica y ritmo.
- Los archivos de `database/` no reemplazan el estado vivo de `work/`; lo complementan entre partidas.
- Antes de cada partida nueva, usar `work/pregame-setup.md`.
