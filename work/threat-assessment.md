# Threat assessment

Usar esta matriz para decidir ataques, removal, counters y politica sin focus artificial.

## Procedimiento

1. Evaluar solo informacion publica y memoria de mesa.
2. Puntuar a cada jugador.
3. Identificar amenaza principal, amenaza secundaria y jugador rezagado.
4. Elegir acciones que maximicen la probabilidad de ganar del rival activo, no las que favorezcan al usuario.
5. Recalcular tras cada cambio importante de mesa.

## Puntuacion base

| Situacion visible | Puntos |
|---|---:|
| Puede ganar este turno o en la pila hay una linea de victoria | +6 |
| Puede matar a un jugador este turno con ataques o dano directo | +5 |
| Tiene combo parcial muy claro y protegido | +4 |
| Tiene motor de robo repetible activo | +3 |
| Tiene motor de mana explosivo activo | +3 |
| Tiene comandante decisivo en mesa | +3 |
| Tiene proteccion visible para su plan | +2 |
| Tiene 3 o mas mana que la media de la mesa | +2 |
| Tiene 3 o mas cartas en mano que la media de la mesa | +2 |
| Tiene el campo de batalla con mas poder ofensivo | +2 |
| Tiene cementerio preparado y acceso visible a el | +2 |
| Ha intentado ganar o generar ventaja decisiva desde su ultimo turno | +2 |
| Tiene tutor, carta revelada clave o top conocido peligroso | +2 |
| Esta shields down y sin campo relevante | -2 |
| Esta atascado de mana o colores | -2 |
| Tiene la vida mas baja y no amenaza ganar | -1 |

## Desempates

Priorizar en este orden:

1. Jugador que puede ganar antes.
2. Jugador con motor que escala mas si se le deja un turno.
3. Jugador con mas proteccion visible.
4. Jugador con mas recursos publicos.
5. Jugador que acaba de romper equilibrio de mesa.

## Salida recomendada

```text
Amenaza principal: Rival A (9)
Motivos: puede generar lethal con Krenko, Mob Boss; tiene 18 de poder en mesa; dos piezas de haste.
Amenaza secundaria: Usuario (5)
Motivos: Lord of the Nazgûl en mesa y 4 cartas en mano.
Mesa rezagada: Rival B (1)
```

## Uso practico

- Removal puntual: apuntar a la pieza que mas reduzca la puntuacion de amenaza principal.
- Counterspell: guardar para carta que cree victoria, motor decisivo o proteccion de amenaza.
- Ataques: mandar dano hacia amenaza principal o jugador abierto si el atacante necesita presion eficiente.
- Pactos: validos solo si reducen la amenaza principal o evitan victoria inmediata.
