"""Grabaciones con voz propia de los números y de las frases de la partida."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, LargeBinary, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from db.conexion import Base


class Grabacion(Base):
    """Una frase puede tener varias: se elige al azar. No se cambian, se añaden o se borran.

    El audio va en la base, y no en una carpeta, para que entre en la copia de cada noche.
    """

    __tablename__ = "grabaciones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # Del «1» al «90», o una de las frases (empezar, linea, bingook…).
    clave: Mapped[str] = mapped_column(String(8), nullable=False, index=True)
    # El mote que dice, en los números. Si se quita el mote, la grabación se queda, sin mote.
    mote_id: Mapped[int | None] = mapped_column(
        ForeignKey("motes.id", ondelete="SET NULL", name="fk_grabaciones_mote")
    )
    audio: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    # La pone la pantalla: repetir el envío tras un corte no la guarda dos veces.
    toma: Mapped[UUID] = mapped_column(Uuid, nullable=False, unique=True)
    autor_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    grabada_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint(
            "clave ~ '^([1-9]|[1-8][0-9]|90|empezar|seguir|linea|lineaok|bingo|bingook|mal|fin)$'",
            name="ck_grabaciones_clave",
        ),
        CheckConstraint("octet_length(audio) <= 1000000", name="ck_grabaciones_audio"),
    )

# ===== FIN DEL ARCHIVO api/db/modelos/grabacion.py =====
