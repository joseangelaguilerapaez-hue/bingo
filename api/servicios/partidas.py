"""
La partida: venta de cartones, números, cantes y premios. Reglas en docs/partidas.md.

Todo lo que cambia una partida la bloquea primero y después los monederos, siempre en ese
orden: así no hay dos cosas a la vez ni bloqueos cruzados. Quien llama hace commit.

Las cuentas de una partida cierran al céntimo:
    recaudado = premio_linea + premio_bingo + al_acumulado
"""

from datetime import datetime, timedelta, timezone
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from db.modelos import (
    Acumulado, BolaPartida, Cante, Carton, Comprador, Despiste, Monedero,
    MovimientoAcumulado, MovimientoMonedero, Partida, Pedido, Pesca, Tira, Usuario,
)
from servicios import monedero as m
from servicios.cartones import AZAR, POR_TIRA, bola_que_completa, le_faltan
from servicios.errores import ErrorBingo
from servicios.mensajes import pendientes
from servicios.motes import de_estas_bolas

MADRID = ZoneInfo("Europe/Madrid")
# Los que caben a la vez en la pantalla del móvil. Del siguiente en adelante, siempre en automático.
A_MANO = 3
# No es una regla del juego: solo evita que un error llene la base.
MAXIMO_CARTONES = 100
EN_MARCHA = ("EN_JUEGO", "PARADA", "ESPERA")
ACABADAS = ("TERMINADA", "CANCELADA")
CENTIMO = Decimal("0.01")
# El de siempre: el que sale puesto al abrir una partida y al que se piden los cartones de la siguiente.
PRECIO = Decimal("0.50")
# Candado para que un pedido no se cruce con la partida que se está abriendo.
CANDADO_PEDIDOS = 90_001
# Sin saber de una pantalla en este tiempo, ya no se espera a esa persona para cerrar la venta.
PRESENTE = timedelta(seconds=30)
CERO = Decimal("0.00")
# Lo que se propone para la línea y el acumulado mientras no haya otra partida en la que fijarse.
DE_FABRICA = (Decimal("0.15"), Decimal("0.10"))


def partida_actual(sesion: Session) -> Partida | None:
    """La que está sin acabar o, si no hay, la última."""
    return sesion.scalar(select(Partida).order_by(Partida.id.desc()).limit(1))


def acumulado(sesion: Session) -> Decimal:
    return sesion.scalar(select(Acumulado.saldo))


def por_repartir(partida: Partida) -> Decimal:
    return partida.recaudado - (partida.premio_linea or CERO) - partida.al_acumulado


def dinero_en_juego(sesion: Session) -> Decimal:
    """Lo cobrado en la partida sin acabar que todavía no se ha repartido."""
    partida = partida_actual(sesion)
    if partida is None or partida.estado in ACABADAS:
        return CERO
    return por_repartir(partida)


def _para_el_bingo(partida: Partida) -> tuple[Decimal, Decimal]:
    """De lo que queda por repartir, lo que toca al bingo y al acumulado. Sin línea, el bingo se la lleva."""
    resto = por_repartir(partida)
    aparte = min(partida.para_acumulado, resto)
    return resto - aparte, aparte


def premios(partida: Partida) -> dict[str, str]:
    """Lo que hay en juego. Cantada la línea, puede haber cambiado algo si la ganaron varios."""
    bingo, aparte = _para_el_bingo(partida)
    if partida.premio_linea is None:
        bingo -= partida.para_linea
    return {"linea": str(partida.para_linea), "bingo": str(bingo), "acumulado": str(aparte)}


def propuesta(sesion, partida: Partida) -> dict[str, str]:
    """El reparto de la última partida acabada, en proporción y de cartón en cartón."""
    ultima = sesion.scalar(
        select(Partida)
        .where(Partida.estado == "TERMINADA", Partida.para_linea.is_not(None), Partida.recaudado > 0)
        .order_by(Partida.id.desc()).limit(1)
    )
    partes = (
        (ultima.para_linea / ultima.recaudado, ultima.para_acumulado / ultima.recaudado)
        if ultima else DE_FABRICA
    )
    cartones = int(partida.recaudado / partida.precio_carton)
    linea, aparte = (
        int((cartones * x).quantize(Decimal(1), ROUND_HALF_UP)) for x in partes
    )
    linea = min(linea, max(cartones - 1, 0))
    aparte = min(aparte, max(cartones - 1 - linea, 0))
    return {
        "linea": str(linea * partida.precio_carton), "acumulado": str(aparte * partida.precio_carton)
    }


# --- Dirigir la partida -----------------------------------------------------------------------


def abrir(
    sesion, dirige_id, precio: Decimal, limite: int, segundos: int,
    minutos: int = 0, control: str | None = None, motes: bool = True,
    despistes: int = 3, segundos_pesca: int = 0, ayuda_pesca: bool = True,
    infografia_pesca: bool = True, distracciones: int = 1,
) -> Partida:
    """Abre la venta. Con «minutos», se cierra sola al pasar ese tiempo."""
    if precio != precio.quantize(CENTIMO) or not CERO < precio <= 100:
        raise ErrorBingo("El precio del cartón debe estar entre 0,01 y 100 euros.")
    sesion.execute(select(func.pg_advisory_xact_lock(CANDADO_PEDIDOS)))
    actual = partida_actual(sesion)
    if actual and actual.estado not in ACABADAS:
        raise ErrorBingo("Ya hay una partida abierta.")
    ahora = _ahora()
    empieza = ahora + timedelta(minutes=minutos) if minutos else None
    en_madrid = (empieza or ahora).astimezone(MADRID)
    dia = en_madrid.date()
    numero = 1 + (sesion.scalar(select(func.max(Partida.numero_dia)).where(Partida.dia == dia)) or 0)
    siguiente = 1 + (sesion.scalar(select(func.max(Partida.id))) or 0)
    partida = Partida(
        id=siguiente, codigo=f"PAR-{siguiente:04d}", dia=dia, numero_dia=numero,
        control=control, con_motes=motes, cada_distracciones=distracciones,
        limite_despistes=despistes,
        segundos_pesca=segundos_pesca, ayuda_pesca=ayuda_pesca,
        infografia_pesca=infografia_pesca,
        descripcion=f"{en_madrid:%d/%m/%Y %H:%M} · Partida {numero} del día", empieza_en=empieza,
        estado="ABIERTA", precio_carton=precio,
        limite_bolas=limite, segundos_espera=segundos, creada_por_id=dirige_id,
    )
    try:
        with sesion.begin_nested():
            sesion.add(partida)
    except IntegrityError as fallo:  # dos a la vez
        raise ErrorBingo("Ya hay una partida abierta.") from fallo
    _comprar_lo_pedido(sesion, partida)
    return partida


