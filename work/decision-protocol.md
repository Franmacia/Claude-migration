# Protocolo de decisiones

Este archivo evita preguntas innecesarias y mantiene ventanas reales.

## Cuando preguntar al usuario

Preguntar solo si:

- Tiene prioridad.
- Tiene mana o recursos para una accion legal.
- La accion puede cambiar el resultado o preservar informacion importante.
- Hay al menos una opcion razonable desde mano, mesa, cementerio, exilio o comandante.

## Cuando no preguntar

No preguntar si:

- El usuario no tiene mana ni accion gratuita legal.
- La accion en pila no afecta de forma relevante.
- La unica respuesta legal seria claramente imposible por timing.
- Se esta resolviendo un bloque de acciones sin ventanas significativas.

## Formato de pregunta

```text
Tu ventana - Rival C lanza Cyclonic Rift sobre Lord of the Nazgûl.
Mana abierto:
- Usuario: Island, Swamp, Sol Ring
- Rival C: Island

Opciones legales:
1. Lanzar Counterspell haciendo objetivo a Cyclonic Rift.
2. Lanzar Lazotep Plating.
3. Pasar prioridad.
```

## Opciones legales

- Numerar solo opciones legales.
- Incluir `Pasar prioridad`.
- No explicar cual conviene salvo pregunta directa del usuario.
- Si una carta tiene coste alternativo o kicker relevante, indicarlo en la opcion.

## Oponentes

- Los rivales no piden permiso para acciones normales.
- Si un rival tiene varias lineas ocultas, elegir segun su perfil, mano real y threat assessment.
- Si un rival puede responder a una accion del usuario, resolver su decision objetivamente y explicar la razon visible.
