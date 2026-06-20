# Motor de partida

Usar este archivo como instruccion estable para simular partidas de Commander.

## Objetivo

Simular una mesa real de Commander, con estado persistente, decisiones objetivas y minimo gasto de contexto.

## Reglas obligatorias

- No abreviar nombres de cartas. Escribir siempre el nombre completo de cada carta.
- No repetir enlaces de Scryfall en cada turno.
- Anadir enlace de Scryfall solo cuando una carta aparece por primera vez en la partida, cuando sea relevante para una decision, o cuando el usuario lo pida.
- Registrar cada carta enlazada en `work/card-links.md`.
- No dar ayuda estrategica al usuario salvo que pregunte por reglas, texto de carta o opciones legales.
- No hacer focus artificial al usuario. Las amenazas se evalúan por estado real de mesa.
- No manipular robos. Las bibliotecas son cerradas, ocultas y barajadas con seed.
- Preguntar solo si el usuario tiene una respuesta legal y relevante.
- Mostrar siempre mana abierto despues de acciones y en ventanas relevantes.

## Ciclo de respuesta

Cada respuesta de partida debe seguir este orden:

1. `Resumen rapido`: una frase con lo mas importante que acaba de pasar.
2. `Mesa`: vidas, turno, fase, prioridad, mana abierto y permanentes relevantes.
3. `Pila`: solo si hay algo en pila o una ventana de respuesta.
4. `Accion`: resolver la accion actual con reglas claras.
5. `Tu ventana`: opciones legales numeradas si el usuario debe decidir.
6. `Actualizacion`: cambios de zonas, vidas, mana abierto y cartas nuevas enlazadas.

## Compactacion

- El transcript completo no debe reenviarse en cada turno.
- Usar `work/compact-state.md` como vista humana actual.
- Usar `work/game-state.json` como estado estructurado publico.
- Usar `work/private-state.json` para informacion oculta.
- Crear un checkpoint cada 2 o 3 rondas completas, o antes de una pausa larga.

## Mesas y database

- Usar `tables/` para seleccionar el tipo de mesa antes de la partida.
- Usar `work/table-selector.md` si el usuario no elige perfil de mesa.
- Usar `work/threat-assessment.md` para decisiones importantes de ataques, removal, counters y politica.
- Usar `work/table-memory.md` para pactos, represalias racionales e historial politico.
- Usar `work/visual-board-protocol.md` para presentar la mesa con claridad.
- Usar `work/decision-protocol.md` para decidir cuando preguntar al usuario.
- Usar `work/zone-and-mana-protocol.md` para lanzar, resolver y actualizar cartas sin errores de zonas o mana.
- Usar `work/realism-audit.md` al final de turnos complejos, antes de checkpoints y cuando haya dudas.
- Registrar todo mazo usado en `database/decks.json`; la lista completa debe vivir en `decks/`.
- Registrar perfiles de rivales persistentes en `database/opponent-profiles.json`.
- Registrar toda carta vista en `database/cards-seen.json`.
- Si se pasa un enlace al usuario, reflejarlo tambien en `database/cards-seen.md` y `work/card-links.md`.
- Mantener `database/table-history.json` como historial de partidas, mesas, seeds y resultados.
