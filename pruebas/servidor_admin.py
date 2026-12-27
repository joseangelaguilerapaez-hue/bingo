"""Sirve web/ y la API juntas, como hará Nginx, con un administrador «Jefe» (PIN 482915).

Uso: BINGO_DATABASE_URL=…_test BINGO_CLAVE_PIN=… python pruebas/servidor_admin.py
"""

import os
import pathlib
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "api"))

import uvicorn
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import app as api
from db.conexion import motor, url_base
from servicios.usuarios import crear_usuario

assert url_base().database.endswith("_test"), "Solo con una base *_test"
command.upgrade(Config(RAIZ / "api" / "alembic.ini"), "head")
with Session(motor()) as sesion:
    crear_usuario(sesion, "Jefe", "482915", "600000000", es_administrador=True)
    sesion.commit()

todo = FastAPI()


@todo.post("/adelantar")
def adelantar():
    """Solo para las pruebas: la cuenta atrás se acaba ya."""
    with Session(motor()) as sesion:
        sesion.execute(text("UPDATE partidas SET empieza_en = now() WHERE estado = 'ABIERTA'"))
        sesion.commit()


todo.mount("/api", api)
todo.mount("/", StaticFiles(directory=RAIZ / "web", html=True))
uvicorn.run(todo, host="127.0.0.1", port=int(os.environ.get("PUERTO", 8191)), log_level="warning")

# ===== FIN DEL ARCHIVO pruebas/servidor_admin.py =====
