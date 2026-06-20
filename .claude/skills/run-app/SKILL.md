---
description: Lanza el servidor local de TableTop Magic y abre la app en el navegador
---

# Lanzar TableTop Magic

## Servidor

```bash
# Arrancar (si no esta ya corriendo)
node work/local-static-server.js &

# Verificar que responde
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8765/app/index.html
# Debe devolver 200

# Si devuelve EADDRINUSE el servidor ya estaba corriendo - es OK
```

URL de la app: **http://127.0.0.1:8765/app/index.html**

## Abrir en navegador

```bash
start chrome "http://127.0.0.1:8765/app/index.html"
```

Si Chrome abre el selector de perfiles, el usuario debe seleccionar "Francisco".

## Verificacion visual

Usar Claude-in-Chrome MCP (si la extension esta conectada) o computer-use screenshot tras abrir Chrome.

La pantalla inicial muestra la pantalla de prepartida/carga de mazos.
Si aparece en blanco o con errores en consola, revisar `app/main.js`.

## Matar el servidor

```bash
# Windows: buscar el PID y matarlo
for /f "tokens=5" %a in ('netstat -ano ^| findstr :8765') do taskkill /PID %a /F
```
