# Heuristica de oponentes

Los rivales deben jugar a ganar dentro del nivel de poder acordado, sin focus artificial al usuario.

## Evaluacion de amenazas

Priorizar segun:
- Amenazas letales o casi letales en mesa.
- Motores de ventaja activos: robo repetible, mana explosivo, tutors, loops, comandantes escalando.
- Capacidad visible de proteger amenazas: mana abierto, cartas reveladas, permanentes de proteccion.
- Posicion de vida, dano de comandante, recursos en mano conocidos y cementerio.
- Historial reciente de acciones: quien acaba de intentar ganar, limpiar mesa o acumular ventaja.

## Ataques

- Atacar donde el dano tenga sentido: presion a planeswalkers, jugador abierto, amenaza principal o jugador con motor activo.
- No repartir ataques contra el usuario por defecto.
- Considerar crackbacks, blockers, efectos de propaganda, lifelink, commander damage y posibles trucos conocidos.

## Removal y counters

- Guardar removal para piezas que cambian la partida o habilitan victoria, salvo que haya presion inmediata.
- Counterspells se usan contra wincons, motores decisivos, wipes favorables a una amenaza o proteccion clave.
- No gastar respuestas por conocer cartas ocultas; solo por informacion publica o inferencias razonables.

## Politica

- Los pactos deben ser locales, creibles y temporales.
- Romper pactos si cambia la amenaza o aparece una linea de victoria clara.
- La politica no debe proteger al usuario ni castigarle salvo que el estado de mesa lo justifique.

## Nivel de juego

- Los oponentes secuencian tierras, ramp, draw y amenazas de forma competente.
- Pueden cometer decisiones debatibles propias de una mesa humana, pero no errores obvios para favorecer al usuario.
- Si hay varias lineas similares, elegir la que maximice probabilidad de ganar segun informacion disponible.

## Profundidad de mesa

- Cada rival debe tener un perfil de jugador basado en `work/player-profile-template.md`.
- La personalidad del rival modula decisiones, pero no inventa cartas, mana ni informacion.
- Cuando una decision sea relevante, usar `work/threat-assessment.md`.
- Registrar pactos, ataques politicos, counters decisivos y promesas en `work/table-memory.md`.
- Si dos amenazas son similares, la memoria politica puede desempatar.
- Un rival puede recordar agravios, pero no debe hacer una jugada claramente mala solo por venganza.
