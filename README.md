# bingo

Bingo On Line: una página que canta los números del 1 al 90 y los marca en un tablero.

- Botones de empezar, parar, línea y bingo (con pausa para comprobar) y partida nueva.
- La voz puede ser la del móvil o una grabada, en español, inglés, francés, alemán, italiano y portugués. Los textos de la pantalla están en español.
- La partida se conserva al recargar.

## Carpetas

- `web/`: las páginas. `index.html` (pantalla de control) y las voces se generan: no se editan a mano. `admin.*` (usuarios y monederos) sí.
- `herramientas/`: `plantilla.html` (la página que se edita) y `generar.py` (crea las voces y `web/index.html`).
- `api/`: el servidor. Entrada con PIN, usuarios y monedero (`docs/base_datos.md`); las pruebas, con `pytest`.
- `docs/`: diseño y despliegue.
- `pruebas/`: `bash pruebas/probar.sh` juega partidas enteras en un navegador.
- `licencias/`: condiciones de las voces.

## Voces y licencias

Las voces grabadas se han hecho con [MBROLA](https://github.com/mbrola/mbrola-voices), salvo «Robot», hecha con eSpeak NG. Las de MBROLA se pueden usar y repartir gratis acompañadas de su aviso (`licencias/`), pero **no pueden formar parte de un producto que se venda** sin permiso de sus autores. Antes de cobrar por el bingo hay que sustituirlas.
