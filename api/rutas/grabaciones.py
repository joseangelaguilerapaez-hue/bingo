"""Voz propia: la graba el administrador. Oírla no pide entrar: también la usan los cartones de papel."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Path, Query, Response
from pydantic import BaseModel, Field

from db.modelos import Usuario
from rutas.acceso import Base, administrador
from servicios import grabaciones as g

rutas = APIRouter()
Admin = Annotated[Usuario, Depends(administrador)]
Id = Annotated[int, Path(gt=0, lt=2**31)]


class DeQuien(BaseModel):
    mote_id: int = Field(gt=0, lt=2**31)


@rutas.get("/voz")
def lista(base: Base):
    return g.lista(base)


@rutas.get("/voz/{grabacion_id}.wav")
def escuchar(grabacion_id: Id, base: Base):
    # Una grabación no cambia nunca: el móvil la guarda y no la vuelve a bajar.
    return Response(
        g.escuchar(base, grabacion_id), media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@rutas.post("/voz/{clave}", status_code=201)
def guardar(
    clave: Annotated[str, Path(pattern="^[a-z0-9]{1,8}$")], toma: UUID, admin: Admin, base: Base,
    audio: Annotated[bytes, Body(media_type="audio/wav")],
    mote: Annotated[int | None, Query(gt=0, lt=2**31)] = None,
):
    g.guardar(base, clave, audio, toma, admin.id, mote)
    base.commit()
    return g.lista(base)


@rutas.put("/voz/{grabacion_id}")
def poner_mote(grabacion_id: Id, datos: DeQuien, _: Admin, base: Base):
    """Decir qué mote se oye en una grabación."""
    g.poner_mote(base, grabacion_id, datos.mote_id)
    base.commit()
    return g.lista(base)


@rutas.delete("/voz/{grabacion_id}")
def borrar(grabacion_id: Id, _: Admin, base: Base):
    g.borrar(base, grabacion_id)
    base.commit()
    return g.lista(base)

# ===== FIN DEL ARCHIVO api/rutas/grabaciones.py =====
