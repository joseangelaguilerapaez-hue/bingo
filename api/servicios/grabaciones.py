"""Grabaciones con voz propia. Quien llama hace commit."""

import io
import wave
from datetime import datetime, timezone

from sqlalchemy import select

from db.modelos import Grabacion
from servicios.errores import ErrorBingo, NoExiste

FRASES = ("empezar", "seguir", "linea", "lineaok", "bingo", "bingook", "mal", "fin")
CLAVES = {*map(str, range(1, 91)), *FRASES}
TAMANO_MAXIMO = 1_000_000


def _version(fecha: datetime) -> str:
    return str(int(fecha.timestamp() * 1000))


def versiones(sesion) -> dict[str, str]:
    """Qué hay grabado. La versión cambia al volver a grabar: así nadie oye la antigua."""
    filas = sesion.execute(select(Grabacion.clave, Grabacion.grabada_en))
    return {clave: _version(fecha) for clave, fecha in filas}


def escuchar(sesion, clave: str) -> tuple[bytes, str]:
    fila = sesion.execute(
        select(Grabacion.audio, Grabacion.grabada_en).where(Grabacion.clave == clave)
    ).first()
    if fila is None:
        raise NoExiste("Eso no está grabado.")
    return fila.audio, _version(fila.grabada_en)


def _comprobar(audio: bytes) -> None:
    if len(audio) > TAMANO_MAXIMO:
        raise ErrorBingo("La grabación es demasiado larga.")
    try:
        with wave.open(io.BytesIO(audio)) as w:
            bien = w.getnchannels() == 1 and w.getsampwidth() == 2 and 8000 <= w.getframerate() <= 48000
            segundos = w.getnframes() / w.getframerate()
            entera = len(w.readframes(w.getnframes())) == w.getnframes() * 2
    except (wave.Error, EOFError, ZeroDivisionError) as fallo:
        raise ErrorBingo("La grabación no es válida. Repítela.") from fallo
    if not (bien and entera and 0.2 <= segundos <= 10):
        raise ErrorBingo("La grabación no es válida. Repítela.")


def guardar(sesion, clave: str, audio: bytes, autor_id: int) -> None:
    if clave not in CLAVES:
        raise NoExiste("Ese número o frase no existe.")
    _comprobar(audio)
    sesion.merge(Grabacion(
        clave=clave, audio=audio, autor_id=autor_id, grabada_en=datetime.now(timezone.utc)
    ))


def borrar(sesion, clave: str) -> None:
    grabacion = sesion.get(Grabacion, clave)
    if grabacion is None:
        raise NoExiste("Eso no está grabado.")
    sesion.delete(grabacion)

# ===== FIN DEL ARCHIVO api/servicios/grabaciones.py =====
