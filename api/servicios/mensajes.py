"""Mensajes: enviarlos, contestarlos y comunicar lo decidido. Quien llama hace commit."""

import unicodedata
from datetime import datetime, timezone

from sqlalchemy import and_, func, not_, or_, select
from sqlalchemy.orm import Session

from db.modelos import Mensaje, MensajeElegida, MensajeOpcion, MensajeUsuario, Usuario
from servicios.errores import ErrorBingo, NoExiste

INFORMATIVO, PREGUNTA, ENCUESTA = "INFORMATIVO", "PREGUNTA", "ENCUESTA"
MAXIMO_TEXTO = 500
MAXIMO_RESULTADO = 2000  # cabe la pregunta con el recuento de todas las respuestas
MAXIMO_OPCION = 60
MAXIMO_OPCIONES = 10
POR_PAGINA = 20
YA_ENVIADO = "Ya se había enviado antes de cambiarlo. Míralo en la lista de mensajes."

# Lo que a una persona le falta por ver o contestar.
PENDIENTE = or_(
    and_(Mensaje.tipo == INFORMATIVO, MensajeUsuario.leido_en.is_(None)),
    and_(Mensaje.tipo != INFORMATIVO, MensajeUsuario.respondido_en.is_(None)),
)


def enviar(
    sesion: Session, autor_id: int, clave, tipo: str, texto: str,
    opciones: list[str] = (), varias: bool = False, usuarios: list[int] | None = None,
) -> Mensaje:
    """Sin «usuarios», a todos los activos. Repetirlo con la misma clave no lo envía dos veces."""
    texto = _limpiar(texto, MAXIMO_TEXTO, "El mensaje")
    opciones = [_limpiar(o, MAXIMO_OPCION, "Cada respuesta", lineas=False) for o in opciones]
    if tipo == ENCUESTA:
        if not 2 <= len(opciones) <= MAXIMO_OPCIONES:
            raise ErrorBingo(f"La encuesta necesita entre 2 y {MAXIMO_OPCIONES} respuestas posibles.")
        if len({o.casefold() for o in opciones}) < len(opciones):
            raise ErrorBingo("Hay dos respuestas iguales.")
    elif opciones or varias:
        raise ErrorBingo("Solo las encuestas llevan respuestas posibles.")
    repetido = sesion.scalar(select(Mensaje).where(Mensaje.clave == clave))
    if repetido:
        return _el_mismo(sesion, repetido, tipo, texto, opciones, varias, usuarios)
    consulta = select(Usuario.id).where(Usuario.activo)
    if usuarios is not None:
        consulta = consulta.where(Usuario.id.in_(usuarios))
    destinatarios = sesion.scalars(consulta).all()
    if not destinatarios:
        raise ErrorBingo("Elige al menos a una persona.")
    if usuarios is not None and len(destinatarios) < len(set(usuarios)):
        raise ErrorBingo("Alguna de esas personas ya no está activa. Vuelve a elegirlas.")
    return _guardar(
        sesion, destinatarios, opciones,
        tipo=tipo, texto=texto, varias=varias, autor_id=autor_id, clave=clave,
    )


def comunicar_resultado(
    sesion: Session, mensaje_id: int, autor_id: int, clave, texto: str, contestados: int
) -> Mensaje:
    """
    Cierra la pregunta o la encuesta y cuenta lo decidido a los mismos que la recibieron.

    «contestados» son las respuestas que había al redactarlo: si ha llegado otra, el texto ya no vale.
    """
    texto = _limpiar(texto, MAXIMO_RESULTADO, "El mensaje")
    mensaje = _mensaje(sesion, mensaje_id, bloquear=True)
    repetido = sesion.scalar(select(Mensaje).where(Mensaje.clave == clave))
    if repetido:
        if (repetido.resultado_de_id, repetido.texto) != (mensaje_id, texto):
            raise ErrorBingo(YA_ENVIADO)
        return repetido
    if mensaje.tipo == INFORMATIVO:
        raise ErrorBingo("Un mensaje informativo no tiene resultado.")
    if sesion.scalar(select(Mensaje.id).where(Mensaje.resultado_de_id == mensaje_id)):
        raise ErrorBingo("El resultado ya se había comunicado.")
    ahora = sesion.scalar(
        select(func.count()).where(
            MensajeUsuario.mensaje_id == mensaje_id, MensajeUsuario.respondido_en.is_not(None)
        )
    )
    if ahora != contestados:
        raise ErrorBingo(
            "Ha contestado alguien más mientras lo escribías. Cancela y vuelve a abrirlo"
            " para ver el recuento nuevo."
        )
    destinatarios = sesion.scalars(
        select(Usuario.id)
        .join(MensajeUsuario, MensajeUsuario.usuario_id == Usuario.id)
        .where(MensajeUsuario.mensaje_id == mensaje_id, Usuario.activo)
    ).all()
    if not destinatarios:
        raise ErrorBingo("Ya no queda nadie activo a quien contárselo.")
    mensaje.cerrado_en = mensaje.cerrado_en or _ahora()
    return _guardar(
        sesion, destinatarios, [],
        tipo=INFORMATIVO, texto=texto, autor_id=autor_id, clave=clave, resultado_de_id=mensaje_id,
    )


