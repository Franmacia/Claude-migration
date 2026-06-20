---
name: confirm-before-upload
description: "El usuario exige confirmacion explicita antes de subir/publicar nada (git push, etc.)"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 5ec980cf-a7fc-4e47-b3f5-bf7160d57364
---

El usuario reacciona con fuerte preocupacion ante la idea de que algo salga de su maquina sin permiso explicito (le alarmo pensar que se subia a su GitHub).

**Why:** Es cuestion de confianza y control sobre lo que se publica.

**How to apply:** Nunca hacer `git push` ni ninguna accion hacia el exterior por iniciativa propia. Confirmar siempre antes, indicando destino exacto y que se sube. En este proyecto, `git push` esta en la lista `ask` de `.claude/settings.json` para forzar la confirmacion.
