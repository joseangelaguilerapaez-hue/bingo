"""
Cada grabación de un número dice uno de sus motes. Las que ya hay se unen solas si el número tiene
uno solo; si tiene varios, se quedan sin mote hasta que el administrador diga cuál es.
"""

import sqlalchemy as sa
from alembic import op

revision = "0015"
down_revision = "0014"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "grabaciones",
        sa.Column(
            "mote_id", sa.Integer,
            sa.ForeignKey("motes.id", ondelete="SET NULL", name="fk_grabaciones_mote"),
            nullable=True,
        ),
    )
    op.execute(
        "UPDATE grabaciones SET mote_id = m.id FROM motes m WHERE grabaciones.clave = m.numero::text"
        " AND NOT EXISTS (SELECT 1 FROM motes o WHERE o.numero = m.numero AND o.id <> m.id)"
    )


def downgrade():
    op.drop_column("grabaciones", "mote_id")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0015_grabacion_de_mote.py =====
