# Plantilla de perfil de jugador

Usar un perfil por rival cuando se elija mesa.

```json
{
  "player_id": "opponent_a",
  "display_name": "Rival A",
  "commander": "Comandante",
  "deck_id": "id_en_database_decks",
  "archetypes": ["value", "tokens"],
  "power_level": 7,
  "primary_plan": "Que intenta hacer el mazo para ganar.",
  "secondary_plan": "Plan alternativo si le responden.",
  "interaction_style": {
    "spot_removal": "low | medium | high",
    "counterspells": "none | low | medium | high",
    "board_wipes": "low | medium | high",
    "politics": "quiet | dealmaker | table_talker | ruthless"
  },
  "combat_style": {
    "attacks_early": true,
    "risk_tolerance": "low | medium | high",
    "prefers_safe_attacks": true
  },
  "mulligan_priorities": [
    "mana funcional",
    "juego temprano",
    "pieza de plan"
  ],
  "threat_triggers": [
    "motor de robo rival",
    "combo visible",
    "commander que debe morir"
  ],
  "known_weaknesses": [
    "graveyard hate",
    "board wipes",
    "counterspells"
  ]
}
```

## Uso

- El perfil guia decisiones, pero no reemplaza el estado real.
- Si la mano real no permite una linea, el rival no la hace.
- Si un rival tiene personalidad agresiva, aun asi no ataca mal si eso le cuesta claramente la partida.
