"""La API entera, con sesiones y permisos."""

import io
import re
import wave
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import app
from servicios.monedero import monederos_descuadrados
from servicios.usuarios import TEXTO_FALLO, crear_usuario

PIN = "482915"
MOVIL = "600000000"


def cliente():
    return TestClient(app, base_url="https://bingo.test")


def entrar(nombre, pin=PIN):
    c = cliente()
    r = c.post("/sesion", json={"nombre": nombre, "pin": pin})
    assert r.status_code == 200, r.text
    return c


@pytest.fixture
def admin(motor):
    nombre = f"Jefe {uuid4().hex[:8]}"
    with Session(motor) as s:
        crear_usuario(s, nombre, PIN, "600000000", es_administrador=True)
        s.commit()
    c = entrar(nombre)
    c.nombre = nombre
    yield c
    with Session(motor) as s:
        s.execute(text("UPDATE usuarios SET tesorero = false WHERE tesorero"))
        s.commit()
        assert monederos_descuadrados(s) == []


def alta(admin, **cambios):
    datos = {"nombre": f"Eva {uuid4().hex[:8]}", "whatsapp": MOVIL, "pin": PIN} | cambios
    r = admin.post("/usuarios", json=datos)
    assert r.status_code == 201, r.text
    return r.json()


def test_todas_las_puertas_exigen_sesion_y_rol(admin):
    jugador = entrar(alta(admin)["nombre"])
    gestor = entrar(alta(admin, gestor_juego=True)["nombre"])
    assert gestor.get("/yo").json()["gestor_juego"] is True
    publicas = {("/salud", "GET"), ("/sesion", "POST"), ("/sesion", "DELETE"), ("/motes/papel", "GET"),
                ("/voz", "GET"), ("/voz/{grabacion_id}.wav", "GET")}
    propias = {
        ("/compra", "PUT"), ("/pedido", "PUT"), ("/pedido", "DELETE"),
        ("/yo", "GET"), ("/yo", "PUT"), ("/yo/pin", "POST"), ("/partidas/{partida_id}/automatico", "POST"),
        ("/partidas/{partida_id}/despistes", "POST"), ("/partidas/{partida_id}/pescas", "POST"), ("/yo/movimientos", "GET"), ("/partida", "GET"),
        ("/partidas/{partida_id}/cartones", "POST"), ("/partidas/{partida_id}/cantes", "POST"),
        ("/mensajes/{mensaje_id}/leido", "POST"), ("/mensajes/{mensaje_id}/respuesta", "POST"),
    }
    tesorera = alta(admin)
    assert admin.put(f"/usuarios/{tesorera['id']}/tesorero", json={"activo": True}).status_code == 200
    tesorera = entrar(tesorera["nombre"])
    de_monederos = {
        ("/usuarios", "GET"), ("/usuarios/{usuario_id}/movimientos", "GET"),
        ("/usuarios/{usuario_id}/bizum", "POST"), ("/usuarios/{usuario_id}/retirada", "POST"),
        ("/movimientos/{movimiento_id}/anular", "POST"),
    }
    vistas = 0
    for ruta in _rutas():
        if ruta in publicas:
            continue
        camino, metodo = re.sub(r"{.*?}", "1", ruta[0]), ruta[1]
        assert cliente().request(metodo, camino, json={}).status_code == 401, ruta
        if ruta not in propias:
            # El gestor lleva las partidas y abre la pantalla de control. Nada de administración.
            suyas = ruta[0].startswith("/partidas") or ruta[0] == "/administrador"
            assert (gestor.request(metodo, camino, json={}).status_code == 403) is not suyas, ruta
        if ruta not in propias:
            assert jugador.request(metodo, camino, json={}).status_code == 403, ruta
            # La tesorera, los monederos y nada más.
            assert (tesorera.request(metodo, camino, json={}).status_code == 403) is not (ruta in de_monederos), ruta
        vistas += 1
    assert vistas == 47


