# Traspaso completo - Partidas de Magic

Directorio del proyecto:
`C:\Users\fmaciaal\Documents\Codex\2026-06-12\partidas-de-magic`

## Modo de trabajo

- Responder en espanol.
- Ahorrar tokens: leer primero este archivo, despues `work/module-index.md` y solo el modulo necesario.
- No leer historico de chat anterior.
- App local/offline por defecto:
  - sin npm
  - sin servidor
  - sin imports ES
  - sin llamadas de red automaticas
  - abre como `file://.../app/index.html`
- Internet no esta prohibido, pero usarlo con moderacion:
  - maximo razonable para alfa: consultas quirurgicas, por ejemplo 10-20 cartas si hace falta
  - no descargar imagenes
  - no hacer barridos masivos ni llamadas por refresh
  - cachear datos para no repetir
- Mantener LF de los archivos actuales.
- Usar `apply_patch` para ediciones manuales.
- Validar scripts tocados con `node --check`.
- Validar JSON si se toca `database/*.json` o `work/*.json`.

## Objetivo de la app

Alfa local llamada **Partidas de Magic** para jugar Commander con Codex como motor/juez/gestor de mesa.

La app debe funcionar como tabletop visual:

- muestra mesa, jugadores, vida, mano del usuario, manos ocultas de rivales, pila, cementerio, exilio, mando, cartas vistas y log
- mantiene biblioteca oculta
- Codex debe ayudar como motor de turno, juez y arbitro
- no debe dar ventaja escondida al usuario mostrando bibliotecas/manos rivales
- botones manuales existen como fallback en `Modo edicion`

## Archivos clave

- `app/index.html`: estructura y orden de scripts locales.
- `app/styles.css`: estilos, layout, cartas, modal de busqueda en biblioteca.
- `app/main.js`: pegamento principal; DOM, eventos, render, localStorage, File System Access API.
- `app/card-database.js`: catalogo base, normalizacion e hidratacion de cartas.
- `app/card-ui.js`: proxy visual de cartas y expansion hover.
- `app/deck-engine.js`: parser de mazos, barajado RNG, robo base.
- `app/state-core.js`: estado inicial, jugadores y normalizacion.
- `app/command-engine.js`: comandos JSON de Codex y movimientos por zonas.
- `app/rules-engine.js`: motor de turno/fases/prioridad/pila/acciones jugables.
- `app/card-analyzer.js`: analisis local cacheable al exportar/guardar.
- `app/library-search.js`: busquedas en biblioteca, filtros y carrusel.
- `database/cards.json`: catalogo local de cartas.
- `database/card-engine-index.json`: indice generado/cacheado de analisis de cartas.
- `database/deck-cards.json`: resumen de mazos.
- `work/tabletop-state.json`: estado sincronizable.
- `work/module-index.md`: indice rapido de modulos.
- `work/code-map.md`: mapa de codigo y checks.

## Arquitectura actual

### Front

- `index.html`
- `styles.css`
- `card-ui.js`
- funciones `render*` en `main.js`

### Back local / motor

- `card-database.js`
- `deck-engine.js`
- `state-core.js`
- `command-engine.js`
- `rules-engine.js`
- `card-analyzer.js`
- `library-search.js`

### Pegamento

- `main.js`

`main.js` no debe volver a crecer con logica pesada. Si se implementa una feature nueva, crear modulo o extender el modulo correspondiente.

## Estado funcional actual

La app ya tiene:

- pantalla de prepartida
- carga de mazos `.txt`
- mano inicial y mulligan
- formato todos contra todos / dos cabezas
- nivel de mesa 6/7/8
- dificultad de rivales
- tablero visual
- modo edicion
- mano visible del usuario
- manos ocultas rivales
- pila visual
- cementerio, exilio, mando, cartas vistas, log
- proxies de cartas con expansion al hover/focus
- motor visual de juego
- acciones sugeridas por fase/prioridad/pila
- busqueda en biblioteca con carrusel visual
- analisis local de cartas al exportar/guardar

## Motor de turno/reglas

Archivo:
`app/rules-engine.js`

Actualmente analiza:

- estado de partida
- jugador activo
- prioridad
- fase
- pila
- robo de turno
- tierra jugada por turno
- acciones jugables desde:
  - mano
  - cementerio
  - exilio
  - zona de mando
  - campo

Acciones/modelos actuales:

- avanzar fase
- pasar prioridad
- resolver pila
- robo de turno
- jugar tierra
- lanzar hechizo desde mano
- lanzar desde cementerio si detecta:
  - flashback / retrospectiva
  - jump-start
  - escape / escapatoria
  - retrace
  - aftermath
  - disturb
- activar desde cementerio si detecta:
  - unearth / desenterrar
  - embalm
  - eternalize
  - encore
  - scavenge
- lanzar desde exilio si detecta:
  - foretell
  - plot
  - suspend
  - adventure
  - texto tipo cast from exile
- lanzar comandante desde mando
- activar habilidades desde campo si detecta `:` en oracle_text
- detectar flash/destello
- detectar madness/demencia/mayhem como aviso

Limitacion: no valida coste de mana de forma completa. El motor sugiere timing y zona; Codex/jugador valida coste/condiciones finas.

## Busqueda en biblioteca

Archivo:
`app/library-search.js`

Se abre al resolver una carta/habilidad cuyo texto local indica busqueda en biblioteca.

Hace:

- identifica el jugador cuya biblioteca se busca
- infiere filtro del efecto
- abre modal/carrusel visual con proxies
- muestra solo cartas elegibles
- al seleccionar mueve carta a destino
- baraja si el efecto lo indica
- puede cerrar/barajar sin elegir

Filtros que ya infiere:

