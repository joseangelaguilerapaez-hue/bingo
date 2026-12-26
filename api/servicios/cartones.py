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


def tiene_linea(casillas: list[int], bolas: set[int]) -> bool:
    return any(
        all(n in bolas for n in casillas[i:i + 9] if n) for i in (0, 9, 18)
    )


def tiene_bingo(casillas: list[int], bolas: set[int]) -> bool:
    return all(n in bolas for n in casillas if n)

# ===== FIN DEL ARCHIVO api/servicios/cartones.py =====
