// El repertorio usa coordenadas UCI (origen + destino), independientes del idioma.
// Cada clave documenta el orden original anterior a la respuesta, separado por espacios.
// El entrenador compila estos órdenes a un índice por posición (FEN de cuatro campos).
// La clave vacía define la primera jugada automática de las blancas.
// terminal marca el fin del tramo cargado, pero permite seguir con el motor.
export const italian = {
  id: 'italiana-blancas',
  name: 'Apertura Italiana',
  repertoireColor: 'w',
  studentColor: 'b',
  lineLength: 4,
  positions: {
    '': {
      move: 'e2e4',
      title: 'El centro, primero.',
      explanation: 'Las blancas ocupan el centro y abren camino para el alfil de f1 y la dama. Ahora elegí una respuesta con negras.',
    },
    'e2e4 e7e5': {
      move: 'g1f3',
      title: 'Desarrollá con una amenaza.',
      explanation: 'El caballo sale a una casilla activa y ataca el peón de e5. Las blancas desarrollan una pieza mientras preparan el enroque.',
    },
    'e2e4 e7e5 g1f3 b8c6': {
      move: 'f1c4',
      title: 'El alfil mira a f7.',
      explanation: 'El alfil apunta a f7, el punto que solo defiende el rey negro. Con las piezas menores activas, las blancas ya pueden enrocar corto.',
    },
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5': {
      move: 'c2c3',
      title: 'Prepará el avance central.',
      explanation: 'Con c3, las blancas preparan d4 para construir un centro de peones y ganar espacio. El peón de c3 va a sostener ese avance.',
      terminal: true,
    },
    'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6': {
      move: 'd2d3',
      title: 'Primero, un centro firme.',
      explanation: 'El peón de d3 refuerza e4 ante el ataque del caballo y abre la diagonal del alfil de c1. Las blancas sostienen el centro y siguen desarrollando sus piezas.',
      terminal: true,
    },
    'e2e4 e7e5 g1f3 b8c6 f1c4 h7h6': {
      move: 'd2d4',
      title: 'Aprovechá para tomar espacio.',
      explanation: 'Las blancas aprovechan el tiempo que las negras dedicaron a h6 para disputar el centro con d4. Así ganan espacio y abren líneas para sus piezas.',
      terminal: true,
    },
  },
};
