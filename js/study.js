import { Chess } from '../vendor/chess.js';
import { moveCoordinates } from './notation.js';

export class OpeningStudy {
  constructor(repertoire) {
    this.repertoire = repertoire;
    this.reset();
  }

  reset() {
    this.chess = new Chess();
    this.checkpoints = [];
    this.status = 'playing';
    this.response = null;
    this.respond();
  }

  get canUndo() {
    return this.checkpoints.length > 0;
  }

  get canPlay() {
    return this.status === 'playing' && this.chess.turn() === this.repertoire.studentColor;
  }

  get history() {
    return this.chess.history({ verbose: true });
  }

  legalMoves(square) {
    if (!this.canPlay || this.chess.get(square)?.color !== this.repertoire.studentColor) return [];
    return this.chess.moves({ square, verbose: true });
  }

  playBlackMove(from, to, promotion = 'q') {
    if (!this.canPlay) return { ok: false, reason: 'inactive' };
    const legal = this.legalMoves(from).find((move) => move.to === to && (!move.promotion || move.promotion === promotion));
    if (!legal) return { ok: false, reason: 'illegal' };

    this.checkpoints.push({
      ply: this.history.length,
      response: this.response,
      status: this.status,
    });
    this.chess.move({ from, to, ...(legal.promotion ? { promotion } : {}) });
    this.respond();
    return { ok: true, status: this.status };
  }

  respond() {
    const key = this.history.map(moveCoordinates).join(' ');
    const entry = this.repertoire.positions[key];
    if (!entry) {
      // Se conserva la jugada negra: no hay un movimiento blanco de respaldo.
      this.status = 'uncovered';
      return;
    }
    this.chess.move({ from: entry.move.slice(0, 2), to: entry.move.slice(2, 4), ...(entry.move[4] ? { promotion: entry.move[4] } : {}) });
    this.response = entry;
    this.status = entry.terminal ? 'complete' : 'playing';
  }

  undo() {
    const checkpoint = this.checkpoints.pop();
    if (!checkpoint) return false;
    while (this.history.length > checkpoint.ply) this.chess.undo();
    this.response = checkpoint.response;
    this.status = checkpoint.status;
    return true;
  }
}
