# bingo

Bingo de 90 bolas para jugar entre amigos: cada uno compra cartones y canta desde su móvil, y una pantalla de control canta los números en voz alta.

- Partidas con cuenta atrás, cartones, línea, bingo, premios y acumulado (`docs/partidas.md`).
- También sirve solo para cantar los números, con cartones de papel (`papel.html`).
- La voz puede ser la del móvil o una grabada, en español, inglés, francés, alemán, italiano y portugués. Los textos de la pantalla están en español.

## Carpetas

- `web/`: las páginas (`jugar`, `control`, `admin` y `papel`). `voz-datos.js` y `voz-*.mp3` se generan: no se editan a mano.
- `herramientas/`: `generar.py` crea las voces.
- `api/`: el servidor. Entrada con PIN, usuarios y monedero (`docs/base_datos.md`); las pruebas, con `pytest`.
- `docs/`: diseño y despliegue.
- `pruebas/`: `bash pruebas/probar.sh` prueba las voces y la página de papel; `admin.js`, `juego.js` y `mensajes.js`, el resto, contra `servidor_admin.py`.
- `licencias/`: condiciones de las voces.

## Voces y licencias

Las voces grabadas se han hecho con [MBROLA](https://github.com/mbrola/mbrola-voices), salvo «Robot», hecha con eSpeak NG. Las de MBROLA se pueden usar y repartir gratis acompañadas de su aviso (`licencias/`), pero **no pueden formar parte de un producto que se venda** sin permiso de sus autores. Antes de cobrar por el bingo hay que sustituirlas.
