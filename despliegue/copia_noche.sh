#!/usr/bin/env bash
# Copia de seguridad de cada noche (bingo-copia.timer). Solo si se ha movido dinero, se ha
# jugado, ha habido mensajes o se ha grabado voz desde la última copia. Guarda las 30 últimas, sean de cuando sean.
# Corre como el usuario postgres; systemd crea la carpeta y la reserva para él.
set -euo pipefail
umask 077

BASE=${BINGO_BASE:-bingo_db}
CARPETA=${STATE_DIRECTORY:-/var/lib/bingo-copias}
GUARDAR=30
cd "$CARPETA"

ultima=$(find . -maxdepth 1 -name 'bingo-*.dump' -printf '%f\n' | sort | tail -1)
desde=0
[ -z "$ultima" ] || desde=$(stat -c %Y "$ultima")

novedades=$(psql -XAt -v ON_ERROR_STOP=1 -v desde="$desde" -d "$BASE" <<'SQL'
SELECT EXISTS (SELECT FROM movimientos_monedero WHERE fecha >= to_timestamp(:desde))
    OR EXISTS (SELECT FROM movimientos_acumulado WHERE fecha >= to_timestamp(:desde))
    OR EXISTS (SELECT FROM bolas_partida WHERE salio_en >= to_timestamp(:desde))
    OR EXISTS (SELECT FROM mensajes WHERE GREATEST(enviado_en, cerrado_en) >= to_timestamp(:desde))
    OR EXISTS (SELECT FROM mensajes_usuarios
               WHERE GREATEST(leido_en, respondido_en) >= to_timestamp(:desde))
    OR EXISTS (SELECT FROM grabaciones WHERE grabada_en >= to_timestamp(:desde));
SQL
)
case "$novedades" in
    f) echo "SIN NOVEDADES: no hace falta copia."; exit 0 ;;
    t) ;;
    *) echo "FALLO: respuesta inesperada de la base."; exit 1 ;;
esac

# La copia lleva la hora de antes de empezar: lo que se apunte mientras tanto entra en la siguiente.
inicio=$(date +%s)
nombre="bingo-$(TZ=Europe/Madrid date -d "@$inicio" +%Y%m%d-%H%M%S).dump"
trap 'rm -f copia.a-medias' EXIT
pg_dump -Fc -f copia.a-medias "$BASE"
# Se puede leer y está entera. Sin «grep -q»: cortaría a pg_restore y la daría por mala.
pg_restore --list copia.a-medias | grep 'TABLE DATA public acumulado ' >/dev/null
touch -d "@$inicio" copia.a-medias
mv copia.a-medias "$nombre"

find . -maxdepth 1 -name 'bingo-*.dump' -printf '%f\n' | sort | head -n -"$GUARDAR" | xargs -r rm -f --
echo "COPIA HECHA: $CARPETA/$nombre ($(du -h "$nombre" | cut -f1))"

# ===== FIN DEL ARCHIVO despliegue/copia_noche.sh =====
