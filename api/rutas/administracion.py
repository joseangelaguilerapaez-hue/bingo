"""Usuarios (solo el administrador) y monederos (también el tesorero)."""

from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from db.modelos import Monedero, MovimientoMonedero, TipoMovimiento, Usuario
from rutas.acceso import Actual, Base, administrador, dirige, lleva_monederos
from servicios import monedero as m
from servicios import partidas as p
from servicios import usuarios as u
from servicios.errores import NoExiste

propias = APIRouter()
rutas = APIRouter(dependencies=[Depends(administrador)])
monederos = APIRouter(dependencies=[Depends(lleva_monederos)])
Admin = Annotated[Usuario, Depends(administrador)]
Lleva = Annotated[Usuario, Depends(lleva_monederos)]
IdBase = Annotated[int, Field(gt=0, lt=2**31)]
IdMovimiento = Annotated[int, Field(gt=0, lt=2**63)]
POR_PAGINA = 50


class UsuarioNuevo(BaseModel):
    nombre: str = Field(max_length=200)
    nombre_completo: str | None = Field(None, max_length=500)
    whatsapp: str = Field("", max_length=50)
    email: str | None = Field(None, max_length=500)
    descripcion: str | None = Field(None, max_length=500)
    es_administrador: bool = False
    gestor_juego: bool = False
    pin: str = Field(max_length=20)


class UsuarioCambiado(BaseModel):
    nombre: str = Field(max_length=200)
    nombre_completo: str | None = Field(None, max_length=500)
    whatsapp: str = Field("", max_length=50)
    email: str | None = Field(None, max_length=500)
    descripcion: str | None = Field(None, max_length=500)
    es_administrador: bool
    gestor_juego: bool = False
    activo: bool


class Tesoreria(BaseModel):
    activo: bool
    releva_a: int | None = Field(None, description="A quién sustituye, para no quitar a otro sin saberlo.")


class PinNuevo(BaseModel):
    pin: str = Field(max_length=20)


class Operacion(BaseModel):
    clave: UUID
    concepto: str | None = Field(None, max_length=200, pattern=r"^[^\x00-\x1f]*$")


class Ingreso(Operacion):
    importe: Decimal


class Retirada(Operacion):
    importe: Decimal | None = Field(description="Vacío: todo el saldo.")


@propias.get("/administrador", status_code=204, dependencies=[Depends(dirige)])
def abre_el_control():
    """La consulta Nginx antes de servir la pantalla de control. También vale el gestor del juego."""


@monederos.get("/usuarios")
def listar(quien: Lleva, base: Base):
    # Todo del mismo instante: si alguien compra mientras tanto, el total no baila.
    base.commit()
    base.connection(execution_options={"isolation_level": "REPEATABLE READ"})
    filas = base.execute(
        select(Usuario, Monedero)
        .join(Monedero, Monedero.usuario_id == Usuario.id)
        .order_by(Usuario.activo.desc(), func.lower(Usuario.nombre))
    ).all()
    en_monederos = sum((monedero.saldo for _, monedero in filas), Decimal("0.00"))
    acumulado, en_juego = p.acumulado(base), p.dinero_en_juego(base)
    return {
        "usuarios": [_usuario(*fila, para=quien) for fila in filas],
        "monederos": str(en_monederos),
        "acumulado": str(acumulado),
        "en_juego": str(en_juego),
        # Lo que debe tener guardado el tesorero o, si no hay, el administrador.
        "total": str(en_monederos + acumulado + en_juego),
    }


@rutas.post("/usuarios", status_code=201)
def crear(datos: UsuarioNuevo, base: Base):
    usuario = u.crear_usuario(
        base, datos.nombre, datos.pin, datos.whatsapp, datos.email, datos.descripcion,
        datos.es_administrador, datos.gestor_juego, datos.nombre_completo,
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


@rutas.put("/usuarios/{usuario_id}/tesorero")
def nombrar_tesorero(usuario_id: IdBase, datos: Tesoreria, base: Base):
    usuario = u.nombrar_tesorero(base, usuario_id, datos.activo, datos.releva_a)
    base.commit()
    return _usuario(usuario, _monedero(base, usuario_id))


@monederos.get("/usuarios/{usuario_id}/movimientos")
def movimientos(usuario_id: IdBase, quien: Lleva, base: Base, antes_de: IdMovimiento | None = None):
    return _historico(base, usuario_id, antes_de, quien)


@propias.get("/yo/movimientos")
def mis_movimientos(usuario: Actual, base: Base, antes_de: IdMovimiento | None = None):
    return _historico(base, usuario.id, antes_de, usuario)


def _historico(base, usuario_id: int, antes_de: int | None, para: Usuario) -> dict:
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
        "usuario": _usuario(u.obtener_usuario(base, usuario_id), monedero, para),
        "movimientos": [
            _movimiento(mov) | {
                "descripcion": descripcion, "autor": autor, "anulado": mov.id in anulados,
                "anulable": not (mov.id in anulados or mov.anula_a_id or mov.partida_id),
            }
            for mov, descripcion, autor in pagina
        ],
        "hay_mas": len(filas) > POR_PAGINA,
    }


@monederos.post("/usuarios/{usuario_id}/bizum")
def bizum(usuario_id: IdBase, datos: Ingreso, quien: Lleva, base: Base):
    monedero = _monedero(base, usuario_id)
    return _confirmar(base, m.ingresar_bizum(
        base, monedero.id, datos.importe, quien.id, datos.clave, datos.concepto or None
    ))


@monederos.post("/usuarios/{usuario_id}/retirada")
def retirada(usuario_id: IdBase, datos: Retirada, quien: Lleva, base: Base):
    monedero = _monedero(base, usuario_id)
    return _confirmar(base, m.retirar(
        base, monedero.id, quien.id, datos.clave, datos.importe, datos.concepto or None
    ))


@monederos.post("/movimientos/{movimiento_id}/anular")
def anular(movimiento_id: IdMovimiento, datos: Operacion, quien: Lleva, base: Base):
    return _confirmar(base, m.anular(
        base, movimiento_id, quien.id, datos.clave, datos.concepto or None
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


def _usuario(usuario: Usuario, monedero: Monedero, para: Usuario | None = None) -> dict:
    """«para»: quien lo va a ver. Lo que es solo del administrador no sale para los demás."""
    datos = {
        "id": usuario.id,
        "nombre": usuario.nombre,
        "nombre_completo": usuario.nombre_completo,
        "whatsapp": usuario.whatsapp,
        "tesorero": usuario.tesorero,
        "activo": usuario.activo,
        "codigo": monedero.codigo,
        "saldo": str(monedero.saldo),
    }
    if para is None or para.es_administrador:
        datos |= {
            "email": usuario.email,
            "descripcion": usuario.descripcion,
            "es_administrador": usuario.es_administrador,
            "gestor_juego": usuario.gestor_juego,
        }
    return datos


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
