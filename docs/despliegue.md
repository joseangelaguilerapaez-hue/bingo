# Despliegue — bingo

Mismo VPS que otros proyectos de José, pero todo aparte: carpeta, base, usuario y secretos.
**En producción desde el 26-12-2026** (instalado por José desde Termius): base `bingo_db` con las
migraciones `0001` y `0002`, clave de los PIN, primer administrador, servicio `bingo-api` y
`https://bingo.meteoarchidona.com` con certificado de renovación automática.

El mismo día se instalaron las partidas (`docs/partidas.md`): migración `0003`, reinicio, sitio de
Nginx y copia de cada noche. Pendiente de probar con móviles de verdad.
El 27-12-2026 se instalaron el WhatsApp y el correo de los usuarios y los mensajes (`docs/mensajes.md`):
migraciones `0004` y `0005`. La copia de cada noche ya ha funcionado sola.
El mismo día, dirigir la partida desde la pantalla de juego y el altavoz de los jugadores (`481cf1f`),
y el gestor del juego y los motes (`docs/motes.md`): migraciones `0006` y `0007` (`596ba83`).
Por último, la voz propia: migración `0008` y sitio de Nginx (`08dc20e`). Pendiente de probar con un micrófono de verdad.
Esa noche, los cartones en automático y los despistes (`docs/partidas.md`): migración `0009` (`3835fc2`).
Y el nombre completo y «Mi cuenta»: migración `0010` (`2356930`).
El 28-12-2026, arreglo de Nginx para la voz propia: `/api/voz` se desviaba y no abría «Motes de las bolas» (`74caff5`).
El mismo día, la web deja de usar respuestas guardadas por el navegador (`0802474`) y el resultado enseña el acumulado (`79c96b5`).
Después, la presentación en 3D al entrar (`f732b1e`). Pendiente de ver en móviles reales.
Por último, el logotipo en la cabecera, pescar, su infografía y la ayuda a la pesca (`docs/partidas.md`): migración `0011` (`70b7ed4`).
Esa noche, el tesorero (`docs/base_datos.md`, sección 5) y el gestor del juego que abre partidas: migración `0012` (`bfac7a5`).
Después, la pesca cartón a cartón, los cartones sin límite y los muñecos en los huecos: migración `0013` (`b7b8577`).
El 29-12-2026, las distracciones, con los patos en el 22 (`docs/distracciones.md`): migración `0014` (`5b707bf`).
Ese mismo día, tres distracciones más (`1d1f64c`) y cada grabación con su mote: migración `0015` (`ab57f7e`). Después, solo dibujos, hasta el del 10 (`dff043d`). Pendiente de probar en móviles reales: las grabaciones con su mote.
También el 29-12-2026, el altavoz y el ojo de cada mote en Administración (`c60cbe9`) y las distracciones centradas en la pantalla (`8dad4e0`).
El 30-12-2026 se acabaron los dibujos de la lista de motes: 95 distracciones (`7cb442e`). Solo web, sin migración ni reinicio. José las ha probado todas y les ha dado el visto bueno.
El mismo día, elegir cada cuántas bolas salen: migración `0016` (`912633a`).
El 1-1-2027, lo que salió en la prueba familiar (`d6d5688`): cartones numerados por tiras, cantar con el botón del cartón, reparto de premios, «Esperar nueva partida»,
«Finalizar compra» y distracciones en los cartones de papel. Migraciones `0017` a `0020`. Pendiente de probar en móviles reales.
El mismo día, las bolas de quien pesca entran por todos los bordes, chocan y solo se pierden por abajo (`7b3cd8a`). Solo web, sin migración ni reinicio. Pendiente de ver en móviles reales si tapan demasiado los cartones.

| Qué | Dónde |
|---|---|
| Código | `/srv/bingo/codigo` (clon de `bingo`, rama `main`) |
| Entorno de Python | `/srv/bingo/codigo/api/.venv` |
| Secretos | `/etc/bingo/bingo.env` (solo root, permisos 600): `BINGO_DATABASE_URL` y `BINGO_CLAVE_PIN` (si se pierde o cambia, ningún PIN vuelve a servir) |
| Servicio de la API | `bingo-api` → `uvicorn` en `127.0.0.1:8002` (copia en `despliegue/systemd/`) |
| Copias de seguridad | `/var/backups/bingo/` |
| Base de datos | `bingo_db` en el PostgreSQL local, usuario `bingo` |

## Instalación inicial

### 1. Código

```
sudo mkdir -p /srv/bingo && sudo chown "$USER": /srv/bingo && git clone https://github.com/joseangelaguilerapaez-hue/bingo.git /srv/bingo/codigo && python3 -m venv /srv/bingo/codigo/api/.venv && /srv/bingo/codigo/api/.venv/bin/pip install -q -r /srv/bingo/codigo/api/requirements.txt && echo "PASO 1 BIEN"
```

### 2. Base y usuario

Genera la contraseña en el servidor y no la enseña. Si algo ya existe, se para sin tocarlo.

