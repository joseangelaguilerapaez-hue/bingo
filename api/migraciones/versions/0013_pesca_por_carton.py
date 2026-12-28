"""
Se pesca cartón a cartón: cada pesca dice con cuál. Las de partidas anteriores se quedan sin él.
"""

import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "pescas",
        sa.Column(
            "carton_id", sa.BigInteger,
            sa.ForeignKey("cartones.id", ondelete="RESTRICT", name="fk_pescas_carton"),
            nullable=True,
        ),
    )


def downgrade():
    op.drop_column("pescas", "carton_id")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0013_pesca_por_carton.py =====
