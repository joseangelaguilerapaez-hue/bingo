# Motes de las bolas

«El 15, la niña bonita.» Idea de José, 27-12-2026. Migración `0007`.

## Reglas

- Tabla `motes`: número y nombre. La migración la deja rellena: los 90 números, 93 motes. Un número puede tener varios.
- Con varios, en cada partida toca uno, el mismo en todas las pantallas (`servicios/motes.py`).
- Al abrir la partida se elige si se canta con motes (`partidas.con_motes`); se recuerda para la siguiente.
- Se ve escrito junto a la bola y lo dice la voz, solo en español.
- `papel.html` también los usa, con su propia casilla. No pide entrar: los lee de `GET /motes/papel`, que es pública y solo
  devuelve números, motes y sus distracciones. Si el servidor no contesta, canta los números solos.
- El administrador los añade, cambia y quita en Administración → Motes de las bolas.
- Cada mote puede llevar una distracción, un dibujo que cruza la pantalla después de cantarlo (`docs/distracciones.md`).
- La voz del móvil dice cualquiera. Las grabadas, solo los de la migración: están en `web/voz-motes-*.mp3`, que genera
  `herramientas/generar.py` leyendo `0007_motes.py`. Los demás se ven escritos, pero esas voces no los dicen.

## Voz propia

- El administrador graba con el micrófono del móvil, en la misma pantalla, los números, cada uno con sus motes, y las 8 frases (José, 27-12-2026).
  Migración `0008`, tabla `grabaciones`: clave (`1`…`90`, `empezar`, `linea`…) y audio.
- Cada grabación de un número va con uno de sus motes (`mote_id`, migración `0015`; José, 29-12-2026): suena la del mote que toca, y así
  coinciden la voz, el mote escrito y la distracción. Si ese mote no está grabado, lo dice la voz del móvil.
- Junto al micrófono, el altavoz dice el mote como sonará: con su grabación (si hay varias, una en cada toque) o, si no tiene, con la voz del móvil.
- Cada mote o frase puede tener hasta 10. De las de un mote se sortea una por partida, la misma en todos los móviles; de las frases, al azar cada vez.
- La `0015` une sola las de números con un solo mote. Las demás, y las de un mote que se quita, quedan sin mote: no suenan en partidas
  con motes hasta que el administrador las escucha y dice cuál es («Decir de qué mote es cada una», `PUT /voz/7`).
- En las partidas sin motes suena una cualquiera del número, y su mote se oye, porque va dentro de la grabación.
- El navegador recorta el silencio, iguala el volumen y manda un WAV mono de 24 kHz (`web/grabar.js`).
- Va en la base, y no en una carpeta, para entrar en la copia de cada noche. Cada 90 grabaciones ocupan unos 12 MB.
- En el selector sale «Voz de José» cuando hay algo grabado. Lo que falte lo dice la voz del móvil. Solo en español.
- Oírla es público (`GET /voz`, `GET /voz/7.wav`, con el número de grabación), porque los cartones de papel no piden entrar. Grabar y borrar, solo administradores.
- `/api/voz` tiene su propio cupo y tamaño en Nginx, para que bajar audios no frene la partida.

## De dónde salen los motes

No hay un catálogo oficial: cambian según el pueblo.

- Lista usada en Ceuta: <https://aprenderyrecordar.blogspot.com/2012/12/motes-de-los-numeros-de-loteria.html>
- Lista de bingo: <https://elgatopaco.blogspot.com/2013/01/bingo-los-numeros-y-sus-motes.html>
- Variantes: <https://www.casasdeapuestas.com/blog/numeros-bingo/>
- Bingo de la Caleta (Cádiz), solo los citados por el buscador (4, 66 y 90):
  <https://www.andaluciainformacion.es/articulo/cadiz/el-bingo-caletero-el-22-los-dos-patitos/202001161808292248198.html>

En el 48, las dos listas completas dicen «la negra»; se ha puesto «el borrego», que también se usa, para no molestar a nadie.

<!-- ===== FIN DEL ARCHIVO docs/motes.md ===== -->
