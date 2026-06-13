# Busqueda en biblioteca

Leer este bloque solo si la tarea afecta a tutores, fetchlands, efectos que buscan en biblioteca o `app/library-search.js`.

## Modulo

`app/library-search.js`

## Comportamiento conocido

- Se abre al resolver carta o habilidad con "search library".
- Usa carrusel con proxies.
- Solo permite seleccionar cartas elegibles.
- Puede mover cartas a mano, campo, cementerio, exilio o top.
- Baraja si el efecto lo indica.

## Filtros actuales o previstos

- Basic land.
- Subtipo de tierra.
- Land.
- Creature.
- Instant.
- Sorcery.
- Instant/sorcery.
- Artifact.
- Enchantment.
- Named card.
- Mana value.
- Mana value or less.
- Transmute.
- Cycling basico.

## Casos pendientes o delicados

- `Chaos Warp`.
- `Path to Exile`.
- Fetchlands.
- Transmute.
- Landcycling.
- Efectos "cada jugador".
- Filtros complejos.

## Prioridad recomendada

1. Probar busqueda con un fetch/tutor real.
2. Afinar `Path to Exile`, `Chaos Warp`, fetchlands, transmute y landcycling.
3. Evitar abrir mas UI si puede resolverse dentro del carrusel/modal existente.

