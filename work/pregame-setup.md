# Preparacion de partida

Checklist antes de empezar.

## 1. Elegir mesa

- Seleccionar un archivo de `tables/`.
- Confirmar nivel de poder, velocidad y politica de combos.
- Registrar mesa en `work/compact-state.md`.

## 2. Elegir rivales

Para cada rival:

- Decklist cerrada en `decks/`.
- Entrada en `database/decks.json`.
- Perfil basado en `work/player-profile-template.md`.
- Comandante, colores, plan principal y nivel de interaccion.

## 3. Verificar mazos

- Commander separado.
- 99 cartas en mazo.
- No cartas fuera de identidad de color.
- No duplicados ilegales salvo tierras basicas o excepciones reales.
- Banlist/Commander legal si se va a jugar con legalidad estricta.

## 4. Barajar con seed

- Usar `work/seed.txt`.
- Guardar orden oculto de bibliotecas en `work/private-state.json`.
- No mostrar bibliotecas al usuario salvo cartas reveladas por juego.

## 5. Manos iniciales y mulligans

- Robar 7 por jugador.
- Aplicar mulligan London.
- Rivales deciden mulligan segun perfil, no segun conocimiento del topdeck.
- Registrar mulligans en `work/private-state.json` y resumen publico en `work/transcript.md`.

## 6. Inicio

- Determinar orden de turno.
- Actualizar `work/game-state.json`.
- Actualizar `work/compact-state.md`.
- Anadir comandantes a `database/cards-seen.json` y `database/cards-seen.md`.
