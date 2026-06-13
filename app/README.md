# Tabletop local

Mini mesa visual para jugar partidas de Commander con Codex sin instalar nada.

## Uso

Abrir `app/index.html` con el navegador.

Al entrar se muestra `Prepartida`, una pantalla inicial para configurar:

- Formato: todos contra todos o dos cabezas.
- Nivel de mesa.
- Dificultad de rivales.
- Nombres de rivales manuales o aleatorios.
- Mazos y manos iniciales.

Al pulsar `Entrar al tablero`, la app pasa a modo partida y oculta la configuracion inicial.

La app es estatica:

- No usa `npm`.
- No instala dependencias.
- No levanta servidor local.
- No hace llamadas de red.
- No consulta Scryfall automaticamente.
- Guarda en `localStorage` del navegador.

## Guardado

Opciones disponibles:

- `Carpeta`: si el navegador lo permite, conecta la carpeta del proyecto con permiso explicito del usuario.
- `Sincronizar`: lee `work/tabletop-state.json` desde la carpeta conectada.
- `Guardar`: visible en modo edicion; escribe `work/tabletop-state.json` y `database/cards-seen.json`.
- `Exportar` / `Importar`: visibles en modo edicion como fallback.

Si la empresa bloquea el acceso a carpeta desde navegador, usar solo `Importar` y `Exportar`.

## Mazos y biblioteca

- En la pantalla `Prepartida`, `Cargar mazo` permite elegir una decklist `.txt` local para cada jugador.
- El formato esperado es el de `decks/README.md`: secciones `Commander:` y `Deck:`.
- Al cargar, la app baraja la biblioteca con la seed de la partida.
- `Mano inicial` roba 7 solo durante prepartida.
- `Mulligan` devuelve la mano a biblioteca, baraja, roba 7 y registra cuantas cartas deben ir al fondo.
- Durante la partida normal, robar, mover cartas y actualizar zonas deberia venir por ordenes de Codex.
- Los rivales mantienen mano oculta: la app guarda las cartas, pero solo muestra el numero.

## Cartas e imagenes

La app puede usar un catalogo local en `database/cards.json`.

- Si una carta tiene `image.local_path`, se muestra esa imagen local.
- Si no tiene imagen, se muestra el proxy visual.
- Al cargar un mazo, las cartas que no existan en el catalogo se registran como `needs_data: true`.
- La app de trabajo no descarga datos ni imagenes.

Las imagenes cacheadas van en `assets/card-images/`. El flujo recomendado es rellenarlas desde el PC personal y copiar la carpeta al PC de trabajo.

## Paquete Codex

El flujo normal acordado es que Codex gestione la partida y actualice `work/tabletop-state.json`. La app funciona como visor/mesa: conectas `Carpeta` y pulsas `Sincronizar` cuando quieras traer el ultimo estado.

`Paquete Codex`, `Copiar estado` y `Aplicar ordenes` quedan como fallback en `Modo edicion`, por si no podemos usar sincronizacion por archivo.

Ejemplo de ordenes:

```json
{
  "commands": [
    { "type": "draw", "player": "Usuario", "count": 1 },
    { "type": "addStack", "player": "Rival A", "card": "Sol Ring" },
    { "type": "resolveStack", "destination": "battlefield" },
    { "type": "setMana", "player": "Usuario", "mana": "Island, Swamp" },
    { "type": "log", "text": "Codex avanza la partida hasta la siguiente ventana relevante." }
  ]
}
```

## Modo edición

Por defecto la app esta en modo partida: se ocultan botones manuales como anadir, quitar, mover, robar o pasar turno. `Modo edición` los muestra para corregir estado, hacer pruebas o recuperar una partida.

## Limites

Esto no es un motor completo de reglas de Magic. Es una mesa asistida:

- Mantiene zonas, vidas, pila, mana abierto, log y cartas vistas.
- Mantiene bibliotecas ocultas y manos ocultas de rivales si cargas sus decklists.
- Muestra cartas como proxies visuales locales: marco, nombre, zona, estado girado y acciones.
- Puede renderizar arte si una carta trae imagen local en el catalogo, pero la app no descarga ni busca imagenes por su cuenta.
- Ayuda a visualizar y persistir el estado.
- Codex sigue actuando como arbitro/simulador riguroso cuando haya decisiones complejas.
