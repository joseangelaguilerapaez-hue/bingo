"""
Distracciones: el dibujo que sale después de cantar un mote, y si la partida las lleva.
"""

import sqlalchemy as sa
from alembic import op

revision = "0014"
down_revision = "0013"
branch_labels = None
depends_on = None


def upgrade():
    # Solo el identificador: el dibujo está en web/distracciones/ (docs/distracciones.md).
    op.add_column("motes", sa.Column("distraccion", sa.String(30), nullable=True))
    op.create_check_constraint("ck_motes_distraccion", "motes", "distraccion ~ '^[a-z0-9-]+$'")
    op.execute(
        "UPDATE motes SET distraccion = 'patos'"
        " WHERE numero = 22 AND lower(nombre) = 'los dos patitos'"
    )
    op.add_column(
        "partidas",
        sa.Column("con_distracciones", sa.Boolean, nullable=False, server_default=sa.true()),
    )


def downgrade():
    op.drop_column("partidas", "con_distracciones")
    op.drop_constraint("ck_motes_distraccion", "motes")
    op.drop_column("motes", "distraccion")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0014_distracciones.py =====
