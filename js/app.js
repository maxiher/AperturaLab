import { italian } from '../data/italian.js';
import { OpeningStudy } from './study.js';
import { StockfishEngine } from './stockfish.js';
import { spanishSan } from './notation.js';
import { buildCatalogue } from './catalogue.js';
import { OpeningExplorer } from './explorer.js';
import { createExplorerView } from './explorer-view.js';

const study = new OpeningStudy(italian, { engine: new StockfishEngine() });
let activeStudy = study;
let explorer;
let explorerView;
let cataloguePromise;
let modeRequest = 0;
let pendingPromotion = null;
const board = document.querySelector('#board');
const undoButton = document.querySelector('#undo');
const resetButton = document.querySelector('#reset');
const hint = document.querySelector('#board-hint');
const notice = document.querySelector('#interaction-notice');
const promotionDialog = document.querySelector('#promotion-dialog');
const files = 'abcdefgh';
const names = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const svgNamespace = 'http://www.w3.org/2000/svg';
let selectedSquare = null;
let focusedSquare = 'e7';

function isExploring() { return activeStudy !== study; }
function movableColor() { return isExploring() ? activeStudy.chess.turn() : study.repertoire.studentColor; }
function defaultHint() { return isExploring() ? `Movés ambos bandos. Ahora juegan ${activeStudy.chess.turn() === 'w' ? 'las blancas' : 'las negras'}.` : 'Seleccioná una pieza negra y después su destino.'; }

const statusCopy = {
  playing: {
    title: 'Te toca explorar',
    message: 'Mové las negras para ver cómo sigue la apertura.',
    badge: 'Tu turno',
    icon: '♟',
  },
  thinking: { title: 'Stockfish está calculando', message: 'Podés deshacer, reiniciar o cambiar de modo mientras prepara la respuesta.', badge: 'Calculando…', icon: '◌' },
  paused: { title: 'Cálculo cancelado', message: 'La respuesta pendiente se descartó al cambiar de modo.', badge: 'En pausa', icon: 'Ⅱ' },
  'engine-error': { title: 'No pudimos obtener la respuesta del motor', message: 'Podés reintentar el cálculo, deshacer o reiniciar.', badge: 'Motor no disponible', icon: '!' },
  gameover: { title: 'Finalizó la partida', message: 'Podés deshacer para probar otra respuesta o reiniciar.', badge: 'Fin de partida', icon: '□' },
};

function trainingCopy() {
  if (study.status !== 'playing') return statusCopy[study.status];
  if (study.responseSource === 'engine') return { ...statusCopy.playing, title: 'Sugerencia del motor', message: 'Stockfish respondió fuera del repertorio. En el próximo turno volvemos a buscar teoría por posición.' };
  if (study.response?.terminal) return { ...statusCopy.playing, message: 'Terminó este tramo de teoría. Seguí jugando: si falta una respuesta, la calcula Stockfish.' };
  return statusCopy.playing;
}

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
  const legal = selectedSquare ? activeStudy.legalMoves(selectedSquare) : [];
  const lastMove = activeStudy.history.at(-1);
  const canPlay = activeStudy.canPlay;
  board.setAttribute('aria-busy', String(!isExploring() && study.status === 'thinking'));
  board.classList.toggle('is-locked', !canPlay);

  for (const button of board.children) {
    const square = button.dataset.square;
    const piece = activeStudy.chess.get(square);
    const target = legal.some((move) => move.to === square);
    const selected = square === selectedSquare;
    button.classList.toggle('is-selected', selected);
    button.classList.toggle('is-legal', target);
    button.classList.toggle('is-capture', target && Boolean(piece));
    button.classList.toggle('is-last-move', square === lastMove?.from || square === lastMove?.to);
    button.classList.toggle('is-check', piece?.type === 'k' && piece.color === activeStudy.chess.turn() && activeStudy.chess.isCheck());
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-disabled', String(!canPlay));
    button.setAttribute('aria-label', `${square}${piece ? `, ${names[piece.type]} de ${piece.color === 'w' ? 'blancas' : 'negras'}` : ', vacía'}${target ? ', destino legal' : ''}`);
    button.tabIndex = square === focusedSquare ? 0 : -1;
    button.replaceChildren();
    if (piece) button.append(pieceGraphic(piece.type, piece.color));
    if (square[0] === 'a') button.append(coordinateLabel(square[1], 'coordinate coordinate--rank'));
    if (square[1] === '1') button.append(coordinateLabel(square[0], 'coordinate coordinate--file'));
  }
}

