import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Chess } from '../vendor/chess.js';
import { buildCatalogue, familyLabel, playUci, positionKey, searchEntries } from '../js/catalogue.js';
import { OpeningExplorer } from '../js/explorer.js';
import { moveCoordinates } from '../js/notation.js';
import { italianNotes } from '../data/italian-notes.js';

const data = JSON.parse(await readFile(new URL('../data/catalogo-italiana.json', import.meta.url), 'utf8'));
const catalogue = buildCatalogue(data);
function explore(sequence = '') {
  const explorer = new OpeningExplorer(catalogue);
  play(explorer, sequence);
  return explorer;
}
function play(explorer, sequence) {
  for (const san of sequence.split(' ').filter(Boolean)) {
    const move = explorer.chess.moves({ verbose: true }).find((candidate) => candidate.san === san);
    assert.ok(move, `Jugada legal: ${san}`);
    assert.equal(explorer.playMove(move.from, move.to, move.promotion).ok, true);
  }
}
function options(explorer) { return explorer.continuations().filter((move) => move.kind === 'documented').map((move) => move.san); }

test('193 PGN estrictos coinciden con SAN, UCI y las posiciones finales del catálogo', () => {
  assert.equal(data.lineas.length, 193);
  assert.equal(catalogue.entries.size, 193);
  assert.equal(new Set(data.lineas.map((entry) => entry.posicionFinal)).size, 193);
  for (const entry of data.lineas) {
    const chess = new Chess();
    chess.loadPgn(entry.pgn, { strict: true });
    assert.deepEqual(chess.history(), entry.san, entry.id);
    assert.deepEqual(chess.history({ verbose: true }).map(moveCoordinates), entry.uci, entry.id);
    assert.equal(positionKey(chess.fen()), entry.posicionFinal, entry.id);
    assert.ok(catalogue.nodes.get(entry.posicionFinal).entries.includes(entry));
  }
});

test('la raíz tiene 31 jugadas legales y 184 entradas por orden exacto, incluida la raíz', () => {
  const explorer = explore();
  assert.equal(explorer.key, data.raiz.posicion);
  assert.deepEqual(explorer.chess.history(), data.raiz.san);
  assert.equal(explorer.continuations().length, 31);
  assert.equal(explorer.canUndo, false);
  assert.equal(explorer.undo(), false);
  const exact = data.lineas.filter((entry) => data.raiz.uci.every((uci, index) => entry.uci[index] === uci));
  assert.equal(exact.length, 184);
  assert.equal(exact.filter((entry) => entry.uci.length === 5).length, 1);
  assert.equal(data.lineas.filter((entry) => entry.ambito === 'orden_alternativo').length, 9);
  const actual = explorer.continuations().map((move) => move.uci).sort();
  assert.deepEqual(actual, data.raiz.respuestasLegales.map((move) => move.uci).sort());
});

test('conserva cada arista UCI y cada nombre al unir las posiciones', () => {
  for (const entry of data.lineas) {
    const chess = new Chess();
    for (const uci of entry.uci) {
      const before = catalogue.nodes.get(positionKey(chess.fen()));
      assert.ok(before.moves.get(uci).lineIds.has(entry.id));
      playUci(chess, uci);
      assert.equal(before.moves.get(uci).to, positionKey(chess.fen()));
    }
  }
  for (const node of catalogue.nodes.values()) {
    assert.equal(new Set([...node.moves.values()].map((edge) => edge.uci)).size, node.moves.size);
  }
});

test('los cuatro campos del FEN incluyen turno, enroque y captura al paso', () => {
  const fen = 'r3k2r/8/8/8/3pP3/8/8/R3K2R b KQkq e3';
  assert.equal(positionKey(`${fen} 12 24`), fen);
  assert.equal(positionKey(`${fen} 0 3`), fen);
  assert.notEqual(positionKey(`${fen} 0 3`), positionKey(`${fen.replace(' e3', ' -')} 0 3`));
});

