"""
Cartones en automático (se tachan solos y canta el servidor; lo elige cada jugador en su pantalla)
y cuántas veces puede cada jugador pulsar «Me he despistado» en una partida.
"""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "cartones",
        sa.Column("automatico", sa.Boolean, nullable=False, server_default=sa.false()),
    )
    op.add_column(
        "partidas",
        sa.Column("limite_despistes", sa.SmallInteger, nullable=False, server_default="3"),
    )
    op.create_check_constraint(
        "ck_partidas_despistes", "partidas", "limite_despistes BETWEEN 0 AND 90"
    )
    op.create_table(
        "despistes",
        sa.Column(
            "partida_id", sa.Integer, sa.ForeignKey("partidas.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column(
            "usuario_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("usados", sa.SmallInteger, nullable=False),
        sa.CheckConstraint("usados > 0", name="ck_despistes_usados"),
    )


def downgrade():
    op.drop_table("despistes")
    op.drop_column("partidas", "limite_despistes")
    op.drop_column("cartones", "automatico")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0009_automatico.py =====