- cualquier carta
- carta llamada X
- tierra
- tierra basica
- tierra con subtipo Plains/Island/Swamp/Mountain/Forest
- criatura
- instantaneo
- conjuro
- instantaneo o conjuro
- artefacto
- encantamiento
- valor de mana exacto
- valor de mana X o menos
- same mana value / transmute
- landcycling / creaturecycling / artifactcycling / enchantmentcycling basico

Destinos que ya infiere:

- mano
- campo
- cementerio
- exilio
- top de biblioteca

Tambien:

- detecta si entra girada
- detecta revelar
- baraja si el efecto contiene shuffle

Pendiente:

- resolver casos tipo Chaos Warp por completo: barajar permanente en biblioteca, revelar top, poner permanente revelado en campo.
- mejorar efectos donde busca el oponente o cada jugador.
- filtros mas complejos como “mana value less than number of lands”, “with different names”, “up to X”.

## Analisis local/cacheado

Archivo:
`app/card-analyzer.js`

Se ejecuta sin boton nuevo:

- al pulsar `Exportar`
- al generar `Paquete Codex`
- al `Guardar` con carpeta conectada

Genera:

- `state.cardEngineIndex`
- `state.pendingCardLookups`
- `database/card-engine-index.json` si se guarda en carpeta

Detecta:

- keywords
- habilidades activadas
- habilidades disparadas
- habilidades de mana
- buscar biblioteca
- barajar biblioteca
- revelar
- destinos desde biblioteca
- interaccion tipo counter/removal/proteccion/robo/mana
- cola moderada de consultas recomendadas, maximo 20 incluidas en paquete

Importante:

- no llama a internet
- solo prepara cola/cache
- Codex puede consultar Scryfall de forma moderada cuando el usuario lo permita o cuando sea necesario como juez

## Politica de internet

El usuario no quiere “reventar Zscaler”, pero tampoco quiere que seamos tontos.

Regla practica:

- Durante partida normal: preferir 0 red.
- Si falta informacion critica de una carta, se puede consultar internet/Scryfall de forma moderada.
- 10-20 cartas en alfa es aceptable si aporta fiabilidad.
- Evitar 100 cartas o barridos masivos.
- No descargar imagenes.
- Cachear resultados.
- Consultas tipo Scryfall exact card son aceptables si se justifican.

## UX importante

- No usar popup grande para detalle de carta.
- Las cartas se expanden moderadamente con hover/focus.
- Para busqueda en biblioteca, si se usa ventana/modal esta bien porque es una accion dedicada.
- Carrusel de cartas/proxies para biblioteca.
- La biblioteca no se muestra fuera de la accion de busqueda.
- Al buscar, solo deben ser seleccionables cartas que cumplen el filtro.
- Mantener interfaz limpia tipo tabletop/videojuego.
- No meter botones nuevos si puede integrarse en flujos existentes.
- El usuario prefiere automatizacion eficiente sobre controles manuales extra.

## Deck activo del usuario

Archivo:
`decks/user_lord_nazgul.txt`

Comandante:
`Lord of the Nazgûl`

Ojo: algunos archivos historicos tienen mojibake con `NazgÃ»l`; no ampliar el problema. Si se toca texto nuevo, preferir UTF-8 correcto cuando el archivo ya lo soporte, pero no reescribir archivos enteros innecesariamente.

## Proximos pasos recomendados

1. Probar visualmente el flujo de busqueda en biblioteca con un efecto real.
   - Si no hay una carta en mano con search library, se puede anadir manualmente una carta conocida al cementerio/pila/mesa y resolver.
   - Verificar que el carrusel filtra bien y baraja.

2. Implementar casos especiales:
   - Chaos Warp
   - Path to Exile
   - fetchlands concretas
   - transmute
   - landcycling/typecycling

3. Hacer que `rules-engine.js` use `cardEngineIndex` cuando exista, en vez de depender solo de parsear `oracle_text` en vivo.

4. Mejorar prioridad:
   - contar pases de prioridad
   - resolver pila automaticamente cuando todos pasen
   - reiniciar prioridad tras lanzar/resolver

5. Mejorar acciones de rivales:
   - motor de decision ligero
   - no revelar manos/bibliotecas
   - Codex genera acciones y app las aplica por `command-engine.js`

6. Mejorar mana/costes:
   - parseo de mana abierto
   - validacion aproximada de coste
   - habilidades de mana

## Validaciones habituales

Para cambios JS:

- `node --check app\archivo-tocado.js`
- si se toca `main.js`, tambien `node --check app\main.js`

Para JSON:

```powershell
node -e "for (const f of ['database/cards.json','database/card-schema.json','database/card-engine-index.json','work/tabletop-state.json']) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('JSON OK')"
```

Offline/red:

Buscar patrones:

- `fetch(`
- `XMLHttpRequest`
- `<script src="http`
- `<link rel="stylesheet" href="http`
- `import `

Line endings:

- los archivos actuales del proyecto estan en LF
- mantener LF

## Ultimo estado de modulos JS aproximado

- `card-analyzer.js`: analisis local/cache
- `card-database.js`: datos/hidratacion
- `card-ui.js`: visual de cartas
- `command-engine.js`: comandos JSON
- `deck-engine.js`: mazos/robo/barajado
- `library-search.js`: busqueda en biblioteca
- `main.js`: pegamento
- `rules-engine.js`: reglas/timing
- `state-core.js`: estado inicial/normalizacion

## Instruccion para la siguiente conversacion

Empezar leyendo:

1. `work/handoff-next-conversation.md`
2. `work/module-index.md`
3. `work/code-map.md`

Despues abrir solo el modulo necesario segun la tarea.
