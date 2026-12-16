# Apertura Lab

Primera versión de una app para estudiar la **Apertura Italiana con blancas**, en español rioplatense. Hecha con HTML, CSS y JavaScript vanilla. Usa una copia local de **chess.js 1.4.0** para validar jugadas y manejar el estado del tablero.

## Abrir con Live Server

1. Abrí esta carpeta en Visual Studio Code.
2. Instalá la extensión **Live Server**, de Ritwick Dey, si todavía no la tenés.
3. Hacé clic derecho en `index.html` y elegí **Open with Live Server** (o usá **Go Live**).
4. Abrí la dirección local que indica la extensión, normalmente `http://127.0.0.1:5500`.

**No necesitás Node, npm ni conexión a Internet para usar la app con Live Server.** Las piezas y chess.js están incluidos. Abrila mediante un servidor HTTP: hacer doble clic en `index.html` usa `file://`, que bloquea los módulos JavaScript en los navegadores.

Como alternativa, con Node.js 22 o posterior:

```sh
npm start
```

Después abrí `http://127.0.0.1:5500`. El servidor no necesita instalar paquetes. Para cerrarlo, presioná `Ctrl+C` en la terminal. Podés elegir otro puerto con la variable de entorno `PORT`.

## Cómo practicar

- La app empieza después de **1.e4**, con el tablero visto desde las blancas.
- Vos movés **solo las negras**: hacé clic o tocá una pieza y luego uno de sus destinos legales, marcados con un punto. Una captura legal se marca con un aro.
- Las blancas responden al instante y muestran la idea detrás de la jugada. El historial usa `C`, `A`, `T`, `D` y `R` para caballo, alfil, torre, dama y rey.
- También podés entrar al tablero con Tab, recorrerlo con las flechas, elegir con Enter o Espacio y cancelar la selección con Escape. Inicio/Fin recorren la fila.
- **Deshacer** retira tu última jugada y la respuesta automática, si la hubo. Restaura la explicación y permite probar otra rama. Se puede repetir hasta volver a 1.e4.
- **Reiniciar** vuelve a la posición posterior a 1.e4 y limpia el historial de deshacer.
- Una jugada legal sin respuesta cargada queda en el tablero con el mensaje **“Esta posición todavía no tiene una respuesta cargada”**. Para continuar, usá Deshacer o Reiniciar.

## Repertorio incluido

La línea común es **1.e4 e5 2.Cf3 Cc6 3.Ac4**.

| Respuesta de las negras | Jugada de las blancas | Idea |
| --- | --- | --- |
| 3...Ac5 | 4.c3 | Preparar d4. |
| 3...Cf6 | 4.d3 | Reforzar e4 y abrir la diagonal del alfil de c1. |
| 3...h6 | 4.d4 | Aprovechar el tiempo para disputar el centro. |

Las tres líneas terminan después de la cuarta jugada blanca. La posición queda visible, se avisa que terminó la línea y Deshacer permite probar otra respuesta de las negras.

Esta etapa incluye únicamente la Italiana con blancas. Otros repertorios, el repertorio de negras, Stockfish y las cuentas de usuario quedan para después.

## Archivos y separación de responsabilidades

```text
index.html                  Estructura y contenido de la página
styles.css                  Diseño adaptable a escritorio y móvil
assets/pieces.svg           Piezas vectoriales locales, originales
assets/favicon.svg          Ícono de la app
data/italian.js             Repertorio, explicaciones y finales de línea
js/study.js                 Estado, validación, respuestas, deshacer y reinicio
js/notation.js              Conversión de SAN a notación española
js/app.js                   Tablero, interacción y presentación del estado
vendor/chess.js             Biblioteca de ajedrez local
vendor/chess.js.LICENSE     Licencia de chess.js
vendor/README.md            Versión, procedencia y actualización de la biblioteca
scripts/serve.js            Servidor estático opcional, sin dependencias
tests/study.test.js         Pruebas de reglas y estado con Node
tests/browser/study.spec.js Pruebas de clic, toque y presentación con Playwright
playwright.config.js       Navegador de escritorio y móvil emulado
package.json               Comandos y dependencias solo para desarrollo
package-lock.json          Versiones reproducibles para desarrollo
.gitignore                 Excluye dependencias y resultados de pruebas
```

El repertorio no contiene lógica de interfaz: `data/italian.js` define las posiciones con secuencias de coordenadas UCI (`e2e4 e7e5`, por ejemplo). Cada posición tiene la respuesta blanca, un título, una explicación y, opcionalmente, `terminal: true`. Se usan coordenadas internas para mantener los datos independientes de la notación española mostrada al usuario.

Para sumar una respuesta, agregá una entrada con la secuencia completa anterior a esa respuesta. Para otra apertura, se puede crear otro archivo de datos con el mismo formato y seleccionarlo al iniciar `OpeningStudy`. Un futuro modo con repertorio de negras también necesitará adaptar el flujo inicial y la elección de color en la interfaz; no está implementado en esta etapa.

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

La suite comprueba las tres ramas, sus explicaciones, el final de línea, la selección exclusiva de negras, los destinos legales, una jugada ilegal, jugadas legales fuera del repertorio, el historial en español, Deshacer repetido, el cambio de rama, Reiniciar y el bloqueo al terminar. Las pruebas de navegador también revisan el teclado, el tablero cuadrado, la ausencia de errores de JavaScript, la carga local de recursos y la ausencia de desborde horizontal entre 320 y 1440 píxeles.

La emulación móvil comprueba tamaño e interacción por toque; no reemplaza una prueba en un teléfono físico.

## Git

Los archivos quedan sin commit ni push para que puedas revisarlos y guardarlos en tu repositorio. No se configura un remoto.
