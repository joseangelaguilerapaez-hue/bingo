"""Usuarios del bingo y su PIN. Diseño en docs/base_datos.md."""

from datetime import datetime

from sqlalchemy import (
    Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text, func, text, true, false,
)
from sqlalchemy.orm import Mapped, mapped_column

from db.conexion import Base


class Usuario(Base):
    """Persona que juega o administra. Entra con su nombre y su PIN."""

    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # El corto, con el que entra y el que ven los demás al jugar.
    nombre: Mapped[str] = mapped_column(String(60), nullable=False)
    # Con apellidos. Solo lo ven él, el administrador y el tesorero.
    nombre_completo: Mapped[str | None] = mapped_column(String(120))
    # Nota del administrador: el jugador no la ve.
    descripcion: Mapped[str | None] = mapped_column(String(150))
    # Con prefijo internacional y sin espacios: +34600000000.
    whatsapp: Mapped[str | None] = mapped_column(String(16))
    email: Mapped[str | None] = mapped_column(String(254))
    es_administrador: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    # Lleva las partidas: las abre, las canta y las cancela. No administra nada.
    gestor_juego: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    # Recibe los Bizum y lleva los monederos. Solo uno; si no hay, es cosa del administrador.
    tesorero: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    activo: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=true()
    )
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint("nombre = btrim(nombre) AND nombre <> ''", name="ck_usuarios_nombre"),
        # Obligatorio en todo lo que se guarde desde la migración 0004. NOT VALID: los usuarios
        # de antes pueden no tenerlo hasta que se les apunte,
        # y se les puede desactivar sin él.
        CheckConstraint(
            r"(whatsapp IS NOT NULL OR NOT activo)"
            r" AND (whatsapp IS NULL OR whatsapp ~ '^\+[1-9][0-9]{7,14}$')",
            name="ck_usuarios_whatsapp", postgresql_not_valid=True,
        ),
        CheckConstraint("activo OR NOT tesorero", name="ck_usuarios_tesorero"),
        Index("uq_usuarios_un_tesorero", "tesorero", unique=True, postgresql_where=text("tesorero")),
        # «Ana» y «ana» son la misma persona al entrar.
        Index("uq_usuarios_nombre", func.lower(nombre), unique=True),
    )


class CredencialUsuario(Base):
    """PIN de 6 cifras (solo su huella, nunca en claro) y control de fallos."""

    __tablename__ = "credenciales_usuario"

    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    huella_pin: Mapped[str] = mapped_column(Text, nullable=False)
    intentos_fallidos: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    bloqueado_hasta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    fecha_cambio_pin: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class SesionUsuario(Base):
    """Sesión iniciada. La cookie lleva el token; aquí solo está su huella."""

    __tablename__ = "sesiones_usuario"

    huella_token: Mapped[str] = mapped_column(String(64), primary_key=True)
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    creada_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    caduca_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


# ===== FIN DEL ARCHIVO api/db/modelos/usuario.py =====
