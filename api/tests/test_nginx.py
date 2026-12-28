"""El sitio de Nginx de verdad delante de una API de mentira: cada ruta tiene que llegar tal cual."""

import getpass
import http.client
import re
import shutil
import ssl
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

from app import app

SITIO = Path(__file__).resolve().parents[2] / "despliegue" / "nginx" / "bingo"
PUERTO, API = 18443, 18002


class _Eco(BaseHTTPRequestHandler):
    def _contesta(self):
        self.rfile.read(int(self.headers.get("content-length") or 0))
        texto = f"{self.command} {self.path}".encode()
        self.send_response(200)
        self.send_header("content-length", str(len(texto)))
        self.end_headers()
        self.wfile.write(texto)

    do_GET = do_POST = do_PUT = do_DELETE = _contesta

    def log_message(self, *_):
        pass


@pytest.fixture
def pedir(tmp_path):
    if not shutil.which("nginx") or not shutil.which("openssl"):
        pytest.skip("Falta nginx")
    subprocess.run(
        ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=x",
         "-keyout", tmp_path / "privkey.pem", "-out", tmp_path / "fullchain.pem"],
        check=True, capture_output=True,
    )
    sitio = SITIO.read_text()
    sitio = re.sub(r".*\[::\].*\n", "", sitio)
    sitio = re.sub(r"/etc/letsencrypt/live/[^/]+", str(tmp_path), sitio)
    sitio = sitio.replace("listen 80;", "listen 127.0.0.1:18080;")
    sitio = sitio.replace("listen 443 ssl", f"listen 127.0.0.1:{PUERTO} ssl").replace("127.0.0.1:8002", f"127.0.0.1:{API}")
    temporales = "".join(
        f"{t}_temp_path {tmp_path}/{t};" for t in ("client_body", "proxy", "fastcgi", "uwsgi", "scgi")
    )
    conf = tmp_path / "nginx.conf"
    conf.write_text(
        f"user {getpass.getuser()}; daemon off; pid {tmp_path}/pid; error_log {tmp_path}/error.log; events {{}}"
        f" http {{ access_log off; {temporales} {sitio} }}"
    )
    eco = ThreadingHTTPServer(("127.0.0.1", API), _Eco)
    threading.Thread(target=eco.serve_forever, daemon=True).start()
    nginx = subprocess.Popen(["nginx", "-e", tmp_path / "error.log", "-c", conf])

    def _pedir(metodo, camino, cuerpo=None):
        c = http.client.HTTPSConnection(
            "127.0.0.1", PUERTO, context=ssl._create_unverified_context(), timeout=5
        )
        c.request(metodo, camino, cuerpo)
        r = c.getresponse()
        return r.status, r.read().decode(errors="replace")

    try:
        for _ in range(50):
            try:
                _pedir("GET", "/api/salud")
                break
            except OSError:
                assert nginx.poll() is None, (tmp_path / "error.log").read_text()
                time.sleep(0.1)
        yield _pedir
    finally:
        nginx.terminate()
        nginx.wait(5)
        eco.shutdown()
        eco.server_close()


def test_todas_las_rutas_llegan_a_la_api(pedir):
    rutas = [
        (metodo.upper(), re.sub(r"{.*?}", "1", camino))
        for camino, metodos in app.openapi()["paths"].items() for metodo in metodos
    ]
    assert ("GET", "/voz") in rutas and len(rutas) > 40
    for metodo, camino in rutas:
        time.sleep(0.03)  # sin pasar del cupo de peticiones
        assert pedir(metodo, "/api" + camino) == (200, f"{metodo} {camino}")
    audio = b"x" * 900_000
    assert pedir("POST", "/api/voz/1?toma=a", audio) == (200, "POST /voz/1?toma=a")
    assert pedir("POST", "/api/motes", audio)[0] == 413

# ===== FIN DEL ARCHIVO api/tests/test_nginx.py =====
