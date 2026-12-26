"""API del bingo. Nginx la sirve bajo /api/, en la misma dirección que la web."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from rutas import acceso, administracion
from servicios.errores import ErrorBingo

app = FastAPI(title="Bingo", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def misma_web(peticion: Request, seguir):
    """Los cambios solo se aceptan desde la propia web del bingo; nada se guarda en caché."""
    origen = peticion.headers.get("origin")
    if peticion.method not in ("GET", "HEAD") and origen is not None:
        if origen.partition("://")[2] != peticion.headers.get("host"):
            return JSONResponse({"detail": "Origen no permitido."}, 403)
    respuesta = await seguir(peticion)
    respuesta.headers["Cache-Control"] = "no-store"
    return respuesta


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

# ===== FIN DEL ARCHIVO api/app.py =====
