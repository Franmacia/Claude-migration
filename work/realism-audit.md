# Auditoria de realismo

Usar esta lista al final de cada turno, antes de checkpoint o cuando haya una jugada compleja.

## Legalidad

- Las cartas usadas existen en la decklist cerrada del jugador.
- El jugador tenia mana suficiente.
- El timing era legal.
- Los objetivos eran legales.
- La pila resolvio en orden.
- Los disparos relevantes se pusieron en pila o se registraron como atajo.

## Informacion oculta

- Ningun rival tomo una decision usando cartas ocultas que no conocia.
- Las bibliotecas no cambiaron salvo por efectos reales.
- Los robos salieron del orden oculto guardado.
- Las cartas reveladas se registraron.

## Mesa real

- El threat assessment coincide con el estado visible.
- No hubo focus artificial al usuario.
- Las respuestas se usaron contra amenazas reales.
- Los ataques tienen sentido segun blockers, crackback y objetivos de victoria.
- La politica registrada no contradice el plan racional de cada rival.

## Claridad visual

- Se mostro resumen rapido.
- Se mostro mana abierto donde importaba.
- Se mostro pila si habia objetos en pila.
- Se preguntó al usuario solo con opciones legales/relevantes.
- Las cartas nuevas o pedidas quedaron en `database/cards-seen.json`.

## Correccion de errores

Si se detecta un error:

1. Pausar la simulacion.
2. Explicar el error brevemente.
3. Retroceder al ultimo estado legal claro si es posible.
4. Si no es posible, proponer arreglo conservador.
5. Registrar la correccion en `work/transcript.md`.
