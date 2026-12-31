"""Partidas, cartones, cantes y acumulado. Reglas en docs/partidas.md."""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, Date, DateTime, ForeignKey, Index, Integer, Numeric,
    SmallInteger, String, UniqueConstraint, false, func, text, true,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.conexion import Base

CERO = Decimal("0.00")


class Partida(Base):
    """Una partida. Sus reglas quedan fijas al abrir la venta de cartones."""

    __tablename__ = "partidas"
    __table_args__ = (
        CheckConstraint(
            "estado IN ('ABIERTA', 'EN_JUEGO', 'PARADA', 'ESPERA', 'TERMINADA', 'CANCELADA', 'REPARTO')",
            name="ck_partidas_estado",
        ),
        CheckConstraint("precio_carton > 0", name="ck_partidas_precio"),
        CheckConstraint("porcentaje_acumulado BETWEEN 0 AND 100", name="ck_partidas_porcentaje"),
        CheckConstraint("limite_bolas BETWEEN 15 AND 90", name="ck_partidas_limite"),
        CheckConstraint("segundos_espera BETWEEN 3 AND 60", name="ck_partidas_espera"),
        CheckConstraint("limite_despistes BETWEEN 0 AND 90", name="ck_partidas_despistes"),
        CheckConstraint("segundos_pesca BETWEEN 0 AND 600", name="ck_partidas_segundos_pesca"),
        CheckConstraint(
            "cada_distracciones BETWEEN 0 AND 5", name="ck_partidas_cada_distracciones"
        ),
        CheckConstraint(
            "(estado = 'ESPERA') = (espera_tipo IS NOT NULL)"
            " AND (espera_tipo IS NULL) = (espera_hasta IS NULL)",
            name="ck_partidas_espera_completa",
        ),
        CheckConstraint(
            "estado <> 'TERMINADA' OR recaudado = coalesce(premio_linea, 0) + premio_bingo + al_acumulado",
            name="ck_partidas_cuadra",
        ),
        CheckConstraint(
            "(para_linea IS NULL) = (para_acumulado IS NULL) AND para_linea >= 0 AND para_acumulado >= 0"
            " AND (estado NOT IN ('EN_JUEGO', 'PARADA', 'ESPERA') OR para_linea IS NOT NULL)",
            name="ck_partidas_reparto",
        ),
        UniqueConstraint("dia", "numero_dia", name="uq_partidas_dia"),
        # Solo puede haber una partida sin acabar.
        Index(
            "uq_partidas_viva", text("(true)"), unique=True,
            postgresql_where=text("estado NOT IN ('TERMINADA', 'CANCELADA')"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # PAR-0001, PAR-0002…
    codigo: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    # Día en Madrid y qué partida es de ese día. La descripción los junta con la hora.
    dia: Mapped[date] = mapped_column(Date, nullable=False)
    numero_dia: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    descripcion: Mapped[str] = mapped_column(String(100), nullable=False)
    estado: Mapped[str] = mapped_column(String(10), nullable=False)
    # Con la venta abierta, cuándo empieza sola. Vacío: se empieza a mano.
    empieza_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    precio_carton: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    # Solo en las de antes de repartir con la venta cerrada.
    porcentaje_acumulado: Mapped[int | None] = mapped_column(SmallInteger)
    limite_bolas: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    segundos_espera: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    # Cuántas veces puede pulsar cada jugador «Me he despistado». Con 0, no hay botón.
    limite_despistes: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=3, server_default="3"
    )
    # Las bolas de quien pesca, cayendo por la pantalla.
    infografia_pesca: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=true()
    )
    # Cuánto se ven. Con 0, mientras pesque.
    segundos_pesca: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=0, server_default="0"
    )
    # Los cartones que pescan parpadean, con la fila que pesca en verde.
    ayuda_pesca: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    # Se canta cada número con su mote.
    con_motes: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=true()
    )
    # Cada cuántas bolas sale la distracción del mote: 1, en todas; 0, ninguna. Sin motes, no hay.
    cada_distracciones: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=1, server_default="1"
    )
    # Qué pantalla de control canta. Solo una: si hay varias abiertas, las demás miran.
    control: Mapped[str | None] = mapped_column(String(36))
    # Alguien ha cantado bien: hasta esa hora pueden cantar los demás.
    espera_tipo: Mapped[str | None] = mapped_column(String(5))
    espera_hasta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Lo que se aparta de lo recaudado antes de empezar. El bingo se lleva lo demás.
    para_linea: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    para_acumulado: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    # Totales. Al terminar: recaudado = premio_linea + premio_bingo + al_acumulado.
    recaudado: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=CERO)
    # Vacío mientras nadie haya cantado línea.
    premio_linea: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    premio_bingo: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=CERO)
    al_acumulado: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=CERO)
    # Lo que se llevaron del acumulado los ganadores del bingo (no sale de lo recaudado).
    premio_acumulado: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False, default=CERO
    )
    creada_por_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    creada_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    terminada_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    detalle: Mapped[list["BolaPartida"]] = relationship(
        order_by="BolaPartida.orden", lazy="selectin"
    )

    @property
    def bolas(self) -> list[int]:
        """Los números, en el orden en que han salido."""
        return [b.numero for b in self.detalle]


