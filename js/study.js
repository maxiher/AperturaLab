import { Chess } from '../vendor/chess.js';
import { moveCoordinates } from './notation.js';
import { playUci, positionKey } from './catalogue.js';
import { compileRepertoire } from './repertoire.js';

export class OpeningStudy {
  constructor(repertoire, { engine } = {}) {
    this.repertoire = repertoire;
    this.positions = compileRepertoire(repertoire);
    this.engine = engine;
    this.listeners = new Set();
    this.generation = 0;
    this.reset();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() { for (const listener of this.listeners) listener(); }

  cancelPending() {
    this.generation++;
    this.pending?.controller.abort();
    this.pending = null;
    this.pendingTask = null;
  }

  reset() {
    this.cancelPending();
    this.chess = new Chess();
    this.checkpoints = [];
    this.status = 'playing';
    this.response = null;
    this.responseSource = null;
    this.lastResponseMove = null;
    this.paused = false;
    this.respond();
  }

  get canUndo() {
    return this.checkpoints.length > 0;
  }

  get canPlay() {
    return !this.paused && this.status === 'playing' && this.chess.turn() === this.repertoire.studentColor;
  }

  get history() {
    return this.chess.history({ verbose: true });
  }

  legalMoves(square) {
    if (!this.canPlay || this.chess.get(square)?.color !== this.repertoire.studentColor) return [];
    return this.chess.moves({ square, verbose: true });
  }

  playOpponentMove(from, to, promotion = 'q') {
    if (!this.canPlay) return { ok: false, reason: 'inactive' };
    const legal = this.legalMoves(from).find((move) => move.to === to && (!move.promotion || move.promotion === promotion));
    if (!legal) return { ok: false, reason: 'illegal' };

    this.checkpoints.push({
      ply: this.history.length,
      response: this.response,
      responseSource: this.responseSource,
      lastResponseMove: this.lastResponseMove,
      status: this.status,
    });
    this.chess.move({ from, to, ...(legal.promotion ? { promotion } : {}) });
    this.respond();
    return { ok: true, status: this.status };
  }

  // Compatibilidad con el entrenador original; el flujo sirve para ambos colores.
  playBlackMove(...args) { return this.playOpponentMove(...args); }

  respond() {
    if (this.chess.isGameOver()) {
      this.status = 'gameover';
      return;
    }
    if (this.chess.turn() !== this.repertoire.repertoireColor) {
      this.status = 'playing';
      return;
    }
    if (this.paused) {
      this.status = 'paused';
      return;
    }
    // Cada turno vuelve a consultar la posición, aunque la respuesta previa fuera del motor.
    const entry = this.positions.get(positionKey(this.chess.fen()));
    if (entry) {
      this.lastResponseMove = playUci(this.chess, entry.move);
      this.response = entry;
      this.responseSource = 'repertoire';
      this.status = this.chess.isGameOver() ? 'gameover' : 'playing';
      return;
    }
    this.calculate();
  }

  calculate() {
    this.cancelPending();
    const request = { generation: this.generation, fen: this.chess.fen(), controller: new AbortController() };
    const position = { fen: request.fen, moves: this.history.map(moveCoordinates) };
    this.pending = request;
    this.status = 'thinking';
    const current = () => this.pending === request && this.generation === request.generation && !request.controller.signal.aborted && !this.paused && this.chess.fen() === request.fen && this.chess.turn() === this.repertoire.repertoireColor;
    this.pendingTask = Promise.resolve().then(() => {
      if (!current()) return null;
      if (!this.engine) throw new Error('Motor no disponible');
      return this.engine.suggest(position, { signal: request.controller.signal });
    }).then((uci) => {
      if (!current()) return;
      // Chess.js vuelve a validar el resultado antes de tocar el tablero.
      this.lastResponseMove = playUci(this.chess, uci);
      this.response = {
        move: uci,
        title: 'Una continuación para seguir.',
        explanation: 'Esta posición no tiene una respuesta de repertorio cargada. Stockfish calculó esta jugada; seguí probando respuestas del rival.',
      };
      this.responseSource = 'engine';
      this.pending = null;
      this.pendingTask = null;
      this.status = this.chess.isGameOver() ? 'gameover' : 'playing';
      this.notify();
    }).catch(() => {
      if (!current()) return;
      this.pending = null;
      this.pendingTask = null;
      this.status = 'engine-error';
      this.notify();
    });
  }

  pause() {
    this.cancelPending();
    this.paused = true;
    if (this.chess.turn() === this.repertoire.repertoireColor && !this.chess.isGameOver()) this.status = 'paused';
  }

  resume() {
    this.paused = false;
    if (!this.pending) this.respond();
  }

  retry() {
    if (this.status !== 'engine-error' || this.paused) return;
    this.respond();
  }

  undo() {
    this.cancelPending();
    const checkpoint = this.checkpoints.pop();
    if (!checkpoint) return false;
    while (this.history.length > checkpoint.ply) this.chess.undo();
    this.response = checkpoint.response;
    this.responseSource = checkpoint.responseSource;
    this.lastResponseMove = checkpoint.lastResponseMove;
    this.status = checkpoint.status;
    return true;
  }
}
