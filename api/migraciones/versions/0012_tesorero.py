"""Tesorero: recibe los Bizum y lleva los monederos, sin administrar nada más. Solo puede haber uno."""

import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "usuarios",
        sa.Column("tesorero", sa.Boolean, nullable=False, server_default=sa.false()),
    )
    op.create_check_constraint("ck_usuarios_tesorero", "usuarios", "activo OR NOT tesorero")
    op.create_index(
        "uq_usuarios_un_tesorero", "usuarios", ["tesorero"], unique=True,
        postgresql_where=sa.text("tesorero"),
    )
    # Ya no siempre es al administrador.
    op.execute(
        "UPDATE tipos_movimiento SET descripcion = 'Ingreso por Bizum' WHERE codigo = 'BIZUM'"
    )


def downgrade():
    op.execute(
        "UPDATE tipos_movimiento SET descripcion = 'Ingreso por Bizum al administrador'"
        " WHERE codigo = 'BIZUM'"
    )
    op.drop_index("uq_usuarios_un_tesorero", "usuarios")
    op.drop_constraint("ck_usuarios_tesorero", "usuarios")
    op.drop_column("usuarios", "tesorero")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0012_tesorero.py =====
