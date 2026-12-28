"""API del bingo. Nginx la sirve bajo /api/, en la misma dirección que la web."""

import asyncio

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from db.conexion import A_LA_VEZ
from rutas import acceso, administracion, grabaciones, juego, mensajes, motes
from servicios.errores import ErrorBingo

app = FastAPI(title="Bingo", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def misma_web(peticion: Request, seguir):
    """Los cambios solo se aceptan desde la propia web del bingo; solo las grabaciones van a caché."""
    origen = peticion.headers.get("origin")
    if peticion.method not in ("GET", "HEAD") and origen is not None:
        if origen.partition("://")[2] != peticion.headers.get("host"):
            return JSONResponse({"detail": "Origen no permitido."}, 403)
    respuesta = await seguir(peticion)
    respuesta.headers.setdefault("Cache-Control", "no-store")
    return respuesta


class PorTurnos:
    """
    Sin esto, muchas peticiones a la vez se quedan unas con las conexiones y otras con los
    hilos, y la API se congela: un jugador podría provocarlo para que nadie más cantara.
    """

    def __init__(self, app):
        self.app = app
        self.turnos = None
        self.bucle = None

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        if self.bucle is not asyncio.get_running_loop():
            self.bucle, self.turnos = asyncio.get_running_loop(), asyncio.Semaphore(A_LA_VEZ)
        async with self.turnos:
            await self.app(scope, receive, send)


app.add_middleware(PorTurnos)


@app.exception_handler(ErrorBingo)
def error_bingo(_, error: ErrorBingo):
    return JSONResponse({"detail": str(error)}, error.codigo_http)


@app.exception_handler(IntegrityError)
def error_choque(_, error: IntegrityError):
    # Dos peticiones a la vez con lo mismo (por ejemplo, el mismo nombre).
    return JSONResponse({"detail": "No se ha podido guardar. Recarga y repite."}, 409)


@app.exception_handler(RequestValidationError)
def error_datos(_, error: RequestValidationError):
    # Sin repetir lo recibido: podría llevar un PIN.
    return JSONResponse({"detail": "Revisa los datos: hay algo que no es válido."}, 422)


@app.get("/salud")
def salud():
    return {"estado": "bien"}


app.include_router(acceso.rutas)
app.include_router(administracion.rutas)
app.include_router(administracion.monederos)
app.include_router(administracion.propias)
app.include_router(juego.rutas)
app.include_router(mensajes.rutas)
app.include_router(motes.rutas)
app.include_router(grabaciones.rutas)

# ===== FIN DEL ARCHIVO api/app.py =====
