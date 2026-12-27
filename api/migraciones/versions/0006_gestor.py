"""Gestor del juego: puede parar y seguir la partida, sin administrar nada."""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "usuarios",
        sa.Column("gestor_juego", sa.Boolean, nullable=False, server_default=sa.false()),
    )


def downgrade():
    op.drop_column("usuarios", "gestor_juego")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0006_gestor.py =====
