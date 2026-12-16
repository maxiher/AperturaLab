import { Chess } from '../vendor/chess.js';
import { moveCoordinates } from './notation.js';
import { playUci, positionKey } from './catalogue.js';

export class OpeningExplorer {
  constructor(catalogue) {
    this.catalogue = catalogue;
    this.reset();
  }

  reset() {
    this.chess = new Chess();
    for (const uci of this.catalogue.data.raiz.uci) playUci(this.chess, uci);
    this.basePly = this.history.length;
    this.openedEntry = null;
  }

  get history() { return this.chess.history({ verbose: true }); }
  get key() { return positionKey(this.chess.fen()); }
  get node() { return this.catalogue.nodes.get(this.key); }
  get canUndo() { return this.history.length > this.basePly; }
  get canPlay() { return this.chess.moves().length > 0; }

  legalMoves(square) {
    if (this.chess.get(square)?.color !== this.chess.turn()) return [];
    return this.chess.moves({ square, verbose: true });
  }

  playMove(from, to, promotion = 'q') {
    const legal = this.legalMoves(from).find((move) => move.to === to && (!move.promotion || move.promotion === promotion));
    if (!legal) return { ok: false, reason: 'illegal' };
    this.chess.move({ from, to, ...(legal.promotion ? { promotion } : {}) });
    return { ok: true };
  }

  undo() {
    if (!this.canUndo) return false;
    this.chess.undo();
    return true;
  }

  openEntry(id) {
    const entry = this.catalogue.entries.get(id);
    if (!entry) return false;
    const chess = new Chess();
    for (const uci of entry.uci) playUci(chess, uci);
    this.chess = chess;
    // Un orden original puede empezar fuera de la raíz; se puede recorrer hasta el inicio.
    this.basePly = 0;
    this.openedEntry = entry;
    return true;
  }

  get lastMoveKind() {
    const move = this.history.at(-1);
    if (!move) return null;
    const before = positionKey(move.before);
    const uci = moveCoordinates(move);
    if (this.catalogue.nodes.get(before)?.moves.has(uci)) return 'documented';
    if (this.catalogue.masters.get(before)?.moves.has(uci)) return 'observed';
    return 'legal';
  }

  continuations() {
    const node = this.node;
    const snapshot = this.catalogue.masters.get(this.key);
    const priority = { documented: 0, observed: 1, legal: 2 };
    return this.chess.moves({ verbose: true }).map((move) => {
      const uci = moveCoordinates(move);
      const edge = node?.moves.get(uci);
      const observed = snapshot?.moves.get(uci);
      const next = edge && this.catalogue.nodes.get(edge.to);
      return {
        uci,
        san: move.san,
        kind: edge ? 'documented' : observed ? 'observed' : 'legal',
        entries: edge ? (next.entries.length ? next.entries : [...edge.lineIds].map((id) => this.catalogue.entries.get(id))) : [],
        games: observed?.partidas ?? null,
        totalGames: snapshot?.partidas ?? null,
      };
    }).sort((a, b) => priority[a.kind] - priority[b.kind] || (b.games ?? -1) - (a.games ?? -1) || a.san.localeCompare(b.san));
  }
}
