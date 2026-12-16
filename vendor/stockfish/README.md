# Stockfish.js 18.0.8 · lite single-threaded

Motor distribuido sin modificaciones, separado de la interfaz mediante un Web Worker y el protocolo UCI. Copyright de Chess.com, LLC y de los colaboradores de Stockfish, bajo **GNU GPL versión 3**. La licencia completa está en [Copying.txt](Copying.txt) y los créditos en [AUTHORS](AUTHORS).

## Procedencia fijada

- Paquete: [`stockfish@18.0.8`](https://www.npmjs.com/package/stockfish/v/18.0.8), distribuido por nmrugg/Stockfish.js. Se descargaron únicamente los archivos lite single-threaded del paquete mediante UNPKG.
- Revisión del código fuente (`gitHead` del paquete): [`93c994592dcf3b4b21052ab925e9b534df9c0918`](https://github.com/nmrugg/stockfish.js/tree/93c994592dcf3b4b21052ab925e9b534df9c0918).
- Código fuente de esa revisión, con scripts de compilación y licencia: [stockfish.js-18.0.8-source.tar.gz](stockfish.js-18.0.8-source.tar.gz).
- Red neuronal usada por el build lite: [nn-9067e33176e8.nnue](nn-9067e33176e8.nnue), de Linmiao Xu, descargada del [servidor oficial de redes de Stockfish](https://tests.stockfishchess.org/api/nn/nn-9067e33176e8.nnue). Su SHA-256 coincide con el prefijo publicado del nombre.

Los archivos de código fuente y la red se distribuyen junto al motor y tienen enlaces en el pie de la app. La red ya está embebida en el WASM; la copia `.nnue` y el archivo de fuentes se incluyen para reconstrucción y no se descargan al jugar.

## Reconstrucción

Extraé el archivo de fuentes, copiá `nn-9067e33176e8.nnue` a `src/` y seguí las instrucciones y el script `build.js` de esa revisión. El proyecto fija Emscripten **3.1.7**; instalá las dependencias de desarrollo de su `package.json` y usá `node build.js --lite --single-threaded -f`. El archivo `src/lite_nets.h` identifica la red usada. No es necesario compilar ni instalar dependencias para ejecutar Apertura Lab.

Para recuperar archivos locales faltantes se puede ejecutar `scripts/vendor-stockfish.ps1` desde PowerShell. La descarga usa versiones y revisión fijas y salta archivos existentes. Estos servidores se consultan solo al ejecutar ese script de mantenimiento; la app no los consulta.

## Archivos y SHA-256

| Archivo | SHA-256 |
| --- | --- |
| `stockfish-18-lite-single.js` | `5243fd9b276cab7dfe3ad1d43ab9ead73568fac76468c614242977a210c4a391` |
| `stockfish-18-lite-single.wasm` | `a8fbc05ec6920b56d7485826dcb02c5ffd2826bcbf751cf973046f237a9096f1` |
| `stockfish.js-18.0.8-source.tar.gz` | `ef9b6e9bd66de9869dc4715979ada23c6ab4fa96648025823a0a865f300667b2` |
| `nn-9067e33176e8.nnue` | `9067e33176e8c5edb7aa8db6a3aedd012f84a1f39872e86357c6c2d0993f314d` |

Solo el JS (~21 KB) y el WASM (~7,3 MB) se cargan al necesitar una sugerencia. Se sirven desde el mismo origen que la app. Esta versión de un solo hilo funciona en un Worker sin requerir aislamiento entre orígenes.
