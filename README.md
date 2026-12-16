# Apertura Lab

App para estudiar la **Apertura Italiana**, en español rioplatense, con dos modos: **Entrenar** responde con el repertorio de blancas y usa Stockfish cuando falta teoría; **Explorar** permite recorrer un catálogo de 193 entradas jugando por ambos bandos. Hecha con HTML, CSS y JavaScript vanilla. Usa copias locales de **chess.js 1.4.0** y **Stockfish.js 18.0.8 lite single-threaded**.

## Abrir con Live Server

1. Abrí esta carpeta en Visual Studio Code.
2. Instalá la extensión **Live Server**, de Ritwick Dey, si todavía no la tenés.
3. Hacé clic derecho en `index.html` y elegí **Open with Live Server** (o usá **Go Live**).
4. Abrí la dirección local que indica la extensión, normalmente `http://127.0.0.1:5500`.

**No necesitás Node, npm ni conexión a Internet para usar la app con Live Server.** Las piezas, chess.js, el catálogo y Stockfish están incluidos. Usá un navegador moderno con WebAssembly y Web Workers. Abrila mediante un servidor HTTP: hacer doble clic en `index.html` usa `file://`, que bloquea los módulos JavaScript en los navegadores.

Como alternativa, con Node.js 22 o posterior:

```sh
npm start
```

Después abrí `http://127.0.0.1:5500`. El servidor no necesita instalar paquetes. Para cerrarlo, presioná `Ctrl+C` en la terminal. Podés elegir otro puerto con la variable de entorno `PORT`.

## Entrenar

La app abre en Entrenar. Podés cambiar a Explorar desde los botones junto al título. Cada modo conserva su propia sesión mientras la página siga abierta.

- La app empieza después de **1.e4**, con el tablero visto desde las blancas.
- Vos movés **solo las negras**: hacé clic o tocá una pieza y luego uno de sus destinos legales, marcados con un punto. Una captura legal se marca con un aro.
- Después de cada jugada negra se busca una respuesta de repertorio **por posición**, usando los cuatro primeros campos del FEN. Si existe, las blancas responden al instante y muestran su explicación con la etiqueta **Respuesta de repertorio**.
- Si falta teoría, **Stockfish calcula en un Web Worker local** y la respuesta se etiqueta **Sugerencia del motor**. La explicación aclara su origen, sin inventar una idea estratégica del repertorio. El cálculo usa un máximo de 500 ms de búsqueda o profundidad 14, después de cargar el motor; la primera carga puede llevar algo más.
- La búsqueda en el repertorio se repite en cada turno. Una transposición puede devolver la partida a la teoría aunque la jugada blanca anterior haya sido del motor.
- El historial usa `C`, `A`, `T`, `D` y `R` para caballo, alfil, torre, dama y rey.
- También podés entrar al tablero con Tab, recorrerlo con las flechas, elegir con Enter o Espacio y cancelar la selección con Escape. Inicio/Fin recorren la fila.
- **Deshacer** retira tu última jugada y la respuesta automática, si la hubo. Restaura la explicación y permite probar otra rama. Se puede repetir hasta volver a 1.e4.
- **Reiniciar** vuelve a la posición posterior a 1.e4 y limpia el historial de deshacer.
- Mientras Stockfish calcula, el teclado y los controles siguen disponibles. Se espera la respuesta blanca antes de aceptar otra jugada negra. **Deshacer**, **Reiniciar** y **cambiar de modo** cancelan el cálculo y descartan cualquier resultado tardío.
- Al volver a Entrenar, si las blancas todavía deben responder, se inicia un cálculo nuevo. Si el motor falla, no se inventa una jugada: podés reintentar, deshacer o reiniciar.

## Repertorio incluido

La línea común es **1.e4 e5 2.Cf3 Cc6 3.Ac4**.

