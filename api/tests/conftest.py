"""Base de pruebas: PostgreSQL de verdad en BINGO_TEST_DATABASE_URL (base acabada en _test)."""

import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from db.conexion import crear_motor, url_base

URL = os.getenv("BINGO_TEST_DATABASE_URL")
os.environ["BINGO_CLAVE_PIN"] = "clave-solo-para-las-pruebas-0123456789"


@pytest.fixture(scope="session")
def motor():
    if not URL:
        pytest.skip("Falta BINGO_TEST_DATABASE_URL")
    assert url_base(URL).database.endswith("_test"), "Solo se prueba en una base *_test"
    os.environ["BINGO_DATABASE_URL"] = URL
    alembic = Config(Path(__file__).resolve().parent.parent / "alembic.ini")
    command.upgrade(alembic, "head")
    command.downgrade(alembic, "base")
    command.upgrade(alembic, "0003")
    motor = crear_motor(URL)
    with motor.begin() as c:
        c.execute(text("INSERT INTO usuarios (nombre) VALUES ('De antes')"))
    command.upgrade(alembic, "head")
    # Quien ya estaba se conserva sin WhatsApp, pero no se le puede cambiar nada sin apuntarlo.
    with pytest.raises(IntegrityError), motor.begin() as c:
        c.execute(text("UPDATE usuarios SET descripcion = 'x' WHERE nombre = 'De antes'"))
    with motor.begin() as c:
        c.execute(text("UPDATE usuarios SET activo = false WHERE nombre = 'De antes'"))
        c.execute(text("UPDATE usuarios SET whatsapp = '+34600000000' WHERE nombre = 'De antes'"))
        c.execute(text("DELETE FROM usuarios WHERE nombre = 'De antes'"))
    yield motor
    # Con dinero en el acumulado o una partida sin acabar se niega a volver atrás.
    with motor.begin() as c:
        c.execute(text("UPDATE acumulado SET saldo = 1"))
    with pytest.raises(RuntimeError, match="no se puede volver atrás"):
        command.downgrade(alembic, "base")
    with motor.begin() as c:
        c.execute(text("UPDATE acumulado SET saldo = 0"))
        c.execute(text(
            "UPDATE partidas SET estado = 'CANCELADA', espera_tipo = NULL, espera_hasta = NULL"
            " WHERE estado NOT IN ('TERMINADA', 'CANCELADA')"
        ))
    motor.dispose()
    command.downgrade(alembic, "base")

# ===== FIN DEL ARCHIVO api/tests/conftest.py =====
