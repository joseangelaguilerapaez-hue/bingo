"""Base de pruebas: PostgreSQL de verdad en BINGO_TEST_DATABASE_URL (base acabada en _test)."""

import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config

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
    command.upgrade(alembic, "head")
    motor = crear_motor(URL)
    yield motor
    motor.dispose()
    command.downgrade(alembic, "base")

# ===== FIN DEL ARCHIVO api/tests/conftest.py =====
