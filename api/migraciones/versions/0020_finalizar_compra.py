"""Quién está comprando y quién ha finalizado su compra."""

import sqlalchemy as sa
from alembic import op

revision = "0020"
down_revision = "0019"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "compradores",
        sa.Column(
            "usuario_id", sa.Integer,
            sa.ForeignKey("usuarios.id", ondelete="CASCADE", name="fk_compradores_usuario"),
            primary_key=True, autoincrement=False,
        ),
        sa.Column("visto_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("finalizada", sa.Integer),
    )


def downgrade():
    op.drop_table("compradores")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0020_finalizar_compra.py =====
