"""Usuarios, PIN, monederos y su histórico de movimientos."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

AHORA = sa.text("now()")
FECHA = sa.DateTime(timezone=True)
EUROS = sa.Numeric(10, 2)


def upgrade():
    op.create_table(
        "usuarios",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("nombre", sa.String(60), nullable=False),
        sa.Column("descripcion", sa.String(150)),
        sa.Column("es_administrador", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("activo", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("creado_en", FECHA, nullable=False, server_default=AHORA),
        sa.CheckConstraint("nombre = btrim(nombre) AND nombre <> ''", name="ck_usuarios_nombre"),
    )
    op.create_index("uq_usuarios_nombre", "usuarios", [sa.text("lower(nombre)")], unique=True)

    op.create_table(
        "credenciales_usuario",
        sa.Column(
            "usuario_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("huella_pin", sa.Text, nullable=False),
        sa.Column("intentos_fallidos", sa.Integer, nullable=False, server_default="0"),
        sa.Column("bloqueado_hasta", FECHA),
        sa.Column("fecha_cambio_pin", FECHA, nullable=False, server_default=AHORA),
    )

    op.create_table(
        "monederos",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("codigo", sa.String(12), nullable=False),
        sa.Column(
            "usuario_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("saldo", EUROS, nullable=False, server_default="0"),
        sa.Column("creado_en", FECHA, nullable=False, server_default=AHORA),
        sa.UniqueConstraint("codigo", name="uq_monederos_codigo"),
        sa.UniqueConstraint("usuario_id", name="uq_monederos_usuario"),
        sa.CheckConstraint("saldo >= 0", name="ck_monederos_saldo"),
    )

    tipos = op.create_table(
        "tipos_movimiento",
        sa.Column("codigo", sa.String(20), primary_key=True),
        sa.Column("descripcion", sa.String(100), nullable=False),
        sa.Column("signo", sa.SmallInteger, nullable=False),
        sa.UniqueConstraint("codigo", "signo", name="uq_tipos_movimiento_codigo_signo"),
        sa.CheckConstraint("signo IN (1, -1)", name="ck_tipos_movimiento_signo"),
    )
    op.bulk_insert(
        tipos,
        [
            {"codigo": "BIZUM", "descripcion": "Ingreso por Bizum al administrador", "signo": 1},
            {"codigo": "PREMIO", "descripcion": "Premio de una partida", "signo": 1},
            {"codigo": "CARTONES", "descripcion": "Compra de cartones", "signo": -1},
            {"codigo": "RETIRADA", "descripcion": "Retirada de saldo, total o parcial", "signo": -1},
            {"codigo": "ANULA_ENTRADA", "descripcion": "Anulación de una entrada", "signo": -1},
            {"codigo": "ANULA_SALIDA", "descripcion": "Anulación de una salida", "signo": 1},
        ],
    )

    op.create_table(
        "movimientos_monedero",
        sa.Column("id", sa.BigInteger, primary_key=True),
        sa.Column(
            "monedero_id", sa.Integer, sa.ForeignKey("monederos.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("signo", sa.SmallInteger, nullable=False),
        sa.Column("importe", EUROS, nullable=False),
        sa.Column("saldo_posterior", EUROS, nullable=False),
        sa.Column("concepto", sa.String(200)),
        sa.Column("anula_a_id", sa.BigInteger),
        sa.Column(
            "registrado_por_id", sa.Integer, sa.ForeignKey("usuarios.id", ondelete="RESTRICT")
        ),
        sa.Column("clave_operacion", sa.Uuid, nullable=False),
        sa.Column("fecha", FECHA, nullable=False, server_default=AHORA),
        sa.UniqueConstraint("id", "monedero_id", name="uq_movimientos_id_monedero"),
        sa.UniqueConstraint("anula_a_id", name="uq_movimientos_anula_a"),
        sa.UniqueConstraint("clave_operacion", name="uq_movimientos_clave_operacion"),
        sa.ForeignKeyConstraint(
            ["tipo", "signo"], ["tipos_movimiento.codigo", "tipos_movimiento.signo"],
            name="fk_movimientos_tipo_signo",
        ),
        sa.ForeignKeyConstraint(
            ["anula_a_id", "monedero_id"],
            ["movimientos_monedero.id", "movimientos_monedero.monedero_id"],
            name="fk_movimientos_anula_a",
        ),
        sa.CheckConstraint("importe > 0", name="ck_movimientos_importe"),
        sa.CheckConstraint("saldo_posterior >= 0", name="ck_movimientos_saldo_posterior"),
        sa.CheckConstraint(
            "(tipo IN ('ANULA_ENTRADA', 'ANULA_SALIDA')) = (anula_a_id IS NOT NULL)",
            name="ck_movimientos_anulacion",
        ),
    )
    op.create_index("ix_movimientos_monedero", "movimientos_monedero", ["monedero_id", "id"])

    # El histórico solo crece: ni se edita ni se borra.
    op.execute(
        """
        CREATE FUNCTION movimientos_solo_se_anotan() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            RAISE EXCEPTION 'Los movimientos del monedero no se editan ni se borran: anúlalos.';
        END $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER movimientos_monedero_inmutables
        BEFORE UPDATE OR DELETE OR TRUNCATE ON movimientos_monedero
        FOR EACH STATEMENT EXECUTE FUNCTION movimientos_solo_se_anotan()
        """
    )


def downgrade():
    op.drop_table("movimientos_monedero")
    op.execute("DROP FUNCTION movimientos_solo_se_anotan()")
    op.drop_table("tipos_movimiento")
    op.drop_table("monederos")
    op.drop_table("credenciales_usuario")
    op.drop_table("usuarios")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0001_usuarios_y_monedero.py =====