function renderHistory() {
  const history = activeStudy.history;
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
  undoButton.disabled = !activeStudy.canUndo;
  const exploring = isExploring();
  document.querySelector('#mode-train').setAttribute('aria-pressed', String(!exploring));
  document.querySelector('#mode-explore').setAttribute('aria-pressed', String(exploring));
  document.querySelector('.workspace').classList.toggle('is-exploring', exploring);
  document.querySelector('#trainer-idea').hidden = exploring;
  document.querySelector('#explorer-panel').hidden = !exploring;
  document.querySelector('#catalogue-browser').hidden = !exploring;
  document.querySelector('#page-eyebrow').textContent = exploring ? 'MAPA DE VARIANTES · AMBOS BANDOS' : 'TU REPERTORIO · CON BLANCAS';
  document.querySelector('#black-subtitle').textContent = exploring ? 'Vos movés ambos bandos' : 'Vos elegís la respuesta';
  document.querySelector('#white-subtitle').textContent = exploring ? 'Vos movés ambos bandos' : 'Apertura Lab';
  document.querySelector('#automatic-label').textContent = exploring ? 'Sin respuesta automática' : 'Respuesta automática';
  document.querySelector('#practice-instructions').textContent = exploring ? 'Movés ambos bandos. Elegí una continuación o una pieza del bando que tiene el turno.' : 'Vos movés las negras. Descubrí qué buscan las blancas.';
  board.setAttribute('aria-label', exploring ? 'Tablero de ajedrez, visto desde las blancas. Jugás por ambos bandos.' : 'Tablero de ajedrez, visto desde las blancas. Elegí una pieza negra y su destino.');
  resetButton.title = exploring ? 'Volver a la raíz de la Italiana después de 3.Ac4' : 'Volver a la posición después de 1.e4';
  undoButton.title = exploring ? 'Deshacer una sola jugada del camino real' : 'Deshacer tu jugada y la respuesta automática';

  if (exploring) {
    explorerView.render();
  } else {
    const history = study.history;
    const whiteMoves = history.filter((move) => move.color === study.repertoire.repertoireColor);
    const lastReply = study.lastResponseMove;
    document.querySelector('#white-move').textContent = lastReply ? `${lastReply.before.split(' ')[5]}. ${spanishSan(lastReply.san)}` : '—';
    document.querySelector('#idea-title').textContent = study.response?.title ?? 'Elegí una jugada del rival.';
    document.querySelector('#explanation').textContent = study.response?.explanation ?? 'La app responde con el bando que estás estudiando.';
    const origin = document.querySelector('#response-origin');
    origin.textContent = study.responseSource === 'engine' ? 'Sugerencia del motor' : 'Respuesta de repertorio';
    origin.classList.toggle('response-origin--engine', study.responseSource === 'engine');
    document.querySelector('#line-progress').hidden = study.responseSource !== 'repertoire' || whiteMoves.length > study.repertoire.lineLength;
    document.querySelector('#progress-count').textContent = `${whiteMoves.length} de ${study.repertoire.lineLength}`;
    document.querySelector('#progress-track').replaceChildren(...Array.from({ length: study.repertoire.lineLength }, (_, index) => {
      const segment = document.createElement('span');
      segment.classList.toggle('filled', index < whiteMoves.length);
      return segment;
    }));
  }

  const copy = exploring ? explorerView.status() : trainingCopy();
  document.querySelector('#retry-engine').hidden = exploring || study.status !== 'engine-error';
  document.querySelector('#turn-badge').textContent = exploring ? `${activeStudy.chess.turn() === 'w' ? 'Blancas' : 'Negras'} al turno` : copy.badge;
  document.querySelector('#turn-badge').classList.toggle('turn-badge--inactive', !activeStudy.canPlay);
  document.querySelector('#position-status').className = `position-status position-status--${exploring ? copy.style : study.status}`;
  document.querySelector('#status-title').textContent = copy.title;
  document.querySelector('#status-message').textContent = copy.message;
  document.querySelector('#status-icon').textContent = copy.icon;
  hint.classList.remove('is-warning');
  hint.textContent = activeStudy.canPlay ? defaultHint() : copy.message;
}

function selectSquare(square) {
  focusedSquare = square;
  if (!activeStudy.canPlay) {
    setNotice(isExploring() ? explorerView.status().message : trainingCopy().message);
    return;
  }
  const piece = activeStudy.chess.get(square);

  if (selectedSquare === square) {
    selectedSquare = null;
    renderBoard();
    setNotice(defaultHint());
    return;
  }

  if (piece?.color === movableColor()) {
    selectedSquare = square;
    const moves = activeStudy.legalMoves(square);
    renderBoard();
    setNotice(moves.length ? `Elegiste ${names[piece.type]} en ${square}. Elegí uno de los destinos marcados.` : `El ${names[piece.type]} de ${square} no tiene jugadas legales. Elegí otra pieza.`, !moves.length);
    return;
  }

  if (!selectedSquare) {
    setNotice(isExploring() ? `Ahora juegan ${movableColor() === 'w' ? 'las blancas' : 'las negras'}. Elegí una pieza de ese bando.` : 'Vos movés las negras. Elegí una pieza negra.', true);
    return;
  }

  const promotions = activeStudy.legalMoves(selectedSquare).filter((move) => move.to === square && move.promotion);
  if (promotions.length > 1) {
    pendingPromotion = { from: selectedSquare, to: square };
    promotionDialog.showModal();
    return;
  }
  finishMove(selectedSquare, square);
}