def test_otra_persona_en_el_mismo_navegador(admin):
    """La pestaña de Ana no compra ni vota en nombre de Luis si ha entrado él en otra."""
    eva = alta(admin)
    sesion = entrar(eva["nombre"])
    assert sesion.get("/partida", headers={"x-usuario": str(eva["id"])}).status_code == 200
    assert sesion.get("/partida", headers={"x-usuario": str(eva["id"] + 1)}).status_code == 401


def test_motes(admin):
    motes = admin.get("/motes").json()
    assert {m["numero"] for m in motes} == set(range(1, 91)), "la migración los deja puestos"
    de = lambda n, lista: [m["nombre"] for m in lista if m["numero"] == n]
    assert de(15, motes) == ["la niña bonita"] and de(22, motes) == ["los dos patitos"]
    assert de(90, motes) == ["el abuelo", "el más viejo del saco"]
    # Sin entrar se leen para los cartones de papel: números, motes y sus distracciones. Nada más.
    sueltos = cliente().get("/motes/papel").json()
    assert sueltos.pop("distracciones") == {"22": ["patos"]}
    assert len(sueltos) == 90 and sueltos["15"] == ["la niña bonita"] and sueltos["4"] == de(4, motes)
    r = admin.post("/motes", json={"numero": 15, "nombre": "  la   guapa "})
    assert r.status_code == 201 and de(15, r.json()) == ["la niña bonita", "la guapa"]
    nuevo = r.json()[[m["nombre"] for m in r.json()].index("la guapa")]["id"]
    assert admin.post("/motes", json={"numero": 15, "nombre": "LA GUAPA"}).status_code == 409
    assert admin.put(f"/motes/{nuevo}", json={"nombre": "La Niña Bonita"}).status_code == 409
    assert admin.put(f"/motes/{nuevo}", json={"nombre": " "}).status_code == 409
    assert admin.put(f"/motes/{nuevo}", json={"nombre": "x" * 41}).status_code == 409
    assert admin.post("/motes", json={"numero": 91, "nombre": "x"}).status_code == 422
    assert de(15, admin.put(f"/motes/{nuevo}", json={"nombre": "La guapa"}).json())[1] == "La guapa"
    # La distracción: solo los patitos traen una. Cambiar el nombre sin decir nada de ella la conserva.
    assert [(m["nombre"], m["distraccion"]) for m in motes if m["distraccion"]] == [("los dos patitos", "patos")]
    con = lambda r: next(m["distraccion"] for m in r.json() if m["id"] == nuevo)
    ruta = f"/motes/{nuevo}"
    assert con(admin.put(ruta, json={"nombre": "La guapa", "distraccion": "patos"})) == "patos"
    assert con(admin.put(ruta, json={"nombre": "Guapa"})) == "patos"
    assert con(admin.put(ruta, json={"nombre": "Guapa", "distraccion": None})) is None
    for mala in ("", "../patos", "Patos", "patos\n", "x" * 31):
        assert admin.put(ruta, json={"nombre": "Guapa", "distraccion": mala}).status_code == 422
    r = admin.post("/motes", json={"numero": 16, "nombre": "de prueba", "distraccion": "patos"}).json()
    assert cliente().get("/motes/papel").json()["distracciones"]["16"] == [None, "patos"], "en el orden de los motes"
    otro = next(m for m in r if m["nombre"] == "de prueba")
    assert otro["distraccion"] == "patos" and admin.delete(f"/motes/{otro['id']}").status_code == 200
    assert admin.delete(f"/motes/{nuevo}").json() == motes
    assert admin.delete(f"/motes/{nuevo}").status_code == 404


def _wav(segundos=1.0, canales=1, ritmo=24000):
    fichero = io.BytesIO()
    with wave.open(fichero, "wb") as w:
        w.setnchannels(canales)
        w.setsampwidth(2)
        w.setframerate(ritmo)
        w.writeframes(b"\x01\x02" * int(segundos * ritmo) * canales)
    return fichero.getvalue()


def _poner(admin, clave, audio, toma=None, mote=None):
    return admin.post(
        f"/voz/{clave}?toma={toma or uuid4()}" + (f"&mote={mote}" if mote else ""),
        content=audio, headers={"content-type": "audio/wav"},
    )


