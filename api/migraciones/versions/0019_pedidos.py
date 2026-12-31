"""Cartones pedidos para la próxima partida, antes de que se abra."""

import sqlalchemy as sa
from alembic import op

revision = "0019"
down_revision = "0018"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "pedidos",
        sa.Column(
            "usuario_id", sa.Integer,
            sa.ForeignKey("usuarios.id", ondelete="CASCADE", name="fk_pedidos_usuario"),
            primary_key=True, autoincrement=False,
        ),
        sa.Column("cantidad", sa.SmallInteger, nullable=False),
        sa.Column("precio", sa.Numeric(10, 2), nullable=False),
        sa.Column("fallo", sa.String(6)),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("cantidad > 0", name="ck_pedidos_cantidad"),
        sa.CheckConstraint("precio > 0", name="ck_pedidos_precio"),
        sa.CheckConstraint("fallo IN ('PRECIO', 'SALDO')", name="ck_pedidos_fallo"),
    )


def downgrade():
    op.drop_table("pedidos")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0019_pedidos.py =====
