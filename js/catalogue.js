import { Chess } from '../vendor/chess.js';
import { moveCoordinates, spanishSan } from './notation.js';

export function positionKey(fen) {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function playUci(chess, uci) {
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] ? { promotion: uci[4] } : {}) });
}

export function spanishSequence(san) {
  return san.map((move, index) => `${index % 2 === 0 ? `${index / 2 + 1}. ` : ''}${spanishSan(move)}`).join(' ');
}

export function familyLabel(entry) {
  const name = entry.nombreFuente;
  for (const [pattern, label] of [
    [/^Four Knights Game/, 'Cuatro Caballos'],
    [/Scotch Game/, 'Escocesa'],
    [/Anti-Fried Liver/, 'Defensa Anti-Fegatello'],
    [/Fried Liver/, 'Fegatello'],
    [/Lolli/, 'Ataque Lolli'],
    [/Traxler/, 'Contraataque Traxler'],
    [/Polerio/, 'Defensa Polerio'],
    [/Evans/, 'Gambito Evans'],
    [/Pianissimo/, 'Giuoco Pianissimo'],
    [/Hungarian/, 'Defensa Húngara'],
    [/Max Lange/, 'Ataque Max Lange'],
    [/Scotch Gambit/, 'Gambito Escocés'],
    [/Two Knights/, 'Dos Caballos'],
    [/Giuoco Piano/, 'Giuoco Piano'],
    [/Rousseau/, 'Gambito Rousseau'],
    [/Paris/, 'Defensa de París'],
    [/Blackburne/, 'Gambito Blackburne–Kostić'],
  ]) {
    if (pattern.test(name)) return label;
  }
  return 'Italiana';
}

export const scopeLabels = {
  italiana: 'Italiana',
  orden_alternativo: 'Ruta relacionada · Gambito Escocés',
  salida_desde_italiana: 'Salida desde la Italiana',
};

export function normalized(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

// Grafo independiente del entrenador: cada posición conserva TODAS sus salidas.
// Una arista UCI puede pertenecer a varios registros y órdenes originales.
export function buildCatalogue(data) {
  const nodes = new Map();
  const entries = new Map(data.lineas.map((entry) => [entry.id, entry]));
  function nodeFor(fen) {
    const key = positionKey(fen);
    if (!nodes.has(key)) nodes.set(key, { key, moves: new Map(), entries: [], lineIds: new Set() });
    return nodes.get(key);
  }

  for (const entry of data.lineas) {
    const chess = new Chess();
    let node = nodeFor(chess.fen());
    node.lineIds.add(entry.id);
    for (const [index, san] of entry.san.entries()) {
      const move = chess.move(san, { strict: true });
      const uci = moveCoordinates(move);
      if (uci !== entry.uci[index] || move.san !== san) throw new Error(`Datos inconsistentes en ${entry.id}`);
      const nextNode = nodeFor(chess.fen());
      if (!node.moves.has(uci)) node.moves.set(uci, { uci, san: move.san, to: nextNode.key, lineIds: new Set() });
      node.moves.get(uci).lineIds.add(entry.id);
      nextNode.lineIds.add(entry.id);
      node = nextNode;
    }
    if (node.key !== entry.posicionFinal) throw new Error(`Posición final inconsistente en ${entry.id}`);
    node.entries.push(entry);
  }

  const masters = new Map(data.exploradorMasters.posiciones.map((position) => [
    position.posicion,
    { ...position, moves: new Map(position.jugadas.map((move) => [move.uci, move])) },
  ]));
  return { data, nodes, entries, masters };
}

export function searchEntries(catalogue, query = '', scope = 'all') {
  const terms = normalized(query).trim().split(/\s+/).filter(Boolean);
  return catalogue.data.lineas.filter((entry) => {
    if (scope === 'related' && entry.ambito !== 'orden_alternativo') return false;
    if (scope === 'root' && entry.ambito === 'orden_alternativo') return false;
    const text = normalized(`${entry.eco} ${entry.nombreFuente} ${familyLabel(entry)} ${scopeLabels[entry.ambito]}`);
    return terms.every((term) => text.includes(term));
  });
}