def cerrar_venta(sesion, partida_id) -> None:
    """Ya no se compra: se sabe lo recaudado y toca repartir los premios."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado == "REPARTO":  # ya la había cerrado la cuenta atrás
        return
    if partida.estado != "ABIERTA":
        raise ErrorBingo("La partida ya ha empezado.")
    if not partida.recaudado:
        raise ErrorBingo("Nadie ha comprado cartones todavía.")
    partida.estado, partida.empieza_en = "REPARTO", None


def empezar(
    sesion, partida_id, linea: Decimal, aparte: Decimal, control: str | None = None
) -> None:
    """Fija lo que se lleva la línea y lo que va al acumulado, y empieza. Lo demás es del bingo."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado == "ABIERTA":
        raise ErrorBingo("Antes de empezar hay que cerrar la venta.")
    if partida.estado != "REPARTO":
        raise ErrorBingo("La partida ya ha empezado.")
    if min(linea, aparte) < 0 or linea % partida.precio_carton or aparte % partida.precio_carton:
        raise ErrorBingo("Los premios tienen que ser múltiplos del precio del cartón.")
    if linea + aparte >= partida.recaudado:
        raise ErrorBingo("Los premios pasan de lo recaudado: tiene que quedar algo para el bingo.")
    partida.para_linea, partida.para_acumulado = linea, aparte
    partida.estado, partida.control = "EN_JUEGO", control


def aplazar(sesion, partida_id) -> None:
    """Un minuto más para comprar. Si no había cuenta atrás o la venta estaba cerrada, la pone."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado not in ("ABIERTA", "REPARTO"):
        raise ErrorBingo("La partida ya ha empezado.")
    partida.estado = "ABIERTA"
    partida.empieza_en = (partida.empieza_en or _ahora()) + timedelta(minutes=1)


def parar(sesion, partida_id, control: str | None = None) -> None:
    """Con «control», solo si esa pantalla es todavía la que canta: se está cerrando."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado == "EN_JUEGO" and control in (None, partida.control):
        partida.estado = "PARADA"


def seguir(sesion, partida_id, control: str | None = None) -> None:
    partida = _bloquear(sesion, partida_id)
    partida.control = control
    if partida.estado == "PARADA":
        partida.estado = "EN_JUEGO"
    elif partida.estado != "EN_JUEGO":
        raise ErrorBingo("Ahora no se puede seguir: mira en qué está la partida.")


def llevar_control(sesion, partida_id, control: str) -> None:
    """Desde ahora canta esa pantalla de control; las demás solo miran."""
    _bloquear(sesion, partida_id).control = control


def sacar_bola(sesion, partida_id, orden: int, control: str | None = None) -> None:
    """
    Saca el número que hace «orden» (el primero es el 1).

    Si ese ya había salido no saca otro: repetir tras un corte, o tener dos pantallas de
    control abiertas, no adelanta la partida.
    """
    partida = _bloquear(sesion, partida_id)
    if partida.control != control:
        return
    if partida.estado != "EN_JUEGO" or orden != len(partida.bolas) + 1:
        return
    # Los automáticos cantan aquí y no al salir el número: así se oye entero antes.
    if _cantan_solos(sesion, partida) or orden > 90:
        return
    quedan = sorted(set(range(1, 91)) - set(partida.bolas))
    partida.detalle.append(BolaPartida(orden=orden, numero=AZAR.choice(quedan)))
    sesion.flush()
    _pescan_solos(sesion, partida)


def cancelar(sesion, partida_id, dirige_id) -> None:
    """Devuelve el dinero de todos los cartones. Ya no se puede si se ha pagado la línea."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado in ACABADAS:
        raise ErrorBingo("Esa partida ya ha acabado.")
    if partida.premio_linea is not None or partida.estado == "ESPERA":
        raise ErrorBingo("Ya se ha cantado: la partida no se puede cancelar.")
    compras = sesion.execute(
        select(MovimientoMonedero.id)
        .where(MovimientoMonedero.partida_id == partida.id, MovimientoMonedero.tipo == "CARTONES")
        .order_by(MovimientoMonedero.monedero_id, MovimientoMonedero.id)
    ).scalars().all()
    for compra in compras:
        m.anular(
            sesion, compra, dirige_id, uuid4(), f"{partida.codigo} cancelada",
            desde_partida=True,
        )
    partida.recaudado = CERO  # se ha devuelto
    _acabar(partida, "CANCELADA")


def cerrar_sin_bingo(sesion, partida_id) -> None:
    """Han salido los 90 y nadie canta: lo que queda va entero al acumulado."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado not in ("EN_JUEGO", "PARADA") or len(partida.bolas) < 90:
        raise ErrorBingo("Solo se puede cerrar cuando han salido los 90 números.")
    if _cantan_solos(sesion, partida):
        return  # alguien en automático sí lo tenía
    _guardar_en_acumulado(sesion, partida, por_repartir(partida))
    _acabar(partida, "TERMINADA")


# --- Jugadores ----------------------------------------------------------------------------