def test_cada_grabacion_con_su_mote(admin):
    motes = admin.get("/motes").json()
    cama, gato = [m["id"] for m in motes if m["numero"] == 4]
    nina = next(m["id"] for m in motes if m["numero"] == 15)
    una = _poner(admin, "4", _wav(), mote=cama).json()["4"][0]
    assert una == {"id": una["id"], "mote_id": cama, "mote": "la cama"}
    assert _poner(admin, "4", _wav(), mote=nina).status_code == 404, "el mote es de otro número"
    assert _poner(admin, "linea", _wav(), mote=cama).status_code == 404
    assert _poner(admin, "4", _wav(), mote=2**31 - 1).status_code == 404
    # Las que no se sabe cuál dicen: se oyen y se dice.
    suelta = _poner(admin, "4", _wav()).json()["4"][1]
    assert suelta["mote_id"] is None and suelta["mote"] is None
    ruta = f"/voz/{suelta['id']}"
    assert admin.put(ruta, json={"mote_id": nina}).status_code == 404
    assert admin.put(ruta, json={"mote_id": None}).status_code == 422
    assert [g["mote"] for g in admin.put(ruta, json={"mote_id": gato}).json()["4"]] == ["la cama", "la casita del gato"]
    assert cliente().put(ruta, json={"mote_id": cama}).status_code == 401
    # El tope es por mote.
    for _ in range(9):
        assert _poner(admin, "4", _wav(), mote=cama).status_code == 201
    assert _poner(admin, "4", _wav(), mote=cama).status_code == 409
    assert admin.put(ruta, json={"mote_id": cama}).status_code == 409
    assert admin.put(ruta, json={"mote_id": gato}).status_code == 200, "repetir no falla"
    # Quitar el mote no borra la grabación.
    nuevo = next(m["id"] for m in admin.post("/motes", json={"numero": 4, "nombre": "de paso"}).json() if m["nombre"] == "de paso")
    assert admin.put(ruta, json={"mote_id": nuevo}).status_code == 200
    assert admin.delete(f"/motes/{nuevo}").status_code == 200
    todas = cliente().get("/voz").json()["4"]
    assert next(g for g in todas if g["id"] == suelta["id"])["mote_id"] is None and len(todas) == 11
    for g in todas:
        assert admin.delete(f"/voz/{g['id']}").status_code == 200
    assert admin.delete(ruta).status_code == 404 and admin.put(ruta, json={"mote_id": cama}).status_code == 404


def test_voz_propia(admin):
    poner = lambda *a: _poner(admin, *a)

    assert cliente().get("/voz").json() == {}
    buena, otra, toma = _wav(), _wav(2), uuid4()
    primera = poner("15", buena, toma).json()["15"]
    assert poner("15", buena, toma).json() == {"15": primera}, "repetir el envío no la duplica"
    dos = poner("15", otra).json()["15"]
    assert len(dos) == 2 and dos[0] == primera[0]
    dos = [g["id"] for g in dos]
    r = cliente().get(f"/voz/{dos[0]}.wav")
    assert r.content == buena and r.headers["content-type"] == "audio/wav"
    assert "immutable" in r.headers["cache-control"]
    assert cliente().get(f"/voz/{dos[1]}.wav").content == otra
    assert cliente().get("/voz").headers["cache-control"] == "no-store"
    for mala in (b"hola", b"", _wav(0.1), _wav(11), _wav(canales=2), buena[:-1000], buena[:30], b"x" * 1_000_001):
        assert poner("15", mala).status_code in (409, 422), len(mala)
    for clave in ("0", "91", "015", "hola"):
        assert poner(clave, buena).status_code == 404
    for _ in range(8):
        assert poner("15", buena).status_code == 201
    assert poner("15", buena).status_code == 409, "tope de 10"
    todas = poner("bingook", buena).json()
    assert set(todas) == {"15", "bingook"} and len(todas["15"]) == 10
    for ident in todas["15"] + todas["bingook"]:
        assert admin.delete(f"/voz/{ident['id']}").status_code == 200
    assert admin.delete(f"/voz/{dos[0]}").status_code == 404
    assert cliente().get("/voz").json() == {} and cliente().get(f"/voz/{dos[0]}.wav").status_code == 404


