import test from 'node:test';
import assert from 'node:assert/strict';
import { StockfishEngine } from '../js/stockfish.js';

class FakeWorker {
  commands = [];
  terminated = false;
  postMessage(command) { this.commands.push(command); }
  terminate() { this.terminated = true; }
  emit(data) { this.onmessage({ data }); }
  ready() { this.emit('uciok'); this.emit('readyok'); }
}
function setup(options = {}) {
  const workers = [];
  const engine = new StockfishEngine({ ...options, workerFactory: () => { const worker = new FakeWorker(); workers.push(worker); return worker; } });
  return { engine, workers };
}

test('UCI inicializa el Worker, limita el cálculo y conserva el camino real', async () => {
  const { engine, workers } = setup();
  const result = engine.suggest({ fen: 'unused', moves: ['e2e4', 'b8c6'] });
  const worker = workers[0];
  assert.deepEqual(worker.commands, ['uci']);
  worker.ready();
  assert.ok(worker.commands.includes('setoption name Hash value 16'));
  assert.ok(worker.commands.includes('position startpos moves e2e4 b8c6'));
  assert.ok(worker.commands.includes('go depth 14 movetime 500'));
  worker.emit('info depth 10 score cp 25\nbestmove g1f3 ponder e7e5');
  assert.equal(await result, 'g1f3');
  assert.equal(worker.terminated, false);
  const next = engine.suggest({ fen: 'a FEN' });
  assert.equal(workers.length, 1);
  assert.ok(worker.commands.includes('position fen a FEN'));
  worker.emit('bestmove d2d4');
  assert.equal(await next, 'd2d4');
  engine.dispose();
  assert.equal(worker.terminated, true);
});

test('abortar termina el Worker y sus mensajes tardíos no resuelven el pedido siguiente', async () => {
  const { engine, workers } = setup();
  const controller = new AbortController();
  const old = engine.suggest({ fen: 'old' }, { signal: controller.signal });
  const rejected = assert.rejects(old, { name: 'AbortError' });
  workers[0].ready();
  controller.abort();
  await rejected;
  assert.equal(workers[0].terminated, true);
  const next = engine.suggest({ fen: 'new' });
  workers[0].emit('bestmove a2a3');
  assert.equal(engine.pending.position.fen, 'new');
  workers[1].ready();
  workers[1].emit('bestmove d2d4');
  assert.equal(await next, 'd2d4');
  engine.dispose();
});

test('abortar un pedido resuelto no cancela el siguiente', async () => {
  const { engine, workers } = setup();
  const controller = new AbortController();
  const first = engine.suggest({ fen: 'first' }, { signal: controller.signal });
  workers[0].ready();
  workers[0].emit('bestmove g1f3');
  await first;
  const next = engine.suggest({ fen: 'next' });
  controller.abort();
  assert.ok(engine.pending);
  assert.equal(workers[0].terminated, false);
  workers[0].emit('bestmove d2d4');
  await next;
  engine.dispose();
});

test('timeout, carga fallida y bestmove inválido rechazan y liberan el Worker', async () => {
  for (const reason of ['timeout', 'error', 'invalid']) {
    const { engine, workers } = setup({ timeout: reason === 'timeout' ? 10 : 1000 });
    const result = engine.suggest({ fen: 'position' });
    const rejected = assert.rejects(result);
    if (reason === 'error') workers[0].onerror({ preventDefault() {} });
    if (reason === 'invalid') { workers[0].ready(); workers[0].emit('bestmove (none)'); }
    await rejected;
    assert.equal(workers[0].terminated, true);
    assert.equal(engine.pending, null);
  }
});
