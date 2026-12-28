"""
Movimientos del monedero: la única vía para cambiar un saldo.

Cada función bloquea el monedero, anota el movimiento y actualiza el saldo dentro de
la transacción de la sesión que recibe. Quien llama hace commit (o rollback).
"""

from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from db.modelos import Monedero, MovimientoMonedero, TipoMovimiento, Usuario
from servicios.errores import ErrorBingo

IMPORTE_MAXIMO = Decimal("99999999.99")
A_MANO = {"BIZUM", "RETIRADA", "ANULA_ENTRADA", "ANULA_SALIDA"}


class ErrorMonedero(ErrorBingo):
    """Operación del monedero no permitida."""


def crear_monedero(sesion: Session, usuario_id: int) -> Monedero:
    """Abre el monedero de un usuario. El código sirve de concepto del Bizum."""
    monedero = Monedero(usuario_id=usuario_id, codigo=f"BIN-{usuario_id:04d}", saldo=Decimal("0.00"))
    sesion.add(monedero)
    sesion.flush()
    return monedero


def ingresar_bizum(sesion, monedero_id, importe, administrador_id, clave, concepto=None):
    return _anotar(sesion, monedero_id, "BIZUM", _importe(importe), clave, administrador_id, concepto)


def pagar_premio(sesion, monedero_id, importe, clave, concepto=None, partida_id=None):
    return _anotar(
        sesion, monedero_id, "PREMIO", _importe(importe), clave, None, concepto,
        partida_id=partida_id,
    )


def cobrar_cartones(sesion, monedero_id, importe, clave, concepto=None, partida_id=None):
    return _anotar(
        sesion, monedero_id, "CARTONES", _importe(importe), clave, None, concepto,
        partida_id=partida_id,
    )


def retirar(sesion, monedero_id, administrador_id, clave, importe=None, concepto=None):
    """Devuelve dinero al jugador. Sin importe, retira todo el saldo."""
    importe = None if importe is None else _importe(importe)
    return _anotar(sesion, monedero_id, "RETIRADA", importe, clave, administrador_id, concepto)


def anular(sesion, movimiento_id, administrador_id, clave, concepto=None, desde_partida=False):
    """
    Corrige un movimiento equivocado con otro de signo contrario.

    Los premios y los cartones de una partida no se anulan a mano: descuadrarían sus cuentas.
    """
    original = sesion.get(MovimientoMonedero, movimiento_id)
    if original is None:
        raise ErrorMonedero("Ese movimiento no existe.")
    if original.anula_a_id is not None:
        raise ErrorMonedero("Una anulación no se puede anular: anota el movimiento de nuevo.")
    if original.partida_id is not None and not desde_partida:
        raise ErrorMonedero("Esto es de una partida: no se puede anular a mano.")
    tipo = "ANULA_ENTRADA" if original.signo == 1 else "ANULA_SALIDA"
    return _anotar(
        sesion, original.monedero_id, tipo, original.importe, clave, administrador_id, concepto,
        anula_a_id=original.id, partida_id=original.partida_id,
    )


def monederos_descuadrados(sesion: Session) -> list[int]:
    """Monederos cuyo saldo no coincide con la suma de sus movimientos (debe salir vacío)."""
    suma = func.coalesce(func.sum(MovimientoMonedero.importe * MovimientoMonedero.signo), 0)
    consulta = (
        select(Monedero.id)
        .outerjoin(MovimientoMonedero, MovimientoMonedero.monedero_id == Monedero.id)
        .group_by(Monedero.id)
        .having(suma != Monedero.saldo)
        .order_by(Monedero.id)
    )
    return list(sesion.scalars(consulta))


def _importe(valor) -> Decimal:
    if not isinstance(valor, Decimal):
        raise TypeError("El importe debe ser Decimal.")
    if not valor.is_finite() or valor <= 0 or valor > IMPORTE_MAXIMO:
        raise ErrorMonedero("El importe debe ser mayor que cero.")
    if valor != valor.quantize(Decimal("0.01")):
        raise ErrorMonedero("El importe no puede tener más de dos decimales.")
    return valor.quantize(Decimal("0.01"))


def _comprobar_autor(sesion, usuario_id, monedero_id, de_partida: bool):
    """
    El dinero lo tocan el administrador y el tesorero, que no puede con el suyo.
    El gestor del juego, solo al cancelar una partida.
    """
    # Como está ahora mismo: puede haber dejado el cargo hace un momento.
    usuario = usuario_id and sesion.get(Usuario, usuario_id, populate_existing=True)
    if usuario and usuario.activo:
        if usuario.es_administrador or de_partida and usuario.gestor_juego:
            return
        if usuario.tesorero and not de_partida:
            if sesion.get(Monedero, monedero_id).usuario_id == usuario.id:
                raise ErrorMonedero("Tu propio monedero lo lleva el administrador.")
            return
    raise ErrorMonedero("Solo pueden hacerlo el administrador o el tesorero.")


def _anotar(
    sesion, monedero_id, tipo, importe, clave: UUID, autor_id, concepto,
    anula_a_id=None, partida_id=None,
):
    if tipo in A_MANO:
        _comprobar_autor(sesion, autor_id, monedero_id, partida_id is not None)

    # Bloqueado hasta el final de la transacción: dos operaciones a la vez van en fila.
    monedero = sesion.scalar(
        select(Monedero)
        .where(Monedero.id == monedero_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if monedero is None:
        raise ErrorMonedero("Ese monedero no existe.")

    repetido = sesion.scalar(
        select(MovimientoMonedero).where(MovimientoMonedero.clave_operacion == clave)
    )
    if repetido is not None:
        mismo = (
            repetido.monedero_id, repetido.tipo, repetido.anula_a_id, repetido.partida_id,
        ) == (monedero_id, tipo, anula_a_id, partida_id) and importe in (None, repetido.importe)
        if not mismo:
            raise ErrorMonedero(f"Ya se había guardado con {repetido.importe} €. Cancela y revisa los movimientos.")
        return repetido

    if tipo == "CARTONES" and not sesion.get(
        Usuario, monedero.usuario_id, populate_existing=True
    ).activo:
        raise ErrorMonedero("Este usuario está desactivado.")
    if anula_a_id is not None and sesion.scalar(
        select(MovimientoMonedero.id).where(MovimientoMonedero.anula_a_id == anula_a_id)
    ):
        raise ErrorMonedero("Ese movimiento ya estaba anulado.")

    if importe is None:
        importe = monedero.saldo
        if importe <= 0:
            raise ErrorMonedero("No hay saldo que retirar.")

    signo = sesion.get(TipoMovimiento, tipo).signo
    saldo = monedero.saldo + signo * importe
    if saldo < 0:
        raise ErrorMonedero("No hay saldo suficiente.")
    if saldo > IMPORTE_MAXIMO:
        raise ErrorMonedero("El saldo sería demasiado grande.")

    monedero.saldo = saldo
    movimiento = MovimientoMonedero(
        monedero_id=monedero_id, tipo=tipo, signo=signo, importe=importe, saldo_posterior=saldo,
        concepto=concepto, anula_a_id=anula_a_id, registrado_por_id=autor_id, clave_operacion=clave,
        partida_id=partida_id,
    )
    sesion.add(movimiento)
    sesion.flush()
    return movimiento

# ===== FIN DEL ARCHIVO api/servicios/monedero.py =====
