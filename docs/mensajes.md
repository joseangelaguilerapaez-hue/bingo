# Mensajes, preguntas y encuestas

Diseño de José (27-12-2026). Los escribe el administrador y aparecen en una ventana en la pantalla del jugador.

## 1. Reglas

| Tipo | Qué hace el jugador |
|---|---|
| Informativo | Lo lee y pulsa «Entendido» |
| Pregunta | Contesta sí o no |
| Encuesta | Elige una respuesta, o varias si el administrador lo permite (de 2 a 10 posibles) |

- Se envía a todos los usuarios activos o a los que se elijan. Quien entre después en el bingo no lo recibe.
- La ventana no sale mientras se juegan cartones: taparía los números. Espera al final de la partida.
- «Más tarde» deja la pregunta en un botón. Vuelve a salir al recargar la página.
- Vale la primera respuesta: no se puede cambiar.
- El administrador ve quién ha contestado qué. Cada jugador ve solo lo suyo.
- Cuando han contestado todos, el administrador comunica el resultado: un informativo a los mismos, con
  el recuento ya escrito, que puede cambiar (por ejemplo, si hay empate). Eso cierra la pregunta. Puede hacerlo sin esperar a todos.
  Si alguien contesta mientras lo escribe, tiene que volver a abrirlo: el recuento ha cambiado.
- «Retirar» hace que deje de aparecer a los que faltan.
- El bingo no envía WhatsApp: «Avisar» abre el del administrador con el aviso escrito, persona a persona.

## 2. Tablas

Migración `0005`. Modelos en `api/db/modelos/mensaje.py`.

| Tabla | Qué guarda |
|---|---|
| `mensajes` | Maestra: tipo, texto, autor, fecha de envío, si admite varias, cierre y, en un resultado, de qué pregunta es |
| `mensajes_usuarios` | Una fila por persona: cuándo lo leyó, respuesta (sí/no, solo en preguntas) y cuándo contestó |
| `mensajes_opciones` | Posibles respuestas de una encuesta, en orden |
| `mensajes_elegidas` | Qué ha seleccionado cada uno. Si no hay fila, no está seleccionada |

La lógica está en `api/servicios/mensajes.py`. Lo pendiente llega al jugador dentro de `GET /partida` (`mensajes`).

<!-- ===== FIN DEL ARCHIVO docs/mensajes.md ===== -->
