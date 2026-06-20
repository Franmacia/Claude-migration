# Tabletop Magic

App Commander local offline para jugar en el PC. Claude actúa como motor, juez y gestor de mesa.

**Ruta del proyecto:** `C:\Users\fmaciaal\OneDrive - NTT DATA EMEAL\Documentos\TableTop Magic`
**Deck activo:** Lord of the Nazgûl (Dimir Wraith/spellslinger)

---

## Principios de diseño

- Sin npm · sin servidor · sin imports ES · abre como `file://`
- Sin llamadas de red automáticas (Scryfall: máx 10-20 cartas si hace falta)
- Sin API keys · sin imágenes remotas durante la partida
- LF en todos los archivos del proyecto
- `main.js` no crece con lógica pesada — módulos separados para todo

---

## Hitos

- [x] **M0 · Arquitectura & setup** — file://, estructura de módulos, sin npm/server
- [x] **M1 · Prepartida & carga de mazos** — formato FFA/2HG, power 6/7/8, dificultad, `.txt` loader, mulligan
- [x] **M2 · Tablero visual Commander** — mesa, vida, campo, mano, manos ocultas, cementerio, exilio, mando, pila, log
- [x] **M3 · UI de cartas con hover** — proxies visuales, expansión moderada hover/focus (sin popup grande)
- [x] **M4 · Motor de reglas base** — fases, prioridad, pila, acciones por zona, flash, flashback, escape, unearth, foretell, adventure…
- [ ] **M5 · Búsqueda en biblioteca** — modal/carrusel funcional ✓, filtros básicos ✓ · Falta: Chaos Warp, fetchlands, filtros complejos
- [ ] **M6 · Prioridad/pila automática** — contar pases, resolver pila cuando todos pasen, reset prioridad
- [ ] **M7 · IA de rivales** — motor de decisión ligero, sin revelar info oculta, Codex genera comandos JSON
- [ ] **M8 · Validación de mana/costes** — parseo abierto + check aproximado antes de lanzar
- [ ] **M9 · Caché de imágenes locales** — pipeline home → PC empresa, `assets/card-images/`

---

## Todo técnico

### Hecho ✓
- [x] `rules-engine.js` detecta zonas y timing por zona
- [x] `library-search.js` — modal + carrusel + filtros de tipo básico
- [x] `card-analyzer.js` — genera `cardEngineIndex` al exportar/guardar
- [x] Hover expansion (popup grande eliminado a petición)
- [x] File System Access API (botones Carpeta / Sincronizar)
- [x] Sistema de handoff / context blocks (`context/`, `work/handoff-next-conversation.md`)
- [x] `database/cards.json` con schema local
- [x] Cambios de lista Lord of the Nazgûl aplicados

### Parcial ~
- [ ] `library-search.js` — Chaos Warp completo (shuffle permanente + reveal top + poner en campo)
- [ ] `library-search.js` — filtros complejos ("mana value ≤ N lands", "different names", "up to X")
- [ ] `library-search.js` — efectos multi-jugador (oponente busca / cada jugador busca)

### Pendiente
- [ ] `rules-engine.js` usar `cardEngineIndex` en vez de parsear `oracle_text` en vivo
- [ ] Prioridad automática completa (contar pases, resolver pila cuando todos pasen)
- [ ] IA ligera de rivales — Codex genera acciones, app las aplica vía `command-engine.js`
- [ ] Validación de coste de mana (parseo abierto + check aproximado)
- [ ] Pipeline de imágenes locales (caché home → copiar a PC empresa)
- [ ] Datos de rivales en `database/opponent-profiles.json`
- [ ] Probar búsqueda en biblioteca con tutor/fetch real en partida

---

## Arquitectura de módulos

| Módulo | Responsabilidad |
|---|---|
| `app/main.js` | DOM, eventos, render, localStorage, File System Access API |
| `app/card-database.js` | Catálogo, normalización e hidratación de cartas |
| `app/card-ui.js` | Proxies visuales y expansión hover |
| `app/deck-engine.js` | Decklists, robo y barajado RNG |
| `app/state-core.js` | Estado inicial y normalización |
| `app/command-engine.js` | Comandos JSON de Claude, movimientos por zonas |
| `app/rules-engine.js` | Turnos, fases, prioridad, pila, timing, acciones jugables |
| `app/card-analyzer.js` | Análisis local cacheado al exportar/guardar |
| `app/library-search.js` | Búsquedas en biblioteca, filtros, carrusel visual |

### Base de datos local
| Fichero | Contenido |
|---|---|
| `database/cards.json` | Catálogo local de cartas |
| `database/card-engine-index.json` | Índice generado de análisis |
| `database/deck-cards.json` | Resumen de mazos |
| `work/tabletop-state.json` | Estado sincronizable |

---

## Reglas de trabajo (para Claude)

1. Leer `work/handoff-next-conversation.md` primero
2. Después `work/module-index.md`, abrir solo el módulo necesario
3. Validar JS tocado: `node --check app\archivo.js`
4. Validar JSON: parsear `database/cards.json`, `card-schema.json`, `card-engine-index.json`, `work/tabletop-state.json`
5. Mantener LF · usar `Edit` puntual, no `Write` completo
6. Sin red automática · sin npm · sin imports ES

---

## Deck activo

**Lord of the Nazgûl** — Dimir (U/B) Wraith tribal / spellslinger

Cambios aplicados:
- Sale `Witch-king, Bringer of Ruin` → entra `Crippling Fear`
- Sale `Negate` → entra `Lazotep Plating`
- Sale `Shore Up` → entra `Plumb the Forbidden`
- `Stock Up` se mantiene

Lista completa: `decks/user_lord_nazgul.txt`
