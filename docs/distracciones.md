# Distracciones

Dibujos que cruzan la pantalla después de cantar una bola, para distraer y reírse. Idea de José, 29-12-2026. Migración `0014`.

## Reglas

- La distracción es del mote, no del número: cada mote lleva una o ninguna. Se elige en Administración → Motes de las bolas, en el desplegable que hay debajo de cada mote.
  Solo salen las que no lleva otro mote (José, 29-12-2026); para cambiarla de sitio, primero se quita del que la tiene.
  Si un número tiene varios motes, sale solo la del que toque en esa partida.
- Al lado del desplegable hay un ojo: la distracción sale allí mismo, sin jugar (José, 29-12-2026).
- Al abrir la partida se elige cada cuántas bolas salen: en todas (de fábrica), cada 2, 3, 4 o 5, o ninguna (`partidas.cada_distracciones`,
  0 a 5, migración `0016`; José, 30-12-2026, para que cansen menos). Se recuerda para la siguiente. Sin motes, no hay distracciones.
  Con «cada 3» sale en la 3.ª bola, la 6.ª, la 9.ª… Lo cuenta el servidor, así que es igual en todas las pantallas. Si a esa bola su mote no
  le pone ninguna, no sale nada hasta el turno siguiente.
- Salen en la pantalla del jugador, en la de control y en `papel.html`.
- En `papel.html` (José, 31-12-2026) el desplegable está con los ajustes y se puede cambiar en cualquier momento; se recuerda en ese móvil. Cuenta la propia
  página las bolas que lleva. Sale al acabar la voz, y se quita al parar o al cantar línea o bingo. No se repite al recargar ni con «Repetir número».
- Primero se canta la bola, con su mote. Si esa pantalla dice los números (canta la partida o tiene el altavoz encendido), sale al
  acabar la voz de esa bola. Si está en silencio, a los 2 segundos de aparecer la bola.
- Sale aunque la voz elegida no diga ese mote (las grabadas no dicen los añadidos): escrito sí se ve.
- Sale centrada en la pantalla, en el juego y en el ojo de Administración (José, 29-12-2026). Lo que baja del suelo del dibujo no se ve.
- Pasa una vez, por delante de todo, y los toques la atraviesan: se puede marcar el cartón con un pato encima.
- La bola siguiente no espera. Si también lleva distracción, sustituye a la que haya.
- Si se para la partida o alguien canta bien antes de que salga, ya no sale.
- No se repite al entrar, al volver a mirar ni al repetir el número. En «Mi cuenta» no sale.
- Con «reducir movimiento» activado en el móvil, no sale.

## Cómo funciona

- El dibujo es código y va en `web/distracciones/ID.js`. El catálogo está en `web/distracciones.js`.
- En la base va solo el identificador (`motes.distraccion`, por ejemplo `patos`), nunca el código. La API mira su forma, no el catálogo.
- `Distracciones.mirar(partida, dice)`, con cada respuesta de la partida, apunta las bolas nuevas que llevan una.
  `Distracciones.dicha(numero)` avisa de que ha acabado su voz. `Distracciones.lanzar('patos')` la saca sin más.

## Añadir una

1. Su archivo en `web/distracciones/`, su línea en el catálogo y `bash pruebas/probar.sh`. No hace falta migración ni tocar la API.
2. En el servidor basta con `git -C /srv/bingo/codigo pull --ff-only`, si en `main` no hay nada más pendiente de instalar.
3. Elegirla en el mote, en Administración.

El identificador no se cambia: es lo que está guardado. Si se quita una del catálogo, los motes que la llevaban no sacan nada.

<!-- ===== FIN DEL ARCHIVO docs/distracciones.md ===== -->
