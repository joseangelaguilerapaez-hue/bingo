"""Sesiones iniciadas de los usuarios."""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "sesiones_usuario",
        sa.Column("huella_token", sa.String(64), primary_key=True),
        sa.Column(
            "usuario_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "creada_en", sa.DateTime(timezone=True), nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("caduca_en", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_sesiones_usuario_usuario_id", "sesiones_usuario", ["usuario_id"])


def downgrade():
    op.drop_table("sesiones_usuario")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0002_sesiones.py =====
