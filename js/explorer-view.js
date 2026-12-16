import { Chess } from '../vendor/chess.js';
import { italianNotes } from '../data/italian-notes.js';
import { familyLabel, positionKey, scopeLabels, searchEntries, spanishSequence } from './catalogue.js';
import { spanishSan } from './notation.js';

const kinds = { documented: 'Catálogo', observed: 'Observada en Masters', legal: 'Legal fuera del catálogo' };
const number = new Intl.NumberFormat('es-UY');
const percent = new Intl.NumberFormat('es-UY', { maximumFractionDigits: 1 });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function writeSequence(target, san) {
  const nodes = [];
  for (const token of spanishSequence(san).split(' ')) {
    if (nodes.length) nodes.push(document.createTextNode(' '));
    nodes.push(element('span', 'san-token', token));
  }
  target.replaceChildren(...nodes);
}

export function createExplorerView(explorer, actions) {
  const notes = new Map(italianNotes.map(([sequence, text]) => {
    const chess = new Chess();
    for (const san of sequence.split(' ')) chess.move(san, { strict: true });
    return [positionKey(chess.fen()), text];
  }));
  const search = document.querySelector('#catalogue-search');
  const scope = document.querySelector('#catalogue-scope');
  const more = document.querySelector('#catalogue-more');
  let limit = 18;

  function renderCatalogue() {
    const results = searchEntries(explorer.catalogue, search.value, scope.value);
    const list = document.querySelector('#catalogue-results');
    list.replaceChildren();
    document.querySelector('#catalogue-count').textContent = `${number.format(results.length)} ${results.length === 1 ? 'entrada' : 'entradas'} · mostrando ${Math.min(limit, results.length)}`;
    document.querySelector('#catalogue-empty').hidden = results.length > 0;
    for (const entry of results.slice(0, limit)) {
      const item = element('li');
      const button = element('button', 'catalogue-entry');
      button.type = 'button';
      button.dataset.entryId = entry.id;
      const heading = element('span', 'catalogue-entry-heading');
      heading.append(element('span', 'eco-label', entry.eco), element('strong', '', familyLabel(entry)));
      const sequence = element('span', 'entry-sequence');
      writeSequence(sequence, entry.san);
      button.append(heading,
        element('span', 'scope-label', scopeLabels[entry.ambito]),
        element('span', 'original-name', entry.nombreFuente),
        sequence,
        element('span', 'open-entry-label', 'Abrir orden original'));
      button.addEventListener('click', () => actions.openEntry(entry.id));
      item.append(button);
      list.append(item);
    }
    more.hidden = results.length <= limit;
  }

  search.addEventListener('input', () => { limit = 18; renderCatalogue(); });
  scope.addEventListener('change', () => { limit = 18; renderCatalogue(); });
  more.addEventListener('click', () => { limit += 18; renderCatalogue(); });
  renderCatalogue();

  function moveButton(move) {
    const item = element('li');
    const button = element('button', `continuation continuation--${move.kind}`);
    button.type = 'button';
    button.dataset.uci = move.uci;
    button.dataset.kind = move.kind;
    const content = element('span', 'continuation-content');
    const heading = element('span', 'continuation-heading');
    heading.append(element('strong', 'continuation-san', spanishSan(move.san)), element('span', 'kind-label', kinds[move.kind]));
    content.append(heading);
    if (move.entries.length) {
      const labels = [...new Set(move.entries.map(familyLabel))];
      const label = labels.length === 1 && labels[0] === 'Italiana' ? move.entries[0].nombreFuente.replace(/^Italian Game:?\s*/, '') || 'Apertura Italiana' : labels.join(' · ');
      content.append(element('span', 'continuation-name', label));
      button.title = [...new Set(move.entries.map((entry) => `${entry.eco} · ${entry.nombreFuente}`))].join('\n');
    }
    if (move.games !== null) {
      content.append(element('span', 'continuation-frequency', `${number.format(move.games)} partidas · ${percent.format(move.games / move.totalGames * 100)} %`));
    }
    button.append(content);
    button.addEventListener('click', () => actions.play(move.uci));
    item.append(button);
    return item;
  }

  function render() {
    const names = explorer.node?.entries ?? [];
    const currentNames = document.querySelector('#position-names');
    currentNames.replaceChildren();
    for (const entry of names) {
      const item = element('li');
      item.append(element('strong', '', `${entry.eco} · ${familyLabel(entry)}`), element('span', 'original-name', entry.nombreFuente));
      currentNames.append(item);
    }
    currentNames.hidden = names.length === 0;
    document.querySelector('#explore-position-title').textContent = names.length ? 'La posición tiene nombre' : 'Seguí eligiendo tu camino';
    document.querySelector('#explore-idea').textContent = notes.get(explorer.key) ?? (names.length ? 'Esta ficha conserva el nombre y el orden de la fuente. Elegí una continuación o seguí jugando cualquier jugada legal.' : 'Esta posición no tiene una idea anotada. Podés consultar sus continuaciones, seguir jugando y volver atrás una jugada a la vez.');

    const snapshot = explorer.catalogue.masters.get(explorer.key);
    const snapshotDate = explorer.catalogue.data.exploradorMasters.fechaConsulta.split('-').reverse().join('/');
    document.querySelector('#masters-note').textContent = snapshot
      ? `Masters · consulta guardada ${snapshotDate} · ${number.format(snapshot.partidas)} partidas en esta posición. Frecuencia, no evaluación.`
      : 'No hay una consulta de Masters guardada para esta posición. Podés elegir cualquier jugada legal.';
    const moves = explorer.continuations();
    const primary = moves.filter((move) => move.kind !== 'legal');
    const other = moves.filter((move) => move.kind === 'legal');
    document.querySelector('#catalogue-moves').replaceChildren(...primary.map(moveButton));
    document.querySelector('#other-moves').replaceChildren(...other.map(moveButton));
    document.querySelector('#other-moves-label').textContent = `Otras jugadas legales (${other.length})`;
    document.querySelector('#other-moves-details').hidden = other.length === 0;
    document.querySelector('#no-continuations').hidden = primary.length > 0;
    document.querySelector('#no-continuations').textContent = moves.length
      ? 'Acá termina la cobertura de las continuaciones guardadas. Podés seguir con cualquier jugada legal.'
      : explorer.chess.isCheckmate() ? 'Jaque mate. Podés deshacer para probar otro camino.' : 'No hay jugadas legales. Podés deshacer para probar otro camino.';

    const opened = explorer.openedEntry;
    document.querySelector('#opened-route').hidden = !opened;
    if (opened) {
      document.querySelector('#opened-route-title').textContent = `${opened.eco} · ${opened.nombreFuente}`;
      document.querySelector('#opened-route-scope').textContent = scopeLabels[opened.ambito];
      writeSequence(document.querySelector('#opened-route-sequence'), opened.san);
    }
  }

  function status() {
    const kind = explorer.lastMoveKind;
    const documented = explorer.node?.moves.size > 0;
    if (!explorer.canPlay) return { title: explorer.chess.isCheckmate() ? 'Jaque mate' : 'Sin jugadas legales', message: 'Usá Deshacer para volver al camino jugado.', icon: '□', style: 'complete' };
    if (kind === 'observed') return { title: 'Jugada observada en Masters', message: 'Aparece en la consulta guardada, sin una rama del catálogo para esa jugada. Podés seguir jugando o deshacer.', icon: '◉', style: 'observed' };
    if (kind === 'legal') return { title: 'Jugada legal fuera del catálogo', message: 'No figura en el catálogo ni en las jugadas de Masters guardadas para la posición anterior. Podés seguir jugando y deshacer.', icon: '◇', style: 'uncovered' };
    return { title: 'Jugada documentada en el catálogo', message: documented ? 'Elegí una continuación o mové cualquier pieza del bando que tiene el turno.' : 'La línea documentada llega hasta acá. Podés seguir con cualquier jugada legal y deshacer.', icon: '✓', style: 'playing' };
  }

  return { render, status };
}
