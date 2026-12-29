# CLAUDE.md — bingo

Bingo de 90 bolas de José. `web/`: `jugar` (jugadores), `control` (canta los números), `admin`
(usuarios y monederos) y `papel` (solo cantar, sin cuentas). `api/` es el servidor (FastAPI, bajo `/api/`).
Lee `docs/base_datos.md` y `docs/partidas.md` (y `docs/mensajes.md` para los mensajes, `docs/motes.md` para los motes y `docs/distracciones.md` para las distracciones) antes de tocar la base o las reglas, y `docs/despliegue.md` para el servidor.

- Proyecto independiente: no comparte código, datos ni secretos con Horizonte 4K ni MeteoArchidona.
- `web/voz-datos.js` y las voces salen de `python3 herramientas/generar.py`: no los toques a mano. Si
  `generar.py` escribe «SONIDO PERDIDO», esa voz se come un sonido: hay que corregir sus símbolos.
- Antes de dar algo por bueno: `bash pruebas/probar.sh`.
- API: `cd api && BINGO_TEST_DATABASE_URL=… pytest` (base acabada en `_test`; sin ella las pruebas se saltan).
- Navegador: `pruebas/admin.js`, `pruebas/juego.js`, `pruebas/automatico.js`, `pruebas/mensajes.js` y `pruebas/distracciones_partida.js`, cada una con su base, contra `pruebas/servidor_admin.py`.
- El dinero va en `Decimal` y solo se mueve con `api/servicios/monedero.py`. No apliques migraciones en producción: los comandos los pega José.
- Las voces MBROLA no se pueden usar en un producto de pago (ver `README.md`).
- El repositorio es público: nada de secretos ni datos personales.

<!-- ===== FIN DEL ARCHIVO CLAUDE.md ===== -->
