"""
La colección de cartones: 1.500 tiras de 6, con los cartones numerados del 1 al 9.000.

Se crea aquí, al azar y una sola vez: desde entonces cada número es siempre el mismo cartón.
Los cartones de partidas anteriores no son de la colección y se quedan sin número.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY

from servicios.cartones import generar_tira

revision = "0017"
down_revision = "0016"
branch_labels = None
depends_on = None
TIRAS = 1500


def upgrade():
    tiras = op.create_table(
        "tiras",
        sa.Column("id", sa.Integer, primary_key=True, autoincrement=False),
        sa.Column("casillas", ARRAY(sa.SmallInteger), nullable=False),
        sa.CheckConstraint("id > 0", name="ck_tiras_id"),
        sa.CheckConstraint("cardinality(casillas) = 162", name="ck_tiras_casillas"),
    )
    vistos, filas = set(), []
    while len(filas) < TIRAS:
        cartones = generar_tira()
        # Ni un cartón ni una línea repetidos en toda la colección.
        claves = {frozenset(c) for c in cartones}
        claves |= {frozenset(c[i:i + 9]) for c in cartones for i in (0, 9, 18)}
        if claves & vistos:
            continue
        vistos |= claves
        filas.append({"id": len(filas) + 1, "casillas": [n for c in cartones for n in c]})
    op.bulk_insert(tiras, filas)
    op.add_column("cartones", sa.Column("numero", sa.Integer, nullable=True))
    op.create_check_constraint("ck_cartones_numero", "cartones", "numero > 0")
    op.create_unique_constraint("uq_cartones_numero", "cartones", ["partida_id", "numero"])


def downgrade():
    op.drop_constraint("uq_cartones_numero", "cartones")
    op.drop_constraint("ck_cartones_numero", "cartones")
    op.drop_column("cartones", "numero")
    op.drop_table("tiras")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0017_tiras.py =====
