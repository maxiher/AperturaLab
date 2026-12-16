# Modo Explorar · Apertura Italiana

Implementación de la sección «Prompt para Codex» del [informe recibido](investigacion-italiana.md), adaptada a los archivos que existen en este repositorio.

## Datos y procedencia

`data/catalogo-italiana.json` es una copia sin cambios del archivo entregado. Conserva las 193 entradas, sus identificadores, ámbitos, nombres originales, ECO, PGN, SAN, UCI, posiciones finales y siete consultas guardadas de Masters. `docs/investigacion-italiana.md` también conserva el informe original.

Los nombres y órdenes provienen de **Lichess Chess Opening Names**, licencia **CC0-1.0**, revisión `48a8c0e733facfdc9a3723fe882e51ec28014074`. El JSON conserva los enlaces y el hash del archivo fuente. La interfaz muestra la atribución y un enlace a esa revisión. Los datos de Masters corresponden a la consulta del **16/12/2026**; no se actualizan automáticamente.

La app no necesita servicios externos para explorar. El JSON se lee por HTTP desde el propio servidor estático, igual que el resto de los archivos. Las ideas se ubican en `data/italian-notes.js`, con el informe como referencia; no se atribuyen ideas a las posiciones sin una anotación.

## Modelo

`js/catalogue.js` construye un grafo independiente del entrenador. La clave es el FEN normalizado por chess.js con sus **cuatro primeros campos**: piezas, turno, derechos de enroque y captura al paso. Los contadores de jugadas no forman parte de la identidad.

Cada nodo conserva todas sus salidas en un `Map` por UCI, con el conjunto de registros que usan cada arista. Los nombres se asignan a la posición final de cada registro. Por eso un mismo nodo puede compartir continuaciones entre varios órdenes, sin sobrescribirlas con una única respuesta automática. La unión incluye los nueve órdenes alternativos del Gambito Escocés.

`js/explorer.js` mantiene una instancia de chess.js y el historial efectivamente jugado. Deshacer usa `chess.undo()`, no reconstruye una ruta elegida por el grafo. La sesión normal tiene como límite de deshacer la raíz después de 3.Ac4. Al abrir el orden original de una entrada, el límite pasa a ser la posición inicial para permitir recorrerlo entero. Reiniciar siempre vuelve a la raíz de la Italiana.

Cada jugada se clasifica según la posición **anterior** y su UCI: primero se busca una arista documentada, luego una aparición en el listado de Masters guardado, y finalmente se considera legal fuera de esos datos. Que una jugada no aparezca en una consulta no significa que no exista en toda la base de Masters. Cuando hay frecuencias, el porcentaje usa las partidas totales guardadas para esa posición; no se interpreta como evaluación.

La sesión conserva el orden real incluso al reingresar a una posición conocida por otro camino. Un final de línea documentada no bloquea jugadas posteriores. Solo la ausencia de jugadas legales impide continuar sobre el tablero; Deshacer sigue disponible. La interfaz admite enroque, captura al paso y las cuatro promociones a través de chess.js.

## Integración con Entrenar

`js/app.js` comparte la representación del tablero, el historial en notación española, los controles y el teclado. La carga del catálogo es diferida: un fallo al leer el JSON no impide entrenar y permite reintentar. Entrenar y Explorar tienen instancias y sesiones separadas; cambiar de modo conserva ambas hasta recargar la página.

`data/italian.js` conserva las jugadas y explicaciones del entrenador existente. Entrenar ahora consulta ese repertorio por posición y usa Stockfish fuera de teoría, con su propio estado y cancelación de cálculos: ver [entrenar.md](entrenar.md). En este checkout no existen los archivos `app.mjs` o `repertorio.mjs` mencionados por el informe. El modelo admite ambos colores, pero la interfaz sigue ofreciendo el repertorio de blancas disponible.

## Comprobación de la etapa Explorar

Los recuentos siguientes corresponden a la incorporación de Explorar. La suite actual, que también cubre Stockfish y el nuevo Entrenar, pasó 48 pruebas de lógica y 50 de navegador.

- **32 pruebas de lógica aprobadas** con `npm test`, incluidas las 11 existentes del entrenador.
- Los 193 PGN se cargaron con `loadPgn(..., { strict: true })`: sus SAN, UCI y posiciones finales coinciden exactamente con el JSON.
- Se confirmaron las 31 respuestas legales de la raíz, los 184 registros por orden exacto (incluida su ficha) y las nueve rutas relacionadas. Se verificó cada arista de cada registro y su deduplicación por UCI.
- Se comprobaron las alternativas c3, d3, b4 y O-O ante ...Ac5; d3, Cg5 y d4 ante ...Cf6; Evans aceptado y rehusado; Polerio; Fegatello; Lolli; y las dos capturas de f7 del Traxler.
- Los dos órdenes del Pianissimo comparten todas las continuaciones y vuelven a su propio camino al deshacer. Los nueve órdenes alternativos conservan sus secuencias originales y coinciden con nodos alcanzados desde la Italiana.
- Se comprobaron los nodos clasificados como Escocesa y Cuatro Caballos, las consultas guardadas, g6 como observada y a5 como legal fuera de catálogo, el juego posterior a un final documentado y la coronación a cualquiera de las cuatro piezas.
- **38 pruebas de navegador aprobadas** con `npm run test:browser`: escritorio y móvil emulado con toque, teclado, búsqueda, apertura de órdenes originales, deshacer, reinicio, cambio de modo, error y reintento de carga del JSON, ausencia de errores de JavaScript y de solicitudes remotas, y anchos entre 320 y 1440 píxeles.

Las pruebas usan Chrome; móvil es emulación, no una prueba en un teléfono físico. Explorar mantiene su alcance y no usa Stockfish.
