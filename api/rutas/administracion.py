"""Usuarios y monederos. Todo exige sesión de administrador."""

from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from db.modelos import Monedero, MovimientoMonedero, TipoMovimiento, Usuario
from rutas.acceso import Base, administrador
from servicios import monedero as m
from servicios import usuarios as u
from servicios.errores import NoExiste

rutas = APIRouter(dependencies=[Depends(administrador)])
Admin = Annotated[Usuario, Depends(administrador)]
IdBase = Annotated[int, Field(gt=0, lt=2**31)]
IdMovimiento = Annotated[int, Field(gt=0, lt=2**63)]
POR_PAGINA = 50


class UsuarioNuevo(BaseModel):
    nombre: str = Field(max_length=200)
    descripcion: str | None = Field(None, max_length=500)
    es_administrador: bool = False
    pin: str = Field(max_length=20)


class UsuarioCambiado(BaseModel):
    nombre: str = Field(max_length=200)
    descripcion: str | None = Field(None, max_length=500)
    es_administrador: bool
    activo: bool


class PinNuevo(BaseModel):
    pin: str = Field(max_length=20)


class Operacion(BaseModel):
    clave: UUID
    concepto: str | None = Field(None, max_length=200, pattern=r"^[^\x00-\x1f]*$")


class Ingreso(Operacion):
    importe: Decimal


class Retirada(Operacion):
    importe: Decimal | None = Field(description="Vacío: todo el saldo.")


@rutas.get("/administrador", status_code=204)
def es_administrador():
    """La consulta Nginx antes de servir la pantalla de control."""


@rutas.get("/usuarios")
def listar(base: Base):
    filas = base.execute(
        select(Usuario, Monedero)
        .join(Monedero, Monedero.usuario_id == Usuario.id)
        .order_by(Usuario.activo.desc(), func.lower(Usuario.nombre))
    ).all()
    return {
        "usuarios": [_usuario(*fila) for fila in filas],
        "total": str(sum((monedero.saldo for _, monedero in filas), Decimal("0.00"))),
    }


@rutas.post("/usuarios", status_code=201)
def crear(datos: UsuarioNuevo, base: Base):
    usuario = u.crear_usuario(
        base, datos.nombre, datos.pin, datos.descripcion, datos.es_administrador
    )
    base.commit()
    return _usuario(usuario, _monedero(base, usuario.id))


@rutas.put("/usuarios/{usuario_id}")
def cambiar(usuario_id: IdBase, datos: UsuarioCambiado, admin: Admin, base: Base):
    usuario = u.cambiar_usuario(base, usuario_id, admin.id, **datos.model_dump())
    base.commit()
    return _usuario(usuario, _monedero(base, usuario_id))


@rutas.put("/usuarios/{usuario_id}/pin", status_code=204)
def poner_pin(usuario_id: IdBase, datos: PinNuevo, base: Base):
    u.poner_pin(base, usuario_id, datos.pin)
    base.commit()


@rutas.get("/usuarios/{usuario_id}/movimientos")
def movimientos(usuario_id: IdBase, base: Base, antes_de: IdMovimiento | None = None):
    # Bloqueo de lectura: el saldo y los movimientos son del mismo instante.
    monedero = _monedero(base, usuario_id, bloquear=True)
    consulta = (
        select(MovimientoMonedero, TipoMovimiento.descripcion, Usuario.nombre)
        .join(TipoMovimiento, TipoMovimiento.codigo == MovimientoMonedero.tipo)
        .outerjoin(Usuario, Usuario.id == MovimientoMonedero.registrado_por_id)
        .where(MovimientoMonedero.monedero_id == monedero.id)
        .order_by(MovimientoMonedero.id.desc())
        .limit(POR_PAGINA + 1)
    )
    if antes_de:
        consulta = consulta.where(MovimientoMonedero.id < antes_de)
    filas = base.execute(consulta).all()
    pagina = filas[:POR_PAGINA]
    anulados = set(
        base.scalars(
            select(MovimientoMonedero.anula_a_id).where(
                MovimientoMonedero.anula_a_id.in_([fila[0].id for fila in pagina])
            )
        )
    )
    return {
        "usuario": _usuario(u.obtener_usuario(base, usuario_id), monedero),
        "movimientos": [
            _movimiento(mov) | {
                "descripcion": descripcion, "autor": autor, "anulado": mov.id in anulados,
            }
            for mov, descripcion, autor in pagina
        ],
        "hay_mas": len(filas) > POR_PAGINA,
    }


@rutas.post("/usuarios/{usuario_id}/bizum")
def bizum(usuario_id: IdBase, datos: Ingreso, admin: Admin, base: Base):
    monedero = _monedero(base, usuario_id)
    return _confirmar(base, m.ingresar_bizum(
        base, monedero.id, datos.importe, admin.id, datos.clave, datos.concepto or None
    ))


@rutas.post("/usuarios/{usuario_id}/retirada")
def retirada(usuario_id: IdBase, datos: Retirada, admin: Admin, base: Base):
    monedero = _monedero(base, usuario_id)
    return _confirmar(base, m.retirar(
        base, monedero.id, admin.id, datos.clave, datos.importe, datos.concepto or None
    ))


@rutas.post("/movimientos/{movimiento_id}/anular")
def anular(movimiento_id: IdMovimiento, datos: Operacion, admin: Admin, base: Base):
    return _confirmar(base, m.anular(
        base, movimiento_id, admin.id, datos.clave, datos.concepto or None
    ))


def _confirmar(base, movimiento) -> dict:
    base.commit()
    return _movimiento(movimiento)


def _monedero(base, usuario_id: int, bloquear: bool = False) -> Monedero:
    consulta = select(Monedero).where(Monedero.usuario_id == usuario_id)
    monedero = base.scalar(consulta.with_for_update(read=True) if bloquear else consulta)
    if monedero is None:
        raise NoExiste("Ese usuario no existe.")
    return monedero


def _usuario(usuario: Usuario, monedero: Monedero) -> dict:
    return {
        "id": usuario.id,
        "nombre": usuario.nombre,
        "descripcion": usuario.descripcion,
        "es_administrador": usuario.es_administrador,
        "activo": usuario.activo,
        "codigo": monedero.codigo,
        "saldo": str(monedero.saldo),
    }


def _movimiento(mov: MovimientoMonedero) -> dict:
    return {
        "id": mov.id,
        "tipo": mov.tipo,
        "signo": mov.signo,
        "importe": str(mov.importe),
        "saldo_posterior": str(mov.saldo_posterior),
        "concepto": mov.concepto,
        "anula_a_id": mov.anula_a_id,
        "fecha": mov.fecha.isoformat(),
    }

# ===== FIN DEL ARCHIVO api/rutas/administracion.py =====
