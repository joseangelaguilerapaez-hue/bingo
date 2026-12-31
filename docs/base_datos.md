# Base de datos — bingo

Migraciones `0001`, `0002` y `0003` (partidas) aplicadas en el servidor el 26-12-2026. `0004` (WhatsApp y correo) y `0005`
(mensajes, `docs/mensajes.md`), el 27-12-2026. `0006` (gestor del juego) y `0007`
(motes, `docs/motes.md`), también el 27-12-2026.
`0008` (voz propia, `docs/motes.md`), el mismo día.
`0009` (cartones en automático y despistes, `docs/partidas.md`), también el 27-12-2026.
`0010` (nombre completo de los usuarios), el mismo día.
`0011` (pescar, `docs/partidas.md`): el 28-12-2026.
`0012` (tesorero): el 28-12-2026.
`0013` (pesca cartón a cartón): el 28-12-2026.
`0014` (distracciones, `docs/distracciones.md`): el 29-12-2026.
`0015` (cada grabación con su mote, `docs/motes.md`): el 29-12-2026.
`0016` (distracciones cada cuántas bolas, `docs/distracciones.md`): el 30-12-2026.
`0017` (colección de 9.000 cartones, por tiras, `docs/partidas.md`): pendiente de instalar.
`0018` (reparto de los premios, `docs/partidas.md`): pendiente de instalar. Sin ninguna partida empezada: si la hay, se niega.
`0019` (cartones pedidos para la próxima partida, `docs/partidas.md`): pendiente de instalar.
`0020` (finalizar la compra, `docs/partidas.md`): pendiente de instalar.

## 1. Decisiones

| Fecha | Decisión |
|---|---|
| 2026-12-26 | Base propia `bingo_db`, con su propio usuario de PostgreSQL. No se comparte la de ningún otro proyecto. |
| 2026-12-26 | Se empieza por los usuarios y su monedero. |
| 2026-12-26 | PIN de 6 cifras y un indicador (sí/no) de administrador. |
| 2026-12-26 | Monedero maestro (código, usuario y saldo) y detalle histórico de entradas y salidas. |
| 2026-12-26 | Tipos de partida: entrada por Bizum al administrador y por premio; salida por compra de cartones. |
| 2026-12-26 | Se entra con nombre y PIN; sin correo. Si alguien olvida el PIN, se lo cambia el administrador. |
| 2026-12-26 | Retirada de saldo, total o parcial, y anulación de movimientos equivocados. |
| 2026-12-26 | Partidas, cartones, premios y acumulado: reglas y tablas en `docs/partidas.md`. |
| 2026-12-26 | El saldo es en euros desde el principio (Claude propuso empezar con puntos; José elige euros). |

## 2. Reglas

- El PIN nunca se guarda en claro: solo su huella, sellada con una clave que vive en el servidor.
- Importes con `NUMERIC(10,2)` y `Decimal`, nunca `float`.
- El saldo solo cambia al anotar un movimiento, en la misma transacción y con el monedero bloqueado.
- El saldo no puede quedar en negativo: la base lo impide.
- Un movimiento no se edita ni se borra. Un error se corrige con otro movimiento que lo anula.
- La suma de los movimientos de un monedero coincide siempre con su saldo.

- Repetir una pulsación no anota el dinero dos veces: cada operación lleva su clave única.
- Bizum, retiradas y anulaciones solo las anotan un administrador o el tesorero, activos, y queda escrito quién. La única excepción: al cancelar una partida, el gestor del juego que la cancela.
- El WhatsApp se guarda con prefijo (`+34600000000`); sin prefijo se entiende español. Se puede repetir entre
  usuarios. Quien ya existía antes de la `0004` puede no tenerlo: la ficha lo avisa y hay que ponerlo para cambiar sus datos (salvo para desactivarlo).
- WhatsApp y correo son datos personales: el correo solo lo ven los administradores; el WhatsApp, también el tesorero. El del tesorero lo
  ven todos los usuarios en «Mi cuenta», para hacerle el Bizum.
