"""
Pescar: a quien le falta un solo número para línea o para bingo tiene que decirlo antes de cantar.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "pescas",
        sa.Column("id", sa.BigInteger, primary_key=True),
        sa.Column(
            "partida_id", sa.Integer, sa.ForeignKey("partidas.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "usuario_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("tipo", sa.String(5), nullable=False),
        sa.Column("bola", sa.SmallInteger, nullable=False),
        sa.Column("numeros", ARRAY(sa.SmallInteger), nullable=False),
        sa.Column(
            "creada_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.CheckConstraint("tipo IN ('LINEA', 'BINGO')", name="ck_pescas_tipo"),
        sa.CheckConstraint("bola BETWEEN 0 AND 90", name="ck_pescas_bola"),
    )
    op.create_index("ix_pescas_partida", "pescas", ["partida_id", "tipo", "usuario_id"])


def downgrade():
    op.drop_table("pescas")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0011_pescas.py =====
