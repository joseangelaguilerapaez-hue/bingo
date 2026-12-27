"""Nombre completo del usuario, aparte del corto con el que entra."""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("usuarios", sa.Column("nombre_completo", sa.String(120)))


def downgrade():
    op.drop_column("usuarios", "nombre_completo")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0010_nombre_completo.py =====
