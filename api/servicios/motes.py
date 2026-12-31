"""Motes de las bolas. Quien llama hace commit."""

from sqlalchemy import func, select

from db.modelos import Mote
from servicios.errores import ErrorBingo, NoExiste
from servicios.usuarios import _limpiar


def lista(sesion) -> list[dict]:
    motes = sesion.scalars(select(Mote).order_by(Mote.numero, Mote.id))
    return [
        {"id": m.id, "numero": m.numero, "nombre": m.nombre, "distraccion": m.distraccion}
        for m in motes
    ]


def por_numero(sesion) -> dict[str, list[str] | dict]:
    """
    Los motes de cada número y, en «distracciones», las suyas en el mismo orden (los números que tengan alguna).

    Va así, y no dentro de cada mote, para que siga valiendo a las páginas que ya estaban abiertas.
    """
    motes: dict[str, list[str]] = {}
    dibujos: dict[str, list[str | None]] = {}
    for mote in lista(sesion):
        motes.setdefault(str(mote["numero"]), []).append(mote["nombre"])
        dibujos.setdefault(str(mote["numero"]), []).append(mote["distraccion"])
    return motes | {"distracciones": {n: d for n, d in dibujos.items() if any(d)}}


def _nombre(sesion, numero: int, texto: str, salvo_id: int | None = None) -> str:
    nombre = _limpiar(texto, 40, "El mote")
    if not nombre:
        raise ErrorBingo("Falta el mote.")
    otro = sesion.scalar(
        select(Mote.id).where(Mote.numero == numero, func.lower(Mote.nombre) == func.lower(nombre))
    )
    if otro not in (None, salvo_id):
        raise ErrorBingo(f"El {numero} ya tiene ese mote.")
    return nombre


def _obtener(sesion, mote_id: int) -> Mote:
    mote = sesion.get(Mote, mote_id)
    if mote is None:
        raise NoExiste("Ese mote ya no existe.")
    return mote


def crear(sesion, numero: int, texto: str, distraccion: str | None = None) -> None:
    nombre = _nombre(sesion, numero, texto)
    sesion.add(Mote(numero=numero, nombre=nombre, distraccion=distraccion))


def cambiar(sesion, mote_id: int, texto: str, **distraccion) -> None:
    """Sin «distraccion», se queda la que tenía. Con None, se quita."""
    mote = _obtener(sesion, mote_id)
    mote.nombre = _nombre(sesion, mote.numero, texto, mote.id)
    if "distraccion" in distraccion:
        mote.distraccion = distraccion["distraccion"]


def quitar(sesion, mote_id: int) -> None:
    sesion.delete(_obtener(sesion, mote_id))


def de_estas_bolas(sesion, partida_id: int, bolas: list[int]) -> dict[str, Mote]:
    """Con varios motes, toca uno en cada partida: el mismo en todas las pantallas."""
    if not bolas:
        return {}
    todos: dict[int, list[Mote]] = {}
    for mote in sesion.scalars(select(Mote).where(Mote.numero.in_(bolas)).order_by(Mote.id)):
        todos.setdefault(mote.numero, []).append(mote)
    return {str(n): motes[partida_id % len(motes)] for n, motes in todos.items()}

# ===== FIN DEL ARCHIVO api/servicios/motes.py =====
