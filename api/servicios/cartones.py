"""Cartones de bingo de 90 bolas: 15 números en 3 filas de 5 y 9 columnas (1-9, 10-19… 80-90)."""

from secrets import SystemRandom

AZAR = SystemRandom()
COLUMNAS = [range(1, 10), *[range(d, d + 10) for d in range(10, 80, 10)], range(80, 91)]


def generar_carton() -> list[int]:
    """27 casillas por filas, con 0 en los huecos. Cada columna lleva de 1 a 3 números."""
    while True:
        filas = [set(AZAR.sample(range(9), 5)) for _ in range(3)]
        if set().union(*filas) == set(range(9)):
            break
    casillas = [0] * 27
    for columna, numeros in enumerate(COLUMNAS):
        ocupadas = [f for f in range(3) if columna in filas[f]]
        for fila, numero in zip(ocupadas, sorted(AZAR.sample(numeros, len(ocupadas)))):
            casillas[fila * 9 + columna] = numero
    return casillas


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