class BolaPartida(Base):
    """Detalle de la partida: cada bola que sale, con su número de orden."""

    __tablename__ = "bolas_partida"
    __table_args__ = (
        UniqueConstraint("partida_id", "numero", name="uq_bolas_partida_numero"),
        CheckConstraint("orden BETWEEN 1 AND 90", name="ck_bolas_partida_orden"),
        CheckConstraint("numero BETWEEN 1 AND 90", name="ck_bolas_partida_numero"),
    )

    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), primary_key=True
    )
    orden: Mapped[int] = mapped_column(SmallInteger, primary_key=True, autoincrement=False)
    numero: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    salio_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Despiste(Base):
    """Cuántas veces ha pulsado un jugador «Me he despistado» en una partida."""

    __tablename__ = "despistes"
    __table_args__ = (CheckConstraint("usados > 0", name="ck_despistes_usados"),)

    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), primary_key=True
    )
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), primary_key=True
    )
    usados: Mapped[int] = mapped_column(SmallInteger, nullable=False)


class Pedido(Base):
    """Cartones pedidos sin partida abierta. Se compran solos, y se cobran, al abrirse la siguiente."""

    __tablename__ = "pedidos"
    __table_args__ = (
        CheckConstraint("cantidad > 0", name="ck_pedidos_cantidad"),
        CheckConstraint("precio > 0", name="ck_pedidos_precio"),
        CheckConstraint("fallo IN ('PRECIO', 'SALDO')", name="ck_pedidos_fallo"),
    )

    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    cantidad: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    # A cuánto se le dijo cada cartón: si la partida se abre a otro precio, no se compra.
    precio: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    # Por qué no se pudo comprar al abrirla. Ya no es un pedido: solo sirve para decírselo.
    fallo: Mapped[str | None] = mapped_column(String(6))
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Comprador(Base):
    """Quién tiene el juego abierto y para qué partida ha finalizado su compra."""

    __tablename__ = "compradores"

    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    # La última vez que su pantalla preguntó por la partida.
    visto_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    # El id de la partida. Se puede finalizar antes de que se abra: por eso no es clave ajena.
    finalizada: Mapped[int | None] = mapped_column(Integer)


