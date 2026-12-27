"""Mensajes a los usuarios: informativos, preguntas y encuestas."""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None

FECHA = sa.DateTime(timezone=True)


def _fk(nombre, destino, **resto):
    return sa.Column(
        nombre, sa.Integer, sa.ForeignKey(f"{destino}.id", ondelete="RESTRICT"),
        **{"nullable": False, **resto},
    )


def upgrade():
    op.create_table(
        "mensajes",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("tipo", sa.String(11), nullable=False),
        sa.Column("texto", sa.String(2000), nullable=False),
        sa.Column("varias", sa.Boolean, nullable=False, server_default=sa.false()),
        _fk("autor_id", "usuarios"),
        sa.Column("enviado_en", FECHA, nullable=False, server_default=sa.text("now()")),
        sa.Column("cerrado_en", FECHA),
        _fk("resultado_de_id", "mensajes", nullable=True, unique=True),
        sa.Column("clave", sa.Uuid, nullable=False, unique=True),
        sa.CheckConstraint(
            "tipo IN ('INFORMATIVO', 'PREGUNTA', 'ENCUESTA')", name="ck_mensajes_tipo"
        ),
        sa.CheckConstraint("texto <> ''", name="ck_mensajes_texto"),
        sa.CheckConstraint("NOT varias OR tipo = 'ENCUESTA'", name="ck_mensajes_varias"),
        sa.CheckConstraint(
            "resultado_de_id IS NULL OR tipo = 'INFORMATIVO'", name="ck_mensajes_resultado"
        ),
    )
    op.create_table(
        "mensajes_usuarios",
        _fk("mensaje_id", "mensajes", primary_key=True),
        _fk("usuario_id", "usuarios", primary_key=True),
        sa.Column("leido_en", FECHA),
        sa.Column("respuesta", sa.Boolean),
        sa.Column("respondido_en", FECHA),
        sa.CheckConstraint(
            "respuesta IS NULL OR respondido_en IS NOT NULL", name="ck_mensajes_usuarios_respuesta"
        ),
        sa.CheckConstraint(
            "respondido_en IS NULL OR leido_en IS NOT NULL", name="ck_mensajes_usuarios_leido"
        ),
    )
    op.create_index("ix_mensajes_usuarios_usuario_id", "mensajes_usuarios", ["usuario_id"])
    op.create_table(
        "mensajes_opciones",
        sa.Column("id", sa.Integer, primary_key=True),
        _fk("mensaje_id", "mensajes"),
        sa.Column("orden", sa.SmallInteger, nullable=False),
        sa.Column("texto", sa.String(60), nullable=False),
        sa.UniqueConstraint("mensaje_id", "orden", name="uq_mensajes_opciones_orden"),
        sa.UniqueConstraint("mensaje_id", "id", name="uq_mensajes_opciones_mensaje"),
        sa.CheckConstraint("texto <> ''", name="ck_mensajes_opciones_texto"),
    )
    op.create_table(
        "mensajes_elegidas",
        sa.Column("opcion_id", sa.Integer, primary_key=True),
        sa.Column("usuario_id", sa.Integer, primary_key=True),
        sa.Column("mensaje_id", sa.Integer, nullable=False),
        sa.ForeignKeyConstraint(
            ["mensaje_id", "opcion_id"], ["mensajes_opciones.mensaje_id", "mensajes_opciones.id"],
            name="fk_mensajes_elegidas_opcion", ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["mensaje_id", "usuario_id"],
            ["mensajes_usuarios.mensaje_id", "mensajes_usuarios.usuario_id"],
            name="fk_mensajes_elegidas_usuario", ondelete="RESTRICT",
        ),
    )


def downgrade():
    op.drop_table("mensajes_elegidas")
    op.drop_table("mensajes_opciones")
    op.drop_table("mensajes_usuarios")
    op.drop_table("mensajes")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0005_mensajes.py =====
