"""WhatsApp (obligatorio) y correo (opcional) de los usuarios."""

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("usuarios", sa.Column("whatsapp", sa.String(16)))
    op.add_column("usuarios", sa.Column("email", sa.String(254)))
    # NOT VALID: se exige en lo que se guarde desde ahora, sin inventar el de quien ya estaba.
    op.execute(
        r"ALTER TABLE usuarios ADD CONSTRAINT ck_usuarios_whatsapp"
        r" CHECK ((whatsapp IS NOT NULL OR NOT activo)"
        r" AND (whatsapp IS NULL OR whatsapp ~ '^\+[1-9][0-9]{7,14}$')) NOT VALID"
    )


def downgrade():
    op.drop_constraint("ck_usuarios_whatsapp", "usuarios")
    op.drop_column("usuarios", "email")
    op.drop_column("usuarios", "whatsapp")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0004_contacto.py =====