test('Masters guardados: posiciones y SAN/UCI coinciden; frecuencia no se inventa', () => {
  for (const snapshot of data.exploradorMasters.posiciones) {
    const chess = new Chess();
    for (const uci of snapshot.uci) playUci(chess, uci);
    assert.equal(positionKey(chess.fen()), snapshot.posicion);
    assert.deepEqual(chess.history(), snapshot.san);
    for (const observed of snapshot.jugadas) {
      const move = chess.moves({ verbose: true }).find((move) => moveCoordinates(move) === observed.uci);
      assert.equal(move?.san, observed.san);
      assert.equal(observed.partidas, observed.blancas + observed.tablas + observed.negras);
    }
  }
  const root = explore();
  const g6 = root.continuations().find((move) => move.san === 'g6');
  assert.equal(g6.kind, 'observed');
  assert.equal(g6.games, 133);
  assert.equal(g6.totalGames, 51257);
  const a5 = root.continuations().find((move) => move.san === 'a5');
  assert.equal(a5.kind, 'legal');
  assert.equal(a5.games, null);
  const categories = root.continuations().map((move) => ({ documented: 0, observed: 1, legal: 2 })[move.kind]);
  assert.deepEqual(categories, categories.toSorted((a, b) => a - b));
});

test('tras Ac5 conserva c3, d3, b4 y enroque; tras Cf6, d3, Cg5 y d4', () => {
  const piano = options(explore('Bc5'));
  for (const san of ['c3', 'd3', 'b4', 'O-O']) assert.ok(piano.includes(san), san);
  const knights = options(explore('Nf6'));
  for (const san of ['d3', 'Ng5', 'd4']) assert.ok(knights.includes(san), san);
});

for (const [name, sequence, expectedName] of [
  ['Evans aceptado', 'Bc5 b4 Bxb4', /Evans Gambit Accepted/],
  ['Evans rehusado', 'Bc5 b4 Bb6', /Evans Gambit Declined/],
  ['Polerio', 'Nf6 Ng5 d5 exd5 Na5', /Polerio/],
  ['Fegatello', 'Nf6 Ng5 d5 exd5 Nxd5 Nxf7', /Fried Liver/],
  ['Lolli', 'Nf6 Ng5 d5 exd5 Nxd5 d4', /Lolli/],
  ['Traxler con alfil', 'Nf6 Ng5 Bc5 Bxf7+', /Traxler.*Bishop/],
  ['Traxler con caballo', 'Nf6 Ng5 Bc5 Nxf7', /Traxler.*Knight/],
]) {
  test(`${name}: se alcanza su ficha documentada y se deshace una sola jugada`, () => {
    const explorer = explore(sequence);
    assert.equal(explorer.lastMoveKind, 'documented');
    assert.ok(explorer.node.entries.some((entry) => expectedName.test(entry.nombreFuente)), explorer.node.entries.map((entry) => entry.nombreFuente).join('; '));
    const history = explorer.chess.history();
    assert.equal(explorer.undo(), true);
    assert.deepEqual(explorer.chess.history(), history.slice(0, -1));
  });
}

test('Pianissimo: las transposiciones comparten todas las continuaciones y deshacen su camino', () => {
  const first = explore('Bc5 d3 Nf6');
  const second = explore('Nf6 d3 Bc5');
  assert.equal(first.key, second.key);
  assert.deepEqual(first.continuations(), second.continuations());
  first.undo();
  second.undo();
  assert.notEqual(first.key, second.key);
  assert.deepEqual(first.chess.history(), [...data.raiz.san, 'Bc5', 'd3']);
  assert.deepEqual(second.chess.history(), [...data.raiz.san, 'Nf6', 'd3']);
});

test('las nueve rutas relacionadas conservan el orden original y se conectan por posición', () => {
  const alternate = data.lineas.filter((entry) => entry.ambito === 'orden_alternativo');
  const rootPathIds = new Set(data.lineas.filter((entry) => entry.ambito !== 'orden_alternativo').map((entry) => entry.id));
  for (const entry of alternate) {
    const explorer = explore();
    assert.equal(explorer.openEntry(entry.id), true);
    assert.deepEqual(explorer.chess.history(), entry.san);
    assert.equal(explorer.key, entry.posicionFinal);
    assert.equal(explorer.openedEntry, entry);
    const chess = new Chess();
    let meetsItalian = false;
    for (const uci of entry.uci) {
      playUci(chess, uci);
      const node = catalogue.nodes.get(positionKey(chess.fen()));
      if (chess.history().length >= 7 && [...node.lineIds].some((id) => rootPathIds.has(id))) meetsItalian = true;
    }
    assert.equal(meetsItalian, true, entry.id);
    while (explorer.undo()) { /* Recorre el orden real hasta la posición inicial. */ }
    assert.equal(explorer.history.length, 0);
    explorer.reset();
    assert.equal(explorer.key, data.raiz.posicion);
  }
});