def _rutas():
    from rutas import acceso, administracion, grabaciones, juego, mensajes, motes

    for r in [
        *acceso.rutas.routes, *administracion.rutas.routes, *administracion.propias.routes,
        *administracion.monederos.routes,
        *juego.rutas.routes, *mensajes.rutas.routes, *motes.rutas.routes,
        *grabaciones.rutas.routes,
    ]:
        for metodo in r.methods:
            yield r.path, metodo


def test_entrar_salir_y_cookie(admin):
    r = cliente().post("/sesion", json={"nombre": f"  {admin.nombre.upper()} ", "pin": PIN})
    galleta = r.headers["set-cookie"].lower()
    assert all(x in galleta for x in ("httponly", "secure", "samesite=strict"))
    assert r.json()["es_administrador"] is True
    otra = entrar(admin.nombre)
    ficha = dict(otra.cookies)
    assert otra.delete("/sesion").status_code == 204
    assert cliente().get("/yo", cookies=ficha).status_code == 401
    assert admin.get("/yo").status_code == 200


def test_cinco_fallos_bloquean_y_el_administrador_desbloquea(admin):
    eva = alta(admin)
    c = cliente()
    for _ in range(5):
        r = c.post("/sesion", json={"nombre": eva["nombre"], "pin": "111222"})
        assert (r.status_code, r.json()["detail"]) == (401, TEXTO_FALLO)
    r = c.post("/sesion", json={"nombre": eva["nombre"], "pin": PIN})
    assert (r.status_code, r.json()["detail"]) == (401, TEXTO_FALLO)
    assert admin.put(f"/usuarios/{eva['id']}/pin", json={"pin": "730164"}).status_code == 204
    entrar(eva["nombre"], "730164")
    r = c.post("/sesion", json={"nombre": "Nadie", "pin": PIN})
    assert r.json()["detail"] == TEXTO_FALLO


@pytest.mark.parametrize(
    "pin", ["12345", "1234567", "abcdef", "١٢٣٤٥٧", "111111", "123456", "987654", "890123", "121212", "123123"]
)
def test_pin_no_admitido(admin, pin):
    assert admin.post("/usuarios", json={"nombre": "Zoe", "whatsapp": MOVIL, "pin": pin}).status_code == 409


def test_el_pin_no_queda_en_claro(motor, admin):
    alta(admin)
    with motor.connect() as c:
        huellas = c.scalars(text("SELECT huella_pin FROM credenciales_usuario")).all()
    assert all(h.startswith("scrypt$") and PIN not in h.split("$")[0] for h in huellas)
    assert len(set(huellas)) == len(huellas)


def test_cambiar_mi_pin_cierra_lo_demas(admin):
    eva = alta(admin)
    uno, dos = entrar(eva["nombre"]), entrar(eva["nombre"])
    r = uno.post("/yo/pin", json={"pin_actual": "000111", "pin_nuevo": "730164"})
    assert r.status_code == 409
    r = uno.post("/yo/pin", json={"pin_actual": PIN, "pin_nuevo": "730164"})
    assert r.status_code == 204
    assert (uno.get("/yo").status_code, dos.get("/yo").status_code) == (200, 401)


