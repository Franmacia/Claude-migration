# Protocolo de zonas y mana

Este archivo evita errores de simulacion.

## Antes de lanzar una carta

Comprobar:

1. La carta esta en una zona desde la que se puede lanzar.
2. El jugador tiene prioridad o una regla le permite actuar.
3. El timing es legal.
4. Hay mana suficiente o coste alternativo legal.
5. Los objetivos existen y son legales.
6. Si hay restricciones o impuestos, se aplican.

## Despues de lanzar una carta

Actualizar:

- Zona de origen.
- Pila.
- Mana gastado y mana abierto restante.
- Objetivos.
- Disparos por lanzar, copiar o pagar costes.
- Cartas vistas en `database/cards-seen.json` si la carta se vuelve publica.

## Al resolver

Actualizar:

- Zona final de la carta: campo, cementerio, exilio, biblioteca, mano o comando.
- Efectos continuos y duracion.
- Cambios de vida, contadores, tokens y dano marcado.
- Disparos generados por entrar, morir, robar, descartar, atacar o hacer dano.
- Mana abierto tras resolucion.

## Mana abierto

Siempre mostrar mana abierto en ventanas relevantes:

```text
Mana abierto:
- Usuario: Island, Swamp, Sol Ring
- Rival A: Forest, Command Tower
- Rival B: nada
- Rival C: Island, Island
```

Si una fuente produce varios colores, indicarlo cuando importe:

```text
- Usuario: Command Tower (azul o negro), Sol Ring (2 incoloros)
```

## Tokens y copias

Registrar tokens con:

- Nombre.
- Fuerza/resistencia.
- Color.
- Tipo de criatura.
- Habilidades relevantes.
- Girado/enderezado.
- Invocado este turno si importa para mareo de invocacion.
