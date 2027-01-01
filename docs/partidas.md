# Partidas, cartones y premios

Programado el 26-12-2026 (migración `0003`). El estado del servidor, en `docs/despliegue.md`.
Las reglas las decidió José ese día.

## 1. Reglas

- **Cartón:** 0,50 € salvo que el administrador lo cambie en esa partida. Cada uno compra los que quiera (José, 28-12-2026; hay un
  tope técnico de 100 por persona, para que un error no llene la base).
- **La colección de cartones** (José, 31-12-2026; tabla `tiras` y `cartones.numero`, migración `0017`): 9.000 cartones fijos, como los
  impresos: 1.500 tiras de 6 cartones seguidos, cada una con los 90 números sin repetir ninguno. El Nº 14 es siempre el mismo cartón.
  No hay dos cartones ni dos líneas iguales. Siguen las normas de los oficiales: 3 filas de 5 números, 9 columnas (1-9, 10-19… 80-90) con
  uno, dos o tres números cada una y ninguna vacía ([Decreto 224/2002, Andalucía](https://www.juntadeandalucia.es/boja/2002/111/1)), y series de
  seis con los noventa números.
- **Reparto:** al azar y con números seguidos. En una partida cada tira es de un solo jugador, y se le completa antes de darle otra: hasta con 6
  cartones no repite ninguna bola, aunque los compre en varias veces. Con más de 6 se repiten por fuerza.
  A nadie le vuelve a tocar una tira que ya haya tenido hasta que las haya tenido todas; entonces vuelve la más antigua.
- **Encima de cada cartón:** su número de serie y cuántas le faltan para el bingo. Cuenta lo tachado en ese móvil, no lo que ha
  salido, para no descubrir los números que se han pasado.
- **La venta se cierra sola:** al abrir la partida se eligen los minutos y todos ven la cuenta atrás. Se compra
  hasta que llega a cero. «+1 minuto» la alarga y «Cerrar la venta» la adelanta. Si nadie ha comprado,
  se queda abierta sin cuenta atrás. Cerrada, se reparten los premios y se empieza a mano; «Vender 1 minuto más» la reabre.
- **Premios** (José, 31-12-2026; migración `0018`): los pone quien dirige cuando se ha cerrado la venta y ya se sabe lo recaudado
  (estado `REPARTO`, `para_linea` y `para_acumulado`). El bingo se lleva lo demás, y como mínimo un cartón. Todo en múltiplos del precio del cartón, para que
  no haya céntimos sueltos. Se propone el reparto de la última partida, en proporción (la primera vez, 15 % y 10 %). Se hace en la pantalla de control
  o en la de juego de quien dirige (`web/reparto.js`). Todos ven los premios antes de la primera bola, y ya no se cambian.
  Antes del 31-12-2026, la línea devolvía lo que gastó el ganador (hasta un tercio de lo recaudado) y al acumulado iba un porcentaje.
- **Si ganan varios:** a partes iguales, de cartón en cartón, y lo que sobra va al acumulado. Si no llega para un cartón a cada uno, cada uno cobra uno y lo que
  falta sale del premio del bingo y, si hace falta, de lo del acumulado. Solo si ni así llega se reparte en céntimos.
- **Bingo sin línea:** si nadie la ha cantado, su premio es del bingo.
- **Ganar el acumulado:** cartón completo en 60 bolas o menos (configurable), cantado como mucho una bola
  después: al cantar casi siempre ha salido ya otra. Se gana el que había antes de esa partida.
- **Tachar:** cada jugador tacha sus números tocándolos (otra vez, los destacha). El sistema no los marca ni
  avisa de errores u olvidos si no se lo piden. Lo tachado se guarda solo en ese móvil y no cuenta para el premio.
- **Huecos del cartón:** llevan los muñecos de la portada, de diez colores, con el 22, 14, 74, 28, 16, 12, 80 u 86 al azar
  (José, 28-12-2026). Solo adornan: cada cartón conserva los suyos (`munecos` en `web/jugar.js`).
- **Me he despistado:** botón que deja tachado justo lo que ha salido y dice cuántos faltaban y cuántos sobraban (José, 27-12-2026).
  Solo toca lo tachado en ese móvil: no canta. Cada jugador tiene un número por partida (3 si no se cambia al abrirla; con 0 no hay botón).
  Los cuenta el servidor (tabla `despistes`, migración `0009`). Si estaba todo bien, no gasta.
- **Automático:** se elige cartón a cartón, con la casilla de su izquierda, o todos con la de arriba (José, 27-12-2026). A mano se
  juegan como mucho los 3 primeros, que son los que caben en la pantalla: del cuarto en adelante van siempre en automático y no se puede
  quitar (José, 28-12-2026). Un cartón en automático se tacha solo y canta el servidor, aunque el
  móvil esté apagado (`cartones.automatico`, migración `0009`). Vale para esa partida: en la siguiente, los 3 primeros empiezan a mano.
  Canta justo antes de sacar el número siguiente, para que se oiga entero el último, o en cuanto otro canta lo mismo. A partir de ahí,
  las reglas de siempre: gana la bola más temprana. El cante es del jugador: como al pulsar el botón, valen todos los suyos que
  pescaban.
  Antes de empezar se pone y se quita gratis. Con la partida en marcha, quitarlo gasta siempre un despiste (uno por pulsación, sean uno
  o todos), porque deja los cartones bien tachados; sin despistes, sigue puesto hasta que acabe.
- **Pescar:** a quien le falta un solo número para línea (o, ya cantada, para bingo) tiene que decirlo antes de cantar, **cartón a cartón**, con
  el botón «Estoy pescando» que cada uno lleva a su derecha (José, 28-12-2026). Solo vale para ese cartón. El servidor comprueba que es verdad
  (tabla `pescas`, migraciones `0011` y `0013`); si le falta más de uno, se lo dice solo a él y no cuenta. Quien completa un cartón sin haberlo
  dicho con él pierde el turno: pulsa su botón y puede cantar desde el número siguiente; mientras, otro se puede adelantar. Con los 90 fuera
  ya no hay siguiente y se puede cantar. Basta decirlo una vez para la línea y otra para el bingo. Los cartones en automático lo dicen solos, y no sirve para los de a mano. Al cantar cuentan solo los cartones que
  pescaban a tiempo. Si el número sale justo al pulsar y su pantalla aún no lo enseñaba, lo ha dicho a tiempo. Sin la ayuda a la pesca, el
  móvil no avisa de que se está pescando, ni nunca de que se ha olvidado decirlo.
- **Quién pesca:** todas las pantallas dicen cuántos cartones pescan, y por delante cruza una bola con cara por cada cartón y número con el que
  se pesca: el número en la bola, cuántas son en el bocadillo y el nombre de usuario debajo (`web/pesca.js`). Entran por cualquier
  borde, de dos en dos y una enfrente de la otra, van hacia el centro y allí chocan y rebotan en cualquier dirección (José, 1-1-2027). También rebotan en los lados, arriba y contra las distracciones, que siguen su camino (`Distracciones.donde()`: un
  rectángulo por figura, no su silueta): solo se pierden por abajo, y entonces
  vuelven a entrar por cualquier sitio.
  Es la **infografía de pesca**: se puede quitar al abrir la partida (`infografia_pesca`; de fábrica, sí) y entonces solo queda el
  «Pescando: N». Cuánto se ven también se elige (`segundos_pesca`): con 0, de fábrica, mientras esa persona pesque con ese número. Se quitan
  al salir el número, al cantarse la línea y al acabar. Con segundos, no se repiten al entrar o al desbloquear el móvil.
  En los móviles con «reducir movimiento» no se mueven: aparecen quietas 5 segundos.
- **Ayuda a la pesca** (casilla al abrir la partida, `ayuda_pesca`; de fábrica, sí): parpadean en rojo vivo los cartones a los que les falta
  un número para línea o, ya cantada, para bingo, y en verde la fila donde está, con sus números. Parpadea
  también en los móviles con «reducir movimiento». Cuenta lo que ha salido, no lo tachado. No dice que se
  pesca: hay que pulsar igual.
- **El botón del cartón** (José, 31-12-2026): al decir «Estoy pescando», si es verdad, ese mismo botón pasa a «¡Línea!» o, ya cantada, a
  «¡Bingo!». No hay otros botones para cantar. Durante 0,7 segundos no hace caso, para que un doble toque no cante sin querer.
  Cantada la línea, vuelve a «Estoy pescando» en los cartones con los que aún no se pesca para el bingo.
- **Cantar:** el jugador pulsa ese botón y el servidor comprueba. Si no lo tiene, se avisa y se sigue.
  Si lo tiene, no salen más números y los demás tienen 10 segundos (configurable) para cantar también.
- Los números que cuentan son los que han salido al cantar: quien no se da cuenta puede cantar
  después, mientras nadie se haya adelantado.
- Si cantan varios, gana quien lo completó con la bola más temprana. Solo se reparte si lo completaron con la misma (José, 26-12-2026).
- Al cantar se apunta y se anuncia con qué número se completó («Luis con el 47»), aunque ya haya salido otro.
- El acumulado también se gana en múltiplos del precio del cartón; lo que no llega se queda en él.
- Cada número se canta con su mote, salvo que se desmarque al abrir la partida (`docs/motes.md`). Después de algunos motes cruza un
  dibujo por la pantalla, en todas las bolas, cada 2, 3, 4 o 5, o en ninguna, según se elija al abrirla (`docs/distracciones.md`).
- **Esperar nueva partida** (José, 31-12-2026; tabla `pedidos`, migración `0019`): al acabar, siguen a la vista el resultado y los cartones hasta
  que cada uno pulsa ese botón (se recuerda en ese móvil). Entonces puede pedir cartones para la siguiente, a 0,50 €, y cambiarlos o quitarlos.
  Al abrirse la partida se compran y se cobran solos, por orden de llegada, en la misma operación que la abre. Si el precio es otro o ya no llega
  el saldo, no se cobra nada y se avisa para comprar a mano. Quien dirige ve en la pantalla de control lo que se ha pedido.
- **Finalizar compra** (José, 31-12-2026; tabla `compradores`, migración `0020`): cada jugador dice que ya no compra más, o que no juega, antes o
  después de abrirse la partida, y se puede arrepentir mientras se venda. Quien dirige ve quién falta y, cuando están todos, «Todos han terminado
  de comprar» y «Cerrar la venta y repartir». No se cierra sola por eso, y se puede cerrar sin esperar a nadie. «Todos» son los que tienen el
  juego abierto (su pantalla ha preguntado en los últimos 30 segundos); quien dirige, solo si compra. Si el pedido no se pudo comprar, hay que finalizar otra vez.
- Precio, límite, segundos, despistes y lo de la pesca quedan fijos al abrir la venta.
- Se puede cancelar (devuelve todo) hasta que alguien cante línea bien. Si salen los 90 y nadie
  canta bingo, se cierra y su dinero va al acumulado.

## 2. Tablas

| Tabla | Qué guarda |
|---|---|
| `partidas` | Código (`PAR-0001`), descripción (fecha, hora y número del día), estado, reglas, hora de comienzo y totales |
| `bolas_partida` | Detalle: cada bola que sale, con su número de orden y la hora. No se puede repetir ni el orden ni el número |
| `tiras` | La colección fija: los 6 cartones de cada tira (6 × 27 casillas) |
| `cartones` | Los 15 números de cada cartón (27 casillas, 0 en los huecos), su número en la colección, su dueño y la compra |
| `cantes` | Quién cantó qué, con cuántas bolas, con qué número lo completó, si era correcto y cuánto cobró |
| `despistes` | Cuántas veces ha pulsado cada jugador «Me he despistado» |
| `pescas` | Quién ha dicho que pesca, para qué, con qué números y con cuántas bolas fuera |
| `pedidos` | Cartones pedidos para la próxima partida: uno por jugador. Se borra al comprarlos; si no se pudo, queda el motivo hasta la siguiente |
| `compradores` | Cuándo se supo por última vez de la pantalla de cada jugador y para qué partida ha finalizado su compra |
| `acumulado` | El saldo del acumulado: una sola fila |
| `movimientos_acumulado` | Su histórico, que no se puede editar ni borrar |

`movimientos_monedero.partida_id` une cada compra y cada premio con su partida; esos movimientos no
se pueden anular a mano.

Al terminar, el resultado enseña también lo que ha entrado en el acumulado y en cuánto queda.

Totales de `partidas`: `recaudado`, `premio_linea`, `premio_bingo`, `al_acumulado` y
`premio_acumulado` (lo que se llevaron del acumulado). La base no deja terminar una partida si
`recaudado` no es `premio_linea + premio_bingo + al_acumulado`. En una cancelada, `recaudado` es 0.

Estados: `ABIERTA` (venta) ⇄ `REPARTO` (venta cerrada, premios) → `EN_JUEGO` ⇄ `PARADA`; `ESPERA` (alguien ha cantado bien) → `PARADA`
tras la línea o `TERMINADA` tras el bingo; `CANCELADA`. Solo puede haber una sin acabar.

## 3. Cómo funciona

- `api/servicios/partidas.py` es el único que mueve una partida. Siempre bloquea primero la partida
  y después los monederos.
- No hay tareas en segundo plano: lo que toca por la hora (empezar, repartir un premio) lo hace la
  primera petición que llega después.
- Los números los saca el servidor con el azar del sistema. La pantalla de control solo marca el
  ritmo y canta; si se cierra o se bloquea, la partida espera.
- Si hay varias pantallas de control abiertas, canta solo la última en la que se ha pulsado
  (`partidas.control`); las demás miran.
- El administrador puede jugar y dirigir con un solo móvil: en su pantalla de juego, debajo de «Administración»,
  tiene Parar y Seguir (y un botón junto a la bola, siempre a la vista), y la voz suena ahí. Al parar salen repetir, cancelar y el tablero; al seguir se quitan.
  Si canta otra pantalla (la tele), puede pararla y que siga ella, o cantar aquí.
- Un usuario marcado como gestor del juego (`usuarios.gestor_juego`) dirige la partida igual que el administrador (José, 28-12-2026): la abre
  con sus reglas en la pantalla de control, la canta, la para, la cancela (se devuelve el dinero) y la cierra. No entra en administración: ni
  usuarios, ni monederos, ni mensajes, ni motes.
- Los demás tienen ahí un altavoz: su móvil dice los números y los cantes según salen. Empieza apagado (en la misma
  habitación sonarían varios a destiempo) y se recuerda en ese móvil.
- Pasar del juego al control en la misma pestaña conserva quién canta. Si estaba cantando, la partida se para y hay que pulsar Seguir.
  Al salir de la sesión también se para. Si la pantalla que cantaba se cierra, el mando avisa a los 12 segundos.
  Lo de cantar está en `web/canto.js`, común a las dos.
- La API atiende 12 peticiones a la vez y Nginx limita cada sesión: nadie puede atascarla para que otros no canten.
- Las pantallas preguntan cada segundo durante la partida (cada 3 si no hay). Cada jugador recibe solo sus cartones.

## 4. Pantallas

| Dirección | Qué es |
|---|---|
| `/` (`jugar.html`) | Jugador: comprar, seguir la partida y cantar. En «Mi cuenta», su monedero, sus datos y su PIN; la partida sigue por detrás. El administrador y el gestor juegan aquí y además la dirigen |
| `/control` | Control: abrir la partida, cantar los números, premios. Administradores y gestores del juego |
| `/admin.html` | Usuarios, monederos, mensajes y motes. El tesorero, solo monederos (`docs/base_datos.md`, sección 5) |
| `/papel.html` | Canta los números para jugar con cartones de papel, sin cuentas ni dinero |

El logotipo (`web/logo.webp`) va arriba a la izquierda en las cuatro.

La web se puede añadir a la pantalla de inicio del móvil: sale como «Bingo», con el logotipo, y se abre sin la barra del navegador
(`web/manifest.json`). Los iconos salen del logotipo con `node herramientas/iconos.js`. Son archivos sueltos, sin sesión, y no tienen nada
que ver con los de MeteoArchidona: es otra dirección y, para el móvil, otra aplicación.

Hay tres guías (`guias/guia-del-jugador.pdf`, `guia-del-gestor.pdf` y `guia-del-administrador.pdf`) y la presentación del juego (`guias/presentacion.pdf`). Se hacen con
`guias/capturas.js` y `guias/capturas_gestion.js` (fotos de la web de verdad, con gente inventada) y `guias/hacer.js` (textos en los `.html` de `guias/`, diseño en `guias/estilo.css`). Si cambia una regla o una pantalla, hay que rehacerlas.

Al abrir `/` sale antes la presentación de Bingo Compadres: lluvia de bolas, monedas y billetes, y el logo. Una vez por
pestaña; se queda hasta pulsar «Jugar» y se quita sola si hay partida en marcha. Es en 3D (`web/tres/compadres.js`, con
three.js 0.187.0 en la misma carpeta); si el móvil no puede o va a tirones, sale la plana (`web/presentacion.js`). La letra es Lilita
One (`web/lilita-one.woff2`, licencia en `docs/lilita-one-licencia.txt`; `web/tres/letras.json` son sus contornos).

<!-- ===== FIN DEL ARCHIVO docs/partidas.md ===== -->
