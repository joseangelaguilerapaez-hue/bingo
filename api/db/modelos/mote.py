"""Motes de las bolas: «el 15, la niña bonita»."""

from sqlalchemy import CheckConstraint, Index, Integer, SmallInteger, String, func
from sqlalchemy.orm import Mapped, mapped_column

from db.conexion import Base


class Mote(Base):
    """Un número puede tener varios: en cada partida se usa uno."""

    __tablename__ = "motes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    numero: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    nombre: Mapped[str] = mapped_column(String(40), nullable=False)
    # Lo que cruza la pantalla después de cantarlo (web/distracciones.js). Vacío, nada.
    distraccion: Mapped[str | None] = mapped_column(String(30))

    __table_args__ = (
        CheckConstraint("numero BETWEEN 1 AND 90", name="ck_motes_numero"),
        CheckConstraint("nombre <> ''", name="ck_motes_nombre"),
        CheckConstraint("distraccion ~ '^[a-z0-9-]+$'", name="ck_motes_distraccion"),
        Index("uq_motes_nombre", numero, func.lower(nombre), unique=True),
    )

# ===== FIN DEL ARCHIVO api/db/modelos/mote.py =====
