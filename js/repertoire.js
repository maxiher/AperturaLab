import { Chess } from '../vendor/chess.js';
import { playUci, positionKey } from './catalogue.js';

// El archivo conserva sus órdenes y explicaciones; el entrenador consulta por FEN.
export function compileRepertoire(repertoire) {
  const positions = new Map();
  for (const [sequence, entry] of Object.entries(repertoire.positions)) {
    const chess = new Chess();
    for (const uci of sequence.split(' ').filter(Boolean)) playUci(chess, uci);
    const key = positionKey(chess.fen());
    if (chess.turn() !== repertoire.repertoireColor) throw new Error('La respuesta no corresponde al bando del repertorio');
    playUci(chess, entry.move);
    if (positions.has(key) && positions.get(key).move !== entry.move) throw new Error('Dos respuestas de repertorio distintas para la misma posición');
    if (!positions.has(key)) positions.set(key, entry);
  }
  return positions;
}
