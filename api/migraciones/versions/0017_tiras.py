"""
Cartones por tiras: 6 seguidos con los 90 números, y cada cartón con su número de serie.

Los que ya había se numeran en el orden en que se compraron. No son de ninguna tira.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY

revision = "0017"
down_revision = "0016"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "tiras",
        sa.Column(
            "partida_id", sa.Integer,
            sa.ForeignKey("partidas.id", ondelete="RESTRICT", name="fk_tiras_partida"),
            primary_key=True,
        ),
        sa.Column("orden", sa.SmallInteger, primary_key=True, autoincrement=False),
        sa.Column("casillas", ARRAY(sa.SmallInteger), nullable=False),
        sa.CheckConstraint("orden > 0", name="ck_tiras_orden"),
        sa.CheckConstraint("cardinality(casillas) = 162", name="ck_tiras_casillas"),
    )
    op.add_column("cartones", sa.Column("numero", sa.Integer, nullable=True))
    op.execute(
        "UPDATE cartones SET numero = n.numero FROM"
        " (SELECT id, row_number() OVER (PARTITION BY partida_id ORDER BY id) AS numero FROM cartones) n"
        " WHERE cartones.id = n.id"
    )
    op.alter_column("cartones", "numero", nullable=False)
    op.create_check_constraint("ck_cartones_numero", "cartones", "numero > 0")
    op.create_unique_constraint("uq_cartones_numero", "cartones", ["partida_id", "numero"])


def downgrade():
    op.drop_constraint("uq_cartones_numero", "cartones")
    op.drop_constraint("ck_cartones_numero", "cartones")
    op.drop_column("cartones", "numero")
    op.drop_table("tiras")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0017_tiras.py =====
