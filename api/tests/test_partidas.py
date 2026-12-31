"""Partidas enteras, con comprobación de que no se pierde ni se crea un céntimo."""

import asyncio
import random
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal as D
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, insert, select, text, update
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app import app
from db.modelos import (
    BolaPartida, Cante, Carton, Comprador, Monedero, Mote, MovimientoAcumulado, MovimientoMonedero, Partida,
    Pedido, Pesca, Tira, Usuario,
)
from servicios import monedero as m
from servicios import partidas as p
from servicios.cartones import COLUMNAS, bola_que_completa, generar_tira, le_faltan
from servicios.errores import ErrorBingo
from servicios.motes import de_estas_bolas
from servicios.usuarios import crear_usuario

# Cartones con los que se controla quién gana: 1ª fila de A y B comparten números.
A = [1, 10, 20, 30, 40, 0, 0, 0, 0, 0, 0, 0, 0, 41, 50, 60, 70, 80, 2, 11, 21, 31, 0, 51, 0, 0, 0]
B = [1, 10, 20, 30, 40, 0, 0, 0, 0, 0, 0, 0, 0, 42, 52, 62, 72, 82, 3, 12, 22, 32, 0, 53, 0, 0, 0]


# Comprobación hecha de otra manera que en el servidor, para contrastarlo.
def tiene_linea(casillas: list[int], bolas: set[int]) -> bool:
    return any(
        all(n in bolas for n in casillas[i:i + 9] if n) for i in (0, 9, 18)
    )


def tiene_bingo(casillas: list[int], bolas: set[int]) -> bool:
    return all(n in bolas for n in casillas if n)


def test_tiras_bien_hechas():
    juntos = Counter()
    for _ in range(600):
        tira = generar_tira()
        assert len(tira) == 6
        assert sorted(n for c in tira for n in c if n) == list(range(1, 91)), "los 90, una vez cada uno"
        for c in tira:
            filas = [c[i:i + 9] for i in (0, 9, 18)]
            assert len(c) == 27 and all(sum(map(bool, f)) == 5 for f in filas)
            for i, posibles in enumerate(COLUMNAS):
                columna = [f[i] for f in filas if f[i]]
                assert columna and columna == sorted(columna) and set(columna) <= set(posibles)
        juntos.update(n for n in tira[0] if n)
    # Azar equilibrado: a cada cartón le toca cada número una vez de cada 6. El margen son más de 5 desviaciones.
    assert all(50 < juntos[n] < 150 for n in range(1, 91))


def test_coleccion_de_cartones(mesa):
    s, _, _ = mesa
    tiras = s.execute(select(Tira.id, Tira.casillas).order_by(Tira.id)).all()
    assert [t.id for t in tiras] == list(range(1, 1501))
    assert all(sorted(n for n in t.casillas if n) == list(range(1, 91)) for t in tiras)
    distintos = {frozenset(t.casillas[i:i + 27]) for t in tiras for i in range(0, 162, 27)}
    assert len(distintos) == 9000
    lineas = {frozenset(t.casillas[i:i + 9]) for t in tiras for i in range(0, 162, 9)}
    assert len(lineas) == 27000, "ninguna línea repetida"


