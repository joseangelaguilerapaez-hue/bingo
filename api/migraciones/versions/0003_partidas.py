"""Partidas, cartones, cantes y acumulado."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

AHORA = sa.text("now()")
FECHA = sa.DateTime(timezone=True)
EUROS = sa.Numeric(10, 2)


def _fk(nombre, destino, **resto):
    return sa.Column(
        nombre, resto.pop("tipo", sa.Integer), sa.ForeignKey(f"{destino}.id", ondelete="RESTRICT"),
        **{"nullable": False, **resto},
    )


def upgrade():
    op.create_table(
        "partidas",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("codigo", sa.String(20), nullable=False, unique=True),
        sa.Column("dia", sa.Date, nullable=False),
        sa.Column("numero_dia", sa.SmallInteger, nullable=False),
        sa.Column("descripcion", sa.String(100), nullable=False),
        sa.Column("estado", sa.String(10), nullable=False),
        sa.Column("empieza_en", FECHA),
        sa.Column("precio_carton", EUROS, nullable=False),
        sa.Column("porcentaje_acumulado", sa.SmallInteger, nullable=False),
        sa.Column("limite_bolas", sa.SmallInteger, nullable=False),
        sa.Column("segundos_espera", sa.SmallInteger, nullable=False),
        sa.Column("control", sa.String(36)),
        sa.Column("espera_tipo", sa.String(5)),
        sa.Column("espera_hasta", FECHA),
        sa.Column("recaudado", EUROS, nullable=False, server_default="0"),
        sa.Column("premio_linea", EUROS),
        sa.Column("premio_bingo", EUROS, nullable=False, server_default="0"),
        sa.Column("al_acumulado", EUROS, nullable=False, server_default="0"),
        sa.Column("premio_acumulado", EUROS, nullable=False, server_default="0"),
        _fk("creada_por_id", "usuarios"),
        sa.Column("creada_en", FECHA, nullable=False, server_default=AHORA),
        sa.Column("terminada_en", FECHA),
        sa.CheckConstraint(
            "estado IN ('ABIERTA', 'EN_JUEGO', 'PARADA', 'ESPERA', 'TERMINADA', 'CANCELADA')",
            name="ck_partidas_estado",
        ),
        sa.CheckConstraint("precio_carton > 0", name="ck_partidas_precio"),
        sa.CheckConstraint("porcentaje_acumulado BETWEEN 0 AND 100", name="ck_partidas_porcentaje"),
        sa.CheckConstraint("limite_bolas BETWEEN 15 AND 90", name="ck_partidas_limite"),
        sa.CheckConstraint("segundos_espera BETWEEN 3 AND 60", name="ck_partidas_espera"),
        sa.CheckConstraint(
            "(estado = 'ESPERA') = (espera_tipo IS NOT NULL)"
            " AND (espera_tipo IS NULL) = (espera_hasta IS NULL)",
            name="ck_partidas_espera_completa",
        ),
        sa.CheckConstraint(
            "estado <> 'TERMINADA' OR recaudado = coalesce(premio_linea, 0) + premio_bingo + al_acumulado",
            name="ck_partidas_cuadra",
        ),
        sa.UniqueConstraint("dia", "numero_dia", name="uq_partidas_dia"),
    )
    op.create_index(
        "uq_partidas_viva", "partidas", [sa.text("(true)")], unique=True,
        postgresql_where=sa.text("estado NOT IN ('TERMINADA', 'CANCELADA')"),
    )

    op.create_table(
        "bolas_partida",
        sa.Column(
            "partida_id", sa.Integer, sa.ForeignKey("partidas.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("orden", sa.SmallInteger, primary_key=True, autoincrement=False),
        sa.Column("numero", sa.SmallInteger, nullable=False),
        sa.Column("salio_en", FECHA, nullable=False, server_default=AHORA),
        sa.UniqueConstraint("partida_id", "numero", name="uq_bolas_partida_numero"),
        sa.CheckConstraint("orden BETWEEN 1 AND 90", name="ck_bolas_partida_orden"),
        sa.CheckConstraint("numero BETWEEN 1 AND 90", name="ck_bolas_partida_numero"),
    )

    op.add_column("movimientos_monedero", _fk("partida_id", "partidas", nullable=True))
    op.create_index("ix_movimientos_monedero_partida_id", "movimientos_monedero", ["partida_id"])

    op.create_table(
        "cartones",
        sa.Column("id", sa.BigInteger, primary_key=True),
        _fk("partida_id", "partidas"),
        _fk("usuario_id", "usuarios"),
        _fk("movimiento_id", "movimientos_monedero", tipo=sa.BigInteger),
        sa.Column("casillas", ARRAY(sa.SmallInteger), nullable=False),
        sa.UniqueConstraint("partida_id", "casillas", name="uq_cartones_casillas"),
        sa.CheckConstraint("cardinality(casillas) = 27", name="ck_cartones_casillas"),
    )
    op.create_index("ix_cartones_usuario", "cartones", ["partida_id", "usuario_id"])

    op.create_table(
        "cantes",
        sa.Column("id", sa.BigInteger, primary_key=True),
        _fk("partida_id", "partidas"),
        _fk("usuario_id", "usuarios"),
        sa.Column("tipo", sa.String(5), nullable=False),
        sa.Column("correcto", sa.Boolean, nullable=False),
        sa.Column("bola", sa.SmallInteger, nullable=False),
        sa.Column("orden_completa", sa.SmallInteger),
        sa.Column("numero_completa", sa.SmallInteger),
        sa.Column("premio", EUROS, nullable=False, server_default="0"),
        sa.Column("premio_acumulado", EUROS, nullable=False, server_default="0"),
        sa.Column("creado_en", FECHA, nullable=False, server_default=AHORA),
        sa.CheckConstraint("tipo IN ('LINEA', 'BINGO')", name="ck_cantes_tipo"),
        sa.CheckConstraint(
            "correcto = (orden_completa IS NOT NULL) AND correcto = (numero_completa IS NOT NULL)",
            name="ck_cantes_completa",
        ),
        sa.CheckConstraint("premio >= 0 AND premio_acumulado >= 0", name="ck_cantes_premio"),
        sa.UniqueConstraint("partida_id", "usuario_id", "tipo", "bola", name="uq_cantes_bola"),
    )

    acumulado = op.create_table(
        "acumulado",
        sa.Column("id", sa.SmallInteger, primary_key=True, autoincrement=False),
        sa.Column("saldo", EUROS, nullable=False),
        sa.CheckConstraint("id = 1", name="ck_acumulado_unico"),
        sa.CheckConstraint("saldo >= 0", name="ck_acumulado_saldo"),
    )
    op.bulk_insert(acumulado, [{"id": 1, "saldo": 0}])

    op.create_table(
        "movimientos_acumulado",
        sa.Column("id", sa.BigInteger, primary_key=True),
        _fk("partida_id", "partidas"),
        sa.Column("importe", EUROS, nullable=False),
        sa.Column("saldo_posterior", EUROS, nullable=False),
        sa.Column("fecha", FECHA, nullable=False, server_default=AHORA),
        sa.CheckConstraint("importe <> 0", name="ck_movimientos_acumulado_importe"),
        sa.CheckConstraint("saldo_posterior >= 0", name="ck_movimientos_acumulado_saldo"),
    )
    op.create_index("ix_movimientos_acumulado_partida_id", "movimientos_acumulado", ["partida_id"])
    op.execute(
        """
        CREATE TRIGGER movimientos_acumulado_inmutables
        BEFORE UPDATE OR DELETE OR TRUNCATE ON movimientos_acumulado
        FOR EACH STATEMENT EXECUTE FUNCTION movimientos_solo_se_anotan()
        """
    )


def downgrade():
    # Volver atrás borraría dinero que se debe a alguien.
    debe = op.get_bind().scalar(sa.text(
        "SELECT (SELECT saldo FROM acumulado) + (SELECT count(*) FROM partidas"
        " WHERE estado NOT IN ('TERMINADA', 'CANCELADA'))"
    ))
    if debe:
        raise RuntimeError("Hay acumulado o una partida sin acabar: no se puede volver atrás.")
    op.drop_table("movimientos_acumulado")
    op.drop_table("acumulado")
    op.drop_table("cantes")
    op.drop_table("cartones")
    op.drop_column("movimientos_monedero", "partida_id")
    op.drop_table("bolas_partida")
    op.drop_table("partidas")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0003_partidas.py =====
