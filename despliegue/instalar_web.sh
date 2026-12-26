#!/usr/bin/env bash
# Pone el bingo en https://bingo.meteoarchidona.com (Nginx y certificado). Se puede repetir.
# Uso: sudo bash /srv/bingo/codigo/despliegue/instalar_web.sh
# Solo toca el sitio «bingo». Si algo falla, lo quita (o deja el que había) y no recarga nada roto.
set -euo pipefail

D=bingo.meteoarchidona.com
ORIGEN=$(cd "$(dirname "$0")" && pwd)/nginx/bingo
SITIO=/etc/nginx/sites-available/bingo
ENLACE=/etc/nginx/sites-enabled/bingo
CERTIFICADO=/etc/letsencrypt/live/$D/fullchain.pem

parar() { echo "PARADO: $1"; exit 1; }

[ "$(id -u)" = 0 ] || parar "hay que ejecutarlo con sudo."
nginx -t 2>/dev/null || parar "la configuración actual de Nginx ya tiene un error; no toco nada."
curl -fsS -m 5 http://127.0.0.1:8002/salud >/dev/null || parar "el servicio bingo-api no responde."
getent ahosts "$D" >/dev/null || parar "$D todavía no apunta a ningún sitio: falta el registro DNS o hay que esperar."

previo=""
[ ! -e "$SITIO" ] || { previo=$(mktemp); cp "$SITIO" "$previo"; }
deshacer() {
    if [ -n "$previo" ]; then cp "$previo" "$SITIO"; else rm -f "$ENLACE" "$SITIO"; fi
    nginx -t 2>/dev/null && systemctl reload nginx || true
    echo "PARADO: no se ha podido terminar; he dejado Nginx como estaba."
}
trap deshacer ERR

mkdir -p /var/www/certbot-bingo
if [ ! -e "$CERTIFICADO" ]; then
    cat > "$SITIO" <<SITIO_HTTP
server {
    listen 80;
    listen [::]:80;
    server_name $D;
    location /.well-known/acme-challenge/ { root /var/www/certbot-bingo; }
    location / { return 404; }
}
SITIO_HTTP
    ln -sfn "$SITIO" "$ENLACE"
    nginx -t 2>/dev/null
    systemctl reload nginx
    sleep 1
    certbot certonly --webroot -w /var/www/certbot-bingo -d "$D" --non-interactive --deploy-hook "systemctl reload nginx"
fi

cp "$ORIGEN" "$SITIO"
ln -sfn "$SITIO" "$ENLACE"
nginx -t
systemctl reload nginx
trap - ERR
sleep 1
echo "Pantalla de administración: $(curl -s -o /dev/null -m 10 -w '%{http_code}' "https://$D/admin.html") (debe ser 200)"
echo "API sin sesión: $(curl -s -o /dev/null -m 10 -w '%{http_code}' "https://$D/api/yo") (debe ser 401)"

# ===== FIN DEL ARCHIVO despliegue/instalar_web.sh =====