def test_reparto_de_cartones(mesa):
    s, admin, jugador = mesa
    partida = abrir(s, admin)
    ana, luis, eva = jugador(), jugador(), jugador()

    def compra(quien, cuantos):
        antes = {c.numero for c in p._cartones(s, partida.id, quien)}
        comprar(s, partida, quien, cuantos)
        nuevos = [c for c in p._cartones(s, partida.id, quien) if c.numero not in antes]
        for c in nuevos:  # cada número es siempre el mismo cartón
            tira, sitio = divmod(c.numero - 1, 6)
            assert c.casillas == s.get(Tira, tira + 1).casillas[sitio * 27:sitio * 27 + 27]
        numeros = [c.numero for c in nuevos]
        assert len(numeros) == cuantos
        return numeros

    def seguidos(numeros):
        return numeros == list(range(numeros[0], numeros[0] + len(numeros)))

    def bolas(quien):
        return [n for c in p.cartones_de(s, partida.id, quien) for n in c if n]

    for _ in range(3):  # en tres compras, con otro comprando en medio
        assert seguidos(compra(ana, 2))
        assert seguidos(compra(luis, 1))
    assert sorted(bolas(ana)) == list(range(1, 91)), "6 cartones, los 90 números"
    assert len(set(bolas(luis))) == 45, "3 cartones, ninguna bola repetida"
    primeros = compra(eva, 8)
    assert seguidos(primeros), "más de 6, también seguidos"
    otros = compra(eva, 5)
    assert len({(n - 1) // 6 for n in primeros + otros}) == 3, "completa su tira antes de abrir otra"
    de_cada = {q: {(c.numero - 1) // 6 for c in p._cartones(s, partida.id, q)} for q in (ana, luis, eva)}
    assert len(set().union(*de_cada.values())) == sum(map(len, de_cada.values())), "cada tira, de uno solo"
    d = p.situacion(s, s.get(Usuario, ana))
    assert d["numeros"] == [c.numero for c in p._cartones(s, partida.id, ana)] and len(d["cartones"]) == 6
    p.cancelar(s, partida.id, admin)
    s.commit()


def test_no_vuelven_los_cartones_de_antes(mesa):
    s, admin, jugador = mesa
    ana, tocadas = jugador(), []
    # Con una colección de 5 tiras: hasta que no salen las 5 no se repite, y entonces vuelve la más antigua.
    s.execute(text("CREATE TEMP TABLE otras AS SELECT * FROM tiras WHERE id > 5"))
    s.execute(text("DELETE FROM tiras WHERE id > 5"))
    try:
        for _ in range(7):
            partida = p.abrir(s, admin, D("0.50"), 60, 10)
            p.comprar(s, partida.id, ana, 3, uuid4())
            tocadas.append({(c.numero - 1) // 6 for c in p._cartones(s, partida.id, ana)}.pop())
            p.cancelar(s, partida.id, admin)
        assert len(set(tocadas[:5])) == 5 and tocadas[5:] == tocadas[:2]
        partida = p.abrir(s, admin, D("0.50"), 60, 10)
        with pytest.raises(ErrorBingo, match="No quedan bastantes cartones"):
            p.comprar(s, partida.id, ana, 31, uuid4())
    finally:
        s.rollback()


def test_pedir_para_la_siguiente(mesa):
    s, admin, jugador = mesa
    ana, luis, eva = jugador(), jugador(), jugador("1")
    pide = lambda u: p.situacion(s, s.get(Usuario, u))["pedido"]
    for u, cuantos in ((ana, 2), (luis, 1), (eva, 2), (ana, 4)):  # Ana lo cambia
        p.pedir(s, u, cuantos)
        s.commit()
    assert pide(ana) == {"cantidad": 4, "precio": "0.50", "fallo": None}
    assert sorted(x["cartones"] for x in p.situacion(s, s.get(Usuario, admin))["compradores"] if x["cartones"]) == [1, 2, 4]
    assert "compradores" not in p.situacion(s, s.get(Usuario, ana))
    with pytest.raises(ErrorBingo, match="No te llega"):
        p.pedir(s, eva, 3)
    s.rollback()
    p.quitar_pedido(s, luis)
    # Eva se queda sin saldo entre medias.
    m.retirar(s, s.scalar(select(Monedero.id).where(Monedero.usuario_id == eva)), admin, uuid4(), D("0.50"))
    s.commit()
    assert (saldo(s, ana), pide(luis)) == (100, None), "pedir no cobra"
    partida = abrir(s, admin)
    assert [len(p.cartones_de(s, partida.id, u)) for u in (ana, luis, eva)] == [4, 0, 0]
    assert (saldo(s, ana), saldo(s, eva), partida.recaudado) == (98, D("0.50"), 2)
    assert pide(ana) is None and pide(eva)["fallo"] == "SALDO"
    with pytest.raises(ErrorBingo, match="Ya se ha abierto"):
        p.pedir(s, luis, 1)
    s.rollback()
    comprar(s, partida, eva, 1)
    assert pide(eva) is None, "al comprar se quita el aviso"
    p.cancelar(s, partida.id, admin)
    # A otro precio no se compra ni se cobra, y el aviso no pasa a la siguiente.
    p.pedir(s, ana, 3)
    s.commit()
    partida = abrir(s, admin, "1")
    assert (saldo(s, ana), pide(ana)["fallo"], p.cartones_de(s, partida.id, ana)) == (100, "PRECIO", [])
    p.cancelar(s, partida.id, admin)
    s.commit()
    partida = abrir(s, admin)
    assert (saldo(s, ana), pide(ana)) == (100, None)
    p.cancelar(s, partida.id, admin)
    s.commit()


def test_finalizar_la_compra(mesa):
    s, admin, jugador = mesa
    ana, luis, eva, leo = (jugador() for _ in range(4))
    nombres = {s.get(Usuario, u).nombre: u for u in (ana, luis, eva, leo, admin)}

    def van():
        s.commit()
        lista = p.situacion(s, s.get(Usuario, admin))["compradores"]
        return {nombres[x["nombre"]]: (x["cartones"], x["compra"]) for x in lista if x["nombre"] in nombres}

    acabado = lambda u: p.situacion(s, s.get(Usuario, u))["finalizado"]
    for u in (ana, luis, eva, admin):
        p.presentarse(s, u)
    assert van() == {u: (0, "COMPRANDO") for u in (ana, luis, eva)}, "ni quien dirige ni quien no ha entrado"
    # Antes de abrirse: Ana pide y acaba, Luis no juega y Eva acaba, pero se queda sin saldo.
    p.pedir(s, ana, 2)
    p.pedir(s, eva, 100)
    for u in (ana, luis, eva):
        p.finalizar_compra(s, u, True)
    assert van() == {ana: (2, "FINALIZADA"), luis: (0, "FINALIZADA"), eva: (100, "FINALIZADA")}
    m.retirar(s, s.scalar(select(Monedero.id).where(Monedero.usuario_id == eva)), admin, uuid4(), D("60"))
    partida = abrir(s, admin)
    assert van() == {ana: (2, "FINALIZADA"), luis: (0, "FINALIZADA"), eva: (0, "COMPRANDO")}
    assert acabado(ana) and not acabado(eva)
    # Se arrepiente. Quien cierra el juego sin acabar no hace esperar, y sus cartones siguen.
    p.finalizar_compra(s, ana, False)
    comprar(s, partida, eva, 1)
    s.execute(update(Comprador).where(Comprador.usuario_id.in_([eva, luis])).values(visto_en=func.now() - timedelta(minutes=1)))
    assert van() == {ana: (2, "COMPRANDO"), eva: (1, "FUERA")}
    p.presentarse(s, eva)
    assert van()[eva] == (1, "COMPRANDO"), "ha vuelto"
    p.finalizar_compra(s, ana, True)
    p.cerrar_venta(s, partida.id)
    with pytest.raises(ErrorBingo, match="Ya no se venden"):
        p.finalizar_compra(s, eva, True)
    assert "compradores" not in p.situacion(s, s.get(Usuario, admin))
    p.aplazar(s, partida.id)
    assert van()[ana] == (2, "FINALIZADA"), "si se reabre, lo dicho sigue valiendo"
    p.cancelar(s, partida.id, admin)
    assert van()[ana] == (0, "COMPRANDO") and not acabado(ana), "para la siguiente se empieza de cero"


def test_pedir_mientras_se_abre(motor, mesa):
    """Nadie se queda con un pedido olvidado: o entra en la partida o se le dice que ya está abierta."""
    s, admin, jugador = mesa
    gente = [jugador() for _ in range(12)]

    def hacer(u):
        with Session(motor) as otra:
            try:
                p.pedir(otra, u, 1) if u else p.abrir(otra, admin, D("0.50"), 60, 10)
                otra.commit()
                return True
            except ErrorBingo:
                return False

    with ThreadPoolExecutor(8) as hilos:
        hechos = list(hilos.map(hacer, [*gente[:6], None, *gente[6:]]))
    s.expire_all()
    partida = p.partida_actual(s)
    assert hechos.pop(6) and partida.estado == "ABIERTA"
    assert [len(p.cartones_de(s, partida.id, u)) == 1 for u in gente] == hechos
    assert not s.scalars(select(Pedido)).all()
    p.cancelar(s, partida.id, admin)
    s.commit()


def test_linea_y_bingo():
    assert tiene_linea(A, {1, 10, 20, 30, 40}) and not tiene_linea(A, {1, 10, 20, 30, 41})
    todos = {n for n in A if n}
    assert tiene_bingo(A, todos) and not tiene_bingo(A, todos - {80})


@pytest.fixture
def mesa(motor):
    """(sesión, id del administrador, función que crea jugadores con 100 €)"""
    with Session(motor) as s:
        viva = p.partida_actual(s)
        if viva and viva.estado not in p.ACABADAS:
            s.execute(text("UPDATE partidas SET estado='CANCELADA', espera_tipo=NULL, espera_hasta=NULL"))
        admin = crear_usuario(s, f"Mesa {uuid4().hex[:8]}", "482915", "600000000", es_administrador=True).id
        s.commit()

        def jugador(saldo="100"):
            u = Usuario(nombre=f"J {uuid4().hex[:10]}", whatsapp="+34600000000")
            s.add(u)
            s.flush()
            m.ingresar_bizum(s, m.crear_monedero(s, u.id).id, D(saldo), admin, uuid4())
            s.commit()
            return u.id

        antes = _dinero(s)
        ingresado = _bizum(s)
        yield s, admin, jugador
        s.rollback()
        s.expire_all()
        assert _dinero(s) - antes == _bizum(s) - ingresado, "se ha perdido o creado dinero"
        assert m.monederos_descuadrados(s) == []
        assert s.scalar(select(func.coalesce(func.sum(MovimientoAcumulado.importe), 0))) == p.acumulado(s)


def _dinero(s):
    return (s.scalar(select(func.sum(Monedero.saldo))) or 0) + p.acumulado(s) + p.dinero_en_juego(s)


def _bizum(s):
    """Lo que ha entrado menos lo que se ha devuelto."""
    de = lambda tipo: s.scalar(select(func.sum(MovimientoMonedero.importe)).where(MovimientoMonedero.tipo == tipo)) or 0
    return de("BIZUM") - de("RETIRADA")


def abrir(s, admin, precio="0.50", limite=60):
    partida = p.abrir(s, admin, D(precio), limite, 10)
    s.commit()
    return partida


def empieza(s, partida, linea=None, acumulado=None):
    """Cierra la venta, reparte los premios y empieza. Sin decir nada, con lo que se propone."""
    p.cerrar_venta(s, partida.id)
    dicho = p.propuesta(s, partida)
    if linea is not None and acumulado is None:
        acumulado = 0
    p.empezar(s, partida.id, D(dicho["linea"] if linea is None else linea), D(dicho["acumulado"] if acumulado is None else acumulado))


def comprar(s, partida, usuario, cantidad, casillas=None):
    p.comprar(s, partida.id, usuario, cantidad, uuid4())
    if casillas:
        s.execute(
            text("UPDATE cartones SET casillas = :c WHERE id = (SELECT max(id) FROM cartones WHERE usuario_id = :u)"),
            {"c": casillas, "u": usuario},
        )
    s.commit()


def ya_pescan(s, partida):
    """Todos han dicho a tiempo que pescan, para lo que sea."""
    for c in s.scalars(select(Carton).where(Carton.partida_id == partida.id)).all():
        s.add_all(Pesca(partida_id=partida.id, usuario_id=c.usuario_id, carton_id=c.id, tipo=t, bola=0, numeros=[]) for t in ("LINEA", "BINGO"))
    s.flush()


def salen(s, partida, numeros, pescan=True):
    """Deja la partida con esos números ya salidos y, si no se dice otra cosa, todos pescando."""
    if pescan:
        ya_pescan(s, partida)
    s.execute(delete(BolaPartida).where(BolaPartida.partida_id == partida.id))
    s.execute(insert(BolaPartida), [
        {"partida_id": partida.id, "orden": i, "numero": n} for i, n in enumerate(numeros, 1)
    ])
    s.commit()


def pasa_la_espera(s, partida):
    partida.espera_hasta -= timedelta(minutes=1)
    s.commit()
    assert p.resolver_si_toca(s, partida)
    s.commit()


def saldo(s, usuario):
    return s.scalar(select(Monedero.saldo).where(Monedero.usuario_id == usuario))


def poner_acumulado(s, admin, jugador, importe):
    """Llena el acumulado jugando: cierre sin bingo de una partida de «importe» euros."""
    partida = abrir(s, admin, precio=importe)
    comprar(s, partida, jugador(), 1)
    empieza(s, partida)
    salen(s, partida, range(1, 91))
    p.cerrar_sin_bingo(s, partida.id)
    s.commit()


def test_el_ejemplo_de_los_20_euros(mesa):
    s, admin, jugador = mesa
    gente = [jugador() for _ in range(10)]
    partida = abrir(s, admin)
    for u in gente:
        comprar(s, partida, u, 4, A if u == gente[0] else None)
    s.execute(text("UPDATE cartones SET automatico = false"))  # aquí solo canta quien se dice
    antes = p.acumulado(s)
    empieza(s, partida, "3", "2")
    salen(s, partida, [1, 10, 20, 30, 40])
    assert p.cantar(s, partida.id, gente[0], "LINEA")
    pasa_la_espera(s, partida)
    assert (partida.estado, saldo(s, gente[0])) == ("PARADA", D("101"))
    p.seguir(s, partida.id)
    salen(s, partida, range(1, 91))
    assert p.cantar(s, partida.id, gente[1], "BINGO")
    pasa_la_espera(s, partida)
    assert partida.estado == "TERMINADA"
    assert saldo(s, gente[1]) == D("98") + D("15")
    assert p.acumulado(s) - antes == D("2")
    assert (partida.recaudado, partida.premio_linea, partida.premio_bingo, partida.al_acumulado) == (
        D("20"), D("3"), D("15"), D("2")
    )


@pytest.mark.parametrize("linea, cada_uno, sobra", [
    ("2", "1", "0"),
    ("1.50", "0.50", "0.50"),  # de cartón en cartón: lo que sobra, al acumulado
    ("0.50", "0.50", "0"),  # no llega para los dos: lo que falta lo pone el bingo
    ("0", "0", "0"),
])
def test_empate_en_la_linea(mesa, linea, cada_uno, sobra):
    s, admin, jugador = mesa
    ana, luis, otro = jugador(), jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 4, A)
    comprar(s, partida, luis, 2, B)
    comprar(s, partida, otro, 6)
    antes = p.acumulado(s)
    empieza(s, partida, linea, "1")
    assert {k: D(v) for k, v in p.premios(partida).items()} == {"linea": D(linea), "bingo": 5 - D(linea), "acumulado": 1}
    salen(s, partida, [1, 10, 20, 30, 40])
    assert p.cantar(s, partida.id, ana, "LINEA") and p.cantar(s, partida.id, luis, "LINEA")
    pasa_la_espera(s, partida)
    assert (saldo(s, ana), saldo(s, luis)) == (98 + D(cada_uno), 99 + D(cada_uno))
    assert partida.premio_linea == 2 * D(cada_uno)
    assert p.acumulado(s) - antes == D(sobra)
    assert D(p.premios(partida)["bingo"]) == 6 - 2 * D(cada_uno) - D(sobra) - 1


def test_bingo_de_varios(mesa):
    """Ninguno se queda sin cobrar, aunque haya que tocar lo del acumulado."""
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, A[9:] + A[:9])
    empieza(s, partida, "0", "0.50")
    antes = p.acumulado(s)
    salen(s, partida, range(61, 91))
    salen(s, partida, range(1, 91), pescan=False)
    assert p.cantar(s, partida.id, ana, "BINGO") and p.cantar(s, partida.id, luis, "BINGO")
    pasa_la_espera(s, partida)
    assert (saldo(s, ana), saldo(s, luis)) == (100, 100) and p.acumulado(s) == antes


def test_reparto_de_los_premios(mesa):
    s, admin, jugador = mesa
    ana = jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 10)
    with pytest.raises(ErrorBingo, match="cerrar la venta"):
        p.empezar(s, partida.id, D("1"), D("1"))
    s.rollback()
    for _ in range(2):
        p.cerrar_venta(s, partida.id)
    s.commit()
    assert partida.estado == "REPARTO"
    with pytest.raises(ErrorBingo, match="Ya no se venden"):
        p.comprar(s, partida.id, ana, 1, uuid4())
    s.rollback()
    with pytest.raises(ErrorBingo, match="no ha empezado"):
        p.cantar(s, partida.id, ana, "LINEA")
    s.rollback()
    for linea, aparte, dice in (("0.75", "0", "múltiplos"), ("0", "0.01", "múltiplos"), ("-0.50", "0", "múltiplos"),
                                ("3", "2", "pasan de lo recaudado"), ("0", "5.50", "pasan de lo recaudado")):
        with pytest.raises(ErrorBingo, match=dice):
            p.empezar(s, partida.id, D(linea), D(aparte))
        s.rollback()
    d = p.situacion(s, s.get(Usuario, admin))["partida"]
    assert d["propuesta"].keys() == {"linea", "acumulado"} and d["premios"] is None
    assert "propuesta" not in p.situacion(s, s.get(Usuario, ana))["partida"]
    p.empezar(s, partida.id, D("1"), D("0.50"))
    s.commit()
    assert p.situacion(s, s.get(Usuario, ana))["partida"]["premios"] == {"linea": "1.00", "bingo": "3.50", "acumulado": "0.50"}
    with pytest.raises(ErrorBingo, match="ya ha empezado"):
        p.empezar(s, partida.id, D("2"), D("0"))
    s.rollback()
    s.execute(text("UPDATE cartones SET automatico = false"))  # que no canten solos
    salen(s, partida, range(1, 91))
    p.cerrar_sin_bingo(s, partida.id)
    # La siguiente propone lo mismo, en proporción: de 5 €, 1 € y 0,50 €.
    partida = abrir(s, admin, "1")
    comprar(s, partida, ana, 20)
    p.cerrar_venta(s, partida.id)
    assert {k: D(v) for k, v in p.propuesta(s, partida).items()} == {"linea": 4, "acumulado": 2}


@pytest.mark.parametrize("bolas, ana_en, acumulado", [
    (60, 59, True),
    (61, 60, True),  # Ana canta con una bola de margen
    (62, 60, False),  # dos bolas tarde
])
def test_gana_la_bola_mas_temprana(mesa, bolas, ana_en, acumulado):
    """Cantan los dos, pero Luis lo completó una bola después: se lo lleva todo Ana."""
    s, admin, jugador = mesa
    poner_acumulado(s, admin, jugador, "30.01")
    bote = p.acumulado(s)
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    empieza(s, partida)
    de_ana = [n for n in A if n]
    de_luis = [n for n in B if n and n not in de_ana]
    otros = [n for n in range(1, 91) if n not in de_ana + de_luis]
    orden = [*de_ana[1:], *de_luis[1:], *otros][:ana_en - 1] + [de_ana[0], de_luis[0]]
    orden += [n for n in otros if n not in orden][:bolas - len(orden)]
    assert len(orden) == bolas and orden[ana_en - 1] == de_ana[0]
    salen(s, partida, orden)
    assert p.cantar(s, partida.id, ana, "BINGO") and p.cantar(s, partida.id, luis, "BINGO")
    con = dict(s.execute(
        select(Cante.usuario_id, Cante.numero_completa).where(Cante.partida_id == partida.id)
    ).all())
    assert con == {ana: de_ana[0], luis: de_luis[0]}
    pasa_la_espera(s, partida)
    # 1 € recaudado sin línea, para Ana. El acumulado se paga de cartón en cartón: los céntimos se quedan.
    ganado = bote // D("0.50") * D("0.50") if acumulado else 0
    assert ganado or not acumulado
    assert saldo(s, ana) == D("100.50") + ganado
    assert saldo(s, luis) == D("99.50")
    assert p.acumulado(s) == bote - ganado


def test_misma_bola_se_reparte_todo(mesa):
    s, admin, jugador = mesa
    poner_acumulado(s, admin, jugador, "30.01")
    bote = p.acumulado(s)
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    empieza(s, partida)
    suyos = [n for n in dict.fromkeys(B + A) if n and n != 1]
    salen(s, partida, [*suyos, 1])  # el 1 está en los dos
    assert p.cantar(s, partida.id, ana, "BINGO") and p.cantar(s, partida.id, luis, "BINGO")
    pasa_la_espera(s, partida)
    assert saldo(s, ana) == saldo(s, luis) == 100 + bote // 1 * D("0.50")


def test_linea_de_la_bola_mas_temprana(mesa):
    """Los dos tienen línea, pero Ana la completó antes: es toda para ella."""
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 2, A)
    comprar(s, partida, luis, 6, B)
    empieza(s, partida, "1")
    salen(s, partida, [41, 50, 60, 70, 80, 42, 52, 62, 72, 82])
    assert p.cantar(s, partida.id, luis, "LINEA") and p.cantar(s, partida.id, ana, "LINEA")
    pasa_la_espera(s, partida)
    assert (saldo(s, ana), saldo(s, luis)) == (D("100"), D("97"))


def test_bola_que_completa():
    salidas = [2, 10, 20, 30, 40, 5, 1, 90, 41, 50, 60, 70, 80]
    assert bola_que_completa("LINEA", [A], salidas) == 7
    assert bola_que_completa("LINEA", [A], salidas[:6]) is None
    assert bola_que_completa("BINGO", [A], salidas) is None


def test_cante_malo_no_para_y_no_se_repite(mesa):
    s, admin, jugador = mesa
    ana = jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    with pytest.raises(ErrorBingo, match="no ha empezado"):
        p.cantar(s, partida.id, ana, "LINEA")
    empieza(s, partida)
    salen(s, partida, [1, 10, 20, 30])
    for _ in range(3):
        assert not p.cantar(s, partida.id, ana, "LINEA")
    assert not p.cantar(s, partida.id, ana, "BINGO")
    assert partida.estado == "EN_JUEGO"
    assert s.scalar(select(func.count()).where(Cante.partida_id == partida.id)) == 2
    with pytest.raises(ErrorBingo, match="No tienes cartones"):
        p.cantar(s, partida.id, jugador(), "LINEA")
    salen(s, partida, [1, 10, 20, 30, 40])
    assert p.cantar(s, partida.id, ana, "LINEA")
    p.sacar_bola(s, partida.id, 6)
    assert len(partida.bolas) == 5, "durante la espera no salen números"
    with pytest.raises(ErrorBingo, match="Espera un momento"):
        p.cantar(s, partida.id, ana, "BINGO")
    pasa_la_espera(s, partida)
    with pytest.raises(ErrorBingo, match="ya está cantada"):
        p.cantar(s, partida.id, ana, "LINEA")


def test_llegar_tarde_a_la_espera(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    empieza(s, partida)
    salen(s, partida, [1, 10, 20, 30, 40])
    p.cantar(s, partida.id, ana, "LINEA")
    partida.espera_hasta -= timedelta(minutes=1)
    s.commit()
    with pytest.raises(ErrorBingo, match="ya está cantada"):
        p.cantar(s, partida.id, luis, "LINEA")
    s.rollback()
    assert p.resolver_si_toca(s, partida)
    s.commit()


def test_comprar(mesa):
    s, admin, jugador = mesa
    ana, pobre = jugador(), jugador("0.99")
    partida = abrir(s, admin)
    clave = uuid4()
    for _ in range(2):
        p.comprar(s, partida.id, ana, 4, clave)
    s.commit()
    assert (len(p.cartones_de(s, partida.id, ana)), saldo(s, ana)) == (4, D("98"))
    with pytest.raises(ErrorBingo, match="anterior sí se guardó"):
        p.comprar(s, partida.id, ana, 1, clave)
    s.rollback()
    with pytest.raises(ErrorBingo, match="No caben más de 100"):
        p.comprar(s, partida.id, ana, 97, uuid4())
    s.rollback()
    p.comprar(s, partida.id, ana, 2, uuid4())
    with pytest.raises(ErrorBingo, match="saldo suficiente"):
        p.comprar(s, partida.id, pobre, 2, uuid4())
    s.rollback()
    comprar(s, partida, ana, 1)
    empieza(s, partida)
    s.commit()
    with pytest.raises(ErrorBingo, match="Ya no se venden"):
        p.comprar(s, partida.id, ana, 1, uuid4())


def test_cancelar_devuelve_todo(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 2)
    comprar(s, partida, ana, 3)
    comprar(s, partida, luis, 1)
    compra = s.scalar(select(MovimientoMonedero.id).where(MovimientoMonedero.partida_id == partida.id).limit(1))
    with pytest.raises(ErrorBingo, match="de una partida"):
        m.anular(s, compra, admin, uuid4())
    s.rollback()
    empieza(s, partida)
    p.cancelar(s, partida.id, admin)
    s.commit()
    assert (saldo(s, ana), saldo(s, luis), partida.estado) == (100, 100, "CANCELADA")
    with pytest.raises(ErrorBingo, match="ya ha acabado"):
        p.cancelar(s, partida.id, admin)


def test_el_gestor_cancela_sin_tocar_monederos(mesa):
    s, admin, jugador = mesa
    ana, gema = jugador(), jugador()
    s.get(Usuario, gema).gestor_juego = True
    partida = p.abrir(s, gema, D("0.50"), 60, 10)
    comprar(s, partida, ana, 2)
    p.cancelar(s, partida.id, gema)
    s.commit()
    assert (saldo(s, ana), partida.estado) == (100, "CANCELADA")
    monedero = s.scalar(select(Monedero.id).where(Monedero.usuario_id == ana))
    for hacer in (m.ingresar_bizum, lambda s_, mon, imp, quien, clave: m.retirar(s_, mon, quien, clave, imp)):
        with pytest.raises(ErrorBingo, match="Solo pueden hacerlo"):
            hacer(s, monedero, D("5"), gema, uuid4())


def test_codigo_descripcion_y_numero_del_dia(mesa):
    s, admin, _ = mesa
    vistas = []
    for _ in range(2):
        partida = p.abrir(s, admin, D("0.50"), 60, 10, minutos=2)
        s.commit()
        vistas.append(partida)
        p.cancelar(s, partida.id, admin)
        s.commit()
    a, b = vistas
    assert b.id == a.id + 1 and b.codigo == f"PAR-{b.id:04d}"
    hora = a.creada_en.astimezone(p.MADRID) + timedelta(minutes=2)
    assert a.dia == hora.date() and a.descripcion.startswith(f"{hora:%d/%m/%Y} ")
    assert a.descripcion.endswith(f" · Partida {a.numero_dia} del día")
    assert b.numero_dia == a.numero_dia + 1 or b.dia != a.dia


def test_cuenta_atras(mesa):
    s, admin, jugador = mesa
    ana, tarde = jugador(), jugador()
    partida = p.abrir(s, admin, D("0.50"), 60, 10, minutos=2)
    s.commit()
    assert not p.resolver_si_toca(s, partida)

    def llega_la_hora():
        partida.empieza_en -= timedelta(minutes=5)
        s.commit()

    # Sin cartones no empieza: se queda abierta, y un minuto más vuelve a poner la cuenta.
    llega_la_hora()
    assert p.resolver_si_toca(s, partida)
    s.commit()
    assert (partida.estado, partida.empieza_en) == ("ABIERTA", None)
    p.aplazar(s, partida.id)
    s.commit()
    antes = partida.empieza_en
    comprar(s, partida, ana, 1)
    p.aplazar(s, partida.id)
    s.commit()
    assert partida.empieza_en - antes == timedelta(minutes=1)
    llega_la_hora()
    with pytest.raises(ErrorBingo, match="Ya no se venden"):
        p.comprar(s, partida.id, tarde, 1, uuid4())
    s.rollback()
    assert p.resolver_si_toca(s, partida)
    s.commit()
    assert (partida.estado, partida.empieza_en) == ("REPARTO", None), "espera a que se repartan los premios"
    # Alguien se ha quedado sin comprar: un minuto más vuelve a abrir la venta.
    p.aplazar(s, partida.id)
    s.commit()
    assert partida.estado == "ABIERTA" and partida.empieza_en
    comprar(s, partida, tarde, 1)
    empieza(s, partida)
    with pytest.raises(ErrorBingo, match="ya ha empezado"):
        p.aplazar(s, partida.id)


def test_despues_de_la_linea_no_se_cancela(mesa):
    s, admin, jugador = mesa
    ana = jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    empieza(s, partida)
    salen(s, partida, [1, 10, 20, 30, 40])
    p.cantar(s, partida.id, ana, "LINEA")
    for _ in range(2):
        with pytest.raises(ErrorBingo, match="no se puede cancelar"):
            p.cancelar(s, partida.id, admin)
        s.commit()
        if partida.estado == "ESPERA":
            pasa_la_espera(s, partida)


def test_solo_una_partida_y_reglas(mesa):
    s, admin, _ = mesa
    partida = abrir(s, admin)
    with pytest.raises(ErrorBingo, match="Ya hay una partida"):
        abrir(s, admin)
    with pytest.raises(ErrorBingo, match="Nadie ha comprado"):
        empieza(s, partida)
    s.rollback()
    with pytest.raises(DBAPIError):
        s.execute(text(
            "INSERT INTO partidas (codigo, dia, numero_dia, descripcion, estado, precio_carton, limite_bolas,"
            f" segundos_espera, creada_por_id) VALUES ('X', '2000-01-01', 1, 'x', 'ABIERTA', 1, 60, 10, {admin})"
        ))


def test_motes_de_la_partida(mesa):
    s, admin, _ = mesa
    assert de_estas_bolas(s, 1, []) == {}
    assert {de_estas_bolas(s, i, [90, 15])["90"].nombre for i in (1, 2)} == {"el abuelo", "el más viejo del saco"}
    quien = s.get(Usuario, admin)
    p.abrir(s, admin, D("0.50"), 60, 10)
    assert p.situacion(s, quien)["partida"]["motes"] == {}
    s.rollback()
    p.abrir(s, admin, D("0.50"), 60, 10, motes=False)
    assert p.situacion(s, quien)["partida"]["motes"] is None


def test_distracciones_de_la_partida(mesa):
    """Van con el mote que toca en la partida, no con el número."""
    s, admin, _ = mesa
    quien = s.get(Usuario, admin)
    abuelo = s.scalar(select(Mote).where(Mote.nombre == "el abuelo"))
    abuelo.distraccion = "otra"
    s.commit()
    vistas = set()
    for reglas in ({}, {}, {"distracciones": 0}, {"motes": False}):
        partida = p.abrir(s, admin, D("0.50"), 60, 10, **reglas)
        partida.detalle += [BolaPartida(orden=i, numero=n) for i, n in enumerate((22, 90, 15), 1)]
        s.flush()
        d = p.situacion(s, quien)["partida"]
        if reglas:
            assert d["distracciones"] is None
        else:
            toca = d["motes"]["90"] == "el abuelo"
            vistas.add(toca)
            assert d["distracciones"] == {"22": "patos"} | ({"90": "otra"} if toca else {})
        partida.estado = "CANCELADA"
        s.commit()
    assert vistas == {True, False}
    # Cada cuántas bolas: las que toca por orden de salida, y solo entre las tres últimas.
    for mote in s.scalars(select(Mote)):
        mote.distraccion = "patos"
    s.flush()
    for cada in range(1, 6):
        partida = p.abrir(s, admin, D("0.50"), 60, 10, distracciones=cada)
        salidas = set()
        for i, n in enumerate(range(90, 0, -1), 1):
            partida.detalle.append(BolaPartida(orden=i, numero=n))
            if i % 3 == 0:
                s.flush()
                d = p.situacion(s, quien)["partida"]
                salidas |= {91 - int(x) for x in d["distracciones"]}
        assert d["cada_distracciones"] == cada
        assert salidas == set(range(cada, 91, cada))
        partida.estado = "CANCELADA"
        s.flush()
    s.rollback()
    abuelo.distraccion = None
    s.commit()


def test_a_la_vez(motor, mesa):
    """Muchos móviles comprando, cantando y mirando al mismo tiempo."""
    s, admin, jugador = mesa
    gente = [jugador() for _ in range(6)]
    partida = abrir(s, admin)
    pid = partida.id

    def en_su_sesion(accion):
        def hacer(x):
            with Session(motor) as otra:
                try:
                    r = accion(otra, x)
                    otra.commit()
                    return r
                except ErrorBingo:
                    return None
        return hacer

    with ThreadPoolExecutor(8) as hilos:
        list(hilos.map(en_su_sesion(lambda o, i: p.comprar(o, pid, gente[i % 6], 2, uuid4())), range(30)))
        s.expire_all()
        assert all(len(p.cartones_de(s, partida.id, u)) == 10 for u in gente)
        empieza(s, partida)
        s.commit()
        list(hilos.map(en_su_sesion(lambda o, _: p.sacar_bola(o, pid, 1)), range(8)))
        s.expire_all()
        assert len(partida.bolas) == 1
        salen(s, partida, range(1, 91))
        assert all(hilos.map(en_su_sesion(lambda o, u: p.cantar(o, pid, u, "BINGO")), gente * 3))
        s.expire_all()
        partida.espera_hasta -= timedelta(minutes=1)
        s.commit()
        list(hilos.map(en_su_sesion(lambda o, _: p.resolver_si_toca(o, o.get(Partida, pid))), range(8)))
    s.expire_all()
    pagos = s.scalar(select(func.count()).where(MovimientoMonedero.partida_id == partida.id, MovimientoMonedero.tipo == "PREMIO"))
    cantes = s.scalars(select(Cante).where(Cante.partida_id == partida.id)).all()
    primera = min(c.orden_completa for c in cantes)
    ganan = [c for c in cantes if c.orden_completa == primera]
    assert len(cantes) == 6 and pagos == len(ganan), "cada ganador cobra una sola vez"
    assert sum(c.premio for c in ganan) == partida.premio_bingo > 0


def _auto(s, *usuarios):
    for u in usuarios:
        p.poner_automatico(s, p.partida_actual(s).id, u, True)
    s.commit()


def test_automatico(mesa):
    s, admin, jugador = mesa
    ana, luis, eva = jugador(), jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    comprar(s, partida, eva, 1, [4, 13, 23, 33, 43, 0, 0, 0, 0, 0, 0, 0, 0, 44, 54, 64, 74, 84, 5, 14, 24, 34, 0, 55, 0, 0, 0])
    _auto(s, ana, luis)
    empieza(s, partida, "0.50")
    salen(s, partida, [1, 10, 20, 30])
    p.sacar_bola(s, partida.id, 5)
    assert partida.estado == "EN_JUEGO" and len(partida.bolas) == 5
    # Tienen línea: en vez de sacar la sexta, cantan los dos y se espera a los demás.
    salen(s, partida, [1, 10, 20, 30, 40])
    p.sacar_bola(s, partida.id, 6)
    assert (partida.estado, partida.espera_tipo, len(partida.bolas)) == ("ESPERA", "LINEA", 5)
    p.sacar_bola(s, partida.id, 6)
    assert s.scalar(select(func.count()).where(Cante.partida_id == partida.id)) == 2
    pasa_la_espera(s, partida)
    assert partida.premio_linea == 1 and saldo(s, ana) == saldo(s, luis) == 100
    # Eva canta a mano y Ana, que también lo tiene, se apunta sola y gana por completarlo antes.
    p.seguir(s, partida.id)
    suyos = [n for n in A if n]
    de_eva = [4, 13, 23, 33, 43, 44, 54, 64, 74, 84, 5, 14, 24, 34, 55]
    p.poner_automatico(s, partida.id, ana, False)
    salen(s, partida, suyos + de_eva)
    p.sacar_bola(s, partida.id, 31)
    assert partida.estado == "EN_JUEGO" and len(partida.bolas) == 31, "sin automático no canta nadie"
    _auto(s, ana)
    assert p.cantar(s, partida.id, eva, "BINGO")
    ganan = dict(s.execute(select(Cante.usuario_id, Cante.orden_completa).where(
        Cante.partida_id == partida.id, Cante.tipo == "BINGO")).all())
    assert ganan == {ana: 15, eva: 30}
    pasa_la_espera(s, partida)
    assert partida.estado == "TERMINADA" and saldo(s, ana) > 100 and saldo(s, eva) == D("99.50")


def test_automatico_puesto_en_la_espera_y_al_cerrar(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    comprar(s, partida, jugador(), 3)
    empieza(s, partida, "1")
    salen(s, partida, [1, 10, 20, 30, 40])
    assert p.cantar(s, partida.id, ana, "LINEA")
    _auto(s, luis)
    pasa_la_espera(s, partida)
    assert saldo(s, ana) == saldo(s, luis)
    # Con los 90 fuera, no se puede cerrar «sin bingo» si alguien en automático lo tiene.
    p.seguir(s, partida.id)
    salen(s, partida, range(1, 91))
    p.cerrar_sin_bingo(s, partida.id)
    assert (partida.estado, partida.espera_tipo) == ("ESPERA", "BINGO")
    pasa_la_espera(s, partida)
    assert partida.estado == "TERMINADA" and partida.premio_bingo > 0


def test_cincuenta_partidas_todos_en_automatico(mesa):
    """Solas de principio a fin: nadie canta y siempre hay línea y bingo, bien dados."""
    s, admin, jugador = mesa
    gente = [jugador("100") for _ in range(5)]
    for _ in range(50):
        partida = abrir(s, admin)
        for u in gente:
            comprar(s, partida, u, random.randint(1, 3))
        _auto(s, *gente[:4])
        empieza(s, partida)
        while partida.estado != "TERMINADA":
            p.sacar_bola(s, partida.id, len(partida.bolas) + 1)
            if partida.estado == "ESPERA":
                pasa_la_espera(s, partida)
                if partida.estado == "PARADA":
                    p.seguir(s, partida.id)
        cantes = s.scalars(select(Cante).where(Cante.partida_id == partida.id)).all()
        assert all(c.correcto and c.usuario_id != gente[4] for c in cantes)
        for tipo in ("LINEA", "BINGO"):
            # Con la bola justa: ni antes ni después de que el primero lo tenga.
            primera = min(
                bola_que_completa(tipo, p.cartones_de(s, partida.id, u), partida.bolas) or 99
                for u in gente[:4]
            )
            suyos = [c for c in cantes if c.tipo == tipo]
            assert suyos and all(c.bola == c.orden_completa == primera for c in suyos)


def test_le_faltan():
    assert le_faltan("LINEA", [A], [1, 10, 20, 30]) == ([40], False)
    assert le_faltan("LINEA", [A, B], [1, 10, 20, 30, 41, 50, 60, 70]) == ([40, 80], False), "el 40, una vez"
    assert le_faltan("LINEA", [A], [1, 10, 20, 30, 40, 41, 50, 60, 70]) == ([80], True)
    assert le_faltan("LINEA", [A], [1, 10, 20]) == ([], False)
    todos = [n for n in A if n]
    assert le_faltan("BINGO", [A], todos[:-1]) == ([51], False) and le_faltan("BINGO", [A], todos) == ([], True)


def test_pescar(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)

    def ve(u):
        d = p.situacion(s, s.get(Usuario, u))
        return d["partida"]["pescando"], any(d["pescan"]), [x["numeros"] for x in d["partida"]["pescas"]]

    with pytest.raises(ErrorBingo, match="no se está jugando"):
        p.pescar(s, partida.id, ana, 0, 0)
    empieza(s, partida)
    with pytest.raises(ErrorBingo, match="No tienes ese cartón"):
        p.pescar(s, partida.id, jugador(), 0, 0)
    salen(s, partida, [1, 10, 20], pescan=False)
    assert p.pescar(s, partida.id, ana, 0, 3) == {"pesca": False, "nueva": False, "tarde": None}
    d = p.situacion(s, s.get(Usuario, ana))["partida"]
    de_fabrica = {"segundos_pesca": 0, "ayuda_pesca": True, "infografia_pesca": True}
    assert {k: d[k] for k in de_fabrica} == de_fabrica
    assert ve(ana) == (0, False, [])
    salen(s, partida, [1, 10, 20, 30, 41, 50, 60, 70], pescan=False)
    assert p.pescar(s, partida.id, ana, 0, 8) == {"pesca": True, "nueva": True, "tarde": None}
    assert p.pescar(s, partida.id, ana, 0, 8)["nueva"] is False, "repetido"
    assert ve(ana) == (1, True, [[40, 80]]) and ve(luis) == (1, False, [[40, 80]])
    # Sale el 40 y los dos tienen línea: Ana lo había dicho y Luis no.
    salen(s, partida, [1, 10, 20, 30, 41, 50, 60, 70, 40], pescan=False)
    with pytest.raises(ErrorBingo, match="no habías dicho que pescabas"):
        p.cantar(s, partida.id, luis, "LINEA")
    assert p.pescar(s, partida.id, luis, 0, 9) == {"pesca": True, "nueva": True, "tarde": "LINEA"}
    with pytest.raises(ErrorBingo, match="has dicho tarde"):
        p.cantar(s, partida.id, luis, "LINEA")
    assert not s.scalar(select(func.count()).where(Cante.partida_id == partida.id)), "no queda apuntado"
    assert ve(luis)[0] == 2
    # Pierde el turno, no la línea: con el número siguiente ya puede.
    salen(s, partida, [1, 10, 20, 30, 41, 50, 60, 70, 40, 2], pescan=False)
    assert p.cantar(s, partida.id, luis, "LINEA") and p.cantar(s, partida.id, ana, "LINEA")
    pasa_la_espera(s, partida)
    # Para el bingo hay que decirlo otra vez.
    assert ve(ana) == (0, False, [])
    p.seguir(s, partida.id)
    suyos = [n for n in A if n]
    salen(s, partida, suyos[:-1], pescan=False)
    # Pulsa justo cuando sale el último, que su pantalla aún no enseñaba: a tiempo.
    salen(s, partida, suyos, pescan=False)
    assert p.pescar(s, partida.id, ana, 0, 14) == {"pesca": True, "nueva": True, "tarde": None}
    assert ve(luis) == (1, False, [[51]])
    assert p.cantar(s, partida.id, ana, "BINGO")
    pasa_la_espera(s, partida)
    assert ve(ana) == (0, False, [])


def test_pescar_tarde(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    empieza(s, partida, "0.50")
    # Ya tenía la línea sin decirlo y pulsa viendo 5, cuando acaba de salir la 6: esa es su siguiente.
    salen(s, partida, [1, 10, 20, 30, 40, 2], pescan=False)
    assert p.pescar(s, partida.id, ana, 0, 5)["tarde"] is None
    assert p.cantar(s, partida.id, ana, "LINEA")
    # Luis también la tiene, pero no lo dijo y Ana se ha adelantado.
    for _ in range(2):
        with pytest.raises(ErrorBingo, match="otro se ha adelantado"):
            p.cantar(s, partida.id, luis, "LINEA")
        assert p.pescar(s, partida.id, luis, 0, 6)["tarde"] == "LINEA"
    pasa_la_espera(s, partida)
    assert saldo(s, luis) == D("99.50") and saldo(s, ana) > D("99.50")


def test_se_pesca_carton_a_carton(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, ana, 1, B)
    comprar(s, partida, luis, 1)
    empieza(s, partida)
    # A los dos les falta uno: el 40 y, a B, el 40 y el 82. Lo dice solo con el primero.
    linea_a, linea_b = [41, 50, 60, 70, 80], [42, 52, 62, 72, 82]
    salen(s, partida, linea_a[:-1] + linea_b[:-1], pescan=False)
    assert p.pescar(s, partida.id, ana, 0, 8)["nueva"]
    mira = lambda u: p.situacion(s, s.get(Usuario, u))
    assert mira(ana)["pescan"] == [True, False] and mira(luis)["pescan"] == [False]
    assert mira(luis)["partida"]["pescando"] == 1
    # Completa el segundo, con el que no lo dijo: no vale lo del primero.
    salen(s, partida, linea_a[:-1] + linea_b, pescan=False)
    with pytest.raises(ErrorBingo, match=r"en el cartón Nº \d+, pero no habías dicho que pescabas con él"):
        p.cantar(s, partida.id, ana, "LINEA")
    assert p.pescar(s, partida.id, ana, 1, 9)["tarde"] == "LINEA"
    assert mira(ana)["pescan"] == [True, True] and mira(luis)["partida"]["pescando"] == 2, "cada cartón suma"
    assert len({x["carton"] for x in mira(luis)["partida"]["pescas"]}) == 2
    with pytest.raises(ErrorBingo, match=r"en el cartón Nº \d+, pero has dicho tarde"):
        p.cantar(s, partida.id, ana, "LINEA")
    # Sale el del primero, que sí lo dijo: canta, y el segundo ya también vale porque es más temprano.
    salen(s, partida, linea_a[:-1] + linea_b + [80], pescan=False)
    assert p.cantar(s, partida.id, ana, "LINEA")
    cante = s.scalar(select(Cante).where(Cante.partida_id == partida.id))
    assert (cante.orden_completa, cante.numero_completa) == (9, 82)
    with pytest.raises(ErrorBingo, match="No tienes ese cartón"):
        p.pescar(s, partida.id, ana, 2, 10)


def test_el_automatico_no_pesca_por_los_de_a_mano(mesa):
    s, admin, jugador = mesa
    ana = jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, ana, 1, B)
    p.poner_automatico(s, partida.id, ana, True, 1)
    empieza(s, partida)
    # Le falta uno a cada uno y el automático lo dice solo. Se completa el de a mano, antes.
    salen(s, partida, [41, 50, 60, 70, 42, 52, 62, 72], pescan=False)
    p.poner_automatico(s, partida.id, ana, False, 1)
    p.poner_automatico(s, partida.id, ana, True, 1)
    assert p.situacion(s, s.get(Usuario, ana))["pescan"] == [False, True]
    salen(s, partida, [41, 50, 60, 70, 42, 52, 62, 72, 80], pescan=False)
    with pytest.raises(ErrorBingo, match=r"en el cartón Nº \d+, pero no habías dicho"):
        p.cantar(s, partida.id, ana, "LINEA")
    # Completa el automático y canta solo, con su número: el de a mano, sin decirlo, no cuenta.
    salen(s, partida, [41, 50, 60, 70, 42, 52, 62, 72, 80, 82], pescan=False)
    p.sacar_bola(s, partida.id, 11)
    assert partida.estado == "ESPERA"
    assert s.scalar(select(Cante.numero_completa).where(Cante.partida_id == partida.id)) == 82


def test_pescar_en_automatico_y_con_los_90(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, luis, 1, B)
    empieza(s, partida)
    salen(s, partida, [1, 10, 20, 30], pescan=False)
    # Al ponerlo ya pesca: lo dice solo, y se entera todo el mundo.
    _auto(s, ana)
    d = p.situacion(s, s.get(Usuario, luis))["partida"]
    assert d["pescando"] == 1 and d["pescas"][0]["numeros"] == [40]
    assert d["pescas"][0]["nombre"] == s.get(Usuario, ana).nombre
    # Puesto cuando ya tenía la línea sin haberlo dicho: también pierde el turno, y la partida sigue.
    salen(s, partida, [1, 10, 20, 30, 40], pescan=False)
    s.execute(delete(Pesca).where(Pesca.partida_id == partida.id))
    p.poner_automatico(s, partida.id, ana, False)
    _auto(s, ana)
    p.sacar_bola(s, partida.id, 6)
    assert partida.estado == "EN_JUEGO" and len(partida.bolas) == 6
    p.sacar_bola(s, partida.id, 7)
    assert partida.estado == "ESPERA" and len(partida.bolas) == 6
    pasa_la_espera(s, partida)
    p.seguir(s, partida.id)
    # Con los 90 fuera no hay número siguiente: se puede cantar.
    salen(s, partida, range(1, 91), pescan=False)
    assert p.cantar(s, partida.id, luis, "BINGO")
    pasa_la_espera(s, partida)
    assert partida.estado == "TERMINADA"


def test_despistes(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = p.abrir(s, admin, D("0.50"), 60, 10, despistes=2)
    comprar(s, partida, ana, 1)
    gastados = lambda: p.situacion(s, s.get(Usuario, ana))["partida"]["despistes"]
    with pytest.raises(ErrorBingo):
        p.despistarse(s, partida.id, ana, 1)  # no ha empezado
    empieza(s, partida)
    assert gastados() == {"limite": 2, "usados": 0}
    for orden in (1, 1, 2, 1, 2):
        p.despistarse(s, partida.id, ana, orden)
    assert gastados() == {"limite": 2, "usados": 2}
    with pytest.raises(ErrorBingo, match="no te quedan"):
        p.despistarse(s, partida.id, ana, 3)
    with pytest.raises(ErrorBingo, match="No tienes cartones"):
        p.despistarse(s, partida.id, luis, 1)
    p.cancelar(s, partida.id, admin)
    s.commit()
    # Partida nueva, cuenta nueva. Con 0 no hay.
    partida = p.abrir(s, admin, D("0.50"), 60, 10, despistes=0)
    comprar(s, partida, ana, 1)
    empieza(s, partida)
    assert gastados() == {"limite": 0, "usados": 0}
    with pytest.raises(ErrorBingo):
        p.despistarse(s, partida.id, ana, 1)


def test_quitar_el_automatico_gasta_un_despiste(mesa):
    s, admin, jugador = mesa
    ana, mirona = jugador(), jugador()
    partida = p.abrir(s, admin, D("0.50"), 60, 10, despistes=2)
    comprar(s, partida, ana, 3)
    pone = lambda si, cual=None: (p.poner_automatico(s, partida.id, ana, si, cual), s.commit())
    mira = lambda: p.situacion(s, s.get(Usuario, ana))
    usados = lambda: mira()["partida"]["despistes"]["usados"]
    pone(True)
    pone(False, 1)
    assert mira()["automaticos"] == [True, False, True] and usados() == 0, "antes de empezar es gratis"
    pone(False)
    empieza(s, partida)
    pone(True, 0)
    pone(True, 2)
    assert mira()["automaticos"] == [True, False, True] and usados() == 0, "ponerlo no gasta"
    pone(False, 1)
    assert usados() == 0, "ese no lo estaba"
    pone(False)
    pone(False)
    assert mira()["automaticos"] == [False] * 3 and usados() == 1, "quitar varios de una vez gasta uno"
    pone(True)
    pone(False, 2)
    assert mira()["automaticos"] == [True, True, False] and usados() == 2
    for cual in (None, 0):
        with pytest.raises(ErrorBingo, match="no te quedan"):
            pone(False, cual)
        s.rollback()
    assert mira()["automaticos"] == [True, True, False], "sin despistes, siguen puestos"
    for quien, cual in ((ana, 3), (mirona, None), (mirona, 0)):
        with pytest.raises(ErrorBingo, match="No tienes ese cartón"):
            p.poner_automatico(s, partida.id, quien, True, cual)
    p.cancelar(s, partida.id, admin)
    s.commit()


def test_del_cuarto_en_adelante_siempre_solos(mesa):
    s, admin, jugador = mesa
    ana = jugador()
    partida = abrir(s, admin)
    mira = lambda: p.situacion(s, s.get(Usuario, ana))["automaticos"]
    comprar(s, partida, ana, 2)
    assert mira() == [False] * 2
    comprar(s, partida, ana, 10)  # también si se compran en varias veces
    assert mira() == [False] * 3 + [True] * 9
    pone = lambda si, cual=None: (p.poner_automatico(s, partida.id, ana, si, cual), s.commit())
    with pytest.raises(ErrorBingo, match="Del cartón 4 en adelante"):
        pone(False, 3)
    s.rollback()
    pone(True)
    assert mira() == [True] * 12
    pone(False)
    assert mira() == [False] * 3 + [True] * 9
    empieza(s, partida)
    s.commit()
    pone(False)
    assert p.situacion(s, s.get(Usuario, ana))["partida"]["despistes"]["usados"] == 0, "no había nada que quitar"
    with pytest.raises(ErrorBingo, match="Del cartón 4 en adelante"):
        pone(False, 11)
    s.rollback()
    p.cancelar(s, partida.id, admin)
    s.commit()


def test_unos_cartones_solos_y_otros_a_mano(mesa):
    s, admin, jugador = mesa
    ana, luis = jugador(), jugador()
    partida = abrir(s, admin)
    comprar(s, partida, ana, 1, A)
    comprar(s, partida, ana, 1, B)
    comprar(s, partida, luis, 1)
    p.poner_automatico(s, partida.id, ana, True, 1)
    empieza(s, partida, "0.50")
    # La segunda fila de A, que va a mano: no canta sola.
    salen(s, partida, [41, 50, 60, 70, 80])
    p.sacar_bola(s, partida.id, 6)
    assert partida.estado == "EN_JUEGO" and len(partida.bolas) == 6
    # La segunda de B, en automático: canta, y vale el mejor de todos sus cartones.
    salen(s, partida, [41, 50, 60, 70, 80, 42, 52, 62, 72, 82])
    p.sacar_bola(s, partida.id, 11)
    cante = s.scalar(select(Cante).where(Cante.partida_id == partida.id))
    assert (partida.estado, cante.usuario_id, cante.bola, cante.orden_completa) == ("ESPERA", ana, 10, 5)
    pasa_la_espera(s, partida)
    assert saldo(s, ana) == D("99.50")


def test_avalancha_no_congela(motor, mesa):
    """150 peticiones a la vez: antes se bloqueaban entre sí hasta 30 segundos."""
    s, admin, _ = mesa
    nombre = s.get(Usuario, admin).nombre
    s.commit()

    async def avalancha():
        transporte = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transporte, base_url="https://bingo.test") as c:
            await c.post("/sesion", json={"nombre": nombre, "pin": "482915"})
            return await asyncio.gather(*[c.get("/partida") for _ in range(150)])

    inicio = time.monotonic()
    assert {r.status_code for r in asyncio.run(avalancha())} == {200}
    assert time.monotonic() - inicio < 15


def test_cien_partidas_al_azar_cuadran(mesa):
    """La cuadratura la comprueba la propia fixture al acabar."""
    s, admin, jugador = mesa
    azar = random.Random(7)
    gente = [jugador("1000") for _ in range(8)]
    lineas = bingos = 0
    for _ in range(100):
        partida = abrir(s, admin, azar.choice(["0.50", "0.33", "1"]), 75)
        cartones = {}
        for u in azar.sample(gente, azar.randint(1, 8)):
            p.comprar(s, partida.id, u, azar.randint(1, 6), uuid4())
            cartones[u] = p.cartones_de(s, partida.id, u)
        caben = int(partida.recaudado / partida.precio_carton) - 1
        linea = azar.randint(0, caben)
        empieza(s, partida, linea * partida.precio_carton, azar.randint(0, caben - linea) * partida.precio_carton)
        ya_pescan(s, partida)
        orden = azar.sample(range(1, 91), 90)
        for i in range(1, 91):
            partida.detalle.append(BolaPartida(orden=i, numero=orden[i - 1]))
            s.flush()
            salidas = set(partida.bolas)
            for tipo, prueba in (("LINEA", tiene_linea), ("BINGO", tiene_bingo)):
                if tipo == "LINEA" and partida.premio_linea is not None or partida.estado == "TERMINADA":
                    continue
                cantan = [u for u, cs in cartones.items() if any(prueba(c, salidas) for c in cs)]
                if cantan:
                    assert all([p.cantar(s, partida.id, u, tipo) for u in cantan])
                    partida.espera_hasta -= timedelta(minutes=1)
                    s.flush()
                    assert p.resolver_si_toca(s, partida)
                    if tipo == "LINEA":
                        lineas += 1
                        p.seguir(s, partida.id)
                    else:
                        bingos += 1
            if partida.estado == "TERMINADA":
                break
        s.commit()
    assert lineas == bingos == 100


def test_por_la_api(motor, mesa):
    s, admin, jugador = mesa
    nombres = dict(s.execute(select(Usuario.id, Usuario.nombre)).all())
    with TestClient(app, base_url="https://bingo.test") as jefe, TestClient(app, base_url="https://bingo.test") as ana:
        assert jefe.post("/sesion", json={"nombre": nombres[admin], "pin": "482915"}).status_code == 200
        eva = jefe.post("/usuarios", json={"nombre": f"Eva {uuid4().hex[:6]}", "whatsapp": "600000000", "pin": "482915"}).json()
        jefe.post(f"/usuarios/{eva['id']}/bizum", json={"importe": "5", "clave": str(uuid4())})
        ana.post("/sesion", json={"nombre": eva["nombre"], "pin": "482915"})
        reglas = {"precio": "0.50", "limite": 60, "segundos": 10, "control": str(uuid4())}
        yo = {"control": reglas["control"]}
        for mal in ({"precio": "0"}, {"precio": "0.555"}, {"limite": 91}, {"segundos": 0}, {"segundos_pesca": 601}, {"distracciones": 6}, {"distracciones": -1}):
            assert jefe.post("/partidas", json=reglas | mal).status_code == 422
        pesca = {"segundos_pesca": 25, "ayuda_pesca": True, "infografia_pesca": False}
        r = jefe.post("/partidas", json=reglas | pesca).json()
        assert {k: r["partida"][k] for k in pesca} == pesca and r["partida"]["cada_distracciones"] == 1
        ruta = f"/partidas/{r['partida']['id']}"
        r = ana.post(f"{ruta}/cartones", json={"cantidad": 3, "clave": str(uuid4())}).json()
        assert (r["saldo"], len(r["cartones"])) == ("3.50", 3) and "ventas" not in r["partida"]
        d = jefe.get("/partida").json()
        assert d["cartones"] == [] and d["partida"]["ventas"] == [{"nombre": eva["nombre"], "cartones": 3}]
        lista = jefe.get("/usuarios").json()
        assert lista["en_juego"] == "1.50"
        assert D(lista["total"]) == D(lista["monederos"]) + D(lista["acumulado"]) + D("1.50")
        assert jefe.post(f"{ruta}/empezar", json=yo).status_code == 422
        assert jefe.post(f"{ruta}/venta/cerrar").json()["partida"]["propuesta"]
        assert ana.post(f"{ruta}/empezar", json=yo | {"linea": "0", "acumulado": "0"}).status_code == 403
        r = jefe.post(f"{ruta}/empezar", json=yo | {"linea": "0.50", "acumulado": "0.50"}).json()
        assert (r["partida"]["estado"], r["partida"]["premios"]) == ("EN_JUEGO", {"linea": "0.50", "bingo": "0.50", "acumulado": "0.50"})
        # Una pantalla que se cierra no para la partida si ya canta otra; con el botón, siempre.
        for cuerpo, estado in (({"control": str(uuid4())}, "EN_JUEGO"), (yo, "PARADA"), (None, "PARADA")):
            assert jefe.post(f"{ruta}/parar", json=cuerpo).json()["partida"]["estado"] == estado
            jefe.post(f"{ruta}/seguir", json=yo)
        otra = jefe.post(f"{ruta}/bola", json={"orden": 1, "control": str(uuid4())}).json()
        assert otra["partida"]["bolas"] == [], "solo canta una pantalla"
        for i in range(1, 91):
            for _ in range(2):
                r = jefe.post(f"{ruta}/bola", json={"orden": i} | yo).json()
            assert len(set(r["partida"]["bolas"])) == i
            assert list(map(int, r["partida"]["motes"])) and set(map(int, r["partida"]["motes"])) == set(r["partida"]["bolas"][-3:])
            assert ana.get("/partida").json()["partida"]["motes"] == r["partida"]["motes"], "el mismo en todas"
        detalle = s.execute(
            select(BolaPartida.orden, BolaPartida.numero, BolaPartida.salio_en)
            .where(BolaPartida.partida_id == r["partida"]["id"]).order_by(BolaPartida.orden)
        ).all()
        s.commit()
        assert [(b.orden, b.numero) for b in detalle] == list(enumerate(r["partida"]["bolas"], 1))
        assert [b.salio_en for b in detalle] == sorted(b.salio_en for b in detalle)
        r = ana.post(f"{ruta}/cantes", json={"tipo": "BINGO"}).json()
        assert r["correcto"] and r["partida"]["espera"]["tipo"] == "BINGO" and 8 < r["partida"]["espera"]["quedan"] <= 10
        s.execute(text("UPDATE partidas SET espera_hasta = now() WHERE estado = 'ESPERA'"))
        s.commit()
        r = ana.get("/partida").json()
        assert r["partida"]["estado"] == "TERMINADA"
        assert r["partida"]["cantes"][0]["premio"] == "1.00" and r["saldo"] == "4.50"
        assert r["partida"]["al_acumulado"] == "0.50"
        mov = ana.get("/yo/movimientos").json()["movimientos"]
        assert [x["tipo"] for x in mov] == ["PREMIO", "CARTONES", "BIZUM"]
        assert [x["anulable"] for x in mov] == [False, False, True]

# ===== FIN DEL ARCHIVO api/tests/test_partidas.py =====
