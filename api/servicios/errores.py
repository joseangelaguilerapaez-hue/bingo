"""Error con un mensaje que se puede enseñar al usuario."""


class ErrorBingo(ValueError):
    """Operación no permitida."""

    codigo_http = 409


class NoExiste(ErrorBingo):
    codigo_http = 404

# ===== FIN DEL ARCHIVO api/servicios/errores.py =====
