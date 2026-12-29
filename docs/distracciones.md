# Distracciones

Dibujos que cruzan la pantalla después de cantar una bola, para distraer y reírse. Idea de José, 29-12-2026. Migración `0014`.

## Reglas

- La distracción es del mote, no del número: cada mote lleva una o ninguna. Se elige en Administración → Motes de las bolas, en el desplegable que hay debajo de cada mote.
  Solo salen las que no lleva otro mote (José, 29-12-2026); para cambiarla de sitio, primero se quita del que la tiene.
  Si un número tiene varios motes, sale solo la del que toque en esa partida.
- Al lado del desplegable hay un ojo: la distracción sale allí mismo, sin jugar (José, 29-12-2026).
- Al abrir la partida se activan o se quitan (`partidas.con_distracciones`; de fábrica, sí). Sin motes, no hay distracciones.
- Salen en la pantalla del jugador y en la de control. En `papel.html`, no.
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
