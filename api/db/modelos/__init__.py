"""Modelos del bingo. Importarlos todos aquí los registra para Alembic."""

from db.modelos.grabacion import Grabacion
from db.modelos.mensaje import Mensaje, MensajeElegida, MensajeOpcion, MensajeUsuario
from db.modelos.monedero import Monedero, MovimientoMonedero, TipoMovimiento
from db.modelos.mote import Mote
from db.modelos.partida import (
    Acumulado, BolaPartida, Cante, Carton, Comprador, Despiste, MovimientoAcumulado, Partida,
    Pedido, Pesca, Tira,
)
from db.modelos.usuario import CredencialUsuario, SesionUsuario, Usuario

__all__ = [
    "Acumulado",
    "BolaPartida",
    "Cante",
    "Carton",
    "Comprador",
    "CredencialUsuario",
    "Despiste",
    "Grabacion",
    "Mensaje",
    "MensajeElegida",
    "MensajeOpcion",
    "MensajeUsuario",
    "Monedero",
    "Mote",
    "MovimientoAcumulado",
    "MovimientoMonedero",
    "Partida",
    "Pedido",
    "Pesca",
    "SesionUsuario",
    "TipoMovimiento",
    "Tira",
    "Usuario",
]

# ===== FIN DEL ARCHIVO api/db/modelos/__init__.py =====