def retirar(sesion: Session, mensaje_id: int) -> None:
    """Deja de aparecerles a los que faltan. Lo ya contestado se conserva."""
    mensaje = _mensaje(sesion, mensaje_id, bloquear=True)
    mensaje.cerrado_en = mensaje.cerrado_en or _ahora()


def leer(sesion: Session, mensaje_id: int, usuario_id: int) -> None:
    _, fila = _recibido(sesion, mensaje_id, usuario_id)
    fila.leido_en = fila.leido_en or _ahora()


def responder(
    sesion: Session, mensaje_id: int, usuario_id: int, respuesta: bool | None, opciones: list[int]
) -> None:
    mensaje, fila = _recibido(sesion, mensaje_id, usuario_id)
    elegidas = set(opciones)
    if mensaje.tipo == INFORMATIVO:
        raise ErrorBingo("Este mensaje no se contesta.")
    if mensaje.tipo == PREGUNTA and (respuesta is None or elegidas):
        raise ErrorBingo("Contesta sí o no.")
    if mensaje.tipo == ENCUESTA:
        posibles = set(
            sesion.scalars(select(MensajeOpcion.id).where(MensajeOpcion.mensaje_id == mensaje_id))
        )
        if respuesta is not None or not elegidas or not elegidas <= posibles:
            raise ErrorBingo("Elige una de las respuestas.")
        if len(elegidas) > 1 and not mensaje.varias:
            raise ErrorBingo("Solo se puede elegir una respuesta.")
    if fila.respondido_en:
        # Repetir lo mismo tras un corte no es un error.
        antes = set(sesion.scalars(
            select(MensajeElegida.opcion_id).where(
                MensajeElegida.mensaje_id == mensaje_id, MensajeElegida.usuario_id == usuario_id
            )
        ))
        if (fila.respuesta, antes) != (respuesta, elegidas):
            raise ErrorBingo("Ya habías contestado otra cosa, y vale la primera respuesta.")
        return
    if mensaje.cerrado_en:
        raise ErrorBingo("Ya se ha cerrado: no se puede contestar.")
    fila.respuesta = respuesta
    fila.respondido_en = _ahora()
    fila.leido_en = fila.leido_en or fila.respondido_en
    sesion.add_all(
        MensajeElegida(opcion_id=o, usuario_id=usuario_id, mensaje_id=mensaje_id) for o in elegidas
    )


def pendientes(sesion: Session, usuario_id: int) -> list[dict]:
    """Lo que tiene que ver o contestar, del más antiguo al más nuevo."""
    mensajes = sesion.scalars(
        select(Mensaje)
        .join(MensajeUsuario, MensajeUsuario.mensaje_id == Mensaje.id)
        .where(MensajeUsuario.usuario_id == usuario_id, Mensaje.cerrado_en.is_(None), PENDIENTE)
        .order_by(Mensaje.id)
        .limit(POR_PAGINA)
    ).all()
    return [
        {
            "id": m.id, "tipo": m.tipo, "texto": m.texto, "varias": m.varias,
            "opciones": [
                {"id": o.id, "texto": o.texto} for o in _opciones(sesion, m)
            ],
        }
        for m in mensajes
    ]


