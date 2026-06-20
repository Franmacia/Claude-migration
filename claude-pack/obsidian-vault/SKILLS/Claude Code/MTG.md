# MTG — Skills y Agentes

> Uso personal. Magic: The Gathering Commander/EDH.
> Parte de [[index|Claude Code — Índice]].

---

## Skill: `mtg-commander`

Advisor de Commander/EDH. Análisis crítico completo: curva de maná, pips de color, simulación de manos, auditoría de sinergias y comparativa con el meta.

| Parámetro | Valor |
|-----------|-------|
| Fichero | `~/.claude/skills/mtg-commander/SKILL.md` |
| Activa con | "Commander", "EDH", "mazo", "carta", "combo", `/mtg`, `/commander` |
| Fuentes de datos | MTGGoldfish · Moxfield · EDHREC · Scryfall API |

---

## Reglas de mesa configuradas

| Regla | Detalle |
|-------|---------|
| Sin Game Changers | Cyclonic Rift, Rhystic Study, Smothering Tithe, Jeweled Lotus, Mana Crypt, Dockside Extortionist, Thassa's Oracle, Demonic Tutor, Mana Drain, Fierce Guardianship, Deflecting Swat, Nadu (baneado) |
| Bracket | Todos los mazos Bracket 3 (salvo pauper — se analiza aparte) |
| Verificación | Obligatoria en Scryfall antes de analizar cualquier carta |

---

## Comandos

| Comando | Acción |
|---------|--------|
| `/commander fetch <url>` | Analiza mazo desde URL (Goldfish/Moxfield/Archidekt) |
| `/commander review <decklist>` | Análisis completo — 6 módulos en orden |
| `/commander handsim [N]` | Simula N manos de apertura (defecto: 7) |
| `/commander eval <carta> en <cmd>` | Evalúa si una carta merece slot en ese mazo |
| `/commander meta <comandante>` | Comparativa contra listas reales del meta |
| `/commander identity` | Solo módulo de identidad (gameplan, win cons) |
| `/commander curve` | Solo análisis de curva y mana base |
| `/commander synergy` | Solo auditoría de sinergias |
| `/commander score` | Solo puntuación crítica |

---

## Módulos del análisis completo

| # | Módulo | Qué hace |
|---|--------|----------|
| 1 | **Identidad** | Gameplan, win conditions, sub-estrategias, coherencia (CORE/SUPPORT/INTERACTION/OFF-PLAN/RELLENO) |
| 2 | **Puntuación crítica** | 7 ejes puntuados de 1–10 + top 3 problemas críticos |
| 3 | **Curva y mana** | Curva CMC, pips de color por fuente, diagnóstico de mana base |
| 4 | **Simulación de manos** | N manos keepables vs mulligan, % de éxito |
| 5 | **Auditoría de sinergias** | Lista roja (off-plan), sinergias fuertes, piezas que faltan, combos detectados |
| 6 | **Meta** | Fetch de 5–8 mazos reales de Goldfish, comparativa directa, recomendaciones concretas |

---

## Escala de puntuación (módulo 2)

| Nota | Significado |
|------|-------------|
| 9–10 | cEDH / casi perfecto |
| 7–8 | Sólido, optimizado |
| 5–6 | Funcional, mejoras claras |
| 3–4 | Inconsistente, problemas estructurales |
| 1–2 | No funciona, rehacer base |

---

## Brackets de poder

| Bracket | Descripción |
|---------|-------------|
| B1 | Precon sin modificar |
| B2 | Mejoras temáticas, sin combos de 2 piezas |
| B3 | Tutores, combos lentos, interacción fuerte |
| B4 | cEDH — combo rápido, free spells, stax pesado |

---

## Scryfall API — endpoints útiles

```
# Carta por nombre (fuzzy)
GET https://api.scryfall.com/cards/named?fuzzy=<nombre>

# Buscar por texto de reglas en Commander
GET https://api.scryfall.com/cards/search?q=o:<texto>+f:commander

# Buscar por tipo + color
GET https://api.scryfall.com/cards/search?q=t:<tipo>+c:<color>+f:commander
```

---

## Lecciones aprendidas — Lord of the Nazgûl

> Errores concretos que el skill ya tiene internalizados para no repetir.

- Lord of the Nazgûl cuesta **CMC 5** (`{3}{U}{B}`), no 7
- **Talrand + Sedgemoor Witch son CORE**: con Maskwood Nexus en mesa sus tokens se convierten en Wraiths → activan Kindred Discovery → draw masivo
- **Maskwood Nexus es la pieza más crítica** del mazo (no Isochron Scepter)
- **Call of the Ring NO es off-plan**: Ring-bearer cambia frecuentemente → draw repetido
- **Skullclamp no funciona aquí**: tokens son 2/2, no mueren solos con el equip
- **Fabricate** activaría al Lord (CMC3, 1 sola palabra) pero el usuario prefiere no sobreoptimizar con tutores — diversión sobre eficiencia
