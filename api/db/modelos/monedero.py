"""Monedero de cada usuario y su histórico. Diseño en docs/base_datos.md."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    BigInteger, CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint, Index, Integer,
    Numeric, SmallInteger, String, UniqueConstraint, Uuid, func,
)
from sqlalchemy.orm import Mapped, mapped_column

from db.conexion import Base


class Monedero(Base):
    """Maestro: un monedero por usuario, con su saldo actual en euros."""

    __tablename__ = "monederos"
    __table_args__ = (
        UniqueConstraint("codigo", name="uq_monederos_codigo"),
        UniqueConstraint("usuario_id", name="uq_monederos_usuario"),
        CheckConstraint("saldo >= 0", name="ck_monederos_saldo"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    codigo: Mapped[str] = mapped_column(String(12), nullable=False)
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    saldo: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False, default=Decimal("0.00"), server_default="0"
    )
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class TipoMovimiento(Base):
    """Catálogo de tipos: signo 1 si suma al saldo, -1 si resta."""

    __tablename__ = "tipos_movimiento"
    __table_args__ = (
        UniqueConstraint("codigo", "signo", name="uq_tipos_movimiento_codigo_signo"),
        CheckConstraint("signo IN (1, -1)", name="ck_tipos_movimiento_signo"),
    )

    codigo: Mapped[str] = mapped_column(String(20), primary_key=True)
    descripcion: Mapped[str] = mapped_column(String(100), nullable=False)
    signo: Mapped[int] = mapped_column(SmallInteger, nullable=False)


class MovimientoMonedero(Base):
    """Detalle: una entrada o salida. La base impide editarla o borrarla."""

    __tablename__ = "movimientos_monedero"
    __table_args__ = (
        ForeignKeyConstraint(
            ["tipo", "signo"], ["tipos_movimiento.codigo", "tipos_movimiento.signo"],
            name="fk_movimientos_tipo_signo",
        ),
        # Lo anulado tiene que ser del mismo monedero, y solo se anula una vez.
        ForeignKeyConstraint(
            ["anula_a_id", "monedero_id"],
            ["movimientos_monedero.id", "movimientos_monedero.monedero_id"],
            name="fk_movimientos_anula_a",
        ),
        UniqueConstraint("id", "monedero_id", name="uq_movimientos_id_monedero"),
        UniqueConstraint("anula_a_id", name="uq_movimientos_anula_a"),
        UniqueConstraint("clave_operacion", name="uq_movimientos_clave_operacion"),
        CheckConstraint("importe > 0", name="ck_movimientos_importe"),
        CheckConstraint("saldo_posterior >= 0", name="ck_movimientos_saldo_posterior"),
        CheckConstraint(
            "(tipo IN ('ANULA_ENTRADA', 'ANULA_SALIDA')) = (anula_a_id IS NOT NULL)",
            name="ck_movimientos_anulacion",
        ),
        Index("ix_movimientos_monedero", "monedero_id", "id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    monedero_id: Mapped[int] = mapped_column(
        ForeignKey("monederos.id", ondelete="RESTRICT"), nullable=False
    )
    tipo: Mapped[str] = mapped_column(String(20), nullable=False)
    signo: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    importe: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    saldo_posterior: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    concepto: Mapped[str | None] = mapped_column(String(200))
    anula_a_id: Mapped[int | None] = mapped_column(BigInteger)
    partida_id: Mapped[int | None] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), index=True
    )
    # Vacío si lo anota el sistema (premios y cartones de una partida).
    registrado_por_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT")
    )
    # Identifica la pulsación: repetirla no anota el dinero dos veces.
    clave_operacion: Mapped[UUID] = mapped_column(Uuid, nullable=False)
    fecha: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

# ===== FIN DEL ARCHIVO api/db/modelos/monedero.py =====
