# Base de datos — bingo

Programado y probado (migración `0001`). **Sin crear todavía en el servidor.**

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
| 2026-12-26 | El saldo es en euros desde el principio (Claude propuso empezar con puntos; José elige euros). |

## 2. Reglas

- El PIN nunca se guarda en claro: solo su huella, sellada con una clave que vive en el servidor.
- Importes con `NUMERIC(10,2)` y `Decimal`, nunca `float`.
- El saldo solo cambia al anotar un movimiento, en la misma transacción y con el monedero bloqueado.
- El saldo no puede quedar en negativo: la base lo impide.
- Un movimiento no se edita ni se borra. Un error se corrige con otro movimiento que lo anula.
- La suma de los movimientos de un monedero coincide siempre con su saldo.

- Repetir una pulsación no anota el dinero dos veces: cada operación lleva su clave única.
- Bizum, retiradas y anulaciones solo las anota un administrador activo, y queda escrito quién.
- Un usuario desactivado no puede comprar cartones, pero se le puede devolver su saldo.

## 3. Tablas

Modelos en `api/db/modelos/`; migración en `api/migraciones/versions/0001_usuarios_y_monedero.py`.

| Tabla | Qué guarda |
|---|---|
| `usuarios` | Nombre (único, sin distinguir mayúsculas), descripción, administrador sí/no, activo sí/no |
| `credenciales_usuario` | Huella del PIN, fallos seguidos y bloqueo |
| `monederos` | Código (`BIN-0007`, sirve de concepto del Bizum), usuario y saldo |
| `tipos_movimiento` | Catálogo de tipos con su signo |
| `movimientos_monedero` | Histórico: tipo, importe, saldo que quedó, concepto, quién lo anotó, fecha y, si anula, a cuál |

| Tipo | Signo | Quién lo anota |
|---|---|---|
| `BIZUM` | + | Administrador |
| `PREMIO` | + | Sistema |
| `CARTONES` | − | Sistema |
| `RETIRADA` | − | Administrador |
| `ANULA_ENTRADA` | − | Administrador |
| `ANULA_SALIDA` | + | Administrador |

El saldo se mueve solo con `api/servicios/monedero.py`. `monederos_descuadrados()` busca saldos
que no coincidan con su histórico. La base rechaza por sí misma saldos negativos, editar o borrar
movimientos y anular dos veces el mismo.

## 4. Pendiente

- Alta de usuarios, PIN (sellado con clave del servidor) y sesiones.
- Partidas y cartones.

<!-- ===== FIN DEL ARCHIVO docs/base_datos.md ===== -->
