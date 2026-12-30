"""
Distracciones cada cuántas bolas: en todas, cada 2, 3, 4 o 5, o ninguna. Antes, solo sí o no.
"""

import sqlalchemy as sa
from alembic import op

revision = "0016"
down_revision = "0015"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "partidas",
        sa.Column("cada_distracciones", sa.SmallInteger, nullable=False, server_default="1"),
    )
    op.execute("UPDATE partidas SET cada_distracciones = 0 WHERE NOT con_distracciones")
    op.create_check_constraint(
        "ck_partidas_cada_distracciones", "partidas", "cada_distracciones BETWEEN 0 AND 5"
    )
    op.drop_column("partidas", "con_distracciones")


def downgrade():
    op.add_column(
        "partidas",
        sa.Column("con_distracciones", sa.Boolean, nullable=False, server_default=sa.true()),
    )
    op.execute("UPDATE partidas SET con_distracciones = cada_distracciones > 0")
    op.drop_constraint("ck_partidas_cada_distracciones", "partidas")
    op.drop_column("partidas", "cada_distracciones")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0016_cada_cuantas_distracciones.py =====
