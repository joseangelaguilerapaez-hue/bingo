# Distracciones

Dibujos que cruzan la pantalla del jugador después de cantar una bola, para distraer y reírse. Idea de José, 29-12-2026.

## Reglas

- Cada mote puede llevar una distracción, o ninguna. Se elige en Administración → Motes de las bolas.
- Al abrir la partida se activan o se quitan las distracciones.
- Primero se canta la bola, con su mote; al acabar la voz, sale la distracción.
- Pasa una vez, por delante de todo, y los toques la atraviesan: se puede marcar el cartón con un pato encima.
- La bola siguiente no espera. Si también lleva distracción, sustituye a la que haya.
- Con «reducir movimiento» activado en el móvil, no sale.

## Cómo se guardan

- El dibujo es código y va en `web/distracciones/ID.js`. El catálogo está en `web/distracciones.js`.
- En la base irá solo el identificador (`patos`), nunca el código.
- Para añadir una: su archivo, su línea en el catálogo y `bash pruebas/probar.sh`.
- Uso: `Distracciones.lanzar('patos')`. `Distracciones.preparar('patos')` la baja antes de que haga falta.

## Hecho y pendiente

- Hecho: el catálogo, la capa y los patos, pensados para el 22. Ninguna página los carga todavía.
- Pendiente: la distracción de cada mote y la opción de la partida (base, API y administración), y lanzarla en `jugar`.
- Cuándo lanzarla en `jugar`: si el móvil dice los números (canta la partida o tiene el altavoz encendido), al acabar
  `decir()` de esa bola. Si está en silencio, tras una espera fija, por decidir. Al entrar o volver a mirar, no se
  repiten las de bolas ya salidas.

<!-- ===== FIN DEL ARCHIVO docs/distracciones.md ===== -->
