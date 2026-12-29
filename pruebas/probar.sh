#!/usr/bin/env bash
# Sirve web/ en local y pasa las cuatro pruebas a la vez (necesita Playwright con Chromium).
cd "$(dirname "$0")/.." || exit 1
python3 -m http.server 8190 --bind 127.0.0.1 --directory web >/dev/null 2>&1 & servidor=$!
trap 'kill $servidor' EXIT
sleep 1
node pruebas/partida.js & a=$!
node pruebas/idiomas.js & b=$!
node pruebas/icono.js & c=$!
node pruebas/distracciones.js & d=$!
wait $a; ra=$?; wait $b; rb=$?; wait $c; rc=$?; wait $d; rd=$?
[ $ra -eq 0 ] && [ $rb -eq 0 ] && [ $rc -eq 0 ] && [ $rd -eq 0 ] && echo "TODO BIEN" || { echo "HAY FALLOS"; exit 1; }
# ===== FIN DEL ARCHIVO pruebas/probar.sh =====