def lista(sesion: Session, antes_de: int | None = None) -> dict:
    """Para el administrador: los enviados, del más nuevo al más antiguo, y cuántos faltan."""
    consulta = (
        select(
            Mensaje,
            func.count(),
            func.count().filter(PENDIENTE, Usuario.activo),
            func.count().filter(not_(PENDIENTE)),
        )
        .join(MensajeUsuario, MensajeUsuario.mensaje_id == Mensaje.id)
        .join(Usuario, Usuario.id == MensajeUsuario.usuario_id)
        .group_by(Mensaje.id)
        .order_by(Mensaje.id.desc())
        .limit(POR_PAGINA + 1)
    )
    if antes_de:
        consulta = consulta.where(Mensaje.id < antes_de)
    filas = sesion.execute(consulta).all()
    return {
        "mensajes": [
            _resumen(m) | {"destinatarios": total, "faltan": faltan, "hechos": hechos}
            for m, total, faltan, hechos in filas[:POR_PAGINA]
        ],
        "hay_mas": len(filas) > POR_PAGINA,
    }


def detalle(sesion: Session, mensaje_id: int) -> dict:
    """Para el administrador: quién ha contestado qué y el texto propuesto para el resultado."""
    mensaje = _mensaje(sesion, mensaje_id)
    filas = sesion.execute(
        select(MensajeUsuario, Usuario)
        .join(Usuario, Usuario.id == MensajeUsuario.usuario_id)
        .where(MensajeUsuario.mensaje_id == mensaje_id)
        .order_by(func.lower(Usuario.nombre))
    ).all()
    opciones = _opciones(sesion, mensaje)
    elegidas: dict[int, set[int]] = {}
    for opcion_id, usuario_id in sesion.execute(
        select(MensajeElegida.opcion_id, MensajeElegida.usuario_id).where(
            MensajeElegida.mensaje_id == mensaje_id
        )
    ):
        elegidas.setdefault(opcion_id, set()).add(usuario_id)
    if mensaje.tipo == PREGUNTA:
        recuento = [
            (rotulo, [u.nombre for f, u in filas if f.respuesta is valor])
            for rotulo, valor in (("Sí", True), ("No", False))
        ]
    else:
        recuento = [
            (o.texto, [u.nombre for _, u in filas if u.id in elegidas.get(o.id, ())])
            for o in opciones
        ]
    informativo = mensaje.tipo == INFORMATIVO

    def hecho(fila):
        return bool(fila.leido_en if informativo else fila.respondido_en)

    def falta(fila, usuario):
        return usuario.activo and not hecho(fila)

    return _resumen(mensaje) | {
        "autor": sesion.get(Usuario, mensaje.autor_id).nombre,
        "varias": mensaje.varias,
        "destinatarios": len(filas),
        "faltan": sum(falta(*fila) for fila in filas),
        "hechos": sum(hecho(fila) for fila, _ in filas),
        "comunicado": sesion.scalar(
            select(Mensaje.id).where(Mensaje.resultado_de_id == mensaje_id)
        ) is not None,
        "recuento": [{"texto": texto, "nombres": nombres} for texto, nombres in recuento],
        "propuesta": None if informativo else _propuesta(mensaje.texto, recuento),
        "personas": [
            {
                "id": u.id, "nombre": u.nombre, "whatsapp": u.whatsapp, "activo": u.activo,
                "falta": falta(f, u),
                "leido": f.leido_en and f.leido_en.isoformat(),
                "respondido": f.respondido_en and f.respondido_en.isoformat(),
                "respuesta": [texto for texto, nombres in recuento if u.nombre in nombres],
            }
            for f, u in filas
        ],
    }


def _propuesta(texto: str, recuento: list[tuple[str, list[str]]]) -> str:
    votos = [(rotulo, len(nombres)) for rotulo, nombres in recuento]
    maximo = max(n for _, n in votos)
    ganan = [rotulo for rotulo, n in votos if n == maximo]
    if not maximo:
        decidido = "No ha contestado nadie."
    elif len(ganan) == 1:
        decidido = f"Hemos decidido: {ganan[0]}."
    else:
        decidido = f"Ha habido empate: {', '.join(ganan[:-1])} y {ganan[-1]}."
    return "\n".join([texto, decidido, " · ".join(f"{rotulo}: {n}" for rotulo, n in votos)])


