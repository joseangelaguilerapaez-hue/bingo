"""Modo automático: el servidor canta por el jugador. Lo pone cada uno en su pantalla de juego."""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "usuarios",
        sa.Column("automatico", sa.Boolean, nullable=False, server_default=sa.false()),
    )


def downgrade():
    op.drop_column("usuarios", "automatico")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0009_automatico.py =====