| Respuesta de las negras | Jugada de las blancas | Idea |
| --- | --- | --- |
| 3...Ac5 | 4.c3 | Preparar d4. |
| 3...Cf6 | 4.d3 | Reforzar e4 y abrir la diagonal del alfil de c1. |
| 3...h6 | 4.d4 | Aprovechar el tiempo para disputar el centro. |

El tramo de teoría inicial llega hasta la cuarta jugada blanca. La práctica continúa: podés seguir moviendo cualquier pieza negra que tenga una jugada legal, y las blancas responden con repertorio o motor. Deshacer sigue permitiendo probar otra rama.

El repertorio disponible sigue siendo la Italiana con blancas. La lógica de respuestas admite cualquiera de los dos colores, pero este checkout no incluye un repertorio ni un selector para estudiar negras. Otros repertorios y las cuentas de usuario quedan para después.

## Explorar

- Elegí **Explorar** junto al título. Arranca tras **1.e4 e5 2.Cf3 Cc6 3.Ac4**, con el orden completo visible en el historial.
- Jugás por **ambos bandos**, sin respuestas automáticas. Podés mover sobre el tablero o elegir un botón de continuación. También hay selección de pieza para coronar a dama, torre, alfil o caballo.
- Aparecen primero las continuaciones del **catálogo**. Cuando existen datos, se muestran las partidas y el porcentaje de la consulta guardada de **Masters**. Son frecuencias por posición, no evaluaciones ni recomendaciones.
- Abrí **Otras jugadas legales** para ver el resto de las opciones. Las tres categorías son: jugada documentada, observada en Masters y legal fuera del catálogo y del listado de Masters. Al jugar, el estado junto al tablero indica la categoría de esa jugada.
- Al agotarse una línea documentada, podés seguir jugando. **Deshacer** retira una sola media jugada y respeta el camino que jugaste; **Reiniciar** vuelve a la raíz tras 3.Ac4.
- En **El mapa de la Italiana**, buscá por nombre original, familia en español o ECO. El filtro distingue 184 entradas cuyo orden exacto parte de la raíz y 9 rutas relacionadas que entran por el Gambito Escocés.
- **Abrir orden original** reproduce la secuencia completa de esa ficha. Podés deshacerla hasta la posición inicial. Las transposiciones comparten continuaciones y nombres por posición sin reemplazar el historial real.
- Los nombres originales se conservan como referencia, incluidos los nodos que la fuente clasifica como Escocesa o Cuatro Caballos. Los cruces principales muestran ideas del informe adjunto.

El catálogo y los siete listados de Masters se cargan desde el JSON local. Explorar funciona sin consultas externas; las atribuciones contienen enlaces opcionales a las fuentes. Si falla la lectura del catálogo, Entrenar sigue disponible y podés reintentar.

## Archivos y separación de responsabilidades

