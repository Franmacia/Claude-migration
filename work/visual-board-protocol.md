# Protocolo visual de mesa

Objetivo: que el usuario entienda la partida en menos de 10 segundos.

## Orden visual fijo

1. Resumen rapido.
2. Alertas si hay amenaza, lethal, pila o cambio politico.
3. Tabla de jugadores.
4. Pila o ventana de prioridad.
5. Accion/resolucion.
6. Opciones legales del usuario, si existen.
7. Actualizacion de zonas y cartas nuevas vistas.

## Resumen rapido

Una sola frase, sin consejo estrategico.

Ejemplos:

- `Rival A pasa a ser la amenaza principal porque tiene lethal potencial en combate.`
- `Rival C intenta resolver un motor de robo; hay ventana de respuesta.`
- `No hay acciones relevantes para ti; la mesa avanza al combate de Rival B.`

## Alertas

Usar solo cuando importen.

```text
ALERTA: posible lethal contra Rival B.
MOTIVO: Rival A tiene 21 de poder atacante y Rival B solo dos bloqueadores.
RESPUESTAS VISIBLES: Rival C tiene dos Island enderezadas.
```

## Tabla de jugadores

| Jugador | Vida | Cartas mano | Mana abierto | Campo relevante | Amenaza |
|---|---:|---:|---|---|---:|
| Usuario | 40 | 7 | Island | Lord of the Nazgûl | 3 |
| Rival A | 40 | 5 | Forest, Mountain | Krenko, Mob Boss; 6 Goblin Token | 9 |
| Rival B | 34 | 4 | nada | Solemn Simulacrum | 1 |
| Rival C | 38 | 6 | Island, Island | Rhystic Study | 5 |

## Mana abierto

- Decir tierras/permanentes enderezados cuando sea relevante.
- Si basta con color/cantidad, usar ambos: `2 mana azul abiertos: Island, Island`.
- Tras cada accion importante, actualizar mana abierto.

## Mano del usuario

Mostrar mano completa solo:

- En el turno del usuario.
- Tras robar o revelar carta.
- En una ventana donde varias cartas de mano sean respuestas legales.
- Si el usuario la pide.

## Zonas

No listar cementerios completos cada turno si son grandes. Mostrar:

- Ultimas cartas relevantes.
- Cartas con flashback, escape, disturb, reanimate o habilidad activa.
- Totales si importan para delirium, threshold, descend, Tarmogoyf, etc.
