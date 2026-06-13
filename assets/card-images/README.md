# Imagenes locales de cartas

Guardar aqui imagenes cacheadas desde el PC personal o desde una version con internet.

La app del PC de trabajo no descarga imagenes. Solo intenta mostrar rutas locales declaradas en `database/cards.json`.

Formato recomendado:

```text
assets/card-images/sol-ring.jpg
assets/card-images/lord-of-the-nazgul.jpg
```

Entrada correspondiente en `database/cards.json`:

```json
{
  "cards": {
    "Sol Ring": {
      "name": "Sol Ring",
      "image": {
        "local_path": "assets/card-images/sol-ring.jpg",
        "remote_url": "",
        "status": "cached"
      }
    }
  }
}
```

Si no existe imagen local, la app muestra un proxy visual.
