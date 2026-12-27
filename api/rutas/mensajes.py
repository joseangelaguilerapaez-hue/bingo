"""Mensajes: los envía el administrador y se contestan desde la pantalla del jugador."""

from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from db.modelos import Usuario
from rutas.acceso import Actual, Base, administrador
from servicios import mensajes as m
from servicios.partidas import situacion

rutas = APIRouter()
Admin = Annotated[Usuario, Depends(administrador)]
Id = Annotated[int, Field(gt=0, lt=2**31)]


class MensajeNuevo(BaseModel):
    clave: UUID
    tipo: Literal["INFORMATIVO", "PREGUNTA", "ENCUESTA"]
    texto: str = Field(max_length=5000)
    opciones: list[Annotated[str, Field(max_length=500)]] = Field([], max_length=50)
    varias: bool = False
    usuarios: list[Id] | None = Field(None, max_length=1000, description="Vacío: a todos.")


class Resultado(BaseModel):
    clave: UUID
    texto: str = Field(max_length=5000)
    contestados: int = Field(ge=0)


class Respuesta(BaseModel):
    respuesta: bool | None = None
    opciones: list[Id] = Field([], max_length=50)


@rutas.get("/mensajes")
def listar(_: Admin, base: Base, antes_de: Id | None = None):
    return m.lista(base, antes_de)


@rutas.get("/mensajes/{mensaje_id}")
def ver(mensaje_id: Id, _: Admin, base: Base):
    return m.detalle(base, mensaje_id)


@rutas.post("/mensajes", status_code=201)
def enviar(datos: MensajeNuevo, admin: Admin, base: Base):
    mensaje = m.enviar(base, admin.id, **datos.model_dump())
    base.commit()
    return m.detalle(base, mensaje.id)


@rutas.post("/mensajes/{mensaje_id}/resultado", status_code=201)
def comunicar(mensaje_id: Id, datos: Resultado, admin: Admin, base: Base):
    mensaje = m.comunicar_resultado(base, mensaje_id, admin.id, **datos.model_dump())
    base.commit()
    return m.detalle(base, mensaje.id)


@rutas.post("/mensajes/{mensaje_id}/retirar")
def retirar(mensaje_id: Id, _: Admin, base: Base):
    m.retirar(base, mensaje_id)
    base.commit()
    return m.detalle(base, mensaje_id)


@rutas.post("/mensajes/{mensaje_id}/leido")
def leer(mensaje_id: Id, usuario: Actual, base: Base):
    m.leer(base, mensaje_id, usuario.id)
    base.commit()
    return situacion(base, usuario)


@rutas.post("/mensajes/{mensaje_id}/respuesta")
def responder(mensaje_id: Id, datos: Respuesta, usuario: Actual, base: Base):
    m.responder(base, mensaje_id, usuario.id, datos.respuesta, datos.opciones)
    base.commit()
    return situacion(base, usuario)

# ===== FIN DEL ARCHIVO api/rutas/mensajes.py =====
