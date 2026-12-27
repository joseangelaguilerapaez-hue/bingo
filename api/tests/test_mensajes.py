"""Mensajes informativos, preguntas y encuestas, por la API."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from db.modelos import Mensaje, MensajeElegida
from tests.test_api import admin, alta, entrar  # noqa: F401  (admin es una fixture)


@pytest.fixture
def gente(admin):  # noqa: F811
    """Tres jugadores: (id, nombre, su sesión)."""
    altas = [alta(admin) for _ in range(3)]
    return [(a["id"], a["nombre"], entrar(a["nombre"])) for a in altas]


def enviar(admin, gente, tipo, texto="¿Jugamos el sábado?", **mas):  # noqa: F811
    datos = {"clave": str(uuid4()), "tipo": tipo, "texto": texto, "usuarios": [g[0] for g in gente]}
    return admin.post("/mensajes", json=datos | mas)


def pendientes(quien):
    return [m["id"] for m in quien.get("/partida").json()["mensajes"]]


def test_informativo(admin, gente):  # noqa: F811
    r = enviar(admin, gente[:2], "INFORMATIVO", "  Hola 👨‍👩‍👧  a todos \r\n\n el sábado ")
    assert r.status_code == 201, r.text
    m = r.json()
    assert m["texto"] == "Hola 👨‍👩‍👧 a todos\n\nel sábado"
    ana, luis, eva = (g[2] for g in gente)
    assert [pendientes(q) for q in (ana, luis, eva)] == [[m["id"]], [m["id"]], []]
    assert ana.post(f"/mensajes/{m['id']}/respuesta", json={"respuesta": True}).status_code == 409
    assert ana.post(f"/mensajes/{m['id']}/leido").json()["mensajes"] == []
    # Quien no lo recibió, ni sabe que existe.
    assert eva.post(f"/mensajes/{m['id']}/leido").status_code == 404
    d = admin.get(f"/mensajes/{m['id']}").json()
    assert (d["destinatarios"], d["faltan"], d["propuesta"]) == (2, 1, None)
    assert admin.post(f"/mensajes/{m['id']}/resultado",
                      json={"clave": str(uuid4()), "texto": "x", "contestados": 1}).status_code == 409
    admin.post(f"/mensajes/{m['id']}/retirar")
    assert pendientes(luis) == []


def test_pregunta_y_resultado(admin, gente):  # noqa: F811
    m = enviar(admin, gente, "PREGUNTA").json()
    ruta = f"/mensajes/{m['id']}/respuesta"
    ana, luis, eva = (g[2] for g in gente)
    for mal in ({}, {"opciones": [1]}, {"respuesta": True, "opciones": [1]}):
        assert ana.post(ruta, json=mal).status_code == 409
    # «Más tarde»: lo ha visto, pero le sigue pendiente.
    ana.post(f"/mensajes/{m['id']}/leido")
    assert pendientes(ana) == [m["id"]]
    for _ in range(2):  # repetir lo mismo tras un corte vale
        assert ana.post(ruta, json={"respuesta": True}).json()["mensajes"] == []
    assert "primera respuesta" in ana.post(ruta, json={"respuesta": False}).json()["detail"]
    luis.post(ruta, json={"respuesta": False})
    d = admin.get(f"/mensajes/{m['id']}").json()
    assert d["faltan"] == 1 and "empate: Sí y No" in d["propuesta"]
    eva.post(ruta, json={"respuesta": True})
    d = admin.get(f"/mensajes/{m['id']}").json()
    assert d["faltan"] == 0
    assert d["propuesta"] == "¿Jugamos el sábado?\nHemos decidido: Sí.\nSí: 2 · No: 1"
    assert {p["nombre"]: p["respuesta"] for p in d["personas"]} == {
        gente[0][1]: ["Sí"], gente[1][1]: ["No"], gente[2][1]: ["Sí"],
    }
    envio = {"clave": str(uuid4()), "texto": d["propuesta"], "contestados": 3}
    camino = f"/mensajes/{m['id']}/resultado"
    # Escrito antes de que contestara la última: el recuento ya no vale.
    r = admin.post(camino, json=envio | {"contestados": 2})
    assert r.status_code == 409 and "alguien más" in r.json()["detail"]
    r = [admin.post(camino, json=envio) for _ in range(2)]
    assert [x.status_code for x in r] == [201, 201] and r[0].json()["id"] == r[1].json()["id"]
    assert "ya se había comunicado" in admin.post(
        camino, json=envio | {"clave": str(uuid4())}).json()["detail"]
    for _, _, quien in gente:
        assert pendientes(quien) == [r[0].json()["id"]]
    assert admin.get(f"/mensajes/{m['id']}").json()["comunicado"] is True


def test_encuesta(admin, gente, motor):  # noqa: F811
    for mal in (["Una"], [], ["Viernes", " viernes "], ["a"] * 11, ["Viernes", ""], ["x" * 61, "y"]):
        assert enviar(admin, gente, "ENCUESTA", opciones=mal).status_code == 409, mal
    dias = ["Viernes", "Sábado", "Domingo"]
    m = enviar(admin, gente, "ENCUESTA", "¿Qué día?", opciones=dias).json()
    otra = enviar(admin, gente, "ENCUESTA", "¿Qué hora?", opciones=["Seis", "Siete"], varias=True).json()
    ana, luis, eva = (g[2] for g in gente)
    vistos = ana.get("/partida").json()["mensajes"]
    assert [o["texto"] for o in vistos[0]["opciones"]] == dias
    una, dos = ([o["id"] for o in v["opciones"]] for v in vistos)
    ruta = f"/mensajes/{m['id']}/respuesta"
    for mal in ([], una[:2], [dos[0]], [una[0], dos[0]]):
        assert ana.post(ruta, json={"opciones": mal}).status_code == 409, mal
    assert ana.post(ruta, json={"respuesta": True, "opciones": una[:1]}).status_code == 409
    for _ in range(2):
        assert ana.post(ruta, json={"opciones": [una[1]]}).status_code == 200
    luis.post(ruta, json={"opciones": [una[1]]})
    assert ana.post(f"/mensajes/{otra['id']}/respuesta", json={"opciones": dos}).status_code == 200
    d = admin.get(f"/mensajes/{m['id']}").json()
    assert [(r["texto"], len(r["nombres"])) for r in d["recuento"]] == [
        ("Viernes", 0), ("Sábado", 2), ("Domingo", 0)]
    assert "Hemos decidido: Sábado." in d["propuesta"] and d["faltan"] == 1
    # Comunicarlo antes de que contesten todos la cierra.
    admin.post(f"/mensajes/{m['id']}/resultado", json={"clave": str(uuid4()), "texto": "Sábado", "contestados": 2})
    assert "cerrado" in eva.post(ruta, json={"opciones": [una[0]]}).json()["detail"]
    assert m["id"] not in pendientes(eva)
    # La base no admite una opción de otra encuesta.
    with Session(motor) as s, pytest.raises(IntegrityError):
        s.add(MensajeElegida(opcion_id=dos[0], usuario_id=gente[2][0], mensaje_id=m["id"]))
        s.commit()


def test_a_quien_y_repetidos(admin, gente, motor):  # noqa: F811
    clave = str(uuid4())
    with ThreadPoolExecutor(4) as hilos:
        codigos = list(hilos.map(
            lambda _: enviar(admin, gente, "PREGUNTA", clave=clave).status_code, range(4)))
    assert set(codigos) <= {201, 409} and 201 in codigos
    with Session(motor) as s:
        assert len(s.scalars(select(Mensaje).where(Mensaje.clave == clave)).all()) == 1
    assert "antes de cambiarlo" in enviar(
        admin, gente, "PREGUNTA", "Otra cosa", clave=clave).json()["detail"]
    assert "antes de cambiarlo" in enviar(
        admin, gente[:2], "PREGUNTA", clave=clave).json()["detail"]
    clave = str(uuid4())
    for opciones, codigo in ((["a", "b"], 201), (["a", "b"], 201), (["a", "c"], 409)):
        r = enviar(admin, gente, "ENCUESTA", clave=clave, opciones=opciones)
        assert r.status_code == codigo
    assert enviar(admin, [], "PREGUNTA").status_code == 409
    for mal in ("", " \n ", "x" * 501, "a\x00b", "a\x07b"):
        assert enviar(admin, gente, "PREGUNTA", mal).status_code == 409, mal
    assert enviar(admin, gente, "INFORMATIVO", opciones=["a", "b"]).status_code == 409
    # Sin elegir, a todos los activos; quien se desactiva deja de contar como que falta.
    ida, nombre, _ = gente[0]
    baja = {"nombre": nombre, "whatsapp": "600000000", "es_administrador": False, "activo": False}
    m = enviar(admin, gente, "PREGUNTA", usuarios=None).json()
    with Session(motor) as s:
        activos = s.scalar(text("SELECT count(*) FROM usuarios WHERE activo"))
    assert m["destinatarios"] == m["faltan"] == activos
    admin.put(f"/usuarios/{ida}", json=baja)
    assert admin.get(f"/mensajes/{m['id']}").json()["faltan"] == activos - 1
    en_lista = next(x for x in admin.get("/mensajes").json()["mensajes"] if x["id"] == m["id"])
    assert en_lista["faltan"] == activos - 1 and en_lista["hechos"] == 0
    assert "ya no está activa" in enviar(admin, gente, "PREGUNTA").json()["detail"]
    admin.post(f"/mensajes/{m['id']}/retirar")


def test_enviar_mientras_se_cambian_usuarios(admin, motor):  # noqa: F811
    """Dos administradores a la vez no se bloquean entre sí."""
    # «admin» tiene el id menor; envía el otro, que lo incluye.
    otro = alta(admin, es_administrador=True)
    yo, sesion = admin.get("/yo").json()["id"], entrar(otro["nombre"])
    datos = {"nombre": admin.nombre, "whatsapp": "600000000", "es_administrador": True, "activo": True}
    with ThreadPoolExecutor(2) as hilos:
        a = hilos.submit(lambda: {enviar(sesion, [(yo,)], "INFORMATIVO").status_code for _ in range(60)})
        b = hilos.submit(lambda: {admin.put(f"/usuarios/{yo}", json=datos).status_code for _ in range(60)})
        assert (a.result(), b.result()) == ({201}, {200})


def test_paginas(admin, gente):  # noqa: F811
    for i in range(21):
        enviar(admin, gente[:1], "INFORMATIVO", f"Aviso {i}")
    uno = admin.get("/mensajes").json()
    assert len(uno["mensajes"]) == 20 and uno["hay_mas"]
    dos = admin.get(f"/mensajes?antes_de={uno['mensajes'][-1]['id']}").json()
    assert dos["mensajes"][0]["texto"] == "Aviso 0"

# ===== FIN DEL ARCHIVO api/tests/test_mensajes.py =====
