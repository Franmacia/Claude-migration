# Reglas de trabajo del proyecto

## Arranque eficiente

- Leer primero `HANDOFF.md`.
- Si falta detalle, leer `context/README.md` y despues solo el bloque necesario.
- No leer `PROJECT_CONTEXT.md` por defecto: es legado/respaldo.
- No leer hilos anteriores salvo que `HANDOFF.md`, `context/README.md` y los archivos locales no basten.
- Responder en espanol y ahorrar tokens.
- Leer solo los modulos necesarios para la tarea concreta.

## Edicion y validacion

- Usar `apply_patch` para cambios manuales.
- Antes de editar un fichero existente, comprobar y respetar su fin de linea actual.
- Mantener LF en la app local de Magic salvo que un fichero concreto ya use CRLF.
- Mantener la indentacion y estilo existentes.
- Validar JavaScript tocado con `node --check app\archivo.js` cuando aplique.
- Validar JSON tocado parseando el archivo correspondiente.

## Red e informacion externa

- No usar red automaticamente.
- Para Magic, se permiten consultas exactas y moderadas a Scryfall si aportan valor.
- Evitar descargas masivas, imagenes o consultas amplias salvo peticion explicita.

## App TableTop Magic

- La app debe seguir funcionando como `file://`, sin npm, sin servidor y sin imports ES, salvo que se decida cambiar la arquitectura explicitamente.
- No anadir botones nuevos si el flujo puede integrarse en controles existentes.
- Priorizar una interfaz automatizada, eficiente y clara.
- El detalle de carta debe ir por expansion/hover elegante; evitar popups grandes para informacion normal de carta.
- Los modales/carruseles son aceptables para flujos complejos como buscar en biblioteca.
