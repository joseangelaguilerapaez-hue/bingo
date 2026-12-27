"""Voz propia: la graba el administrador. Oírla no pide entrar: también la usan los cartones de papel."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, Path, Response

from db.modelos import Usuario
from rutas.acceso import Base, administrador
from servicios import grabaciones as g

rutas = APIRouter()
Admin = Annotated[Usuario, Depends(administrador)]
Clave = Annotated[str, Path(pattern="^[a-z0-9]{1,8}$")]


@rutas.get("/voz")
def lista(base: Base):
    return g.versiones(base)


@rutas.get("/voz/{clave}.wav")
def escuchar(clave: Clave, base: Base, v: str = ""):
    audio, version = g.escuchar(base, clave)
    # Con su versión en la dirección, el móvil la guarda y no la vuelve a bajar.
    cache = "public, max-age=31536000, immutable" if v == version else "no-store"
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": cache})


@rutas.put("/voz/{clave}")
def guardar(clave: Clave, admin: Admin, base: Base, audio: Annotated[bytes, Body(media_type="audio/wav")]):
    g.guardar(base, clave, audio, admin.id)
    base.commit()
    return g.versiones(base)


@rutas.delete("/voz/{clave}")
def borrar(clave: Clave, _: Admin, base: Base):
    g.borrar(base, clave)
    base.commit()
    return g.versiones(base)

# ===== FIN DEL ARCHIVO api/rutas/grabaciones.py =====