class Tira(Base):
    """
    La colección fija de cartones: cada tira son 6 seguidos con los 90 números. La tira 1 lleva los
    cartones 1 a 6; la 2, del 7 al 12… No se cambian nunca: cada número es siempre el mismo cartón.
    """

    __tablename__ = "tiras"
    __table_args__ = (
        CheckConstraint("id > 0", name="ck_tiras_id"),
        CheckConstraint("cardinality(casillas) = 162", name="ck_tiras_casillas"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    # Las 27 casillas de cada cartón, uno detrás de otro.
    casillas: Mapped[list[int]] = mapped_column(ARRAY(SmallInteger), nullable=False)


class Carton(Base):
    """Cartón de 3 filas y 9 columnas: 27 casillas seguidas, con 0 en los huecos."""

    __tablename__ = "cartones"
    __table_args__ = (
        UniqueConstraint("partida_id", "casillas", name="uq_cartones_casillas"),
        UniqueConstraint("partida_id", "numero", name="uq_cartones_numero"),
        CheckConstraint("numero > 0", name="ck_cartones_numero"),
        CheckConstraint("cardinality(casillas) = 27", name="ck_cartones_casillas"),
        Index("ix_cartones_usuario", "partida_id", "usuario_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), nullable=False
    )
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    movimiento_id: Mapped[int] = mapped_column(
        ForeignKey("movimientos_monedero.id", ondelete="RESTRICT"), nullable=False
    )
    # Su número en la colección («Tira»). Vacío en los de antes de que la hubiera.
    numero: Mapped[int | None] = mapped_column(Integer)
    # Se tacha solo y, cuando completa línea o bingo, canta el servidor.
    automatico: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    casillas: Mapped[list[int]] = mapped_column(ARRAY(SmallInteger), nullable=False)


class Cante(Base):
    """Cada vez que alguien canta línea o bingo, bien o mal."""

    __tablename__ = "cantes"
    __table_args__ = (
        CheckConstraint("tipo IN ('LINEA', 'BINGO')", name="ck_cantes_tipo"),
        CheckConstraint(
            "correcto = (orden_completa IS NOT NULL) AND correcto = (numero_completa IS NOT NULL)",
            name="ck_cantes_completa",
        ),
        CheckConstraint("premio >= 0 AND premio_acumulado >= 0", name="ck_cantes_premio"),
        # Uno por persona y número: insistir no llena la tabla.
        UniqueConstraint("partida_id", "usuario_id", "tipo", "bola", name="uq_cantes_bola"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), nullable=False
    )
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    tipo: Mapped[str] = mapped_column(String(5), nullable=False)
    correcto: Mapped[bool] = mapped_column(Boolean, nullable=False)
    # Cuántas bolas habían salido al cantar.
    bola: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    # Con qué bola lo completó: su número de orden y el número. Vacíos si no lo tenía.
    orden_completa: Mapped[int | None] = mapped_column(SmallInteger)
    numero_completa: Mapped[int | None] = mapped_column(SmallInteger)
    premio: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False, default=Decimal("0.00"), server_default="0"
    )
    premio_acumulado: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False, default=Decimal("0.00"), server_default="0"
    )
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Pesca(Base):
    """
    Un jugador ha dicho que pesca con un cartón: le falta un solo número para línea o para bingo.

    Si luego pesca con números nuevos y lo vuelve a decir, es otra fila.
    """

    __tablename__ = "pescas"
    __table_args__ = (
        CheckConstraint("tipo IN ('LINEA', 'BINGO')", name="ck_pescas_tipo"),
        CheckConstraint("bola BETWEEN 0 AND 90", name="ck_pescas_bola"),
        Index("ix_pescas_partida", "partida_id", "tipo", "usuario_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), nullable=False
    )
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
    )
    # Vacío en las de antes de pescar cartón a cartón (migración 0013).
    carton_id: Mapped[int | None] = mapped_column(
        ForeignKey("cartones.id", ondelete="RESTRICT", name="fk_pescas_carton")
    )
    tipo: Mapped[str] = mapped_column(String(5), nullable=False)
    # Cuántas bolas habían salido al decirlo. Se puede cantar desde la siguiente.
    bola: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    # Con cuáles pesca. Vacío si lo dice cuando ya lo tiene completo.
    numeros: Mapped[list[int]] = mapped_column(ARRAY(SmallInteger), nullable=False)
    creada_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Acumulado(Base):
    """El bote que pasa de una partida a otra. Una sola fila."""

    __tablename__ = "acumulado"
    __table_args__ = (
        CheckConstraint("id = 1", name="ck_acumulado_unico"),
        CheckConstraint("saldo >= 0", name="ck_acumulado_saldo"),
    )

    id: Mapped[int] = mapped_column(SmallInteger, primary_key=True, autoincrement=False)
    saldo: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)


class MovimientoAcumulado(Base):
    """Histórico del acumulado: positivo si entra, negativo si alguien se lo lleva."""

    __tablename__ = "movimientos_acumulado"
    __table_args__ = (
        CheckConstraint("importe <> 0", name="ck_movimientos_acumulado_importe"),
        CheckConstraint("saldo_posterior >= 0", name="ck_movimientos_acumulado_saldo"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    partida_id: Mapped[int] = mapped_column(
        ForeignKey("partidas.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    importe: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    saldo_posterior: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    fecha: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

# ===== FIN DEL ARCHIVO api/db/modelos/partida.py =====
