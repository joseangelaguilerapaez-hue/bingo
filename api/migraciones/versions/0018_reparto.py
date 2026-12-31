"""
Los premios se reparten con la venta cerrada: estado REPARTO y lo que se aparta para la línea y el acumulado.

Hay que aplicarla sin ninguna partida empezada: no tendría sus premios puestos.
"""

import sqlalchemy as sa
from alembic import op

revision = "0018"
down_revision = "0017"
branch_labels = None
depends_on = None

ESTADOS = "'ABIERTA', 'EN_JUEGO', 'PARADA', 'ESPERA', 'TERMINADA', 'CANCELADA'"


def upgrade():
    if op.get_bind().scalar(
        sa.text("SELECT count(*) FROM partidas WHERE estado IN ('EN_JUEGO', 'PARADA', 'ESPERA')")
    ):
        raise RuntimeError("Hay una partida en marcha: acábala o cancélala antes de actualizar.")
    op.alter_column("partidas", "porcentaje_acumulado", nullable=True)
    op.add_column("partidas", sa.Column("para_linea", sa.Numeric(10, 2)))
    op.add_column("partidas", sa.Column("para_acumulado", sa.Numeric(10, 2)))
    op.drop_constraint("ck_partidas_estado", "partidas")
    op.create_check_constraint("ck_partidas_estado", "partidas", f"estado IN ({ESTADOS}, 'REPARTO')")
    op.create_check_constraint(
        "ck_partidas_reparto", "partidas",
        "(para_linea IS NULL) = (para_acumulado IS NULL) AND para_linea >= 0 AND para_acumulado >= 0"
        " AND (estado NOT IN ('EN_JUEGO', 'PARADA', 'ESPERA') OR para_linea IS NOT NULL)",
    )


def downgrade():
    op.drop_constraint("ck_partidas_reparto", "partidas")
    op.execute("UPDATE partidas SET estado = 'ABIERTA' WHERE estado = 'REPARTO'")
    op.drop_constraint("ck_partidas_estado", "partidas")
    op.create_check_constraint("ck_partidas_estado", "partidas", f"estado IN ({ESTADOS})")
    op.drop_column("partidas", "para_acumulado")
    op.drop_column("partidas", "para_linea")
    op.execute("UPDATE partidas SET porcentaje_acumulado = 10 WHERE porcentaje_acumulado IS NULL")
    op.alter_column("partidas", "porcentaje_acumulado", nullable=False)

# ===== FIN DEL ARCHIVO api/migraciones/versions/0018_reparto.py =====
