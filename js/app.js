import { italian } from '../data/italian.js';
import { OpeningStudy } from './study.js';
import { spanishSan } from './notation.js';

const study = new OpeningStudy(italian);
const board = document.querySelector('#board');
const undoButton = document.querySelector('#undo');
const resetButton = document.querySelector('#reset');
const hint = document.querySelector('#board-hint');
const notice = document.querySelector('#interaction-notice');
const files = 'abcdefgh';
const names = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const svgNamespace = 'http://www.w3.org/2000/svg';
let selectedSquare = null;
let focusedSquare = 'e7';

const statusCopy = {
  playing: {
    title: 'Te toca explorar',
    message: 'Mové las negras para ver cómo sigue la apertura.',
    badge: 'Tu turno',
    icon: '♟',
  },
  complete: {
    title: '¡Terminaste esta línea!',
    message: 'Usá Deshacer para probar otra respuesta de las negras.',
    badge: 'Línea completada',
    icon: '✓',
  },
  uncovered: {
    title: 'Esta posición todavía no tiene una respuesta cargada',
    message: 'Tu jugada queda en el tablero. Usá Deshacer para explorar otra opción.',
    badge: 'Sin respuesta',
    icon: '…',
  },
};

function pieceGraphic(type, color) {
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('piece', color === 'w' ? 'piece--white' : 'piece--black');
  const use = document.createElementNS(svgNamespace, 'use');
  use.setAttribute('href', `assets/pieces.svg#${type}`);
  svg.append(use);
  return svg;
}

function coordinateLabel(text, className) {
  const label = document.createElement('span');
  label.className = className;
  label.textContent = text;
  label.setAttribute('aria-hidden', 'true');
  return label;
}