- Un usuario desactivado no puede comprar cartones, pero se le puede devolver su saldo.

## 3. Tablas

Modelos en `api/db/modelos/`; migración en `api/migraciones/versions/0001_usuarios_y_monedero.py`.

| Tabla | Qué guarda |
|---|---|
| `usuarios` | Nombre (único, sin distinguir mayúsculas), WhatsApp (obligatorio), correo (opcional), descripción, administrador sí/no, gestor del juego sí/no, tesorero sí/no, activo sí/no |
| `credenciales_usuario` | Huella del PIN, fallos seguidos y bloqueo |
| `sesiones_usuario` | Sesiones iniciadas (solo la huella del token) y cuándo caducan |
| `monederos` | Código (`BIN-0007`, sirve de concepto del Bizum), usuario y saldo |
| `tipos_movimiento` | Catálogo de tipos con su signo |
| `movimientos_monedero` | Histórico: tipo, importe, saldo que quedó, concepto, quién lo anotó, fecha y, si anula, a cuál |

| Tipo | Signo | Quién lo anota |
|---|---|---|
| `BIZUM` | + | Tesorero o administrador |
| `PREMIO` | + | Sistema |
| `CARTONES` | − | Sistema |
| `RETIRADA` | − | Tesorero o administrador |
| `ANULA_ENTRADA` | − | Tesorero o administrador |
| `ANULA_SALIDA` | + | Tesorero o administrador (y el gestor, al cancelar una partida) |

El saldo se mueve solo con `api/servicios/monedero.py`. `monederos_descuadrados()` busca saldos
que no coincidan con su histórico. La base rechaza por sí misma saldos negativos, editar o borrar
movimientos y anular dos veces el mismo.

## 4. Acceso

- `usuarios.nombre` es el usuario: corto, con él se entra y es el que ven los demás. `nombre_completo` (opcional, con apellidos) solo lo ven él,
  el administrador y el tesorero. `descripcion` es una nota del administrador: el jugador no la ve (José, 27-12-2026).
- En «Mi cuenta» cada uno cambia su nombre completo, WhatsApp, correo y PIN. El usuario, solo el administrador.
- Se entra con el usuario (sin distinguir mayúsculas) y PIN. Se rechazan los PIN de cifras iguales, seguidas o repetidas.
- El PIN se sella con `BINGO_CLAVE_PIN` (del servidor, nunca en la base) y se deriva con scrypt.
- Cinco fallos seguidos bloquean 15 minutos. El mensaje es siempre el mismo: no revela qué nombres existen.
- La sesión dura 30 días, en una cookie `HttpOnly`, `Secure` y `SameSite=Strict`. Cambiar el PIN o desactivar a alguien cierra las suyas.
- No hay registro público: los usuarios los crea un administrador. Siempre queda al menos uno.

## 5. Tesorero

Decidido por José el 28-12-2026. Uno de los jugadores recibe los Bizum y lleva los monederos de todos.

- **Solo puede haber uno**, y lo impide la base (`uq_usuarios_un_tesorero`): así el dinero está en un solo sitio. Lo nombra el administrador
  en la ficha. Al nombrar a otro, el de antes deja de serlo, y la pantalla dice cuánto dinero tiene que pasarle. Si no hay, es cosa del administrador.
- Entra en `web/admin.html`, que para él es solo «Monederos»: apunta Bizum, retira, anula y ve cuánto dinero debe tener guardado. De cada uno ve
  usuario, nombre completo, código, WhatsApp, saldo y movimientos; ni el correo ni la nota del administrador. El límite lo pone la API.
- No puede tocar su propio monedero: lo lleva el administrador.
- El administrador puede seguir apuntando y corrigiendo, aunque el dinero lo guarda el tesorero.
- Mientras lo sea no se le puede desactivar.

Pantalla: `web/admin.html`. Puertas: `api/rutas/`.

<!-- ===== FIN DEL ARCHIVO docs/base_datos.md ===== -->
