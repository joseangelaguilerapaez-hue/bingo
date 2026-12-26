"""Alta, cambios, entrada y sesiones de los usuarios. Quien llama hace commit."""

import hashlib
import secrets
import unicodedata
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from db.modelos import CredencialUsuario, SesionUsuario, Usuario
from servicios.errores import ErrorBingo, NoExiste
from servicios.monedero import crear_monedero
from servicios.pin import comprobar_pin_admisible, huella_pin, pin_correcto

FALLOS_MAXIMOS = 5
BLOQUEO = timedelta(minutes=15)
DURACION_SESION = timedelta(days=30)
# El mismo texto falle lo que falle: no revela qué nombres existen.
TEXTO_FALLO = "Nombre o PIN incorrectos. Tras 5 fallos hay que esperar 15 minutos."


class AccesoDenegado(ErrorBingo):
    codigo_http = 401


def _limpiar(texto: str | None, maximo: int, campo: str) -> str:
    texto = " ".join(unicodedata.normalize("NFC", texto or "").split())
    if any(unicodedata.category(c).startswith("C") for c in texto):
        raise ErrorBingo(f"{campo} tiene caracteres no válidos.")
    if len(texto) > maximo:
        raise ErrorBingo(f"{campo} no puede pasar de {maximo} caracteres.")
    return texto


def _nombre_libre(sesion: Session, nombre: str, salvo_id: int | None = None) -> str:
    nombre = _limpiar(nombre, 60, "El nombre")
    if not nombre:
        raise ErrorBingo("Falta el nombre.")
    otro = sesion.scalar(select(Usuario.id).where(func.lower(Usuario.nombre) == func.lower(nombre)))
    if otro not in (None, salvo_id):
        raise ErrorBingo("Ya hay un usuario con ese nombre.")
    return nombre


def obtener_usuario(sesion: Session, usuario_id: int) -> Usuario:
    usuario = sesion.get(Usuario, usuario_id)
    if usuario is None:
        raise NoExiste("Ese usuario no existe.")
    return usuario


def crear_usuario(sesion, nombre, pin, descripcion=None, es_administrador=False) -> Usuario:
    comprobar_pin_admisible(pin)
    usuario = Usuario(
        nombre=_nombre_libre(sesion, nombre),
        descripcion=_limpiar(descripcion, 150, "La descripción") or None,
        es_administrador=es_administrador,
    )
    sesion.add(usuario)
    sesion.flush()
    sesion.add(CredencialUsuario(usuario_id=usuario.id, huella_pin=huella_pin(pin)))
    crear_monedero(sesion, usuario.id)
    return usuario


def cambiar_usuario(
    sesion, usuario_id, autor_id, nombre, descripcion, es_administrador, activo
) -> Usuario:
    # Bloqueados en orden: dos administradores no pueden quitarse el rol a la vez
    # y dejar el bingo sin ninguno.
    administradores = sesion.scalars(
        select(Usuario)
        .where(Usuario.es_administrador)
        .order_by(Usuario.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).all()
    if not any(a.id == autor_id and a.activo for a in administradores):
        raise AccesoDenegado("Ya no eres administrador.")
    usuario = obtener_usuario(sesion, usuario_id)
    if usuario_id == autor_id and not (es_administrador and activo):
        raise ErrorBingo("No puedes quitarte a ti mismo la administración ni desactivarte.")
    usuario.nombre = _nombre_libre(sesion, nombre, salvo_id=usuario_id)
    usuario.descripcion = _limpiar(descripcion, 150, "La descripción") or None
    usuario.es_administrador = es_administrador
    usuario.activo = activo
    if not activo:
        cerrar_sesiones(sesion, usuario_id)
    sesion.flush()
    return usuario


def poner_pin(sesion: Session, usuario_id: int, pin: str) -> None:
    """Cambia el PIN, quita el bloqueo y cierra las sesiones abiertas."""
    comprobar_pin_admisible(pin)
    obtener_usuario(sesion, usuario_id)
    credencial = sesion.get(CredencialUsuario, usuario_id, with_for_update=True)
    if credencial is None:
        credencial = CredencialUsuario(usuario_id=usuario_id)
        sesion.add(credencial)
    credencial.huella_pin = huella_pin(pin)
    credencial.intentos_fallidos = 0
    credencial.bloqueado_hasta = None
    credencial.fecha_cambio_pin = _ahora()
    cerrar_sesiones(sesion, usuario_id)


def comprobar_acceso(sesion: Session, nombre: str, pin: str) -> Usuario:
    """
    Devuelve el usuario o lanza AccesoDenegado.

    Quien llama debe confirmar también cuando falla: si no, los fallos no se contarían.
    """
    nombre = " ".join(unicodedata.normalize("NFC", nombre).split())
    fila = sesion.execute(
        select(Usuario, CredencialUsuario)
        .join(CredencialUsuario, CredencialUsuario.usuario_id == Usuario.id)
        .where(func.lower(Usuario.nombre) == func.lower(nombre))
        .with_for_update(of=CredencialUsuario)
    ).first()
    usuario, credencial = fila or (None, None)

    if credencial and credencial.bloqueado_hasta and credencial.bloqueado_hasta > _ahora():
        pin_correcto(pin, None)
        raise AccesoDenegado(TEXTO_FALLO)
    if not pin_correcto(pin, credencial.huella_pin if credencial else None):
        if credencial:
            credencial.intentos_fallidos += 1
            if credencial.intentos_fallidos >= FALLOS_MAXIMOS:
                credencial.intentos_fallidos = 0
                credencial.bloqueado_hasta = _ahora() + BLOQUEO
        raise AccesoDenegado(TEXTO_FALLO)
    if not usuario.activo:
        raise AccesoDenegado("Tu usuario está desactivado. Habla con el administrador.")
    credencial.intentos_fallidos = 0
    credencial.bloqueado_hasta = None
    return usuario


def abrir_sesion(sesion: Session, usuario_id: int) -> str:
    """Crea la sesión y devuelve el token de la cookie."""
    sesion.execute(delete(SesionUsuario).where(SesionUsuario.caduca_en <= _ahora()))
    token = secrets.token_urlsafe(32)
    sesion.add(
        SesionUsuario(
            huella_token=_huella(token), usuario_id=usuario_id, caduca_en=_ahora() + DURACION_SESION
        )
    )
    sesion.flush()
    return token


def usuario_de_sesion(sesion: Session, token: str | None) -> Usuario | None:
    if not token:
        return None
    return sesion.scalar(
        select(Usuario)
        .join(SesionUsuario, SesionUsuario.usuario_id == Usuario.id)
        .where(
            SesionUsuario.huella_token == _huella(token),
            SesionUsuario.caduca_en > _ahora(),
            Usuario.activo,
        )
    )


def cerrar_sesion(sesion: Session, token: str) -> None:
    sesion.execute(delete(SesionUsuario).where(SesionUsuario.huella_token == _huella(token)))


def cerrar_sesiones(sesion: Session, usuario_id: int) -> None:
    sesion.execute(delete(SesionUsuario).where(SesionUsuario.usuario_id == usuario_id))


def _huella(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _ahora() -> datetime:
    return datetime.now(timezone.utc)

# ===== FIN DEL ARCHIVO api/servicios/usuarios.py =====