def test_altas_y_cambios(admin):
    eva = alta(admin, nombre=f"  Eva   {uuid4().hex[:6]} ", descripcion=" Prima de  José ")
    assert "  " not in eva["nombre"] and eva["descripcion"] == "Prima de José"
    r = admin.post("/usuarios", json={"nombre": eva["nombre"].upper(), "whatsapp": MOVIL, "pin": PIN})
    assert (r.status_code, r.json()["detail"]) == (409, "Ese usuario ya existe.")
    assert admin.post("/usuarios", json={"nombre": "a\u0000b", "whatsapp": MOVIL, "pin": PIN}).status_code == 409

    jugador = entrar(eva["nombre"])
    cambio = {"nombre": eva["nombre"], "whatsapp": MOVIL, "descripcion": "",
              "es_administrador": False, "activo": False}
    assert admin.put(f"/usuarios/{eva['id']}", json=cambio).json()["activo"] is False
    assert jugador.get("/yo").status_code == 401
    r = cliente().post("/sesion", json={"nombre": eva["nombre"], "pin": PIN})
    assert "desactivado" in r.json()["detail"]

    yo = admin.get("/yo").json()
    for mal in ({"activo": False}, {"es_administrador": False}):
        datos = {"nombre": yo["nombre"], "whatsapp": MOVIL, "es_administrador": True, "activo": True} | mal
        assert admin.put(f"/usuarios/{yo['id']}", json=datos).status_code == 409
    assert admin.put("/usuarios/999999", json=cambio).status_code == 404


def test_puerta_de_la_pantalla_de_control(admin):
    assert admin.get("/administrador").status_code == 204


def test_dinero(admin):
    eva = alta(admin)
    base = f"/usuarios/{eva['id']}"
    clave = str(uuid4())
    for _ in range(2):
        r = admin.post(f"{base}/bizum", json={"importe": "20.50", "clave": clave, "concepto": "Lunes"})
        assert r.json()["saldo_posterior"] == "20.50"
    r = admin.post(f"{base}/retirada", json={"importe": "30", "clave": str(uuid4())})
    assert (r.status_code, r.json()["detail"]) == (409, "No hay saldo suficiente.")
    assert admin.post(f"{base}/retirada", json={"clave": str(uuid4())}).status_code == 422
    r = admin.post(f"{base}/retirada", json={"importe": None, "clave": str(uuid4())})
    assert r.json()["importe"] == "20.50"
    r = admin.post(f"/movimientos/{r.json()['id']}/anular", json={"clave": str(uuid4())})
    assert r.json()["saldo_posterior"] == "20.50"

    datos = admin.get(f"{base}/movimientos").json()
    assert [x["tipo"] for x in datos["movimientos"]] == ["ANULA_SALIDA", "RETIRADA", "BIZUM"]
    assert [x["anulado"] for x in datos["movimientos"]] == [False, True, False]
    assert datos["movimientos"][2]["autor"] == admin.nombre
    assert datos["usuario"]["saldo"] == "20.50" and datos["hay_mas"] is False
    for malo in ("0", "-5", "1.005", "NaN", "Infinity", "hola", "1e30"):
        r = admin.post(f"{base}/bizum", json={"importe": malo, "clave": str(uuid4())})
        assert r.status_code in (409, 422), malo


def test_paginas_del_historico(admin):
    base = f"/usuarios/{alta(admin)['id']}"
    for _ in range(52):
        admin.post(f"{base}/bizum", json={"importe": "1", "clave": str(uuid4())})
    uno = admin.get(f"{base}/movimientos").json()
    dos = admin.get(f"{base}/movimientos?antes_de={uno['movimientos'][-1]['id']}").json()
    assert (len(uno["movimientos"]), uno["hay_mas"]) == (50, True)
    assert (len(dos["movimientos"]), dos["hay_mas"]) == (2, False)


def test_desde_otra_web_no(admin):
    r = admin.post("/usuarios", json={}, headers={"origin": "https://otra.test"})
    assert r.status_code == 403
    r = admin.post("/usuarios", json={}, headers={"origin": "https://bingo.test"})
    assert r.status_code == 422


def test_dos_administradores_no_se_quitan_el_rol_a_la_vez(motor, admin):
    for _ in range(8):
        with motor.begin() as c:
            c.execute(text("UPDATE usuarios SET es_administrador = false"))
        nombres = [f"Dos {uuid4().hex[:8]}" for _ in range(2)]
        with Session(motor) as s:
            ids = [crear_usuario(s, n, PIN, "600000000", es_administrador=True).id for n in nombres]
            s.commit()
        clientes = [entrar(n) for n in nombres]

        def quitar(i):
            datos = {"nombre": nombres[1 - i], "whatsapp": MOVIL, "es_administrador": False, "activo": True}
            return clientes[i].put(f"/usuarios/{ids[1 - i]}", json=datos).status_code

        with ThreadPoolExecutor(2) as hilos:
            codigos = sorted(hilos.map(quitar, range(2)))
        assert codigos in ([200, 401], [200, 403])
        with motor.connect() as c:
            assert c.scalar(text("SELECT count(*) FROM usuarios WHERE es_administrador")) == 1


