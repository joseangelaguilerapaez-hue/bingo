"""Motes de las bolas, ya rellenos, y si la partida se canta con ellos."""

import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None

# Recopilados el 27-12-2026 (docs/motes.md). Un número puede tener varios.
# herramientas/generar.py lee esta lista para grabar las voces.
MOTES = [
    (1, "el galán"),
    (2, "el sol"),
    (3, "el niño"),
    (4, "la cama"),
    (4, "la casita del gato"),
    (5, "la espina"),
    (6, "el corazón"),
    (7, "la pipa"),
    (8, "la dama"),
    (9, "el zapato"),
    (10, "la rosa"),
    (11, "las banderillas"),
    (12, "los huevos"),
    (13, "la mala pata"),
    (14, "la cerveza"),
    (15, "la niña bonita"),
    (16, "la guitarra"),
    (17, "el barco"),
    (18, "los ojos"),
    (19, "San José"),
    (20, "el tío del queso"),
    (21, "la primavera"),
    (22, "los dos patitos"),
    (23, "el melón"),
    (24, "Nochebuena"),
    (25, "Navidad"),
    (26, "los pollos"),
    (27, "la pajarita"),
    (28, "Alicante"),
    (29, "San Pedro"),
    (30, "el león"),
    (31, "los caballos"),
    (32, "la bomba"),
    (33, "la edad de Cristo"),
    (34, "el garrote"),
    (35, "el fuego"),
    (36, "la sangre"),
    (37, "la puñalá"),
    (38, "el perro"),
    (39, "el toro"),
    (40, "la campana"),
    (41, "el carbón"),
    (42, "la estrella"),
    (43, "la corona"),
    (44, "los tacones"),
    (45, "el tambor"),
    (46, "el sombrero"),
    (47, "el mundo"),
    (48, "el borrego"),
    (49, "la breva"),
    (50, "el cartucho"),
    (51, "la cabra"),
    (52, "el tomate"),
    (53, "el pimiento"),
    (54, "el cólera"),
    (55, "los civiles"),
    (56, "la lechuga"),
    (57, "la zanahoria"),
    (58, "los limones"),
    (59, "el canario"),
    (60, "la abuela"),
    (61, "la escopeta"),
    (62, "el piojo"),
    (63, "la cebolla"),
    (64, "la casa"),
    (65, "la pelea"),
    (66, "las monjas"),
    (66, "las dos embarazadas"),
    (67, "el fraile"),
    (68, "el rosario"),
    (69, "la postura"),
    (70, "el albaricoque"),
    (71, "el maestro"),
    (72, "el higo"),
    (73, "el conejo"),
    (74, "la escalera"),
    (75, "el gato"),
    (76, "el agua"),
    (77, "las banderas"),
    (78, "la cucaracha"),
    (79, "el guarro"),
    (80, "la lavandera"),
    (81, "el matrimonio"),
    (82, "la escupidera"),
    (83, "la dama y el niño"),
    (84, "el casamiento"),
    (85, "la palmera"),
    (86, "la mierda"),
    (87, "el pescao"),
    (88, "las gordas"),
    (89, "la gamba"),
    (90, "el abuelo"),
    (90, "el más viejo del saco"),
]


def upgrade():
    motes = op.create_table(
        "motes",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("numero", sa.SmallInteger, nullable=False),
        sa.Column("nombre", sa.String(40), nullable=False),
        sa.CheckConstraint("numero BETWEEN 1 AND 90", name="ck_motes_numero"),
        sa.CheckConstraint("nombre <> ''", name="ck_motes_nombre"),
    )
    op.create_index(
        "uq_motes_nombre", "motes", ["numero", sa.text("lower(nombre)")], unique=True
    )
    op.bulk_insert(motes, [{"numero": n, "nombre": nombre} for n, nombre in MOTES])
    op.add_column(
        "partidas", sa.Column("con_motes", sa.Boolean, nullable=False, server_default=sa.true())
    )


def downgrade():
    op.drop_column("partidas", "con_motes")
    op.drop_table("motes")

# ===== FIN DEL ARCHIVO api/migraciones/versions/0007_motes.py =====
