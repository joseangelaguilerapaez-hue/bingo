"""La partida: mirar, comprar y cantar (jugadores) y dirigirla (administrador y gestor del juego)."""

from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from db.modelos import Usuario
from rutas.acceso import Actual, Base, dirige
from servicios import partidas as p

rutas = APIRouter()
Dirige = Annotated[Usuario, Depends(dirige)]
IdPartida = Annotated[int, Field(gt=0, lt=2**31)]


class Reglas(BaseModel):
    precio: Decimal = Field(gt=0, le=100, decimal_places=2)
    limite: int = Field(ge=15, le=90)
    segundos: int = Field(ge=3, le=60)
    minutos: int = Field(default=0, ge=0, le=60)
    control: UUID
    motes: bool = True
    distracciones: int = Field(default=1, ge=0, le=5)  # cada cuántas bolas; 0, ninguna
    despistes: int = Field(default=3, ge=0, le=90)
    segundos_pesca: int = Field(default=0, ge=0, le=600)
    ayuda_pesca: bool = True
    infografia_pesca: bool = True


class Pantalla(BaseModel):
    """La pantalla de control que lo pide: la que va a cantar."""

    control: UUID


class Comienzo(Pantalla):
    """Lo que se lleva la línea y lo que va al acumulado. Lo demás, el bingo."""

    linea: Decimal = Field(ge=0, lt=10**8, decimal_places=2)
    acumulado: Decimal = Field(ge=0, lt=10**8, decimal_places=2)


class Compra(BaseModel):
    cantidad: int = Field(ge=1, le=p.MAXIMO_CARTONES)
    clave: UUID


class PedidoNuevo(BaseModel):
    cantidad: int = Field(ge=1, le=p.MAXIMO_CARTONES)


class FinCompra(BaseModel):
    finalizada: bool


class Despiste(BaseModel):
    orden: int = Field(ge=1, le=90)


class PescaNueva(BaseModel):
    """Con qué cartón (0, 1, 2…) y cuántos números tenía delante al pulsar."""

    carton: int = Field(ge=0, lt=p.MAXIMO_CARTONES)
    vistas: int = Field(ge=0, le=90)


class Automatico(BaseModel):
    """Sin «carton», todos los suyos."""

    activo: bool
    carton: int | None = Field(default=None, ge=0, lt=p.MAXIMO_CARTONES)


class CanteNuevo(BaseModel):
    tipo: Literal["LINEA", "BINGO"]


class Bola(Pantalla):
    orden: int = Field(ge=1, le=91)


def _guardar(base, usuario) -> dict:
    base.commit()
    return p.situacion(base, usuario)


@rutas.get("/partida")
def ver(usuario: Actual, base: Base):
    p.presentarse(base, usuario.id)
    return _guardar(base, usuario)


@rutas.put("/compra")
def finalizar_compra(datos: FinCompra, usuario: Actual, base: Base):
    p.finalizar_compra(base, usuario.id, datos.finalizada)
    return _guardar(base, usuario)


@rutas.put("/pedido")
def pedir(datos: PedidoNuevo, usuario: Actual, base: Base):
    p.pedir(base, usuario.id, datos.cantidad)
    return _guardar(base, usuario)


@rutas.delete("/pedido")
def quitar_pedido(usuario: Actual, base: Base):
    p.quitar_pedido(base, usuario.id)
    return _guardar(base, usuario)


@rutas.post("/partidas/{partida_id}/cartones")
def comprar(partida_id: IdPartida, datos: Compra, usuario: Actual, base: Base):
    p.comprar(base, partida_id, usuario.id, datos.cantidad, datos.clave)
    return _guardar(base, usuario)


@rutas.post("/partidas/{partida_id}/cantes")
def cantar(partida_id: IdPartida, datos: CanteNuevo, usuario: Actual, base: Base):
    correcto = p.cantar(base, partida_id, usuario.id, datos.tipo)
    return _guardar(base, usuario) | {"correcto": correcto}


@rutas.post("/partidas/{partida_id}/pescas")
def pescar(partida_id: IdPartida, datos: PescaNueva, usuario: Actual, base: Base):
    dicho = p.pescar(base, partida_id, usuario.id, datos.carton, datos.vistas)
    return _guardar(base, usuario) | dicho


@rutas.post("/partidas/{partida_id}/despistes")
def despistarse(partida_id: IdPartida, datos: Despiste, usuario: Actual, base: Base):
    p.despistarse(base, partida_id, usuario.id, datos.orden)
    return _guardar(base, usuario)


@rutas.post("/partidas/{partida_id}/automatico")
def automatico(partida_id: IdPartida, datos: Automatico, usuario: Actual, base: Base):
    p.poner_automatico(base, partida_id, usuario.id, datos.activo, datos.carton)
    return _guardar(base, usuario)


@rutas.post("/partidas", status_code=201)
def abrir(datos: Reglas, quien: Dirige, base: Base):
    p.abrir(
        base, quien.id, datos.precio, datos.limite, datos.segundos, datos.minutos,
        str(datos.control), datos.motes, datos.despistes,
        datos.segundos_pesca, datos.ayuda_pesca, datos.infografia_pesca, datos.distracciones,
    )
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/venta/cerrar")
def cerrar_venta(partida_id: IdPartida, quien: Dirige, base: Base):
    p.cerrar_venta(base, partida_id)
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/empezar")
def empezar(partida_id: IdPartida, datos: Comienzo, quien: Dirige, base: Base):
    p.empezar(base, partida_id, datos.linea, datos.acumulado, str(datos.control))
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/aplazar")
def aplazar(partida_id: IdPartida, quien: Dirige, base: Base):
    p.aplazar(base, partida_id)
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/control")
def control(partida_id: IdPartida, datos: Pantalla, quien: Dirige, base: Base):
    p.llevar_control(base, partida_id, str(datos.control))
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/bola")
def bola(partida_id: IdPartida, datos: Bola, quien: Dirige, base: Base):
    p.sacar_bola(base, partida_id, datos.orden, str(datos.control))
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/parar")
def parar(partida_id: IdPartida, quien: Dirige, base: Base, datos: Pantalla | None = None):
    p.parar(base, partida_id, datos and str(datos.control))
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/seguir")
def seguir(partida_id: IdPartida, datos: Pantalla, quien: Dirige, base: Base):
    p.seguir(base, partida_id, str(datos.control))
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/cancelar")
def cancelar(partida_id: IdPartida, quien: Dirige, base: Base):
    p.cancelar(base, partida_id, quien.id)
    return _guardar(base, quien)


@rutas.post("/partidas/{partida_id}/cerrar")
def cerrar(partida_id: IdPartida, quien: Dirige, base: Base):
    p.cerrar_sin_bingo(base, partida_id)
    return _guardar(base, quien)

# ===== FIN DEL ARCHIVO api/rutas/juego.py =====