def test_tesorero(admin, motor):
    luis, ana = alta(admin, email="l@x.es", descripcion="nota"), alta(admin)
    poner = lambda quien, **x: admin.put(f"/usuarios/{quien['id']}/tesorero", json={"activo": True} | x)
    assert entrar(luis["nombre"]).get("/yo").json()["bizum_a"] is None
    assert poner(ana).json()["tesorero"] is True
    assert poner(ana).status_code == 200  # repetir no pasa nada
    # Solo uno, y sin quitar a nadie por sorpresa.
    r = poner(luis)
    assert r.status_code == 409 and ana["nombre"] in r.json()["detail"]
    c = entrar(ana["nombre"])
    assert entrar(luis["nombre"]).get("/yo").json()["bizum_a"] == {"nombre": ana["nombre"], "whatsapp": "+34600000000"}

    fila = next(f for f in c.get("/usuarios").json()["usuarios"] if f["id"] == luis["id"])
    assert set(fila) == {"id", "nombre", "nombre_completo", "whatsapp", "tesorero", "activo", "codigo", "saldo"}
    assert set(c.get(f"/usuarios/{luis['id']}/movimientos").json()["usuario"]) == set(fila)

    ingreso = lambda quien, a: quien.post(f"/usuarios/{a['id']}/bizum", json={"clave": str(uuid4()), "importe": "10"})
    r = ingreso(c, luis)
    assert r.status_code == 200
    assert c.post(f"/movimientos/{r.json()['id']}/anular", json={"clave": str(uuid4())}).status_code == 200
    assert ingreso(c, luis).status_code == 200
    r = c.post(f"/usuarios/{luis['id']}/retirada", json={"clave": str(uuid4()), "importe": "4"})
    assert r.status_code == 200
    movimiento = c.get(f"/usuarios/{luis['id']}/movimientos").json()["movimientos"][0]
    assert (movimiento["autor"], movimiento["saldo_posterior"]) == (ana["nombre"], "6.00")

    # El suyo, no: ni meter, ni sacar, ni anular.
    suyo = ingreso(admin, ana).json()["id"]
    for r in (
        ingreso(c, ana), c.post(f"/usuarios/{ana['id']}/retirada", json={"clave": str(uuid4()), "importe": "1"}),
        c.post(f"/movimientos/{suyo}/anular", json={"clave": str(uuid4())}),
    ):
        assert r.status_code == 409 and "lo lleva el administrador" in r.json()["detail"]

    # Con el cargo no se la puede desactivar, y al relevarla deja de poder en la misma sesión.
    datos = {"nombre": ana["nombre"], "whatsapp": MOVIL, "es_administrador": False, "activo": False}
    assert "tesorero" in admin.put(f"/usuarios/{ana['id']}", json=datos).json()["detail"]
    assert poner(luis, releva_a=ana["id"]).status_code == 200
    assert ingreso(c, luis).status_code == 403
    with motor.connect() as x:
        assert x.scalar(text("SELECT count(*) FROM usuarios WHERE tesorero")) == 1
    assert admin.put(f"/usuarios/{luis['id']}/tesorero", json={"activo": False}).json()["tesorero"] is False


def test_la_base_impide_dos_tesoreros(motor):
    with Session(motor) as s:
        dos = [crear_usuario(s, f"T {uuid4().hex[:8]}", PIN, MOVIL) for _ in range(2)]
        for uno in dos:
            uno.tesorero = True
        with pytest.raises(IntegrityError, match="uq_usuarios_un_tesorero"):
            s.flush()


def test_entradas_raras_no_rompen(admin):
    r = cliente().post("/sesion", json={"nombre": "a\x00b", "pin": PIN})
    assert r.status_code == 422
    r = admin.post("/usuarios", json={}, headers={"origin": "http://[mal"})
    assert r.status_code == 403


