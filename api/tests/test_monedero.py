"""Monedero contra un PostgreSQL de verdad (BINGO_TEST_DATABASE_URL, base acabada en _test)."""

import os
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal as D
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import func, select, text
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session

from db.conexion import Base, crear_motor, url_base
from db.modelos import Monedero, MovimientoMonedero, Usuario
from servicios import monedero as m

URL = os.getenv("BINGO_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="Falta BINGO_TEST_DATABASE_URL")


@pytest.fixture(scope="module")
def motor():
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


@pytest.fixture
def caso(motor):
    """(sesión, id del administrador, id del monedero de un jugador)"""
    with Session(motor) as s:
        admin = Usuario(nombre=f"Admin {uuid4().hex[:8]}", es_administrador=True)
        jugador = Usuario(nombre=f"Ana {uuid4().hex[:8]}")
        s.add_all([admin, jugador])
        s.flush()
        monedero = m.crear_monedero(s, jugador.id)
        s.commit()
        yield s, admin.id, monedero.id
        s.rollback()
        assert m.monederos_descuadrados(s) == []


def saldo(s, id_):
    return s.scalar(select(Monedero.saldo).where(Monedero.id == id_))


def test_modelos_y_migracion_coinciden(motor):
    with motor.connect() as c:
        assert compare_metadata(MigrationContext.configure(c), Base.metadata) == []


def test_recorrido_completo(caso):
    s, admin, mon = caso
    m.ingresar_bizum(s, mon, D("20"), admin, uuid4())
    m.cobrar_cartones(s, mon, D("4.50"), uuid4())
    m.pagar_premio(s, mon, D("30.25"), uuid4())
    m.retirar(s, mon, admin, uuid4(), D("10"))
    assert saldo(s, mon) == D("35.75")
    total = m.retirar(s, mon, admin, uuid4())
    s.commit()
    assert (total.importe, total.saldo_posterior, saldo(s, mon)) == (D("35.75"), 0, 0)
    with pytest.raises(m.ErrorMonedero, match="No hay saldo que retirar"):
        m.retirar(s, mon, admin, uuid4())


def test_no_se_gasta_ni_se_retira_mas_de_lo_que_hay(caso):
    s, admin, mon = caso
    m.ingresar_bizum(s, mon, D("5"), admin, uuid4())
    for accion in (
        lambda: m.cobrar_cartones(s, mon, D("5.01"), uuid4()),
        lambda: m.retirar(s, mon, admin, uuid4(), D("5.01")),
    ):
        with pytest.raises(m.ErrorMonedero, match="saldo suficiente"):
            accion()
    assert saldo(s, mon) == D("5")
    s.commit()


def test_repetir_la_pulsacion_no_duplica(caso):
    s, admin, mon = caso
    clave, total = uuid4(), uuid4()
    uno = m.ingresar_bizum(s, mon, D("5"), admin, clave)
    assert m.ingresar_bizum(s, mon, D("5"), admin, clave).id == uno.id
    with pytest.raises(m.ErrorMonedero, match="ya se usó"):
        m.ingresar_bizum(s, mon, D("6"), admin, clave)
    assert m.retirar(s, mon, admin, total).id == m.retirar(s, mon, admin, total).id
    assert saldo(s, mon) == 0
    s.commit()


def test_anular(caso):
    s, admin, mon = caso
    entrada = m.ingresar_bizum(s, mon, D("50"), admin, uuid4())
    salida = m.cobrar_cartones(s, mon, D("10"), uuid4())
    with pytest.raises(m.ErrorMonedero, match="saldo suficiente"):
        m.anular(s, entrada.id, admin, uuid4())
    vuelta = m.anular(s, salida.id, admin, uuid4())
    assert (vuelta.tipo, saldo(s, mon)) == ("ANULA_SALIDA", D("50"))
    with pytest.raises(m.ErrorMonedero, match="ya estaba anulado"):
        m.anular(s, salida.id, admin, uuid4())
    with pytest.raises(m.ErrorMonedero, match="no se puede anular"):
        m.anular(s, vuelta.id, admin, uuid4())
    m.anular(s, entrada.id, admin, uuid4())
    assert saldo(s, mon) == 0
    s.commit()


def test_solo_el_administrador_mueve_dinero_a_mano(caso):
    s, admin, mon = caso
    jugador = s.get(Monedero, mon).usuario_id
    movimiento = m.ingresar_bizum(s, mon, D("5"), admin, uuid4())
    for quien in (jugador, None):
        for accion in (
            lambda: m.ingresar_bizum(s, mon, D("5"), quien, uuid4()),
            lambda: m.retirar(s, mon, quien, uuid4()),
            lambda: m.anular(s, movimiento.id, quien, uuid4()),
        ):
            with pytest.raises(m.ErrorMonedero, match="Solo un administrador"):
                accion()
    s.commit()


@pytest.mark.parametrize("malo", ["0", "-1", "1.001", "NaN", "Infinity", "100000000"])
def test_importes_no_validos(caso, malo):
    s, admin, mon = caso
    with pytest.raises(m.ErrorMonedero):
        m.ingresar_bizum(s, mon, D(malo), admin, uuid4())
    with pytest.raises(TypeError):
        m.ingresar_bizum(s, mon, 1.5, admin, uuid4())


def test_usuario_desactivado_no_compra_pero_se_le_devuelve(caso):
    s, admin, mon = caso
    m.ingresar_bizum(s, mon, D("5"), admin, uuid4())
    s.get(Usuario, s.get(Monedero, mon).usuario_id).activo = False
    with pytest.raises(m.ErrorMonedero, match="desactivado"):
        m.cobrar_cartones(s, mon, D("1"), uuid4())
    m.retirar(s, mon, admin, uuid4())
    s.commit()


def test_a_la_vez_no_se_gasta_dos_veces(motor, caso):
    s, admin, mon = caso
    m.ingresar_bizum(s, mon, D("10"), admin, uuid4())
    s.commit()

    def comprar(_):
        with Session(motor) as otra:
            try:
                m.cobrar_cartones(otra, mon, D("3"), uuid4())
                otra.commit()
                return True
            except m.ErrorMonedero:
                return False

    with ThreadPoolExecutor(8) as hilos:
        assert sum(hilos.map(comprar, range(8))) == 3
    s.expire_all()
    assert saldo(s, mon) == D("1")


def test_la_misma_pulsacion_a_la_vez_cuenta_una(motor, caso):
    s, admin, mon = caso
    clave = uuid4()

    def ingresar(_):
        with Session(motor) as otra:
            m.ingresar_bizum(otra, mon, D("10"), admin, clave)
            otra.commit()

    with ThreadPoolExecutor(6) as hilos:
        list(hilos.map(ingresar, range(6)))
    s.expire_all()
    assert saldo(s, mon) == D("10")


def test_la_base_protege_por_si_misma(caso):
    s, admin, mon = caso
    movimiento = m.ingresar_bizum(s, mon, D("5"), admin, uuid4())
    s.commit()
    for orden in (
        f"UPDATE movimientos_monedero SET importe = 500 WHERE id = {movimiento.id}",
        f"DELETE FROM movimientos_monedero WHERE id = {movimiento.id}",
        "TRUNCATE movimientos_monedero",
        f"UPDATE monederos SET saldo = -1 WHERE id = {mon}",
        f"DELETE FROM monederos WHERE id = {mon}",
        f"INSERT INTO usuarios (nombre) SELECT upper(nombre) FROM usuarios WHERE id = {admin}",
        "INSERT INTO usuarios (nombre) VALUES (' Ana')",
    ):
        with pytest.raises((DBAPIError, IntegrityError)):
            s.execute(text(orden))
        s.rollback()
    assert s.scalar(select(func.count()).where(MovimientoMonedero.monedero_id == mon)) == 1


def test_se_detecta_un_saldo_tocado_a_mano(caso):
    s, admin, mon = caso
    s.execute(text(f"UPDATE monederos SET saldo = 99 WHERE id = {mon}"))
    assert m.monederos_descuadrados(s) == [mon]

# ===== FIN DEL ARCHIVO api/tests/test_monedero.py =====
