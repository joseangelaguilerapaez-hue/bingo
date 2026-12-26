"""
PIN de 6 cifras.

Un PIN tiene solo un millón de combinaciones: si alguien robara la base, probarlas todas
sería cuestión de horas. Por eso se sella con una clave que está en el servidor y no en la
base (BINGO_CLAVE_PIN) antes de derivarlo con scrypt.
"""

import hashlib
import hmac
import os
import re
import secrets

from servicios.errores import ErrorBingo

N, R, P = 2**14, 8, 1


def _clave() -> bytes:
    clave = os.getenv("BINGO_CLAVE_PIN", "")
    if len(clave) < 32:
        raise RuntimeError("BINGO_CLAVE_PIN debe tener 32 caracteres o más.")
    return clave.encode()


def _derivar(pin: str, sal: bytes) -> bytes:
    sello = hmac.new(_clave(), pin.encode(), hashlib.sha256).digest()
    return hashlib.scrypt(sello, salt=sal, n=N, r=R, p=P)


def comprobar_pin_admisible(pin: str) -> None:
    """Rechaza los PIN que cualquiera probaría primero."""
    if not re.fullmatch(r"[0-9]{6}", pin):
        raise ErrorBingo("El PIN debe tener 6 cifras.")
    pasos = {(int(b) - int(a)) % 10 for a, b in zip(pin, pin[1:])}
    if pasos in ({0}, {1}, {9}):
        raise ErrorBingo("Ese PIN es muy fácil de adivinar: evita cifras iguales o seguidas.")
    if pin[:2] * 3 == pin or pin[:3] * 2 == pin:
        raise ErrorBingo("Ese PIN es muy fácil de adivinar: evita repetir el mismo grupo.")


def huella_pin(pin: str) -> str:
    sal = secrets.token_bytes(16)
    return f"scrypt${sal.hex()}${_derivar(pin, sal).hex()}"


def pin_correcto(pin: str, huella: str | None) -> bool:
    """Sin huella tarda lo mismo: así no se distingue un nombre que no existe."""
    if huella is None:
        _derivar(pin, bytes(16))
        return False
    _, sal, esperado = huella.split("$")
    return hmac.compare_digest(_derivar(pin, bytes.fromhex(sal)), bytes.fromhex(esperado))

# ===== FIN DEL ARCHIVO api/servicios/pin.py =====
