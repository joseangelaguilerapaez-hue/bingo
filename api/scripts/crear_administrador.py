"""Crea el primer administrador: python -m scripts.crear_administrador"""

from getpass import getpass

from sqlalchemy.orm import Session

from db.conexion import motor
from servicios.errores import ErrorBingo
from servicios.usuarios import crear_usuario


def main():
    nombre = input("Tu nombre para entrar: ")
    whatsapp = input("Tu WhatsApp: ")
    pin = getpass("PIN de 6 cifras (no se ve al escribir): ")
    if pin != getpass("Repite el PIN: "):
        raise SystemExit("Los dos PIN no coinciden. No se ha creado nada.")
    with Session(motor()) as sesion:
        try:
            usuario = crear_usuario(sesion, nombre, pin, whatsapp, es_administrador=True)
        except ErrorBingo as error:
            raise SystemExit(f"{error} No se ha creado nada.")
        sesion.commit()
        print(f"ADMINISTRADOR CREADO: {usuario.nombre}")


if __name__ == "__main__":
    main()

# ===== FIN DEL ARCHIVO api/scripts/crear_administrador.py =====
