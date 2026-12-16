import test from 'node:test';
import assert from 'node:assert/strict';
import { OpeningStudy } from '../js/study.js';
import { compileRepertoire } from '../js/repertoire.js';
import { italian } from '../data/italian.js';

function deferredEngine() {
  const calls = [];
  return {
    calls,
    suggest(position, { signal }) {
      return new Promise((resolve, reject) => calls.push({ position, signal, resolve, reject }));
    },
  };
}
async function request(study, from = 'b8', to = 'c6') {
  assert.equal(study.playOpponentMove(from, to).ok, true);
  const task = study.pendingTask;
  assert.equal(study.status, 'thinking');
  await Promise.resolve();
  return { task };
}

test('la Italiana principal responde desde repertorio sin invocar el motor', () => {
  const engine = deferredEngine();
  const study = new OpeningStudy(italian, { engine });
  for (const [from, to, reply] of [['e7', 'e5', 'Nf3'], ['b8', 'c6', 'Bc4'], ['f8', 'c5', 'c3']]) {
    assert.equal(study.playOpponentMove(from, to).ok, true);
    assert.equal(study.history.at(-1).san, reply);
    assert.equal(study.responseSource, 'repertoire');
    assert.equal(study.status, 'playing');
  }
  assert.equal(engine.calls.length, 0);
  assert.match(study.response.explanation, /preparan d4/);
  assert.equal(study.canPlay, true);
});

test('una jugada rara recibe una sugerencia legal del motor y permite seguir', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy(italian, { engine });
  const { task } = await request(study, 'a7', 'a6');
  assert.equal(study.canPlay, false);
  assert.equal(study.canUndo, true);
  assert.deepEqual(engine.calls[0].position.moves, ['e2e4', 'a7a6']);
  engine.calls[0].resolve('d2d4');
  await task;
  assert.deepEqual(study.chess.history(), ['e4', 'a6', 'd4']);
  assert.equal(study.responseSource, 'engine');
  assert.match(study.response.explanation, /Stockfish/);
  assert.equal(study.canPlay, true);
  assert.equal(study.undo(), true);
  assert.deepEqual(study.chess.history(), ['e4']);
  assert.equal(study.responseSource, 'repertoire');
});

test('una transposición desde una respuesta del motor retoma teoría en el siguiente turno', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy(italian, { engine });
  const { task } = await request(study); // 1.e4 Cc6, fuera de los órdenes cargados.
  engine.calls[0].resolve('g1f3');
  await task;
  assert.equal(study.responseSource, 'engine');
  study.playOpponentMove('e7', 'e5');
  assert.deepEqual(study.chess.history(), ['e4', 'Nc6', 'Nf3', 'e5', 'Bc4']);
  assert.equal(study.responseSource, 'repertoire');
  assert.equal(study.response, italian.positions['e2e4 e7e5 g1f3 b8c6']);
  assert.equal(engine.calls.length, 1);
  study.undo();
  assert.deepEqual(study.chess.history(), ['e4', 'Nc6', 'Nf3']);
  assert.equal(study.responseSource, 'engine');
});

for (const action of ['undo', 'reset', 'pause']) {
  test(`${action} cancela y descarta una respuesta aunque el proveedor ignore el aborto`, async () => {
    const engine = deferredEngine();
    const study = new OpeningStudy(italian, { engine });
    let updates = 0;
    study.subscribe(() => updates++);
    const { task } = await request(study);
    study[action]();
    const fen = study.chess.fen();
    const history = study.chess.history();
    const response = study.response;
    assert.equal(engine.calls[0].signal.aborted, true);
    engine.calls[0].resolve('g1f3');
    await task;
    assert.equal(study.chess.fen(), fen);
    assert.deepEqual(study.chess.history(), history);
    assert.equal(study.response, response);
    assert.equal(updates, 0);
  });
}

test('volver a la misma posición no habilita un resultado de una generación anterior', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy(italian, { engine });
  const old = await request(study);
  study.undo();
  const next = await request(study);
  assert.equal(engine.calls[0].position.fen, engine.calls[1].position.fen);
  engine.calls[0].resolve('g1f3');
  await old.task;
  assert.deepEqual(study.chess.history(), ['e4', 'Nc6']);
  assert.equal(study.status, 'thinking');
  engine.calls[1].resolve('d2d4');
  await next.task;
  assert.deepEqual(study.chess.history(), ['e4', 'Nc6', 'd4']);
});

test('cambiar de modo y volver inicia un cálculo nuevo sin aceptar el anterior', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy(italian, { engine });
  const old = await request(study);
  study.pause();
  study.resume();
  const next = study.pendingTask;
  await Promise.resolve();
  study.resume(); // No duplica el pedido en curso.
  assert.equal(engine.calls.length, 2);
  engine.calls[0].resolve('g1f3');
  await old.task;
  assert.equal(study.chess.turn(), 'w');
  engine.calls[1].resolve('d2d4');
  await next;
  assert.equal(study.history.at(-1).san, 'd4');
});

test('un fallo o una jugada ilegal del motor no modifica el tablero y permite reintentar', async () => {
  for (const result of ['reject', 'illegal']) {
    const engine = deferredEngine();
    const study = new OpeningStudy(italian, { engine });
    const { task } = await request(study);
    const fen = study.chess.fen();
    if (result === 'reject') engine.calls[0].reject(new Error('No se pudo cargar el Worker'));
    else engine.calls[0].resolve('e2e3'); // e2 está vacía después de 1.e4.
    await task;
    assert.equal(study.status, 'engine-error');
    assert.equal(study.chess.fen(), fen);
    study.retry();
    const retry = study.pendingTask;
    await Promise.resolve();
    engine.calls[1].resolve('g1f3');
    await retry;
    assert.equal(study.responseSource, 'engine');
    assert.equal(study.canPlay, true);
  }
});

test('el mismo flujo también responde con negras cuando ese es el bando estudiado', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy({ repertoireColor: 'b', studentColor: 'w', positions: { e2e4: { move: 'e7e5', explanation: 'Centro.' } } }, { engine });
  assert.deepEqual(study.chess.history(), []);
  assert.equal(study.playOpponentMove('e2', 'e4').ok, true);
  assert.equal(study.history.at(-1).san, 'e5');
  assert.equal(study.responseSource, 'repertoire');
  const { task } = await request(study, 'd2', 'd4');
  engine.calls[0].resolve('e5d4');
  await task;
  assert.equal(study.history.at(-1).color, 'b');
  assert.equal(study.responseSource, 'engine');
});

test('el mate termina la partida y deshacer restaura el turno rival', async () => {
  const engine = deferredEngine();
  const study = new OpeningStudy({ repertoireColor: 'b', studentColor: 'w', positions: {} }, { engine });
  let pending = await request(study, 'f2', 'f3');
  engine.calls[0].resolve('e7e5');
  await pending.task;
  pending = await request(study, 'g2', 'g4');
  engine.calls[1].resolve('d8h4');
  await pending.task;
  assert.equal(study.chess.isCheckmate(), true);
  assert.equal(study.status, 'gameover');
  assert.equal(study.canPlay, false);
  study.undo();
  assert.deepEqual(study.chess.history(), ['f3', 'e5']);
  assert.equal(study.canPlay, true);
});

test('el índice de repertorio evita sobrescribir respuestas contradictorias por posición', () => {
  assert.equal(compileRepertoire(italian).size, 6);
  const conflicting = { ...italian, positions: { ...italian.positions, 'e2e4 b8c6 g1f3 e7e5': { move: 'd2d4' } } };
  assert.throws(() => compileRepertoire(conflicting), /Dos respuestas/);
});
