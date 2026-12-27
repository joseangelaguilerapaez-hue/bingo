"""Mensajes a los usuarios: informativos, preguntas de sí o no y encuestas. Reglas en docs/mensajes.md."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    Boolean, CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint, Integer, SmallInteger,
    String, UniqueConstraint, Uuid, func, false,
)
from sqlalchemy.orm import Mapped, mapped_column

from db.conexion import Base


class Mensaje(Base):
    """Maestra: lo que se envía, una sola vez."""

    __tablename__ = "mensajes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tipo: Mapped[str] = mapped_column(String(11), nullable=False)
    texto: Mapped[str] = mapped_column(String(2000), nullable=False)
    # Solo en las encuestas: se puede elegir más de una respuesta.
    varias: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    autor_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    enviado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    # Desde entonces ya no aparece ni se puede contestar.
    cerrado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # El informativo que cuenta lo decidido apunta a su pregunta o encuesta.
    resultado_de_id: Mapped[int | None] = mapped_column(
        ForeignKey("mensajes.id", ondelete="RESTRICT"), unique=True
    )
    clave: Mapped[UUID] = mapped_column(Uuid, nullable=False, unique=True)

    __table_args__ = (
        CheckConstraint(
            "tipo IN ('INFORMATIVO', 'PREGUNTA', 'ENCUESTA')", name="ck_mensajes_tipo"
        ),
        CheckConstraint("texto <> ''", name="ck_mensajes_texto"),
        CheckConstraint("NOT varias OR tipo = 'ENCUESTA'", name="ck_mensajes_varias"),
        CheckConstraint(
            "resultado_de_id IS NULL OR tipo = 'INFORMATIVO'", name="ck_mensajes_resultado"
        ),
    )


class MensajeUsuario(Base):
    """Detalle: una fila por cada persona que lo recibe, con su respuesta si es una pregunta."""

    __tablename__ = "mensajes_usuarios"

    mensaje_id: Mapped[int] = mapped_column(
        ForeignKey("mensajes.id", ondelete="RESTRICT"), primary_key=True
    )
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), primary_key=True, index=True
    )
    leido_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    respuesta: Mapped[bool | None] = mapped_column(Boolean)
    respondido_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        CheckConstraint(
            "respuesta IS NULL OR respondido_en IS NOT NULL", name="ck_mensajes_usuarios_respuesta"
        ),
        CheckConstraint(
            "respondido_en IS NULL OR leido_en IS NOT NULL", name="ck_mensajes_usuarios_leido"
        ),
    )


class MensajeOpcion(Base):
    """Posibles respuestas de una encuesta."""

    __tablename__ = "mensajes_opciones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    mensaje_id: Mapped[int] = mapped_column(
        ForeignKey("mensajes.id", ondelete="RESTRICT"), nullable=False
    )
    orden: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    texto: Mapped[str] = mapped_column(String(60), nullable=False)

    __table_args__ = (
        UniqueConstraint("mensaje_id", "orden", name="uq_mensajes_opciones_orden"),
        UniqueConstraint("mensaje_id", "id", name="uq_mensajes_opciones_mensaje"),
        CheckConstraint("texto <> ''", name="ck_mensajes_opciones_texto"),
    )


class MensajeElegida(Base):
    """Lo que ha seleccionado cada uno en una encuesta: si no hay fila, no está seleccionada."""

    __tablename__ = "mensajes_elegidas"

    opcion_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    usuario_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    mensaje_id: Mapped[int] = mapped_column(Integer, nullable=False)

    # La opción es de ese mensaje, y quien la elige lo ha recibido.
    __table_args__ = (
        ForeignKeyConstraint(
            ["mensaje_id", "opcion_id"], ["mensajes_opciones.mensaje_id", "mensajes_opciones.id"],
            name="fk_mensajes_elegidas_opcion", ondelete="RESTRICT",
        ),
        ForeignKeyConstraint(
            ["mensaje_id", "usuario_id"],
            ["mensajes_usuarios.mensaje_id", "mensajes_usuarios.usuario_id"],
            name="fk_mensajes_elegidas_usuario", ondelete="RESTRICT",
        ),
    )

# ===== FIN DEL ARCHIVO api/db/modelos/mensaje.py =====
