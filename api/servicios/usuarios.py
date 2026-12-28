"""Alta, cambios, entrada y sesiones de los usuarios. Quien llama hace commit."""

import hashlib
import re
import secrets
import unicodedata
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from db.modelos import CredencialUsuario, SesionUsuario, Usuario
from servicios.errores import ErrorBingo, NoExiste
from servicios.monedero import crear_monedero
from servicios.pin import comprobar_pin_admisible, huella_pin, pin_correcto

FALLOS_MAXIMOS = 5
BLOQUEO = timedelta(minutes=15)
DURACION_SESION = timedelta(days=30)
# El mismo texto falle lo que falle: no revela qué nombres existen.
TEXTO_FALLO = "Usuario o PIN incorrectos. Tras 5 fallos hay que esperar 15 minutos."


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
    nombre = _limpiar(nombre, 60, "El usuario")
    if not nombre:
        raise ErrorBingo("Falta el usuario.")
    otro = sesion.scalar(select(Usuario.id).where(func.lower(Usuario.nombre) == func.lower(nombre)))
    if otro not in (None, salvo_id):
        raise ErrorBingo("Ese usuario ya existe.")
    return nombre


def _nombre_completo(texto: str | None) -> str | None:
    return _limpiar(texto, 120, "El nombre completo") or None


def _whatsapp(texto: str | None) -> str:
    """Lo deja como +34600000000. Sin prefijo se entiende que es español."""
    numero = re.sub(r"[\s().-]", "", unicodedata.normalize("NFKC", texto or ""))
    if not numero:
        raise ErrorBingo("Falta el número de WhatsApp.")
    if numero.startswith("00"):
        numero = "+" + numero[2:]
    elif not numero.startswith("+"):
        numero = "+34" + numero
    espanol = numero.startswith("+34")
    if not re.fullmatch(r"\+34[67][0-9]{8}" if espanol else r"\+[1-9][0-9]{7,14}", numero):
        raise ErrorBingo(
            "El WhatsApp no es válido. Escribe el móvil, como 600 000 000,"
            " o con su prefijo si es de otro país."
        )
    return numero


def _email(texto: str | None) -> str | None:
    correo = _limpiar(texto, 254, "El correo")
    if correo and not re.fullmatch(r"[^\s@<>,;]+@[^\s@<>,;.]+(\.[^\s@<>,;.]+)+", correo):
        raise ErrorBingo("El correo no es válido.")
    return correo or None


def obtener_usuario(sesion: Session, usuario_id: int) -> Usuario:
    usuario = sesion.get(Usuario, usuario_id)
    if usuario is None:
        raise NoExiste("Ese usuario no existe.")
    return usuario


def crear_usuario(
    sesion, nombre, pin, whatsapp, email=None, descripcion=None, es_administrador=False,
    gestor_juego=False, nombre_completo=None,
) -> Usuario:
    comprobar_pin_admisible(pin)
    usuario = Usuario(
        nombre=_nombre_libre(sesion, nombre),
        nombre_completo=_nombre_completo(nombre_completo),
        whatsapp=_whatsapp(whatsapp),
        email=_email(email),
        descripcion=_limpiar(descripcion, 150, "La descripción") or None,
        es_administrador=es_administrador,
        gestor_juego=gestor_juego,
    )
    sesion.add(usuario)
    sesion.flush()
    sesion.add(CredencialUsuario(usuario_id=usuario.id, huella_pin=huella_pin(pin)))
    crear_monedero(sesion, usuario.id)
    return usuario


def cambiar_usuario(
    sesion, usuario_id, autor_id, nombre, whatsapp, email, descripcion, es_administrador, activo,
    gestor_juego=False, nombre_completo=None,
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
    if usuario.tesorero and not activo:
        raise ErrorBingo("Es el tesorero. Nombra antes a otro o quítale el cargo.")
    usuario.nombre = _nombre_libre(sesion, nombre, salvo_id=usuario_id)
    usuario.nombre_completo = _nombre_completo(nombre_completo)
    # A quien nunca lo tuvo se le puede desactivar sin inventarse uno.
    if activo or usuario.whatsapp or whatsapp.strip():
        usuario.whatsapp = _whatsapp(whatsapp)
    usuario.email = _email(email)
    usuario.descripcion = _limpiar(descripcion, 150, "La descripción") or None
    usuario.es_administrador = es_administrador
    usuario.gestor_juego = gestor_juego
    usuario.activo = activo
    if not activo:
        cerrar_sesiones(sesion, usuario_id)
    sesion.flush()
    return usuario


def tesorero(sesion: Session) -> Usuario | None:
    return sesion.scalar(select(Usuario).where(Usuario.tesorero))


def nombrar_tesorero(sesion: Session, usuario_id: int, activo: bool, releva_a: int | None) -> Usuario:
    """Solo hay uno: nombrar a otro quita al de antes, y hay que decir a quién se releva."""
    usuario = obtener_usuario(sesion, usuario_id)
    actual = sesion.scalar(
        select(Usuario).where(Usuario.tesorero).with_for_update().execution_options(populate_existing=True)
    )
    if not activo:
        usuario.tesorero = False
        sesion.flush()
        return usuario
    if actual is usuario:
        return usuario
    if (actual and actual.id) != releva_a:
        ahora = f"es {actual.nombre}" if actual else "no hay"
        raise ErrorBingo(f"El tesorero ha cambiado: ahora {ahora}. Cancela y vuelve a mirarlo.")
    if not usuario.activo:
        raise ErrorBingo("Ese usuario está desactivado.")
    if not usuario.whatsapp:
        raise ErrorBingo("Antes ponle el WhatsApp: es el número al que le harán los Bizum.")
    if actual:
        actual.tesorero = False
        sesion.flush()
    usuario.tesorero = True
    try:
        sesion.flush()
    except IntegrityError as fallo:  # dos administradores a la vez
        sesion.rollback()
        raise ErrorBingo("El tesorero acaba de cambiar. Cancela y vuelve a mirarlo.") from fallo
    return usuario


def cambiar_mis_datos(sesion: Session, usuario: Usuario, nombre_completo, whatsapp, email) -> None:
    """Lo que cada uno puede cambiar de sí mismo. El usuario, solo el administrador."""
    usuario.nombre_completo = _nombre_completo(nombre_completo)
    usuario.whatsapp = _whatsapp(whatsapp)
    usuario.email = _email(email)
    sesion.flush()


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
