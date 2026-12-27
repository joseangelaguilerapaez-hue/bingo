"""Motes de las bolas: los gestiona el administrador. A los jugadores les llegan con la partida."""

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from db.modelos import Usuario
from rutas.acceso import Base, administrador
from servicios import motes as m

rutas = APIRouter()
Admin = Annotated[Usuario, Depends(administrador)]
Id = Annotated[int, Field(gt=0, lt=2**31)]


class Nombre(BaseModel):
    nombre: str = Field(max_length=500)


class MoteNuevo(Nombre):
    numero: int = Field(ge=1, le=90)


@rutas.get("/motes")
def listar(_: Admin, base: Base):
    return m.lista(base)


@rutas.get("/motes/papel")
def papel(base: Base):
    """Para la pantalla de cartones de papel, que no pide entrar: solo números y motes."""
    return m.por_numero(base)


@rutas.post("/motes", status_code=201)
def crear(datos: MoteNuevo, _: Admin, base: Base):
    m.crear(base, datos.numero, datos.nombre)
    base.commit()
    return m.lista(base)


@rutas.put("/motes/{mote_id}")
def cambiar(mote_id: Id, datos: Nombre, _: Admin, base: Base):
    m.cambiar(base, mote_id, datos.nombre)
    base.commit()
    return m.lista(base)


@rutas.delete("/motes/{mote_id}")
def quitar(mote_id: Id, _: Admin, base: Base):
    m.quitar(base, mote_id)
    base.commit()
    return m.lista(base)

# ===== FIN DEL ARCHIVO api/rutas/motes.py =====