def test_un_error_de_datos_no_repite_el_pin(admin):
    r = cliente().post("/sesion", json={"nombre": "Ana", "pin": 482915})
    assert r.status_code == 422 and PIN not in r.text


def test_mis_datos(admin):
    eva = alta(admin, nombre_completo="  Eva   Ruiz Gómez ", descripcion="Nota del jefe")
    assert eva["nombre_completo"] == "Eva Ruiz Gómez"
    ella = entrar(eva["nombre"])
    yo = ella.get("/yo").json()
    assert (yo["nombre_completo"], yo["whatsapp"], yo["email"]) == ("Eva Ruiz Gómez", "+34600000000", None)
    assert "descripcion" not in yo, "es la nota del administrador"
    mios = {"nombre_completo": "Eva Ruiz Peña", "whatsapp": "611 111 111", "email": "eva@example.com"}
    # Lo que no es suyo se ignora: ni usuario, ni rol, ni nota.
    r = ella.put("/yo", json=mios | {"nombre": "Otra", "es_administrador": True, "descripcion": "x", "activo": False})
    assert r.status_code == 200 and r.json()["whatsapp"] == "+34611111111"
    ahora = next(u for u in admin.get("/usuarios").json()["usuarios"] if u["id"] == eva["id"])
    assert ahora == eva | {"nombre_completo": "Eva Ruiz Peña", "whatsapp": "+34611111111", "email": "eva@example.com"}
    for mal in ({"whatsapp": ""}, {"whatsapp": "123"}, {"email": "eva"}, {"nombre_completo": "a" * 121}):
        assert ella.put("/yo", json=mios | mal).status_code == 409, mal
    assert ella.get("/yo").json()["nombre_completo"] == "Eva Ruiz Peña"
    assert ella.put("/yo", json=mios | {"nombre_completo": " "}).json()["nombre_completo"] is None
    assert "nombre_completo" not in ella.get("/partida").text


def test_whatsapp_obligatorio_y_email_opcional(admin, motor):
    datos = {"nombre": f"Nora {uuid4().hex[:6]}", "pin": PIN}
    for mal in ("", "  ", "12345", "912345678", "+34 912 345 678", "seis", "+0123456789", "+1"):
        r = admin.post("/usuarios", json=datos | {"whatsapp": mal})
        assert r.status_code == 409 and "WhatsApp" in r.json()["detail"], mal
    assert "WhatsApp" in admin.post("/usuarios", json=datos).json()["detail"]
    for mal in ("nora", "nora@", "a@b", "a b@c.es", "a@b..es", "<a@b.es>"):
        r = admin.post("/usuarios", json=datos | {"whatsapp": MOVIL, "email": mal})
        assert r.status_code == 409 and "correo" in r.json()["detail"], mal

    nora = admin.post("/usuarios", json=datos | {"whatsapp": "600 00-00 00"}).json()
    assert (nora["whatsapp"], nora["email"]) == ("+34600000000", None)
    cambio = {"nombre": nora["nombre"], "es_administrador": False, "activo": True}
    ruta = f"/usuarios/{nora['id']}"
    for escrito, guardado in (
        ("0034 700 000 000", "+34700000000"), ("+44 7700 900000", "+447700900000"),
    ):
        r = admin.put(ruta, json=cambio | {"whatsapp": escrito, "email": " nora@example.com "}).json()
        assert (r["whatsapp"], r["email"]) == (guardado, "nora@example.com")
    assert admin.put(ruta, json=cambio).status_code == 409
    # Son datos personales: un jugador no ve ni los de otros ni la lista.
    jugadora = entrar(nora["nombre"])
    assert jugadora.get("/usuarios").status_code == 403
    assert "whatsapp" not in jugadora.get("/partida").text
    # La base también lo exige.
    with Session(motor) as s, pytest.raises(IntegrityError):
        s.execute(text("INSERT INTO usuarios (nombre) VALUES ('Sin número')"))

# ===== FIN DEL ARCHIVO api/tests/test_api.py =====
