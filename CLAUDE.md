# CLAUDE.md — bingo

Bingo de 90 bolas de José. `web/` es la pantalla de control (canta los números); los jugadores
tendrán su propia pantalla. `web/admin.*` administra usuarios y
monederos. `api/` es el servidor (FastAPI, bajo `/api/`).
Lee `docs/base_datos.md` antes de tocar la base y `docs/despliegue.md` para el servidor.

- Proyecto independiente: no comparte código, datos ni secretos con Horizonte 4K ni MeteoArchidona.
- Edita `herramientas/plantilla.html` y ejecuta `python3 herramientas/generar.py`; no toques `web/index.html` a mano.
  Si `generar.py` escribe «SONIDO PERDIDO», esa voz se come un sonido: hay que corregir sus símbolos.
- Antes de dar algo por bueno: `bash pruebas/probar.sh`.
- API: `cd api && BINGO_TEST_DATABASE_URL=… pytest` (base acabada en `_test`; sin ella las pruebas se saltan).
- Administración: `pruebas/admin.js` contra `pruebas/servidor_admin.py`.
- El dinero va en `Decimal` y solo se mueve con `api/servicios/monedero.py`. No apliques migraciones en producción: los comandos los pega José.
- Las voces MBROLA no se pueden usar en un producto de pago (ver `README.md`).
- El repositorio es público: nada de secretos ni datos personales.

<!-- ===== FIN DEL ARCHIVO CLAUDE.md ===== -->