def presentarse(sesion, usuario_id: int) -> None:
    """Su pantalla acaba de preguntar: tiene el juego abierto. Se apunta cada pocos segundos."""
    ahora = _ahora()
    visto = sesion.scalar(select(Comprador.visto_en).where(Comprador.usuario_id == usuario_id))
    if visto is None or ahora - visto > PRESENTE / 3:
        sesion.execute(
            insert(Comprador).values(usuario_id=usuario_id, visto_en=ahora)
            .on_conflict_do_update(index_elements=["usuario_id"], set_={"visto_en": ahora})
        )


def finalizar_compra(sesion, usuario_id: int, finalizada: bool) -> None:
    """Dice que ya no va a comprar más, o que se arrepiente. Vale también antes de abrirse la partida."""
    partida = partida_actual(sesion)
    if partida is not None and partida.estado not in ("ABIERTA", *ACABADAS):
        raise ErrorBingo("Ya no se venden cartones para esta partida.")
    cual = _la_que_se_compra(partida) if finalizada else None
    sesion.execute(
        insert(Comprador).values(usuario_id=usuario_id, finalizada=cual)
        .on_conflict_do_update(index_elements=["usuario_id"], set_={"finalizada": cual})
    )


def _la_que_se_compra(partida: Partida | None) -> int:
    """El id de la partida a la venta o, si no la hay, el que tendrá la siguiente."""
    if partida is None:
        return 1
    return partida.id + 1 if partida.estado in ACABADAS else partida.id


def _compradores(sesion, partida: Partida | None) -> list[dict]:
    """
    Cómo va la compra de cada uno: COMPRANDO, FINALIZADA o FUERA (ha cerrado el juego sin finalizar).

    Están los que tienen cartones (o los han pedido) y los que tienen el juego abierto. Quien dirige,
    solo si compra.
    """
    if partida is not None and partida.estado == "ABIERTA":
        cartones = dict(sesion.execute(
            select(Carton.usuario_id, func.count()).where(Carton.partida_id == partida.id)
            .group_by(Carton.usuario_id)
        ).tuples().all())
    else:
        cartones = dict(sesion.execute(
            select(Pedido.usuario_id, Pedido.cantidad).where(Pedido.fallo.is_(None))
        ).tuples().all())
    cual, desde = _la_que_se_compra(partida), _ahora() - PRESENTE
    lista = []
    for u, visto, finalizada in sesion.execute(
        select(Usuario, Comprador.visto_en, Comprador.finalizada)
        .outerjoin(Comprador, Comprador.usuario_id == Usuario.id)
        .where(Usuario.activo, or_(Usuario.id.in_(cartones), Comprador.visto_en > desde))
        .order_by(func.lower(Usuario.nombre))
    ):
        suyos, esta = cartones.get(u.id, 0), visto is not None and visto > desde
        if not suyos and (u.es_administrador or u.gestor_juego):
            continue
        lista.append({
            "nombre": u.nombre, "cartones": suyos,
            "compra": "FINALIZADA" if finalizada == cual else "COMPRANDO" if esta else "FUERA",
        })
    return lista


def pedir(sesion, usuario_id: int, cantidad: int) -> None:
    """Cartones para la próxima partida. No se cobran hasta que se abra. Pedir otra vez cambia el pedido."""
    sesion.execute(select(func.pg_advisory_xact_lock(CANDADO_PEDIDOS)))
    actual = partida_actual(sesion)
    if actual and actual.estado not in ACABADAS:
        raise ErrorBingo("Ya se ha abierto la partida: compra ahí tus cartones.")
    if not 1 <= cantidad <= MAXIMO_CARTONES:
        raise ErrorBingo(f"No caben más de {MAXIMO_CARTONES} cartones por persona.")
    saldo = sesion.scalar(select(Monedero.saldo).where(Monedero.usuario_id == usuario_id))
    if saldo < PRECIO * cantidad:
        raise ErrorBingo("No te llega el saldo.")
    pedido = sesion.get(Pedido, usuario_id) or Pedido(usuario_id=usuario_id)
    pedido.cantidad, pedido.precio, pedido.fallo = cantidad, PRECIO, None
    sesion.add(pedido)


def quitar_pedido(sesion, usuario_id: int) -> None:
    sesion.execute(select(func.pg_advisory_xact_lock(CANDADO_PEDIDOS)))
    sesion.execute(delete(Pedido).where(Pedido.usuario_id == usuario_id))


def _comprar_lo_pedido(sesion, partida: Partida) -> None:
    """Por orden de llegada. A quien no se le puede comprar no se le cobra nada, y se le dice por qué."""
    sesion.execute(delete(Pedido).where(Pedido.fallo.is_not(None)))  # avisos de otra partida
    for pedido in sesion.scalars(select(Pedido).order_by(Pedido.creado_en, Pedido.usuario_id)).all():
        if pedido.precio != partida.precio_carton:
            pedido.fallo = "PRECIO"
            continue
        try:
            with sesion.begin_nested():
                comprar(sesion, partida.id, pedido.usuario_id, pedido.cantidad, uuid4())
        except ErrorBingo:
            pedido.fallo = "SALDO"
        else:
            sesion.delete(pedido)
    # A quien no se le ha comprado, le toca decidir otra vez.
    sesion.flush()
    sesion.execute(
        update(Comprador).where(Comprador.usuario_id.in_(select(Pedido.usuario_id))).values(finalizada=None)
    )


