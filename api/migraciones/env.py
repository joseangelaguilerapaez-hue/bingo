"""Entorno de Alembic: usa BINGO_DATABASE_URL y los modelos de db.modelos."""

from alembic import context

import db.modelos  # noqa: F401  (registra las tablas)
from db.conexion import Base, crear_motor

if context.is_offline_mode():
    raise SystemExit("Las migraciones del bingo se ejecutan siempre conectadas a la base.")

with crear_motor().connect() as conexion:
    context.configure(connection=conexion, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()

# ===== FIN DEL ARCHIVO api/migraciones/env.py =====
