"""Conexión a la base del bingo (variable de entorno BINGO_DATABASE_URL)."""

import os
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session

A_LA_VEZ = 12  # peticiones que atiende la API al mismo tiempo; el resto espera su turno


class Base(DeclarativeBase):
    """Base de todos los modelos."""


def url_base(texto: str | None = None):
    texto = texto or os.getenv("BINGO_DATABASE_URL")
    if not texto:
        raise RuntimeError("Falta la variable de entorno BINGO_DATABASE_URL.")
    url = make_url(texto.strip())
    if url.get_backend_name() != "postgresql":
        raise RuntimeError("BINGO_DATABASE_URL debe ser de PostgreSQL.")
    return url.set(drivername="postgresql+psycopg")


def crear_motor(texto: str | None = None):
    # Una conexión por petición a la vez, y sin acaparar el PostgreSQL del servidor.
    return create_engine(url_base(texto), pool_pre_ping=True, pool_size=A_LA_VEZ, max_overflow=2)


@lru_cache(maxsize=1)
def motor():
    """Motor único de la API; se crea en el primer uso."""
    return crear_motor()


def sesion_base():
    """Dependencia de FastAPI. Lo que no se confirma con commit() se deshace."""
    with Session(motor()) as sesion:
        yield sesion

# ===== FIN DEL ARCHIVO api/db/conexion.py =====
