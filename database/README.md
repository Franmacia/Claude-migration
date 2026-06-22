# Database ligera

Esta carpeta guarda memoria reutilizable entre partidas.

## Archivos

- `decks.json`: indice de mazos conocidos, activos y rivales disponibles.
- `cards.json`: catalogo local de cartas con coste, tipo, texto, rareza e imagen local si existe.
- `deck-cards.json`: relacion mazo -> cartas y cantidades.
- `cards-seen.json`: registro estructurado de cartas que han aparecido, se han revelado o el usuario ha pedido.
- `cards-seen.md`: vista humana rapida de cartas vistas con enlaces.
- `table-history.json`: historial de mesas, seeds, resultados y notas.
- `app-graph.json`: grafo estructural ligero para que Codex/Claude sepan que leer y que seams existen.

## Reglas de uso

- Toda carta que aparezca publicamente debe registrarse en `cards-seen.json`.
- Toda carta con enlace pasado al usuario debe reflejarse tambien en `cards-seen.md`.
- Los mazos completos viven en `decks/`; `decks.json` solo indexa, clasifica y verifica.
- Las imagenes viven en `assets/card-images/` y deben estar cacheadas localmente.
- La app de trabajo no descarga imagenes ni consulta APIs externas.
- La orquestacion IA no depende del Vault de Obsidian: la fuente de verdad del grafo vive en `database/app-graph.json` y se regenera con `node tools/build-app-graph.js`.
- No anadir cartas inventadas a un mazo. Si una carta no esta en la decklist cerrada, no existe para esa partida.
- Si se cambia una decklist, actualizar `decks.json` y registrar el cambio en `work/transcript.md`.

## Campos minimos de una carta vista

```json
{
  "name": "Nombre exacto",
  "scryfall_url": "https://scryfall.com/search?q=%21%22Nombre%20exacto%22",
  "first_seen": "turno o setup",
  "first_seen_zone": "command_zone | battlefield | stack | graveyard | exile | revealed | hand",
  "seen_from": ["Usuario"],
  "notes": ""
}
```

## Campos minimos de un mazo

```json
{
  "deck_id": "id_estable",
  "name": "Nombre de mesa",
  "owner": "Usuario o Rival A",
  "commander": "Comandante",
  "decklist_path": "decks/archivo.txt",
  "status": "active | available | archived",
  "power_target": 7,
  "archetypes": ["spellslinger", "typal"],
  "verified": {
    "commander_cards": 1,
    "deck_cards": 99,
    "last_checked": "2026-06-12"
  }
}
```

## Campos recomendados de una carta de catalogo

```json
{
  "name": "Sol Ring",
  "mana_cost": "{1}",
  "type_line": "Artifact",
  "oracle_text": "{T}: Add {C}{C}.",
  "rarity": "uncommon",
  "color_identity": [],
  "scryfall_url": "",
  "image": {
    "local_path": "assets/card-images/sol-ring.jpg",
    "remote_url": "",
    "status": "cached"
  },
  "needs_data": false
}
```
