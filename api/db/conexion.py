"""Conexión a la base del bingo (variable de entorno BINGO_DATABASE_URL)."""

import os

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase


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
    return create_engine(url_base(texto), pool_pre_ping=True)

# ===== FIN DEL ARCHIVO api/db/conexion.py =====