```text
index.html                  Estructura y contenido de la página
styles.css                  Diseño adaptable a escritorio y móvil
assets/pieces.svg           Piezas vectoriales locales, originales
assets/favicon.svg          Ícono de la app
data/italian.js             Repertorio, explicaciones y finales de línea
data/catalogo-italiana.json Catálogo original de 193 entradas y consultas de Masters
data/italian-notes.js       Ideas para los cruces principales, separadas de la interfaz
js/study.js                 Estado, validación, respuestas, deshacer y reinicio
js/repertoire.js            Índice de respuestas del entrenador por posición
js/stockfish.js             Cliente UCI y ciclo de vida del Web Worker
js/catalogue.js             Grafo por posición, búsqueda y etiquetas de familias
js/explorer.js              Sesión de Explorar y su historial real
js/explorer-view.js         Continuaciones, frecuencias y navegador del catálogo
js/notation.js              Conversión de SAN a notación española
js/app.js                   Tablero, interacción y presentación del estado
vendor/chess.js             Biblioteca de ajedrez local
vendor/chess.js.LICENSE     Licencia de chess.js
vendor/README.md            Versión, procedencia y actualización de la biblioteca
vendor/stockfish/           Motor local, licencia GPLv3, autores y fuentes
scripts/serve.js            Servidor estático opcional, sin dependencias
scripts/vendor-stockfish.ps1 Descarga reproducible de los archivos fijados del motor
tests/study.test.js         Pruebas de reglas y estado con Node
tests/training-engine.test.js Respuestas, transposiciones y cancelaciones del entrenador
tests/stockfish.test.js     Protocolo UCI y ciclo de vida del Worker
tests/explorer.test.js      Validación completa del catálogo y de la exploración
tests/browser/study.spec.js Pruebas de clic, toque y presentación con Playwright
tests/browser/explorer.spec.js Pruebas de Explorar en escritorio y móvil emulado
tests/browser/training-engine.spec.js Motor real y carreras con resultados controlados
docs/investigacion-italiana.md Informe recibido, conservado sin cambios
docs/explorar.md            Arquitectura, procedencia y alcance de la verificación
docs/entrenar.md            Repertorio por posición, motor y descarte de resultados tardíos
playwright.config.js       Navegador de escritorio y móvil emulado
package.json               Comandos y dependencias solo para desarrollo
package-lock.json          Versiones reproducibles para desarrollo
.gitignore                 Excluye dependencias y resultados de pruebas
```

El repertorio no contiene lógica de interfaz: `data/italian.js` conserva los órdenes originales en UCI (`e2e4 e7e5`, por ejemplo), con su respuesta, título y explicación. `js/repertoire.js` los compila a un índice por los cuatro primeros campos del FEN de chess.js; así se reconocen transposiciones. `terminal: true` solo indica que terminó el tramo de teoría cargado y permite continuar con el motor. Se rechazan respuestas distintas cargadas para una misma posición, para evitar sobrescrituras silenciosas.

Para sumar una respuesta, agregá una entrada con la secuencia completa anterior a esa respuesta. Para otra apertura, se puede crear otro archivo de datos con el mismo formato y seleccionarlo al iniciar `OpeningStudy`. El modelo ya respeta `repertoireColor` y `studentColor`; sumar un repertorio de negras también requerirá conectarlo a la selección y presentación de color en la interfaz.

## Verificación

Las pruebas de lógica no necesitan instalar dependencias:

```sh
npm test
```

Para repetir las pruebas de navegador, instalá las dependencias de desarrollo:

```sh
npm ci
npm run test:browser
```

Las pruebas usan Google Chrome instalado en el equipo (`channel: 'chrome'`), con dos proyectos: escritorio y móvil emulado con eventos de toque. Playwright inicia y cierra el servidor automáticamente. Si no tenés Chrome, instalalo o cambiá `channel` a `msedge` en `playwright.config.js` para usar Microsoft Edge.

La verificación actual pasó **48 pruebas de lógica y 50 de navegador**. Entrenar cubre la Italiana principal sin llamar al motor, una jugada rara con Stockfish real, una transposición de vuelta al repertorio con un resultado controlado del motor, cancelaciones y resultados fuera de orden, errores y reintento, el uso del bando configurado y el final de partida. Se conservaron las comprobaciones de Explorar: 193 PGN estrictos, 31 jugadas en la raíz, 184 registros por orden exacto, nueve rutas relacionadas, ramas y transposiciones. Los dos modos se prueban con teclado, clic, toque, recursos locales y anchos de 320 a 1440 píxeles.

La emulación móvil comprueba tamaño e interacción por toque; no reemplaza una prueba en un teléfono físico.

Stockfish se distribuye sin cambios con su licencia GPLv3, autores, código fuente y red neuronal de la versión fijada. Los enlaces también están en el pie de la app. Detalles de procedencia y reconstrucción en [vendor/stockfish/README.md](vendor/stockfish/README.md).

## Git

Los archivos quedan sin commit ni push para que puedas revisarlos y guardarlos en tu repositorio. No se configura un remoto.