def _repartir_cartones(
    sesion, partida_id: int, usuario_id: int, cantidad: int
) -> list[tuple[int, list[int]]]:
    """
    Cartones de la colección, al azar y con los números seguidos: (número, casillas).

    En una partida cada tira es de un solo jugador, y se le completa antes de darle otra: así, hasta
    con 6 cartones no repite ninguna bola, aunque los compre en varias veces.
    """
    usadas = dict(sesion.execute(
        select(Carton.numero, Carton.usuario_id)
        .where(Carton.partida_id == partida_id, Carton.numero.is_not(None))
    ).tuples().all())
    ocupadas = {_tira_de(n) for n in usadas}
    numeros = []
    for tira in {_tira_de(n) for n, de in usadas.items() if de == usuario_id}:
        libres = [n for n in _numeros_de(tira) if n not in usadas]
        numeros += _de_una_punta(libres, cantidad - len(numeros))
    faltan = cantidad - len(numeros)
    if faltan:
        nuevas = _tiras_al_azar(sesion, usuario_id, ocupadas, -(-faltan // POR_TIRA))
        numeros += _de_una_punta([n for t in nuevas for n in _numeros_de(t)], faltan)
    casillas = dict(sesion.execute(
        select(Tira.id, Tira.casillas).where(Tira.id.in_({_tira_de(n) for n in numeros}))
    ).tuples().all())
    dados = []
    for n in numeros:
        sitio = (n - 1) % POR_TIRA * 27
        dados.append((n, casillas[_tira_de(n)][sitio:sitio + 27]))
    return dados


def _tira_de(numero: int) -> int:
    return (numero - 1) // POR_TIRA + 1


def _numeros_de(tira: int) -> range:
    return range((tira - 1) * POR_TIRA + 1, tira * POR_TIRA + 1)


def _de_una_punta(numeros: list[int], cantidad: int) -> list[int]:
    """Los primeros o los últimos, al azar. Los que sobran quedan juntos para su próxima compra."""
    if cantidad <= 0:
        return []
    return AZAR.choice([numeros[:cantidad], numeros[-cantidad:]])


def _tiras_al_azar(sesion, usuario_id: int, ocupadas: set[int], cuantas: int) -> list[int]:
    """
    Tiras libres y, si se puede, seguidas. Primero las que ese jugador no ha tenido nunca y, cuando
    las haya tenido todas, las que hace más tiempo: a nadie le gusta que le vuelva su cartón de antes.
    """
    ultima_vez = {}
    for numero, cuando in sesion.execute(
        select(Carton.numero, Carton.partida_id)
        .where(Carton.usuario_id == usuario_id, Carton.numero.is_not(None))
    ):
        ultima_vez[_tira_de(numero)] = max(cuando, ultima_vez.get(_tira_de(numero), 0))
    libres = set(sesion.scalars(select(Tira.id))) - ocupadas
    if len(libres) < cuantas:
        raise ErrorBingo("No quedan bastantes cartones para esta partida.")

    def hace_menos(tiras):
        return max(ultima_vez.get(t, 0) for t in tiras)

    seguidas = [
        tiras for t in libres if libres.issuperset(tiras := range(t, t + cuantas))
    ]
    if seguidas:
        return list(min(seguidas, key=lambda tiras: (hace_menos(tiras), AZAR.random())))
    return sorted(libres, key=lambda t: (hace_menos([t]), AZAR.random()))[:cuantas]


def comprar(sesion, partida_id, usuario_id: int, cantidad: int, clave: UUID) -> None:
    partida = _bloquear(sesion, partida_id)
    guardado = sesion.scalar(
        select(MovimientoMonedero.importe)
        .join(Monedero, Monedero.id == MovimientoMonedero.monedero_id)
        .where(
            MovimientoMonedero.clave_operacion == clave,
            MovimientoMonedero.partida_id == partida.id,
            MovimientoMonedero.tipo == "CARTONES",
            Monedero.usuario_id == usuario_id,
        )
    )
    if guardado is not None:  # la misma pulsación, repetida
        if guardado != partida.precio_carton * cantidad:
            raise ErrorBingo("Tu compra anterior sí se guardó. Mira tus cartones.")
        return
    if partida.estado != "ABIERTA":
        raise ErrorBingo("Ya no se venden cartones para esta partida.")
    tiene = len(cartones_de(sesion, partida.id, usuario_id))
    if not 1 <= cantidad <= MAXIMO_CARTONES - tiene:
        raise ErrorBingo(f"No caben más de {MAXIMO_CARTONES} cartones por persona.")
    movimiento = m.cobrar_cartones(
        sesion, _monedero_id(sesion, usuario_id), partida.precio_carton * cantidad, clave,
        f"{partida.codigo}: {cantidad} {'cartón' if cantidad == 1 else 'cartones'}",
        partida_id=partida.id,
    )
    partida.recaudado += movimiento.importe
    for i, (numero, casillas) in enumerate(_repartir_cartones(sesion, partida.id, usuario_id, cantidad)):
        sesion.add(Carton(
            partida_id=partida.id, usuario_id=usuario_id, movimiento_id=movimiento.id,
            numero=numero, casillas=casillas, automatico=tiene + i >= A_MANO,
        ))
    # Si se le estaba avisando de que su pedido no se compró, ya no hace falta.
    sesion.execute(delete(Pedido).where(Pedido.usuario_id == usuario_id, Pedido.fallo.is_not(None)))
    sesion.flush()


def cantar(sesion, partida_id, usuario_id: int, tipo: str) -> bool:
    """Comprueba el cante. Si es bueno, abre la espera para que canten los demás."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado in ACABADAS:
        raise ErrorBingo("La partida ya ha terminado.")
    if partida.estado in ("ABIERTA", "REPARTO"):
        raise ErrorBingo("La partida no ha empezado.")
    if tipo == "LINEA" and partida.premio_linea is not None:
        raise ErrorBingo("La línea ya está cantada.")
    if partida.estado == "ESPERA" and partida.espera_tipo != tipo:
        raise ErrorBingo("Espera un momento: se está comprobando otro cante.")

    bola = len(partida.bolas)
    anterior = sesion.scalar(
        select(Cante).where(
            Cante.partida_id == partida.id, Cante.usuario_id == usuario_id, Cante.tipo == tipo,
            Cante.bola == bola,
        )
    )
    if anterior is not None:
        return anterior.correcto
    cartones = _cartones(sesion, partida.id, usuario_id)
    if not cartones:
        raise ErrorBingo("No tienes cartones en esta partida.")
    # Solo cuentan los cartones con los que dijo a tiempo que pescaba.
    completa = _completan(sesion, partida, tipo, cartones)
    if completa is None:
        _avisar_si_no_lo_dijo(sesion, partida, tipo, cartones)
    _apuntar_cante(sesion, partida, usuario_id, tipo, completa)
    if completa is not None:
        _cantan_solos(sesion, partida)
    return completa is not None


def _avisar_si_no_lo_dijo(sesion, partida: Partida, tipo: str, cartones: list[Carton]) -> None:
    """Lo tiene, pero en un cartón con el que no pescaba: se le explica y no cuenta como cante malo."""
    lo_tienen = [
        i for i, c in enumerate(cartones)
        if bola_que_completa(tipo, [c.casillas], partida.bolas) is not None
    ]
    if not lo_tienen:
        return
    dichos = _dichos(sesion, partida, tipo)
    tarde = [i for i in lo_tienen if cartones[i].id in dichos]
    i = (tarde or lo_tienen)[0]
    cual = f"el cartón Nº {cartones[i].numero or i + 1}"
    que = f"Tienes {'la línea' if tipo == 'LINEA' else 'el bingo'} en {cual}, pero"
    if partida.estado == "ESPERA":  # no sale otro número antes de repartir
        raise ErrorBingo(
            f"{que} no dijiste a tiempo que pescabas con él: pierdes el turno y otro se ha adelantado."
        )
    if tarde:
        raise ErrorBingo(
            f"{que} has dicho tarde que pescabas con él: podrás cantar cuando salga el número siguiente."
        )
    raise ErrorBingo(
        f"{que} no habías dicho que pescabas con él. Pulsa su botón «Estoy pescando» y canta"
        " cuando salga el número siguiente."
    )


def pescar(sesion, partida_id, usuario_id: int, cual: int, vistas: int) -> dict:
    """
    El jugador dice que a un cartón (0, 1, 2… en el orden de compra) le falta un solo número.

    Es obligatorio antes de cantar con ese cartón, y solo vale para ese.
    «vistas» son los números que tenía delante al pulsar: si justo entonces ha salido otro que
    su pantalla aún no enseñaba, lo ha dicho a tiempo.
    """
    partida = _bloquear(sesion, partida_id)
    if partida.estado not in EN_MARCHA:
        raise ErrorBingo("Ahora no se está jugando.")
    cartones = _cartones(sesion, partida.id, usuario_id)[cual:cual + 1]
    if not cartones:
        raise ErrorBingo("No tienes ese cartón en esta partida.")
    carton, casillas = cartones[0], [cartones[0].casillas]
    bola = len(partida.bolas)
    tipos = _en_juego(partida)
    if vistas == bola - 1 and any(
        any(le_faltan(t, casillas, partida.bolas[:vistas])) for t in tipos
    ):
        bola = vistas
    pesca = nueva = False
    for tipo in tipos:
        numeros, completo = le_faltan(tipo, casillas, partida.bolas[:bola])
        if numeros or completo:
            pesca = True
            dichos = _dichos(sesion, partida, tipo)
            nueva |= _apuntar_pesca(sesion, partida, carton, tipo, bola, numeros, dichos)
    # Ya lo tenía completo y no lo había dicho: pierde el turno.
    tarde = next((
        t for t in tipos
        if le_faltan(t, casillas, partida.bolas)[1]
        and _completan(sesion, partida, t, cartones) is None
    ), None)
    return {"pesca": pesca, "nueva": nueva, "tarde": tarde}


def _en_juego(partida: Partida) -> list[str]:
    return ["BINGO"] if partida.premio_linea is not None else ["LINEA", "BINGO"]


def _dichos(sesion, partida: Partida, tipo: str) -> dict[int, set[int]]:
    """Los cartones con los que se ha dicho que se pesca y con qué números."""
    dichos: dict[int, set[int]] = {}
    for carton_id, numeros in sesion.execute(
        select(Pesca.carton_id, Pesca.numeros)
        .where(Pesca.partida_id == partida.id, Pesca.tipo == tipo)
    ):
        dichos.setdefault(carton_id, set()).update(numeros)
    return dichos


def _completan(sesion, partida: Partida, tipo: str, cartones: list[Carton]) -> int | None:
    """
    Con qué bola lo completó el primero de los cartones con los que se puede cantar: aquellos con
    los que se dijo que se pescaba antes del último número. Con los 90 fuera ya no hay siguiente
    que esperar y valen todos.
    """
    salidas = len(partida.bolas)
    if salidas < 90:
        a_tiempo = set(sesion.scalars(
            select(Pesca.carton_id).where(
                Pesca.partida_id == partida.id, Pesca.tipo == tipo, Pesca.bola < salidas,
                Pesca.carton_id.in_([c.id for c in cartones]),
            )
        ))
        cartones = [c for c in cartones if c.id in a_tiempo]
    return bola_que_completa(tipo, [c.casillas for c in cartones], partida.bolas)


def _apuntar_pesca(
    sesion, partida: Partida, carton: Carton, tipo: str, bola: int, numeros: list[int],
    dichos: dict[int, set[int]],
) -> bool:
    """La guarda si dice algo nuevo: la primera vez o si pesca con números que no había dicho."""
    if carton.id in dichos and set(numeros) <= dichos[carton.id]:
        return False
    sesion.add(Pesca(
        partida_id=partida.id, usuario_id=carton.usuario_id, carton_id=carton.id, tipo=tipo,
        bola=bola, numeros=numeros,
    ))
    sesion.flush()
    return True


def _pescan_solos(sesion, partida: Partida) -> None:
    """Los cartones en automático dicen solos que pescan, en cuanto les falta un número."""
    solos = _solos(sesion, partida)
    for tipo in _en_juego(partida):
        dichos = _dichos(sesion, partida, tipo)
        for carton in (c for suyos in solos.values() for c in suyos):
            numeros, completo = le_faltan(tipo, [carton.casillas], partida.bolas)
            if numeros or completo:
                _apuntar_pesca(sesion, partida, carton, tipo, len(partida.bolas), numeros, dichos)


def despistarse(sesion, partida_id, usuario_id: int, orden: int) -> None:
    """Gasta el despiste número «orden» del jugador. Repetirlo tras un corte no gasta otro."""
    partida = _bloquear(sesion, partida_id)
    if partida.estado not in EN_MARCHA:
        raise ErrorBingo("Ahora no se está jugando.")
    if not cartones_de(sesion, partida.id, usuario_id):
        raise ErrorBingo("No tienes cartones en esta partida.")
    fila = sesion.get(Despiste, (partida.id, usuario_id), populate_existing=True)
    usados = fila.usados if fila else 0
    if orden <= usados:
        return
    _gastar_despiste(sesion, partida, usuario_id)


def _gastar_despiste(sesion, partida: Partida, usuario_id: int) -> None:
    fila = sesion.get(Despiste, (partida.id, usuario_id), populate_existing=True)
    usados = fila.usados if fila else 0
    if usados >= partida.limite_despistes:
        raise ErrorBingo("Ya no te quedan despistes en esta partida.")
    if fila:
        fila.usados += 1
    else:
        sesion.add(Despiste(partida_id=partida.id, usuario_id=usuario_id, usados=1))
    sesion.flush()


def poner_automatico(
    sesion, partida_id, usuario_id: int, activo: bool, cual: int | None = None
) -> None:
    """
    Pone o quita el automático de un cartón (0, 1, 2… en el orden de compra) o de todos.

    Solo se quita en los «A_MANO» primeros: los demás van siempre solos.
    Quitarlo durante la partida gasta un despiste, sean uno o todos, porque los deja bien
    tachados. Si no le quedan, siguen en automático hasta que acabe.
    """
    partida = _bloquear(sesion, partida_id)
    if partida.estado in ACABADAS:
        raise ErrorBingo("La partida ya ha terminado.")
    cartones = _cartones(sesion, partida.id, usuario_id)
    if cual is not None:
        cartones = cartones[cual:cual + 1]
    if not cartones:
        raise ErrorBingo("No tienes ese cartón en esta partida.")
    if not activo:
        if cual is not None and cual >= A_MANO:
            raise ErrorBingo(f"Del cartón {A_MANO + 1} en adelante van siempre en automático.")
        cartones = cartones[:A_MANO]
    cambian = [c for c in cartones if c.automatico != activo]
    if not cambian:
        return  # la misma pulsación, repetida
    if not activo and partida.estado in EN_MARCHA:
        _gastar_despiste(sesion, partida, usuario_id)
    for c in cambian:
        c.automatico = activo
    sesion.flush()
    if activo and partida.estado in EN_MARCHA:
        _pescan_solos(sesion, partida)
    if activo and partida.estado == "ESPERA":
        _cantan_solos(sesion, partida)  # todavía está a tiempo


def _cartones(sesion, partida_id: int, usuario_id: int) -> list[Carton]:
    return list(sesion.scalars(
        select(Carton)
        .where(Carton.partida_id == partida_id, Carton.usuario_id == usuario_id)
        .order_by(Carton.id)
        .execution_options(populate_existing=True)
    ))


def _solos(sesion, partida: Partida) -> dict[int, list[Carton]]:
    """Los cartones en automático, por jugador."""
    solos: dict[int, list[Carton]] = {}
    for carton in sesion.scalars(
        select(Carton)
        .where(Carton.partida_id == partida.id, Carton.automatico)
        .order_by(Carton.usuario_id, Carton.id)
        .execution_options(populate_existing=True)
    ):
        solos.setdefault(carton.usuario_id, []).append(carton)
    return solos


def _cantan_solos(sesion, partida: Partida) -> bool:
    """
    Cantan los cartones en automático que lo tengan: durante una espera, lo mismo que se cantó.

    El cante es del jugador, como cuando pulsa el botón: valen todos los suyos que pescaban.
    """
    if partida.estado == "ESPERA":
        tipos = [partida.espera_tipo]
    else:
        tipos = _en_juego(partida)
    solos = _solos(sesion, partida)
    for tipo in tipos:
        ya = set(sesion.scalars(
            select(Cante.usuario_id).where(
                Cante.partida_id == partida.id, Cante.tipo == tipo,
                Cante.bola == len(partida.bolas),
            )
        ))
        alguno = False
        for usuario_id, suyos in solos.items():
            casillas = [c.casillas for c in suyos]
            if usuario_id in ya or bola_que_completa(tipo, casillas, partida.bolas) is None:
                continue
            if _completan(sesion, partida, tipo, suyos) is None:
                continue
            todos = _cartones(sesion, partida.id, usuario_id)
            completa = _completan(sesion, partida, tipo, todos)
            _apuntar_cante(sesion, partida, usuario_id, tipo, completa)
            alguno = True
        if alguno:
            return True
    return False


def _apuntar_cante(sesion, partida, usuario_id: int, tipo: str, completa: int | None) -> None:
    """Lo guarda. Si es bueno y el primero, empieza la espera para los demás."""
    sesion.add(Cante(
        partida_id=partida.id, usuario_id=usuario_id, tipo=tipo, correcto=completa is not None,
        bola=len(partida.bolas), orden_completa=completa,
        numero_completa=completa and partida.bolas[completa - 1],
    ))
    if completa is not None and partida.estado != "ESPERA":
        partida.estado = "ESPERA"
        partida.espera_tipo = tipo
        partida.espera_hasta = _ahora() + timedelta(seconds=partida.segundos_espera)
    sesion.flush()


def cartones_de(sesion, partida_id: int, usuario_id: int) -> list[list[int]]:
    return list(sesion.scalars(
        select(Carton.casillas)
        .where(Carton.partida_id == partida_id, Carton.usuario_id == usuario_id)
        .order_by(Carton.id)
    ))


def resolver_si_toca(sesion, partida: Partida) -> bool:
    """Hace lo que toque por la hora (cerrar la venta, repartir). Lo dispara cualquiera que mire."""
    if not _toca(partida):
        return False
    _bloquear(sesion, partida.id)
    return True


# --- Interior -----------------------------------------------------------------------------


def _bloquear(sesion, partida_id: int) -> Partida:
    partida = sesion.scalar(
        select(Partida)
        .where(Partida.id == partida_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if partida is None:
        raise ErrorBingo("Esa partida no existe.")
    if _toca(partida):
        if partida.estado == "ESPERA":
            _resolver(sesion, partida)
        else:
            # Sin cartones vendidos no se cierra: se queda abierta y sin cuenta atrás.
            partida.empieza_en = None
            if partida.recaudado:
                partida.estado = "REPARTO"
    return partida


def _toca(partida: Partida) -> bool:
    hora = {"ESPERA": partida.espera_hasta, "ABIERTA": partida.empieza_en}.get(partida.estado)
    return hora is not None and hora <= _ahora()


def _resolver(sesion, partida: Partida) -> None:
    tipo = partida.espera_tipo
    cantaron = sesion.scalars(
        select(Cante)
        .where(
            Cante.partida_id == partida.id, Cante.tipo == tipo, Cante.correcto,
            Cante.bola == len(partida.bolas),
        )
        .order_by(Cante.usuario_id)
    ).all()
    # Gana quien lo completó con la bola más temprana; solo se reparte si fue con la misma.
    primera = min(c.orden_completa for c in cantaron)
    ganadores = [c for c in cantaron if c.orden_completa == primera]
    # Los tres a la vez: la base no admite una espera a medias.
    partida.estado, partida.espera_tipo, partida.espera_hasta = "PARADA", None, None
    if tipo == "LINEA":
        premio = partida.para_linea
        if premio:
            premio = _para_que_llegue(partida, premio, por_repartir(partida), ganadores)
        partida.premio_linea = _repartir(sesion, partida, ganadores, premio, "línea")
        return
    resto = por_repartir(partida)
    premio = _para_que_llegue(partida, _para_el_bingo(partida)[0], resto, ganadores)
    # El acumulado que se gana es el que había: lo de esta partida empieza el siguiente.
    # Se da una bola de margen para cantar, pero el cartón tiene que estar completo a tiempo.
    a_tiempo = primera <= partida.limite_bolas and len(partida.bolas) <= partida.limite_bolas + 1
    bote = acumulado(sesion) - partida.al_acumulado
    parte = _a_cada_uno(partida, bote, ganadores) if a_tiempo else CERO
    if parte:
        partida.premio_acumulado = parte * len(ganadores)
        _mover_acumulado(sesion, partida, -partida.premio_acumulado)
        for g in ganadores:
            g.premio_acumulado = parte
            _pagar(sesion, partida, g, parte, "acumulado")
    _guardar_en_acumulado(sesion, partida, resto - premio)
    partida.premio_bingo = _repartir(sesion, partida, ganadores, premio, "bingo")
    _acabar(partida, "TERMINADA")


def _para_que_llegue(partida, premio: Decimal, hay: Decimal, ganadores) -> Decimal:
    """Si no da para un cartón a cada ganador, se completa con lo que queda por repartir."""
    minimo = partida.precio_carton * len(ganadores)
    return max(premio, min(minimo, hay))


def _a_cada_uno(partida, importe: Decimal, ganadores) -> Decimal:
    """La parte de cada ganador, en múltiplos del precio del cartón para que no haya céntimos sueltos."""
    return importe // (partida.precio_carton * len(ganadores)) * partida.precio_carton


def _repartir(sesion, partida, ganadores, premio: Decimal, nombre: str) -> Decimal:
    """A partes iguales; lo que sobra va al acumulado. Devuelve lo pagado."""
    # Si ni así llega (más ganadores que cartones por repartir), en céntimos: mejor que no cobrar.
    parte = _a_cada_uno(partida, premio, ganadores) or (
        premio / len(ganadores)
    ).quantize(CENTIMO, ROUND_DOWN)
    if parte:
        for g in ganadores:
            g.premio = parte
            _pagar(sesion, partida, g, parte, nombre)
    pagado = parte * len(ganadores)
    _guardar_en_acumulado(sesion, partida, premio - pagado)
    return pagado


def _guardar_en_acumulado(sesion, partida, importe: Decimal) -> None:
    partida.al_acumulado += importe
    _mover_acumulado(sesion, partida, importe)


def _pagar(sesion, partida, cante: Cante, importe: Decimal, nombre: str) -> None:
    m.pagar_premio(
        sesion, _monedero_id(sesion, cante.usuario_id), importe, uuid4(),
        f"{partida.codigo}: {nombre}", partida_id=partida.id,
    )


def _mover_acumulado(sesion, partida, importe: Decimal) -> None:
    if not importe:
        return
    fila = sesion.scalar(
        select(Acumulado).with_for_update().execution_options(populate_existing=True)
    )
    fila.saldo += importe
    sesion.add(MovimientoAcumulado(
        partida_id=partida.id, importe=importe, saldo_posterior=fila.saldo
    ))
    sesion.flush()


def _acabar(partida: Partida, estado: str) -> None:
    partida.estado = estado
    partida.terminada_en = _ahora()


def _monedero_id(sesion, usuario_id: int) -> int:
    return sesion.scalar(select(Monedero.id).where(Monedero.usuario_id == usuario_id))


def _ahora() -> datetime:
    return datetime.now(timezone.utc)


def le_toca_distraccion(partida: Partida, numero: int) -> bool:
    """Con «cada 3», en la 3.ª bola que sale, la 6.ª, la 9.ª…"""
    return (partida.bolas.index(numero) + 1) % partida.cada_distracciones == 0


def situacion(sesion, usuario: Usuario) -> dict:
    """Todo lo que enseñan las pantallas. De los cartones, solo los propios."""
    partida = partida_actual(sesion)
    if partida is not None and resolver_si_toca(sesion, partida):
        sesion.commit()
    datos = {
        "acumulado": str(acumulado(sesion)),
        "saldo": str(sesion.scalar(
            select(Monedero.saldo).where(Monedero.usuario_id == usuario.id)
        )),
        "partida": None,
        "cartones": [],
        "numeros": [],
        "automaticos": [],
        "pescan": [],
        "precio": str(PRECIO),
        "pedido": None,
        "mensajes": pendientes(sesion, usuario.id),
    }
    pedido = sesion.get(Pedido, usuario.id, populate_existing=True)
    if pedido is not None:
        datos["pedido"] = {
            "cantidad": pedido.cantidad, "precio": str(pedido.precio), "fallo": pedido.fallo
        }
    if partida is None or partida.estado in ("ABIERTA", *ACABADAS):
        suyo = sesion.get(Comprador, usuario.id, populate_existing=True)
        datos["finalizado"] = suyo is not None and suyo.finalizada == _la_que_se_compra(partida)
        if usuario.es_administrador or usuario.gestor_juego:
            datos["compradores"] = _compradores(sesion, partida)
    if partida is None:
        return datos
    ventas = sesion.execute(
        select(Usuario.nombre, func.count())
        .join(Carton, Carton.usuario_id == Usuario.id)
        .where(Carton.partida_id == partida.id)
        .group_by(Usuario.id)
        .order_by(func.lower(Usuario.nombre))
    ).all()
    cantes = sesion.execute(
        select(Cante, Usuario.nombre)
        .join(Usuario, Usuario.id == Cante.usuario_id)
        .where(Cante.partida_id == partida.id)
        .order_by(Cante.id)
    ).all()
    # Solo lo que está en juego: la línea o, cuando ya se ha cantado, el bingo.
    pescas = sesion.execute(
        select(Pesca, Usuario.nombre)
        .join(Usuario, Usuario.id == Pesca.usuario_id)
        .where(
            Pesca.partida_id == partida.id,
            Pesca.tipo == ("LINEA" if partida.premio_linea is None else "BINGO"),
        )
        .order_by(Pesca.id)
    ).all() if partida.estado in EN_MARCHA else []
    vendidos = sum(cuantos for _, cuantos in ventas)
    mios = _cartones(sesion, partida.id, usuario.id)
    datos["cartones"] = [c.casillas for c in mios]
    datos["numeros"] = [c.numero for c in mios]
    datos["automaticos"] = [c.automatico for c in mios]
    con_pesca = {x.carton_id for x, _ in pescas}
    datos["pescan"] = [c.id in con_pesca for c in mios]
    # Los de los últimos números: los que se enseñan y se cantan.
    motes = de_estas_bolas(sesion, partida.id, partida.bolas[-3:]) if partida.con_motes else None
    datos["partida"] = {
        "id": partida.id,
        "codigo": partida.codigo,
        "descripcion": partida.descripcion,
        "estado": partida.estado,
        "empieza": partida.empieza_en and max(
            0.0, (partida.empieza_en - _ahora()).total_seconds()
        ),
        "precio": str(partida.precio_carton),
        "limite": partida.limite_bolas,
        "segundos": partida.segundos_espera,
        "despistes": {
            "limite": partida.limite_despistes,
            "usados": sesion.scalar(select(Despiste.usados).where(
                Despiste.partida_id == partida.id, Despiste.usuario_id == usuario.id
            )) or 0,
        },
        "bolas": partida.bolas,
        "motes": None if motes is None else {n: m.nombre for n, m in motes.items()},
        "cada_distracciones": partida.cada_distracciones if partida.con_motes else 0,
        "distracciones": None if motes is None or not partida.cada_distracciones else {
            n: m.distraccion for n, m in motes.items()
            if m.distraccion and le_toca_distraccion(partida, int(n))
        },
        "espera": partida.espera_tipo and {
            "tipo": partida.espera_tipo,
            "quedan": max(0.0, (partida.espera_hasta - _ahora()).total_seconds()),
        },
        "pescando": len(con_pesca),
        "pescas": [
            {"id": x.id, "nombre": nombre, "carton": x.carton_id, "numeros": x.numeros}
            for x, nombre in pescas
        ],
        "segundos_pesca": partida.segundos_pesca,
        "ayuda_pesca": partida.ayuda_pesca,
        "infografia_pesca": partida.infografia_pesca,
        "linea_cantada": partida.premio_linea is not None,
        "premios": premios(partida) if partida.estado in EN_MARCHA else None,
        "vendidos": vendidos,
        "jugadores": len(ventas),
        "recaudado": str(partida.recaudado),
        "al_acumulado": str(partida.al_acumulado),
        "cantes": [
            {
                "id": c.id, "nombre": nombre, "mio": c.usuario_id == usuario.id, "tipo": c.tipo,
                "correcto": c.correcto, "bola": c.bola, "orden": c.orden_completa,
                "numero": c.numero_completa, "premio": str(c.premio),
                "acumulado": str(c.premio_acumulado),
            }
            for c, nombre in cantes
        ],
    }
    if usuario.es_administrador or usuario.gestor_juego:
        datos["partida"]["control"] = partida.control
        if partida.estado == "REPARTO":
            datos["partida"]["propuesta"] = propuesta(sesion, partida)
        datos["partida"]["ventas"] = [{"nombre": n, "cartones": c} for n, c in ventas]
    return datos

# ===== FIN DEL ARCHIVO api/servicios/partidas.py =====