test('se muestran los nombres de Escocesa y Cuatro Caballos al llegar a sus nodos', () => {
  for (const sequence of ['Be7 d4 exd4', 'Nf6 d4 exd4', 'Nf6 Nc3', 'Bc5 Nc3 Nf6']) {
    const explorer = explore(sequence);
    assert.ok(explorer.node.entries.some((entry) => /^(Scotch Game|Four Knights Game)/.test(entry.nombreFuente)));
  }
});

test('g6 observada y a5 fuera del catálogo no bloquean el juego ni el deshacer', () => {
  for (const [san, kind] of [['g6', 'observed'], ['a5', 'legal']]) {
    const explorer = explore();
    const fen = explorer.chess.fen();
    play(explorer, san);
    assert.equal(explorer.lastMoveKind, kind);
    assert.equal(explorer.canPlay, true);
    play(explorer, 'd4');
    assert.equal(explorer.chess.turn(), 'b');
    explorer.undo();
    assert.equal(explorer.history.at(-1).san, san);
    explorer.undo();
    assert.equal(explorer.chess.fen(), fen);
  }
});

test('un final documentado sin salidas permite seguir; rechaza jugadas ilegales', () => {
  const entry = data.lineas.find((entry) => catalogue.nodes.get(entry.posicionFinal).moves.size === 0 && new Chess(`${entry.posicionFinal} 0 1`).moves().length);
  const explorer = explore();
  explorer.openEntry(entry.id);
  assert.equal(explorer.node.moves.size, 0);
  assert.equal(explorer.canPlay, true);
  const next = explorer.chess.moves({ verbose: true })[0];
  play(explorer, next.san);
  assert.equal(explorer.lastMoveKind, 'legal');
  const fen = explorer.chess.fen();
  assert.equal(explorer.playMove(next.to, next.from).ok, false); // Bando sin turno.
  assert.equal(explorer.chess.fen(), fen);
  explorer.undo();
  assert.deepEqual(explorer.chess.history(), entry.san);
});

test('coronación a cualquiera de las cuatro piezas y deshacer', () => {
  for (const piece of ['q', 'r', 'b', 'n']) {
    const explorer = explore();
    explorer.chess = new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');
    explorer.basePly = 0;
    const fen = explorer.chess.fen();
    assert.equal(explorer.playMove('a7', 'a8', piece).ok, true);
    assert.equal(explorer.chess.get('a8').type, piece);
    explorer.undo();
    assert.equal(explorer.chess.fen(), fen);
  }
});

test('buscar por ECO, nombres originales y familias en español no pierde registros', () => {
  assert.equal(searchEntries(catalogue).length, 193);
  assert.equal(searchEntries(catalogue, '', 'root').length, 184);
  assert.equal(searchEntries(catalogue, '', 'related').length, 9);
  assert.ok(searchEntries(catalogue, 'C57').every((entry) => entry.eco === 'C57'));
  assert.ok(searchEntries(catalogue, 'fegatello').some((entry) => /Fried Liver/.test(entry.nombreFuente)));
  assert.ok(searchEntries(catalogue, 'húngara').length > 0);
  assert.ok(searchEntries(catalogue, 'Fried Liver').length > 0);
  assert.deepEqual(searchEntries(catalogue, 'no-existe-esta-variante'), []);
  assert.equal(familyLabel(data.lineas.find((entry) => /Anti-Fried/.test(entry.nombreFuente))), 'Defensa Anti-Fegatello');
});

test('todas las anotaciones corresponden a posiciones legales del grafo', () => {
  for (const [sequence] of italianNotes) {
    const chess = new Chess();
    for (const san of sequence.split(' ')) chess.move(san, { strict: true });
    assert.ok(catalogue.nodes.has(positionKey(chess.fen())), sequence);
  }
});
