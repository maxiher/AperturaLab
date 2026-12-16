import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { italian } from '../data/italian.js';
import { OpeningStudy } from '../js/study.js';
import { spanishSan } from '../js/notation.js';

function reachItalian(study) {
  assert.equal(study.playBlackMove('e7', 'e5').ok, true);
  assert.equal(study.playBlackMove('b8', 'c6').ok, true);
  assert.deepEqual(study.chess.history(), ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
}

test('empieza después de 1.e4 y solo permite mover negras', () => {
  const study = new OpeningStudy(italian);
  assert.deepEqual(study.chess.history(), ['e4']);
  assert.equal(study.chess.turn(), 'b');
  assert.equal(study.canUndo, false);
  assert.equal(study.undo(), false);
  assert.deepEqual(study.legalMoves('e4'), []);
  assert.equal(study.playBlackMove('e4', 'e5').ok, false);
  assert.deepEqual(study.legalMoves('e7').map((move) => move.to).sort(), ['e5', 'e6']);
});

for (const [blackMove, whiteSan, text] of [
  [['f8', 'c5'], 'c3', /preparan d4/],
  [['g8', 'f6'], 'd3', /refuerza e4.*diagonal del alfil de c1/],
  [['h7', 'h6'], 'd4', /disputar el centro/],
]) {
  test(`rama ${blackMove.join('')} responde ${whiteSan}, explica y termina`, () => {
    const study = new OpeningStudy(italian);
    reachItalian(study);
    assert.equal(study.playBlackMove(...blackMove).ok, true);
    assert.equal(study.history.at(-1).san, whiteSan);
    assert.match(study.response.explanation, text);
    assert.equal(study.status, 'complete');
    assert.equal(study.canPlay, false);
    const fen = study.chess.fen();
    assert.equal(study.playBlackMove('a7', 'a6').ok, false);
    assert.equal(study.chess.fen(), fen);
  });
}

test('rechaza una jugada ilegal sin modificar el estado ni crear un deshacer', () => {
  const study = new OpeningStudy(italian);
  const fen = study.chess.fen();
  assert.deepEqual(study.playBlackMove('e7', 'e4'), { ok: false, reason: 'illegal' });
  assert.equal(study.chess.fen(), fen);
  assert.equal(study.canUndo, false);
  assert.equal(study.status, 'playing');
});

test('una jugada legal fuera del repertorio queda en el tablero y se puede deshacer', () => {
  const study = new OpeningStudy(italian);
  const fen = study.chess.fen();
  assert.equal(study.playBlackMove('c7', 'c5').ok, true);
  assert.equal(study.status, 'uncovered');
  assert.equal(study.chess.get('c5').color, 'b');
  assert.deepEqual(study.chess.history(), ['e4', 'c5']);
  assert.equal(study.chess.turn(), 'w');
  assert.equal(study.playBlackMove('e7', 'e5').ok, false);
  assert.equal(study.undo(), true);
  assert.equal(study.chess.fen(), fen);
  assert.equal(study.status, 'playing');
  assert.equal(study.canUndo, false);
});

test('salir del repertorio después de Ac4 conserva también la explicación anterior', () => {
  const study = new OpeningStudy(italian);
  reachItalian(study);
  const fen = study.chess.fen();
  const response = study.response;
  study.playBlackMove('a7', 'a6');
  assert.equal(study.status, 'uncovered');
  assert.equal(study.history.at(-1).san, 'a6');
  assert.equal(study.response, response);
  study.undo();
  assert.equal(study.chess.fen(), fen);
  assert.equal(study.response, response);
});

test('deshacer retira ambas jugadas, restaura la idea y permite recorrer otras ramas', () => {
  const study = new OpeningStudy(italian);
  reachItalian(study);
  const fen = study.chess.fen();
  const response = study.response;
  for (const move of [['f8', 'c5'], ['g8', 'f6'], ['h7', 'h6']]) {
    study.playBlackMove(...move);
    assert.equal(study.status, 'complete');
    assert.equal(study.undo(), true);
    assert.equal(study.chess.fen(), fen);
    assert.equal(study.response, response);
    assert.equal(study.status, 'playing');
  }
  study.undo();
  assert.deepEqual(study.chess.history(), ['e4', 'e5', 'Nf3']);
  study.undo();
  assert.deepEqual(study.chess.history(), ['e4']);
  assert.equal(study.canUndo, false);
});

test('reiniciar limpia la línea completa y el historial de deshacer', () => {
  const study = new OpeningStudy(italian);
  const initialFen = study.chess.fen();
  reachItalian(study);
  study.playBlackMove('h7', 'h6');
  study.reset();
  assert.equal(study.chess.fen(), initialFen);
  assert.equal(study.status, 'playing');
  assert.equal(study.response, italian.positions['']);
  assert.equal(study.canUndo, false);
  study.playBlackMove('c7', 'c5');
  study.reset();
  assert.equal(study.chess.fen(), initialFen);
  assert.equal(study.canUndo, false);
});

test('la notación española conserva capturas, desambiguación, enroques y promoción', () => {
  for (const [san, expected] of [['Nf3', 'Cf3'], ['Bc4', 'Ac4'], ['Raxd1+', 'Taxd1+'], ['Qh5#', 'Dh5#'], ['Kf2', 'Rf2'], ['Nbd2', 'Cbd2'], ['O-O', 'O-O'], ['O-O-O', 'O-O-O'], ['exd8=Q+', 'exd8=D+']]) {
    assert.equal(spanishSan(san), expected);
  }
});

test('todas las respuestas del archivo de repertorio son jugadas legales', () => {
  for (const [sequence, entry] of Object.entries(italian.positions)) {
    const chess = new Chess();
    for (const move of sequence ? sequence.split(' ') : []) {
      chess.move({ from: move.slice(0, 2), to: move.slice(2, 4) });
    }
    assert.equal(chess.turn(), 'w');
    assert.doesNotThrow(() => chess.move({ from: entry.move.slice(0, 2), to: entry.move.slice(2, 4) }));
  }
});
