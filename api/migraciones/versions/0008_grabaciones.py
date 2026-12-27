"""Grabaciones con voz propia: las que se quieran por número y por frase."""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "grabaciones",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("clave", sa.String(8), nullable=False, index=True),
        sa.Column("audio", sa.LargeBinary, nullable=False),
        sa.Column("toma", sa.Uuid, nullable=False, unique=True),
        sa.Column(
            "autor_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column(
            "grabada_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")
        ),
        sa.CheckConstraint(
            "clave ~ '^([1-9]|[1-8][0-9]|90|empezar|seguir|linea|lineaok|bingo|bingook|mal|fin)$'",
            name="ck_grabaciones_clave",
        ),
        sa.CheckConstraint("octet_length(audio) <= 1000000", name="ck_grabaciones_audio"),
    )


def downgrade():
    op.drop_table("grabaciones")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0008_grabaciones.py =====