```
sudo bash <<'FIN'
set -eu
cd /
[ ! -e /etc/bingo/bingo.env ] || { echo "Ya existe bingo.env: no toco nada"; exit 1; }
clave=$(openssl rand -hex 24)
sudo -u postgres psql -v ON_ERROR_STOP=1 -q <<SQL
CREATE ROLE bingo LOGIN PASSWORD '$clave';
CREATE DATABASE bingo_db OWNER bingo;
REVOKE CONNECT ON DATABASE bingo_db FROM PUBLIC;
SQL
mkdir -p /etc/bingo
umask 077
echo "BINGO_DATABASE_URL=postgresql://bingo:$clave@127.0.0.1:5432/bingo_db" > /etc/bingo/bingo.env
echo "PASO 2 BIEN"
FIN
```

### 3. Tablas

```
sudo bash -c 'set -a; . /etc/bingo/bingo.env; cd /srv/bingo/codigo/api && PYTHONDONTWRITEBYTECODE=1 .venv/bin/alembic upgrade head && .venv/bin/alembic current'
```

Debe terminar en la última migración, por ejemplo `0002 (head)`.

### 4. Comprobar

```
cd / && sudo -u postgres psql bingo_db -c "SELECT codigo, descripcion, signo FROM tipos_movimiento ORDER BY signo DESC, codigo"
```

Deben salir 6 filas.

### 5. Clave de los PIN

La genera el servidor. Si ya existe, no la toca.

```
sudo bash -c 'grep -q "^BINGO_CLAVE_PIN=" /etc/bingo/bingo.env && echo "YA EXISTIA" || { echo "BINGO_CLAVE_PIN=$(openssl rand -hex 32)" >> /etc/bingo/bingo.env && echo "CLAVE CREADA"; }'
```

### 6. Primer administrador

Pregunta el nombre, el WhatsApp y el PIN (dos veces; no se ve al escribirlo).

```
sudo bash -c 'set -a; . /etc/bingo/bingo.env; cd /srv/bingo/codigo/api && PYTHONDONTWRITEBYTECODE=1 .venv/bin/python -m scripts.crear_administrador'
```

### 7. Servicio

```
sudo cp /srv/bingo/codigo/despliegue/systemd/bingo-api.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now bingo-api && sleep 3 && curl -sS http://127.0.0.1:8002/salud; echo
```

Debe responder `{"estado":"bien"}`. Si el puerto 8002 estuviera ocupado, el servicio no arranca.

## Actualizar

Copia, código y migraciones (la copia va siempre antes de migrar):

```
sudo bash -c 'umask 077; mkdir -p /var/backups/bingo && cd / && sudo -u postgres pg_dump -Fc bingo_db > /var/backups/bingo/antes-$(date +%Y%m%d-%H%M).dump' && git -C /srv/bingo/codigo pull --ff-only && /srv/bingo/codigo/api/.venv/bin/pip install -q -r /srv/bingo/codigo/api/requirements.txt && sudo bash -c 'set -a; . /etc/bingo/bingo.env; cd /srv/bingo/codigo/api && PYTHONDONTWRITEBYTECODE=1 .venv/bin/alembic upgrade head && .venv/bin/alembic current'
```

Después, `sudo systemctl restart bingo-api`. Si ha cambiado `despliegue/nginx/bingo`, repetir también
`instalar_web.sh` (más abajo).

## Copia de cada noche

`bingo-copia.timer`, a las 5:40 de Madrid. Solo hace copia si desde la anterior se ha movido dinero
(Bizum, retirada, cartones, premios, acumulado), se ha jugado, ha habido mensajes o se ha grabado voz. Guarda las 30 últimas en
`/var/lib/bingo-copias`, sin borrar por antigüedad. Están en el mismo servidor: falta sacarlas fuera.

Instalar y hacer la primera:

```
sudo cp /srv/bingo/codigo/despliegue/systemd/bingo-copia.service /srv/bingo/codigo/despliegue/systemd/bingo-copia.timer /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now bingo-copia.timer && sudo systemctl start bingo-copia; sudo journalctl -u bingo-copia -n 5 --no-pager -o cat; systemctl list-timers bingo-copia.timer --no-pager
```

Debe decir `COPIA HECHA` o, si aún no se ha movido dinero, `SIN NOVEDADES`.

Para recuperar una se restaura primero en una base aparte y se comprueba; nunca encima de `bingo_db`.

## Dirección pública

`https://bingo.meteoarchidona.com` (decisión de José, 26-12-2026). Es un subdominio en el mismo
servidor, con su propio sitio de Nginx (`despliegue/nginx/bingo`) y su propio certificado. No
comparte código, base, configuración ni secretos con MeteoArchidona.

1. DNS de `meteoarchidona.com`: registro **A**, nombre `bingo`, con la IP del servidor.
2. Con el servicio en marcha:

```
sudo bash /srv/bingo/codigo/despliegue/instalar_web.sh
```

Debe terminar con `200` y `401`. Si algo falla, deja Nginx como estaba.

- `/` lleva a la pantalla del jugador. `/control` es la pantalla de control: Nginx pregunta a la API y solo
  la abre con sesión de administrador o de gestor del juego.
- Los intentos de entrar están limitados por dirección.

<!-- ===== FIN DEL ARCHIVO docs/despliegue.md ===== -->