function finishMove(from, to, promotion) {
  const result = isExploring() ? activeStudy.playMove(from, to, promotion) : study.playOpponentMove(from, to, promotion);
  if (!result.ok) {
    setNotice('Esa jugada no es legal. Elegí uno de los destinos marcados.', true);
    return;
  }
  selectedSquare = null;
  render();
  if (isExploring()) notice.textContent = `${spanishSan(activeStudy.history.at(-1).san)}. ${explorerView.status().title}. ${defaultHint()}`;
}

board.addEventListener('keydown', (event) => {
  const button = event.target.closest('[data-square]');
  if (!button) return;
  if (event.key === 'Escape') {
    selectedSquare = null;
    renderBoard();
    setNotice(`Selección cancelada. ${defaultHint()}`);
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
  if (!activeStudy.undo()) return;
  selectedSquare = null;
  render();
  setNotice(isExploring() ? `Deshiciste una jugada del camino que jugaste. ${defaultHint()}` : 'Deshiciste tu última jugada y la respuesta de las blancas, si la hubo. Te toca mover las negras.');
});

resetButton.addEventListener('click', () => {
  activeStudy.reset();
  selectedSquare = null;
  focusedSquare = isExploring() ? 'f8' : 'e7';
  render();
  setNotice(isExploring() ? 'Volviste a la raíz de la Italiana después de 3.Ac4. Juegan las negras.' : 'Práctica reiniciada después de 1. e4. Te toca mover las negras.');
});

promotionDialog.addEventListener('close', () => { pendingPromotion = null; });
for (const button of promotionDialog.querySelectorAll('[data-promotion]')) {
  button.addEventListener('click', () => {
    const move = pendingPromotion;
    promotionDialog.close();
    if (move) finishMove(move.from, move.to, button.dataset.promotion);
  });
}

document.querySelector('#mode-train').addEventListener('click', () => {
  modeRequest++;
  activeStudy = study;
  study.resume();
  selectedSquare = null;
  focusedSquare = 'e7';
  document.querySelector('#mode-error').hidden = true;
  render();
  setNotice('Modo Entrenar. Se conserva tu práctica con las blancas.');
});

document.querySelector('#mode-explore').addEventListener('click', async () => {
  const request = ++modeRequest;
  study.pause();
  selectedSquare = null;
  if (activeStudy === study) render();
  const button = document.querySelector('#mode-explore');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.textContent = 'Cargando…';
  document.querySelector('#mode-error').hidden = true;
  try {
    if (!cataloguePromise) {
      cataloguePromise = fetch(new URL('../data/catalogo-italiana.json', import.meta.url)).then((response) => {
        if (!response.ok) throw new Error('No se pudo leer el catálogo local');
        return response.json();
      }).then((data) => {
        explorer = new OpeningExplorer(buildCatalogue(data));
        explorerView = createExplorerView(explorer, {
          play(uci) {
            focusedSquare = uci.slice(2, 4);
            finishMove(uci.slice(0, 2), uci.slice(2, 4), uci[4]);
            board.querySelector(`[data-square="${focusedSquare}"]`).focus({ preventScroll: true });
          },
          openEntry(id) {
            if (!explorer.openEntry(id)) return;
            selectedSquare = null;
            focusedSquare = explorer.history.at(-1)?.to ?? 'e2';
            render();
            document.querySelector('.board-panel').scrollIntoView({ block: 'start' });
            board.querySelector(`[data-square="${focusedSquare}"]`).focus({ preventScroll: true });
            setNotice(`Abriste el orden original de ${explorer.openedEntry.nombreFuente}. Podés deshacer una jugada a la vez.`);
          },
        });
      }).catch((error) => { cataloguePromise = null; throw error; });
    }
    await cataloguePromise;
    if (request !== modeRequest) return;
    activeStudy = explorer;
    selectedSquare = null;
    focusedSquare = explorer.history.at(-1)?.to ?? 'f8';
    render();
    setNotice(`Modo Explorar. ${defaultHint()}`);
  } catch {
    if (request === modeRequest) {
      if (activeStudy === study) {
        study.resume();
        render();
      }
      const error = document.querySelector('#mode-error');
      error.textContent = 'No pudimos cargar el catálogo local. Abrí la app con Live Server y volvé a intentar. Entrenar sigue disponible.';
      error.hidden = false;
    }
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.textContent = 'Explorar';
  }
});

document.querySelector('#retry-engine').addEventListener('click', () => { study.retry(); render(); });
study.subscribe(() => {
  if (activeStudy !== study) return;
  selectedSquare = null;
  render();
  notice.textContent = `${trainingCopy().title}. ${trainingCopy().message}`;
});

render();
