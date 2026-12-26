"""Modelos del bingo. Importarlos todos aquí los registra para Alembic."""

from db.modelos.monedero import Monedero, MovimientoMonedero, TipoMovimiento
from db.modelos.usuario import CredencialUsuario, Usuario

__all__ = [
    "CredencialUsuario",
    "Monedero",
    "MovimientoMonedero",
    "TipoMovimiento",
    "Usuario",
]

# ===== FIN DEL ARCHIVO api/db/modelos/__init__.py =====