for (let rank = 8; rank >= 1; rank--) {
  for (let file = 0; file < 8; file++) {
    const square = `${files[file]}${rank}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.square = square;
    button.className = `square ${(file + rank) % 2 === 0 ? 'square--light' : 'square--dark'}`;
    button.addEventListener('click', () => selectSquare(square));
    board.append(button);
  }
}

function setNotice(message, warning = false) {
  hint.textContent = message;
  hint.classList.toggle('is-warning', warning);
  notice.textContent = message;
}

function renderBoard() {
  const legal = selectedSquare ? study.legalMoves(selectedSquare) : [];
  const lastMove = study.history.at(-1);
  board.classList.toggle('is-locked', !study.canPlay);

  for (const button of board.children) {
    const square = button.dataset.square;
    const piece = study.chess.get(square);
    const target = legal.some((move) => move.to === square);
    const selected = square === selectedSquare;
    button.classList.toggle('is-selected', selected);
    button.classList.toggle('is-legal', target);
    button.classList.toggle('is-capture', target && Boolean(piece));
    button.classList.toggle('is-last-move', square === lastMove?.from || square === lastMove?.to);
    button.classList.toggle('is-check', piece?.type === 'k' && piece.color === study.chess.turn() && study.chess.isCheck());
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-disabled', String(!study.canPlay));
    button.setAttribute('aria-label', `${square}${piece ? `, ${names[piece.type]} de ${piece.color === 'w' ? 'blancas' : 'negras'}` : ', vacía'}${target ? ', destino legal' : ''}`);
    button.tabIndex = square === focusedSquare ? 0 : -1;
    button.replaceChildren();
    if (piece) button.append(pieceGraphic(piece.type, piece.color));
    if (square[0] === 'a') button.append(coordinateLabel(square[1], 'coordinate coordinate--rank'));
    if (square[1] === '1') button.append(coordinateLabel(square[0], 'coordinate coordinate--file'));
  }
}

function renderHistory() {
  const history = study.history;
  const body = document.querySelector('#move-history');
  body.replaceChildren();
  for (let index = 0; index < history.length; index += 2) {
    const row = document.createElement('tr');
    const number = document.createElement('th');
    number.scope = 'row';
    number.textContent = `${index / 2 + 1}.`;
    row.append(number);
    for (const offset of [0, 1]) {
      const cell = document.createElement('td');
      cell.textContent = history[index + offset] ? spanishSan(history[index + offset].san) : '—';
      if (index + offset === history.length - 1) cell.className = 'history-latest';
      row.append(cell);
    }
    body.append(row);
  }
}

function render() {
  renderBoard();
  renderHistory();
  undoButton.disabled = !study.canUndo;

  const history = study.history;
  const whiteMoves = history.filter((move) => move.color === 'w');
  const lastWhite = whiteMoves.at(-1);
  document.querySelector('#white-move').textContent = `${whiteMoves.length}. ${spanishSan(lastWhite.san)}`;
  document.querySelector('#idea-title').textContent = study.response.title;
  document.querySelector('#explanation').textContent = study.response.explanation;
  document.querySelector('#progress-count').textContent = `${whiteMoves.length} de ${study.repertoire.lineLength}`;
  document.querySelector('#progress-track').replaceChildren(...Array.from({ length: study.repertoire.lineLength }, (_, index) => {
    const segment = document.createElement('span');
    segment.classList.toggle('filled', index < whiteMoves.length);
    return segment;
  }));

  const copy = statusCopy[study.status];
  document.querySelector('#turn-badge').textContent = copy.badge;
  document.querySelector('#turn-badge').classList.toggle('turn-badge--inactive', !study.canPlay);
  document.querySelector('#position-status').className = `position-status position-status--${study.status}`;
  document.querySelector('#status-title').textContent = copy.title;
  document.querySelector('#status-message').textContent = copy.message;
  document.querySelector('#status-icon').textContent = copy.icon;
  hint.classList.remove('is-warning');
  hint.textContent = study.canPlay ? 'Seleccioná una pieza negra y después su destino.' : copy.message;
}

function selectSquare(square) {
  focusedSquare = square;
  if (!study.canPlay) {
    setNotice(statusCopy[study.status].message);
    return;
  }
  const piece = study.chess.get(square);

  if (selectedSquare === square) {
    selectedSquare = null;
    renderBoard();
    setNotice('Seleccioná una pieza negra y después su destino.');
    return;
  }

  if (piece?.color === study.repertoire.studentColor) {
    selectedSquare = square;
    const moves = study.legalMoves(square);
    renderBoard();
    setNotice(moves.length ? `Elegiste ${names[piece.type]} en ${square}. Elegí uno de los destinos marcados.` : `El ${names[piece.type]} de ${square} no tiene jugadas legales. Elegí otra pieza.`, !moves.length);
    return;
  }

  if (!selectedSquare) {
    setNotice('Vos movés las negras. Elegí una pieza negra.', true);
    return;
  }

  const result = study.playBlackMove(selectedSquare, square);
  if (!result.ok) {
    setNotice('Esa jugada no es legal. Elegí uno de los destinos marcados.', true);
    return;
  }
  selectedSquare = null;
  render();
}

board.addEventListener('keydown', (event) => {
  const button = event.target.closest('[data-square]');
  if (!button) return;
  if (event.key === 'Escape') {
    selectedSquare = null;
    renderBoard();
    setNotice('Selección cancelada. Elegí una pieza negra.');
    return;
  }
  const square = button.dataset.square;
  let file = files.indexOf(square[0]);
  let rank = Number(square[1]);
  switch (event.key) {
    case 'ArrowLeft': file--; break;
    case 'ArrowRight': file++; break;
    case 'ArrowUp': rank++; break;
    case 'ArrowDown': rank--; break;
    case 'Home': file = 0; break;
    case 'End': file = 7; break;
    default: return;
  }
  event.preventDefault();
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return;
  focusedSquare = `${files[file]}${rank}`;
  for (const cell of board.children) cell.tabIndex = cell.dataset.square === focusedSquare ? 0 : -1;
  board.querySelector(`[data-square="${focusedSquare}"]`).focus();
});

undoButton.addEventListener('click', () => {
  if (!study.undo()) return;
  selectedSquare = null;
  render();
  setNotice('Deshiciste tu última jugada y la respuesta de las blancas, si la hubo. Te toca mover las negras.');
});

resetButton.addEventListener('click', () => {
  study.reset();
  selectedSquare = null;
  focusedSquare = 'e7';
  render();
  setNotice('Práctica reiniciada después de 1. e4. Te toca mover las negras.');
});

render();
