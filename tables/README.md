# Mesas

Las mesas definen el tipo de experiencia antes de jugar: nivel de poder, ritmo, politica, interaccion y seleccion de rivales.

## Como elegir mesa

1. Elegir perfil por experiencia deseada, no por favorecer al usuario.
2. Confirmar nivel de poder y tolerancia a combos.
3. Asignar tres rivales con mazos reales y decklists cerradas.
4. Registrar la mesa elegida en `work/compact-state.md`, `work/game-state.json` y `database/table-history.json`.

## Perfiles incluidos

- `mid-power-interactive.json`: mesa equilibrada, respuestas razonables, partidas dinamicas.
- `high-power-interactive.json`: mas eficiente, mas counters/removal, amenazas tempranas.
- `battlecruiser-politics.json`: mas permanentes grandes, politica y combate, menos stacks complejos.
- `tribal-creature-pressure.json`: criaturas, ataques, motores tribales y wipes importantes.
- `spell-heavy-control.json`: pila mas activa, ventanas de prioridad frecuentes.

## Regla central

Una mesa real no gira alrededor del usuario. Gira alrededor de quien este ganando, quien pueda ganar pronto o quien haya generado ventaja visible.
