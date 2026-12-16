# Apertura Italiana · Investigación para Apertura Lab

16 de diciembre de 2026

La Italiana empieza con **1.e4 e5 2.Cf3 Cc6 3.Ac4**. El alfil apunta a f7 y las blancas pueden elegir entre desarrollar con calma, abrir el centro con d4 o buscar un juego de gambito. En los ejemplos de este informe y en el archivo de datos se usa SAN internacional porque es el formato que procesa chess.js. La interfaz de Apertura Lab ya convierte las piezas al español. [Chess.com · Apertura Italiana](https://www.chess.com/openings/Italian-Game)

## Qué cubre el catálogo

El archivo `catalogo-italiana.json` reúne **193 entradas verificadas** al reproducirlas desde la posición inicial con chess.js 1.4.0, la versión incluida en Apertura Lab. Abarca todas las entradas de la revisión de Lichess cuyo nombre pertenece a la Italiana o cuyo orden publicado comienza con la secuencia raíz de la Italiana. El criterio se aplicó a los cinco volúmenes del catálogo. La entrada más extensa llega a 27 medias jugadas.

| Ámbito en el JSON | Entradas | Cómo leerlas |
| --- | ---: | --- |
| `italiana` | 178 | La secuencia empieza con la raíz y el nombre de la fuente pertenece a la Italiana. Incluye la propia raíz. |
| `orden_alternativo` | 9 | Lichess las nombra dentro de la Italiana. El orden publicado empieza con 3.d4 y entra por el Gambito Escocés. Conviene ofrecerlas como rutas relacionadas y comprobar los puntos de encuentro por posición. |
| `salida_desde_italiana` | 6 | La secuencia empieza en la Italiana y la fuente clasifica el nodo final como Variante Italiana de los Cuatro Caballos o como una línea de la Escocesa. |

Hay **184 entradas que salen de la raíz por su orden exacto**, incluida la raíz. Los códigos ECO principales son C50–C59, con cruces en C44 y C47. Una entrada puede nombrar una rama intermedia que sigue más adelante. Algunos nombres aparecen en varios órdenes o profundidades, por lo que el nombre y el código ECO sirven para buscar, y el identificador de cada registro sirve para distinguirlo. Las 193 entradas terminan en posiciones distintas en esta revisión.

Además, `raiz.respuestasLegales` enumera las **31 respuestas legales de negras** en ese primer cruce. Siete aparecen en el catálogo como inicio de una rama con nombre. En otras posiciones, chess.js puede calcular las jugadas legales en el momento. Eso da acceso a todas las alternativas sobre el tablero, mientras que el catálogo aporta nombres y líneas documentadas hasta el punto que cubre la fuente. [Lichess · Revisión usada, CC0](https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074)

## Mapa de variantes

Las jugadas de cada fila continúan después de **1.e4 e5 2.Nf3 Nc6 3.Bc4**.

| Familia | Secuencia a partir de 3.Ac4 | Qué cambia en el tablero |
| --- | --- | --- |
| Giuoco Piano clásico | `3...Bc5 4.c3 Nf6 5.d4` | c3 prepara la expansión con d4. Tras `5...exd4`, los registros se abren en `6.cxd4`, `6.e5`, `6.b4` (Dubov) y otras alternativas. El jaque `...Bb4+` tras `cxd4` lleva a ramas de Greco y Møller. |
| Giuoco Pianissimo | `3...Bc5 4.d3`, `3...Bc5 4.c3 Nf6 5.d3` o `3...Nf6 4.d3 Bc5` | d3 sostiene e4 y retrasa la apertura del centro. c3, O-O, Re1 y el desarrollo del caballo de b1 son recursos según la posición. `4.d3 f5` es el Gambito Lucchini. |
| Gambito Evans | `3...Bc5 4.b4` | `4...Bxb4 5.c3` gana tiempo sobre el alfil y prepara d4. `4...Bb6` rehúsa el gambito. El catálogo incluye `...Ba5`, `...Bc5`, `...Be7`, `...Bd6` y variantes como Lasker, Compromised Defense y Stone–Ware. |
| Otras salidas tras …Bc5 | `4.O-O`, `4.d4`, `4.Nc3`, `4.Bxf7+` | `4.O-O Nf6 5.d4` es Deutz. `4.d4` directo figura como Rosentreter. `4.Nc3` puede entrar en Cuatro Caballos. `4.Bxf7+` identifica el gambito histórico Jerome. |
| Dos Caballos con d3 | `3...Nf6 4.d3` | d3 defiende e4, atacado por el caballo negro. `4...Bc5` transpone al Pianissimo y `4...Be7` mantiene un desarrollo distinto del alfil negro. |
| Dos Caballos con Ng5 | `3...Nf6 4.Ng5` | El caballo y el alfil atacan f7. Tras `4...d5 5.exd5`, aparecen Polerio `5...Na5`, Fritz `5...Nd4`, Ulvestad `5...b5` y `5...Nxd5`. |
| Polerio | `3...Nf6 4.Ng5 d5 5.exd5 Na5` | Las negras atacan el alfil. Incluye `6.Bb5+ c6 7.dxc6 bxc6` con `8.Be2` o `8.Qf3`, y `6.d3` como alternativa (Kieseritzky). |
| Fegatello y Lolli | `3...Nf6 4.Ng5 d5 5.exd5 Nxd5` | El Fegatello o Fried Liver entra con `6.Nxf7`, que expone al rey si captura en f7. El Ataque Lolli entra con `6.d4`. Son ramas distintas. |
| Contraataque Traxler | `3...Nf6 4.Ng5 Bc5` | Las negras activan el alfil contra f2. Separar `5.Bxf7+` de `5.Nxf7`; en la segunda rama aparece `5...Bxf2+`. |
| Dos Caballos con d4 | `3...Nf6 4.d4` | Variante Abierta. `4...exd4 5.O-O Bc5 6.e5` conduce al Ataque Max Lange. El catálogo incluye cruces con el Gambito Escocés y el Gambito Nakhmanson. |
| Defensa Húngara | `3...Be7` | El alfil de f8 se desarrolla en e7. Ejemplo del catálogo: `4.d4 exd4 5.c3 Nf6 6.e5 Ne4` (Tartakower). |
| Otras terceras jugadas negras | `3...d6`, `3...h6`, `3...Nd4`, `3...f5` | Defensa de París, defensa Anti-Fegatello, gambito Blackburne–Kostić y gambito Rousseau, respectivamente. El JSON conserva los nombres de la fuente. |

Fuentes para los nombres, órdenes e ideas de juego: [Lichess · Catálogo fijado](https://github.com/lichess-org/chess-openings/blob/48a8c0e733facfdc9a3723fe882e51ec28014074/c.tsv) · [Chess.com · Giuoco Piano](https://www.chess.com/openings/Giuoco-Piano-Game) · [Chess.com · Dos Caballos](https://www.chess.com/openings/Italian-Game-Two-Knights-Defense) · [Chess.com · Fegatello](https://www.chess.com/openings/Italian-Game-Fried-Liver-Attack) · [ChessScreenshot · Pianissimo moderno](https://chessscreenshot.com/openings/italian-giuoco-pianissimo)

## Orden para presentar las variantes

El JSON guarda una consulta a Masters de Lichess en siete posiciones. Estos son recuentos de continuaciones **por posición**, de modo que pueden incluir partidas llegadas por otros órdenes. Sirven para ordenar opciones dentro de cada posición, sin convertir popularidad en evaluación ni inferir cómo juega el público de Apertura Lab.

| Posición | Partidas en Masters | Continuaciones observadas |
| --- | ---: | --- |
| Tras `3.Bc4` | 51.257 | `...Bc5` 26.897 · `...Nf6` 22.421 · `...Be7` 1.087 · `...d6` 661 · `...g6` 133 |
| Tras `3...Bc5` | 26.979 | `c3` 14.996 · `O-O` 5.267 · `d3` 4.375 · `b4` 1.767 |
| Tras `3...Nf6` | 22.458 | `d3` 16.724 · `Ng5` 3.646 · `d4` 1.775 |
| Tras `3...Bc5 4.c3 Nf6` | 14.427 | `d3` 10.710 · `d4` 3.280 · `b4` 375 |
| Tras `3...Bc5 4.d3` | 4.404 | `...Nf6` 4.041 · `...d6` 299 · `...h6` 47 |
| Tras `3...Bc5 4.b4` | 1.767 | `...Bxb4` 1.526 · `...Bb6` 222 |
| Tras `3...Nf6 4.Ng5` | 3.646 | `...d5` 3.511 · `...Bc5` 131 |

La cobertura de nombres y la frecuencia se complementan. Por ejemplo, `3...g6` aparece en 133 partidas de la consulta, aunque el catálogo fijado no le da una rama desde la raíz. Puede mostrarse por su jugada SAN como alternativa observada. El campo `partidasListadoMasters: null` significa que la respuesta no aparece en el listado devuelto. Cada consulta conserva su URL en el JSON. [Documentación oficial de Lichess](https://lichess-org.github.io/api/#tag/Opening-Explorer) · [Consulta en la posición inicial de la Italiana](https://explorer.lichess.org/masters?play=e2e4,e7e5,g1f3,b8c6,f1c4&moves=35&topGames=0)

## Prompt para Codex

> Implementá en Apertura Lab un **modo Explorar para la Apertura Italiana** con el archivo adjunto `catalogo-italiana.json`. Usá este informe como referencia de alcance. La aplicación actual usa `app.mjs`, `repertorio.mjs` y chess.js local. Mantené el entrenador automático como modo Entrenar, con sus jugadas y explicaciones existentes. Agregá Explorar como opción al elegir Italiana.
>
> - Importá el catálogo como datos estáticos locales. Conservá las 193 entradas, el ECO, el nombre original, la secuencia completa y la atribución CC0 a la revisión indicada. El explorador tiene que funcionar sin consultar servicios externos en tiempo de ejecución.
> - En Explorar arrancá en la posición de la Italiana tras `1.e4 e5 2.Nf3 Nc6 3.Bc4`, con esas jugadas visibles en el historial. El usuario juega por ambos bandos. Mostrá primero continuaciones del catálogo y, cuando haya datos, indicá jugadas observadas en Masters y su frecuencia. Permití ver y jugar cualquier jugada legal calculada por chess.js, con una forma clara de volver atrás. Si se agota una línea documentada, seguí permitiendo jugar y deshacer. Distinguir en el estado del tablero entre una jugada documentada, una observada en las consultas guardadas y una legal fuera de catálogo.
> - Indexá nombres por posición usando los cuatro primeros campos del FEN de chess.js: piezas, turno, enroque y captura al paso. Guardá el historial real para que deshacer vuelva al camino jugado. Conservá todas las jugadas de cada posición, deduplicadas por UCI. Usá el grafo por posición para compartir continuaciones entre transposiciones y permití abrir por separado el orden original de cada entrada. Tratá los registros de Gambito Escocés con `orden_alternativo` como rutas relacionadas. Mantené sus órdenes originales y conectalos con la Italiana en las posiciones coincidentes. Mostrá los nombres de Cuatro Caballos y Escocesa cuando la fuente clasifique el nodo como tal.
> - Permití encontrar variantes por nombre y ECO. Mostrá SAN en español como el entrenador actual, con etiquetas comprensibles para las familias principales. Conservá el nombre original como referencia. Usá las ideas de este informe para anotar los cruces principales y mostrales a las ramas restantes su nombre y jugadas.
> - Verificá que todos los PGN se reproducen con chess.js en modo estricto y que sus SAN, UCI y posiciones finales coinciden. Confirmá que la raíz tiene 31 respuestas legales y que 184 registros se alcanzan por su orden exacto desde la raíz, contando su propia ficha. Probá que frente a `3...Bc5` se puedan elegir `c3`, `d3`, `b4` y `O-O`, y frente a `3...Nf6`, `d3`, `Ng5` y `d4`.
> - Probá Evans aceptado y rehusado, Polerio frente a `5...Na5`, Fegatello y Lolli frente a `5...Nxd5`, y las dos capturas de f7 frente al Traxler. Confirmá que `3...Bc5 4.d3 Nf6` y `3...Nf6 4.d3 Bc5` muestran las mismas continuaciones y mantienen su propio historial al deshacer. Probá `3...g6` como jugada observada y `3...a5` como jugada legal fuera del catálogo y del listado de Masters. Verificá que el Entrenador sigue funcionando con sus repertorios de Blancas y Negras y que Explorar se puede usar con teclado y en una pantalla móvil.

En la versión revisada del proyecto, `compile()` agrupa respuestas con un `Map` y `replies.set()` deja una sola jugada por posición. Por eso importar las líneas como filas adicionales del entrenador haría que algunas se pisen. El modo Explorar puede compartir la lógica de tablero y mantener su propio índice de variantes. El catálogo queda listo como insumo para esa implementación.
