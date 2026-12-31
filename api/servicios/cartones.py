"""Cartones de bingo de 90 bolas: 15 números en 3 filas de 5 y 9 columnas (1-9, 10-19… 80-90), en tiras de 6."""

from secrets import SystemRandom

AZAR = SystemRandom()
COLUMNAS = [range(1, 10), *[range(d, d + 10) for d in range(10, 80, 10)], range(80, 91)]
POR_TIRA = 6


def generar_tira() -> list[list[int]]:
    """
    Seis cartones con los 90 números, cada uno una vez. Cada cartón son 27 casillas por filas, con
    0 en los huecos, y en cada columna lleva de 1 a 3 números, de menor a mayor.
    """
    cuantos = _cuantos_por_columna()
    tira = [[0] * 27 for _ in range(POR_TIRA)]
    filas = [_filas(c) for c in cuantos]
    for columna, numeros in enumerate(COLUMNAS):
        mazo = AZAR.sample(numeros, len(numeros))
        for casillas, ocupadas in zip(tira, filas):
            suyos = sorted(mazo.pop() for _ in ocupadas[columna])
            for fila, numero in zip(sorted(ocupadas[columna]), suyos):
                casillas[fila * 9 + columna] = numero
    return tira


def _cuantos_por_columna() -> list[list[int]]:
    """Cuántos números lleva cada cartón en cada columna: 15 por cartón y entre todos, la columna."""
    while True:
        cuantos = [[1] * 9 for _ in range(POR_TIRA)]
        for columna in AZAR.sample(range(9), 9):
            for _ in range(len(COLUMNAS[columna]) - POR_TIRA):
                caben = [c for c in cuantos if c[columna] < 3 and sum(c) < 15]
                if not caben:
                    break
                AZAR.choice(caben)[columna] += 1
        if all(sum(c) == 15 for c in cuantos):
            return cuantos


def _filas(cuantos: list[int]) -> list[list[int]]:
    """En qué filas van los números de cada columna: 5 por fila."""
    filas, quedan = [[] for _ in range(9)], [5, 5, 5]
    # Primero las columnas con más números y siempre las filas más vacías: así cuadra a la primera.
    for columna in sorted(range(9), key=lambda c: (-cuantos[c], AZAR.random())):
        filas[columna] = sorted(range(3), key=lambda f: (-quedan[f], AZAR.random()))[:cuantos[columna]]
        for fila in filas[columna]:
            quedan[fila] -= 1
    return filas


def _grupos(tipo: str, cartones: list[list[int]]) -> list[list[int]]:
    """Lo que hay que completar: cartones enteros o filas."""
    if tipo == "BINGO":
        return cartones
    return [c[i:i + 9] for c in cartones for i in (0, 9, 18)]


def le_faltan(tipo: str, cartones: list[list[int]], bolas: list[int]) -> tuple[list[int], bool]:
    """Los números con los que pesca (le falta solo ese) y si ya tiene alguno completo."""
    salidos = {0, *bolas}
    faltan = [set(g) - salidos for g in _grupos(tipo, cartones)]
    return sorted({n for f in faltan if len(f) == 1 for n in f}), any(not f for f in faltan)


def bola_que_completa(tipo: str, cartones: list[list[int]], bolas: list[int]) -> int | None:
    """Con qué bola (su número de orden) se completó la primera línea o el primer bingo."""
    orden = {numero: i for i, numero in enumerate(bolas, 1)}
    grupos = _grupos(tipo, cartones)
    completos = [
        max(orden[n] for n in g if n) for g in grupos if all(n in orden for n in g if n)
    ]
    return min(completos, default=None)

# ===== FIN DEL ARCHIVO api/servicios/cartones.py =====
