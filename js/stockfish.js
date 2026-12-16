const abortError = () => new DOMException('Cálculo cancelado', 'AbortError');

// Stockfish corre en un Worker clásico independiente y se comunica por UCI.
export class StockfishEngine {
  constructor({ workerFactory = () => new Worker(new URL('../vendor/stockfish/stockfish-18-lite-single.js', import.meta.url)), moveTime = 500, depth = 14, timeout = 30000 } = {}) {
    this.workerFactory = workerFactory;
    this.moveTime = moveTime;
    this.depth = depth;
    this.timeout = timeout;
    this.worker = null;
    this.ready = false;
    this.pending = null;
  }

  suggest(position, { signal } = {}) {
    this.cancel();
    if (signal?.aborted) return Promise.reject(abortError());
    return new Promise((resolve, reject) => {
      const pending = { resolve, reject, position, signal };
      this.pending = pending;
      pending.abort = () => this.cancel();
      signal?.addEventListener('abort', pending.abort, { once: true });
      pending.timer = setTimeout(() => this.fail(new Error('El motor tardó demasiado en responder')), this.timeout);
      try {
        if (!this.worker) {
          const worker = this.workerFactory();
          this.worker = worker;
          worker.onmessage = (event) => {
            if (this.worker !== worker) return;
            for (const line of String(event.data).split('\n')) this.receive(line.trim());
          };
          worker.onerror = (event) => {
            event.preventDefault?.();
            if (this.worker === worker) this.fail(new Error('No se pudo cargar Stockfish'));
          };
          worker.onmessageerror = () => { if (this.worker === worker) this.fail(new Error('Respuesta del motor ilegible')); };
          worker.postMessage('uci');
        } else if (this.ready) {
          this.search();
        }
      } catch (error) {
        this.fail(error);
      }
    });
  }

  receive(line) {
    if (!this.pending) return;
    if (line === 'uciok') {
      this.worker.postMessage('setoption name Hash value 16');
      this.worker.postMessage('isready');
    } else if (line === 'readyok') {
      this.ready = true;
      this.search();
    } else if (line.startsWith('bestmove ')) {
      const move = line.split(/\s+/)[1];
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) {
        this.fail(new Error('El motor no devolvió una jugada'));
        return;
      }
      const pending = this.release();
      pending.resolve(move);
    }
  }

  search() {
    const position = this.pending.position;
    this.worker.postMessage('ucinewgame');
    // Conserva el camino real para que Stockfish conozca posibles repeticiones.
    this.worker.postMessage(position.moves?.length ? `position startpos moves ${position.moves.join(' ')}` : `position fen ${position.fen}`);
    this.worker.postMessage(`go depth ${this.depth} movetime ${this.moveTime}`);
  }

  release() {
    const pending = this.pending;
    this.pending = null;
    if (pending) {
      clearTimeout(pending.timer);
      pending.signal?.removeEventListener('abort', pending.abort);
    }
    return pending;
  }

  fail(error) {
    const pending = this.release();
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    pending?.reject(error);
  }

  cancel() { if (this.pending) this.fail(abortError()); }

  dispose() {
    this.cancel();
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
  }
}
