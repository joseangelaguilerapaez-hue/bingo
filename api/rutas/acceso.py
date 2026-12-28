"""Entrar, salir y datos propios. Aquí están también las dependencias de sesión."""

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from db.conexion import sesion_base
from db.modelos import Monedero, Usuario
from servicios import usuarios as u

COOKIE = "bingo_sesion"
rutas = APIRouter()
Base = Annotated[Session, Depends(sesion_base)]
Token = Annotated[str | None, Cookie(alias=COOKIE)]


def usuario_actual(
    base: Base, token: Token = None, x_usuario: Annotated[str | None, Header()] = None
) -> Usuario:
    usuario = u.usuario_de_sesion(base, token)
    # La pantalla dice de quién es: si en otra pestaña ha entrado otro, no actúa en su nombre.
    if usuario is None or x_usuario not in (None, str(usuario.id)):
        raise HTTPException(401, "Tienes que entrar.")
    return usuario


def administrador(usuario: Annotated[Usuario, Depends(usuario_actual)]) -> Usuario:
    if not usuario.es_administrador:
        raise HTTPException(403, "Solo para administradores.")
    return usuario


def lleva_monederos(usuario: Annotated[Usuario, Depends(usuario_actual)]) -> Usuario:
    """El administrador o el tesorero."""
    if not (usuario.es_administrador or usuario.tesorero):
        raise HTTPException(403, "Solo para quien lleva los monederos.")
    return usuario


def dirige(usuario: Annotated[Usuario, Depends(usuario_actual)]) -> Usuario:
    """El administrador o un gestor del juego."""
    if not (usuario.es_administrador or usuario.gestor_juego):
        raise HTTPException(403, "Solo para quien dirige el juego.")
    return usuario


Actual = Annotated[Usuario, Depends(usuario_actual)]


class Entrada(BaseModel):
    nombre: str = Field(max_length=200, pattern=r"^[^\x00]*$")
    pin: str = Field(max_length=20)


class MisDatos(BaseModel):
    nombre_completo: str | None = Field(None, max_length=500)
    whatsapp: str = Field(max_length=50)
    email: str | None = Field(None, max_length=500)


class CambioPin(BaseModel):
    pin_actual: str = Field(max_length=20)
    pin_nuevo: str = Field(max_length=20)


def _poner_cookie(respuesta: Response, token: str) -> None:
    respuesta.set_cookie(
        COOKIE, token, max_age=int(u.DURACION_SESION.total_seconds()),
        httponly=True, secure=True, samesite="strict", path="/",
    )


@rutas.post("/sesion")
def entrar(datos: Entrada, respuesta: Response, base: Base):
    try:
        usuario = u.comprobar_acceso(base, datos.nombre, datos.pin)
    except u.AccesoDenegado:
        base.commit()  # para que el fallo cuente
        raise
    token = u.abrir_sesion(base, usuario.id)
    base.commit()
    _poner_cookie(respuesta, token)
    return _yo(base, usuario)


@rutas.delete("/sesion", status_code=204)
def salir(respuesta: Response, base: Base, token: Token = None):
    if token:
        u.cerrar_sesion(base, token)
        base.commit()
    respuesta.delete_cookie(COOKIE, path="/", httponly=True, secure=True, samesite="strict")


@rutas.get("/yo")
def yo(usuario: Actual, base: Base):
    return _yo(base, usuario)


@rutas.put("/yo")
def cambiar_mis_datos(datos: MisDatos, usuario: Actual, base: Base):
    u.cambiar_mis_datos(base, usuario, datos.nombre_completo, datos.whatsapp, datos.email)
    base.commit()
    return _yo(base, usuario)


@rutas.post("/yo/pin", status_code=204)
def cambiar_mi_pin(datos: CambioPin, usuario: Actual, respuesta: Response, base: Base):
    # Pasa por el mismo control de fallos que la entrada.
    try:
        u.comprobar_acceso(base, usuario.nombre, datos.pin_actual)
    except u.AccesoDenegado:
        base.commit()
        raise HTTPException(
            409, "El PIN actual no es ese. Tras 5 fallos hay que esperar 15 minutos."
        )
    u.poner_pin(base, usuario.id, datos.pin_nuevo)
    token = u.abrir_sesion(base, usuario.id)
    base.commit()
    _poner_cookie(respuesta, token)


def _yo(base: Session, usuario: Usuario) -> dict:
    monedero = base.scalar(select(Monedero).where(Monedero.usuario_id == usuario.id))
    tesorero = u.tesorero(base)
    return {
        "id": usuario.id,
        "nombre": usuario.nombre,
        "nombre_completo": usuario.nombre_completo,
        "whatsapp": usuario.whatsapp,
        "email": usuario.email,
        "es_administrador": usuario.es_administrador,
        "gestor_juego": usuario.gestor_juego,
        "tesorero": usuario.tesorero,
        # A quién hacerle el Bizum. Sin tesorero, al administrador.
        "bizum_a": tesorero and {"nombre": tesorero.nombre, "whatsapp": tesorero.whatsapp},
        "codigo": monedero.codigo,
        "saldo": str(monedero.saldo),
    }

# ===== FIN DEL ARCHIVO api/rutas/acceso.py =====
