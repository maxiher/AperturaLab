# Entrenar con repertorio y Stockfish

## Respuesta en cada turno

El usuario juega el bando rival (`studentColor`). La app responde con `repertoireColor`. El repertorio actual estudia blancas; no se agregó otro repertorio ni un selector de color.

`js/repertoire.js` reproduce los órdenes originales de `data/italian.js` y construye un `Map` por los cuatro primeros campos del FEN de chess.js: piezas, turno, derechos de enroque y captura al paso. Se excluyen los contadores. Se validan las respuestas y se rechazan conflictos en una posición.

Después de cada jugada rival, `OpeningStudy.respond()` consulta de nuevo ese índice. Una respuesta de repertorio se aplica sin esperar al motor y conserva su explicación. Si falta, se solicita una jugada a Stockfish. La respuesta se valida con chess.js y se muestra como **Sugerencia del motor**, con una explicación de su origen. No se generan explicaciones estratégicas ficticias a partir de una jugada UCI.

Una respuesta calculada no deja al entrenador en un modo permanente de motor. Por ejemplo, después de `1.e4 Cc6 2.Cf3 e5` se reconoce la posición del orden `1.e4 e5 2.Cf3 Cc6` y se vuelve a jugar `3.Ac4` del repertorio. El historial conserva el orden real.

`terminal` identifica el final del tramo cargado, sin detener la práctica. Se puede seguir con cualquier jugada legal del rival hasta que termine la partida; Deshacer sigue disponible.

## Worker y protocolo

`js/stockfish.js` inicia de forma diferida el Worker clásico de Stockfish.js 18.0.8 lite single-threaded. El JS y el WASM son locales. No necesita un CDN, servicios externos, `SharedArrayBuffer` ni encabezados de aislamiento de origen. El servidor opcional reconoce `application/wasm`; Live Server también sirve la extensión WASM.

El cliente espera `uciok` y `readyok`, configura 16 MiB de hash y envía el historial UCI real mediante `position startpos moves ...`. Cada búsqueda tiene límites de **500 ms o profundidad 14**, lo que termine antes. La carga y compilación inicial no forman parte de esos 500 ms. Hay un plazo total de 30 segundos para detectar una carga o búsqueda que no responde.

Un Worker que terminó su búsqueda queda listo para reutilizarse. Al abortar una búsqueda se termina su Worker completo; se evita que un `bestmove` de un comando `stop` contamine otra búsqueda. El siguiente cálculo crea un Worker nuevo. Los mensajes de un Worker anterior se ignoran por identidad.

Stockfish no toca el DOM ni recibe una referencia mutable al tablero. Mientras calcula se espera su respuesta antes de permitir otra jugada rival, pero el hilo de la interfaz sigue disponible para teclado, Deshacer, Reiniciar y cambio de modo. Si falla el motor se conserva la posición y se ofrece reintentar, sin sustituirlo por una jugada arbitraria.

## Resultados pendientes

Cada solicitud del modelo conserva una generación, un `AbortController` y el FEN completo al iniciar el cálculo. Solo aplica su resultado si la solicitud sigue siendo la actual, no está abortada, el modo está activo, coincide el FEN y sigue siendo el turno del bando estudiado.

Deshacer, Reiniciar y cambiar de modo incrementan la generación y abortan el pedido. También se descarta una respuesta vieja cuando el usuario vuelve a la misma posición: comparar solo el FEN no alcanzaría para esa carrera.

Deshacer restaura el punto anterior a la última jugada rival y retira la respuesta automática, si ya se aplicó. También restaura su explicación y origen. Cambiar a Explorar conserva la posición de Entrenar, con el cálculo cancelado; al volver se hace una búsqueda nueva si el bando estudiado todavía debe responder.

## Verificación

Pasaron **48 pruebas de lógica** y **50 pruebas de navegador** (Chrome de escritorio y móvil emulado).

- La línea `1.e4 e5 2.Cf3 Cc6 3.Ac4 Ac5 4.c3` conserva jugadas y explicaciones del repertorio y no crea un Worker.
- Stockfish real responde a `1...a6` y `1...c5`, sigue respondiendo en el siguiente turno y se etiqueta como motor. Los recursos se sirven localmente y un Worker listo se reutiliza.
- La transposición `1.e4 Cc6 2.Cf3 e5 3.Ac4` usa un resultado de motor controlado (`2.Cf3`) para que la prueba sea repetible; verifica el retorno a repertorio, su explicación y el historial real. No se afirma que Stockfish siempre elija Cf3 en esa posición.
- Las pruebas controlan resultados tardíos y fuera de orden, incluido deshacer y repetir exactamente el mismo FEN, cancelar al cambiar de modo, volver a Entrenar y reintentar tras un error.
- Se comprueban la terminación del Worker cancelado, el protocolo UCI, el límite total, las jugadas ilegales del motor, el flujo con cualquiera de los colores configurados y el mate.
- Se conservan las verificaciones del catálogo, las ramas, el teclado, el toque y el diseño adaptable de Explorar.

Móvil es emulación, no una prueba en un dispositivo físico. La fuerza y la jugada concreta del motor dependen de la posición y del tiempo disponible; el cliente valida siempre la legalidad.