def _guardar(sesion, destinatarios, opciones, **campos) -> Mensaje:
    # En orden, como al cambiar los datos de un usuario: así no se bloquean entre sí.
    sesion.execute(
        select(Usuario.id)
        .where(Usuario.id.in_([campos["autor_id"], *destinatarios]))
        .order_by(Usuario.id)
        .with_for_update(read=True, key_share=True)
    )
    mensaje = Mensaje(**campos)
    sesion.add(mensaje)
    sesion.flush()
    sesion.add_all(MensajeUsuario(mensaje_id=mensaje.id, usuario_id=u) for u in destinatarios)
    sesion.add_all(
        MensajeOpcion(mensaje_id=mensaje.id, orden=i, texto=o) for i, o in enumerate(opciones, 1)
    )
    sesion.flush()
    return mensaje


def _el_mismo(sesion, mensaje, tipo, texto, opciones, varias, usuarios) -> Mensaje:
    """El que ya se envió con esa clave, si no se ha cambiado nada antes de repetir."""
    if usuarios is None:
        usuarios = sesion.scalars(select(Usuario.id).where(Usuario.activo))
    recibido = set(
        sesion.scalars(
            select(MensajeUsuario.usuario_id).where(MensajeUsuario.mensaje_id == mensaje.id)
        )
    )
    antes = (mensaje.tipo, mensaje.texto, mensaje.varias, recibido,
             [o.texto for o in _opciones(sesion, mensaje)])
    if antes != (tipo, texto, varias, set(usuarios), opciones):
        raise ErrorBingo(YA_ENVIADO)
    return mensaje


def _mensaje(sesion, mensaje_id: int, bloquear: bool = False) -> Mensaje:
    mensaje = sesion.get(Mensaje, mensaje_id, with_for_update=True if bloquear else None)
    if mensaje is None:
        raise NoExiste("Ese mensaje no existe.")
    return mensaje


def _recibido(sesion, mensaje_id: int, usuario_id: int) -> tuple[Mensaje, MensajeUsuario]:
    # Primero el mensaje: no puede cerrarse mientras se contesta. Quien no lo recibió, ni sabe que existe.
    mensaje = sesion.get(Mensaje, mensaje_id, with_for_update={"read": True})
    fila = mensaje and sesion.get(MensajeUsuario, (mensaje_id, usuario_id), with_for_update=True)
    if not fila:
        raise NoExiste("Ese mensaje no existe.")
    return mensaje, fila


def _opciones(sesion, mensaje: Mensaje) -> list[MensajeOpcion]:
    if mensaje.tipo != ENCUESTA:
        return []
    return sesion.scalars(
        select(MensajeOpcion)
        .where(MensajeOpcion.mensaje_id == mensaje.id)
        .order_by(MensajeOpcion.orden)
    ).all()


def _resumen(mensaje: Mensaje) -> dict:
    return {
        "id": mensaje.id,
        "tipo": mensaje.tipo,
        "texto": mensaje.texto,
        "enviado": mensaje.enviado_en.isoformat(),
        "cerrado": mensaje.cerrado_en and mensaje.cerrado_en.isoformat(),
    }


def _limpiar(texto: str, maximo: int, campo: str, lineas: bool = True) -> str:
    texto = unicodedata.normalize("NFC", texto)
    texto = "\n".join(" ".join(t.split()) for t in texto.splitlines()).strip()
    if not lineas:
        texto = " ".join(texto.split())
    # Los emojis compuestos llevan caracteres invisibles: solo se rechazan los de control.
    if any(unicodedata.category(c) in ("Cc", "Cs") and c != "\n" for c in texto):
        raise ErrorBingo(f"{campo} tiene caracteres no válidos.")
    if not texto:
        raise ErrorBingo(f"{campo} está sin escribir.")
    if len(texto) > maximo:
        raise ErrorBingo(f"{campo} no puede pasar de {maximo} caracteres.")
    return texto


def _ahora() -> datetime:
    return datetime.now(timezone.utc)

# ===== FIN DEL ARCHIVO api/servicios/mensajes.py =====
