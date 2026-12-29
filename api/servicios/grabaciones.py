"""Grabaciones con voz propia. Quien llama hace commit."""

import io
import wave
from uuid import UUID

from sqlalchemy import func, select

from db.modelos import Grabacion, Mote
from servicios.errores import ErrorBingo, NoExiste

FRASES = ("empezar", "seguir", "linea", "lineaok", "bingo", "bingook", "mal", "fin")
CLAVES = {*map(str, range(1, 91)), *FRASES}
TAMANO_MAXIMO = 1_000_000
MAXIMO = 10  # por mote o frase


def lista(sesion) -> dict[str, list[dict]]:
    """Qué hay grabado: las grabaciones de cada número, con el mote que dicen, y de cada frase."""
    todas: dict[str, list[dict]] = {}
    for clave, ident, mote_id, mote in sesion.execute(
        select(Grabacion.clave, Grabacion.id, Grabacion.mote_id, Mote.nombre)
        .outerjoin(Mote, Mote.id == Grabacion.mote_id).order_by(Grabacion.id)
    ):
        todas.setdefault(clave, []).append({"id": ident, "mote_id": mote_id, "mote": mote})
    return todas


def escuchar(sesion, grabacion_id: int) -> bytes:
    audio = sesion.scalar(select(Grabacion.audio).where(Grabacion.id == grabacion_id))
    if audio is None:
        raise NoExiste("Esa grabación ya no existe.")
    return audio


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


def _hueco(sesion, clave: str, mote_id: int | None) -> None:
    """El mote es de ese número y le cabe otra grabación."""
    if mote_id is not None:
        mote = sesion.get(Mote, mote_id)
        if mote is None or str(mote.numero) != clave:
            raise NoExiste("Ese mote ya no existe.")
    cuantas = select(func.count()).where(Grabacion.clave == clave, Grabacion.mote_id == mote_id)
    if sesion.scalar(cuantas) >= MAXIMO:
        raise ErrorBingo(f"Ya tiene {MAXIMO} grabaciones. Borra alguna para añadir otra.")


def guardar(
    sesion, clave: str, audio: bytes, toma: UUID, autor_id: int, mote_id: int | None = None
) -> None:
    if clave not in CLAVES:
        raise NoExiste("Ese número o frase no existe.")
    if sesion.scalar(select(Grabacion.id).where(Grabacion.toma == toma)):
        return  # se guardó, pero la respuesta no llegó
    _hueco(sesion, clave, mote_id)
    _comprobar(audio)
    sesion.add(Grabacion(clave=clave, audio=audio, toma=toma, autor_id=autor_id, mote_id=mote_id))


def _obtener(sesion, grabacion_id: int) -> Grabacion:
    grabacion = sesion.get(Grabacion, grabacion_id)
    if grabacion is None:
        raise NoExiste("Esa grabación ya no existe.")
    return grabacion


def poner_mote(sesion, grabacion_id: int, mote_id: int) -> None:
    grabacion = _obtener(sesion, grabacion_id)
    if grabacion.mote_id != mote_id:
        _hueco(sesion, grabacion.clave, mote_id)
        grabacion.mote_id = mote_id


def borrar(sesion, grabacion_id: int) -> None:
    sesion.delete(_obtener(sesion, grabacion_id))

# ===== FIN DEL ARCHIVO api/servicios/grabaciones.py =====
