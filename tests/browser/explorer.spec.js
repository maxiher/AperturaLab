import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const data = JSON.parse(await readFile(new URL('../../data/catalogo-italiana.json', import.meta.url), 'utf8'));

const square = (page, name) => page.locator(`[data-square="${name}"]`);
async function activate(locator, mobile) { if (mobile) await locator.tap(); else await locator.click(); }
async function choose(page, uci, mobile) { await activate(page.locator(`.continuation[data-uci="${uci}"]`), mobile); }
async function route(page, moves, mobile) {
  for (const uci of moves.split(' ')) await choose(page, uci, mobile);
}
async function move(page, from, to, mobile) {
  await activate(square(page, from), mobile);
  await activate(square(page, to), mobile);
}
async function enter(page, mobile) {
  await page.goto('/');
  await activate(page.locator('#mode-explore'), mobile);
  await expect(page.locator('#mode-explore')).toHaveAttribute('aria-pressed', 'true');
}
const reset = (page, mobile) => activate(page.locator('#reset'), mobile);
const undo = (page, mobile) => activate(page.locator('#undo'), mobile);

test('raíz, ambos bandos, teclado, jugada ilegal y deshacer por media jugada', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await expect(page.locator('#move-history tr')).toHaveCount(3);
  await expect(page.locator('#move-history')).toContainText('Ac4');
  await expect(page.locator('.continuation')).toHaveCount(31);
  await expect(page.locator('#undo')).toBeDisabled();
  await square(page, 'f8').focus();
  await page.keyboard.press('Enter');
  await expect(square(page, 'c5')).toHaveClass(/is-legal/);
  await square(page, 'c5').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#turn-badge')).toHaveText('Blancas al turno');
  await activate(square(page, 'c2'), isMobile);
  await activate(square(page, 'c5'), isMobile);
  await expect(page.locator('#board-hint')).toContainText('Esa jugada no es legal');
  await activate(square(page, 'c3'), isMobile);
  await expect(square(page, 'c3')).toHaveAttribute('aria-label', /peón de blancas/);
  await expect(page.locator('#turn-badge')).toHaveText('Negras al turno');
  await undo(page, isMobile);
  await expect(page.locator('#turn-badge')).toHaveText('Blancas al turno');
  await expect(square(page, 'c2')).toHaveAttribute('aria-label', /peón de blancas/);
  await undo(page, isMobile);
  await expect(page.locator('#undo')).toBeDisabled();
  await expect(square(page, 'f8')).toHaveAttribute('aria-label', /alfil de negras/);
});

test('ante Ac5 están disponibles c3, d3, b4 y O-O', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await choose(page, 'f8c5', isMobile);
  for (const uci of ['c2c3', 'd2d3', 'b2b4', 'e1g1']) {
    await choose(page, uci, isMobile);
    await expect(page.locator('#turn-badge')).toHaveText('Negras al turno');
    await expect(page.locator('#status-title')).toHaveText('Jugada documentada en el catálogo');
    await undo(page, isMobile);
    await expect(page.locator('#turn-badge')).toHaveText('Blancas al turno');
  }
});

test('ante Cf6 están disponibles d3, Cg5 y d4', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await choose(page, 'g8f6', isMobile);
  for (const uci of ['d2d3', 'f3g5', 'd2d4']) {
    await choose(page, uci, isMobile);
    await expect(page.locator('#status-title')).toHaveText('Jugada documentada en el catálogo');
    await undo(page, isMobile);
  }
});

test('Evans aceptado y rehusado', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await route(page, 'f8c5 b2b4 c5b4', isMobile);
  await expect(page.locator('#position-names')).toContainText('Evans Gambit Accepted');
  await expect(page.locator('#explore-idea')).toContainText('Evans aceptado');
  await undo(page, isMobile);
  await choose(page, 'c5b6', isMobile);
  await expect(page.locator('#position-names')).toContainText('Evans Gambit Declined');
  await expect(page.locator('#explore-idea')).toContainText('Evans rehusado');
});

test('Polerio, Fegatello y Lolli conservan sus ramas y nombres', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await route(page, 'g8f6 f3g5 d7d5 e4d5 c6a5', isMobile);
  await expect(page.locator('#position-names')).toContainText('Polerio');
  await undo(page, isMobile);
  await route(page, 'f6d5 g5f7', isMobile);
  await expect(page.locator('#position-names')).toContainText('Fegatello');
  await expect(page.locator('#position-names')).toContainText('Fried Liver Attack');
  await undo(page, isMobile);
  await choose(page, 'd2d4', isMobile);
  await expect(page.locator('#position-names')).toContainText('Lolli');
});

test('Traxler con Axf7+ y Cxf7', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await route(page, 'g8f6 f3g5 f8c5 c4f7', isMobile);
  await expect(page.locator('#position-names')).toContainText('Bishop Sacrifice Line');
  await expect(page.locator('#move-history')).toContainText('Axf7+');
  await undo(page, isMobile);
  await choose(page, 'g5f7', isMobile);
  await expect(page.locator('#position-names')).toContainText('Knight Sacrifice Line');
  await expect(page.locator('#move-history')).toContainText('Cxf7');
  await choose(page, 'c5f2', isMobile);
  await expect(page.locator('#move-history')).toContainText('Axf2+');
});

test('transposiciones del Pianissimo comparten opciones sin reescribir el historial', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await route(page, 'f8c5 d2d3 g8f6', isMobile);
  const first = await page.locator('.continuation').evaluateAll((buttons) => buttons.map((button) => button.dataset.uci));
  await undo(page, isMobile);
  await expect(page.locator('#move-history tr').nth(2)).toContainText('Ac5');
  await expect(square(page, 'g8')).toHaveAttribute('aria-label', /caballo de negras/);
  await reset(page, isMobile);
  await route(page, 'g8f6 d2d3 f8c5', isMobile);
  const second = await page.locator('.continuation').evaluateAll((buttons) => buttons.map((button) => button.dataset.uci));
  expect(second).toEqual(first);
  await undo(page, isMobile);
  await expect(page.locator('#move-history tr').nth(2)).toContainText('Cf6');
  await expect(square(page, 'f8')).toHaveAttribute('aria-label', /alfil de negras/);
});

test('g6 observada, a5 legal fuera de catálogo y juego posterior', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await expect(page.locator('[data-uci="g7g6"]')).toContainText('133 partidas');
  await expect(page.locator('[data-uci="g7g6"]')).toHaveAttribute('data-kind', 'observed');
  await choose(page, 'g7g6', isMobile);
  await expect(page.locator('#status-title')).toHaveText('Jugada observada en Masters');
  await move(page, 'd2', 'd4', isMobile);
  await expect(page.locator('#turn-badge')).toHaveText('Negras al turno');
  await undo(page, isMobile);
  await undo(page, isMobile);
  await activate(page.locator('#other-moves-label'), isMobile);
  await choose(page, 'a7a5', isMobile);
  await expect(page.locator('#status-title')).toHaveText('Jugada legal fuera del catálogo');
  await move(page, 'd2', 'd4', isMobile);
  await expect(page.locator('#turn-badge')).toHaveText('Negras al turno');
  await reset(page, isMobile);
  await expect(page.locator('#move-history tr')).toHaveCount(3);
  await expect(page.locator('#undo')).toBeDisabled();
});

test('catálogo completo, ECO, rutas relacionadas y orden original', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  await expect(page.locator('#catalogue-count')).toContainText('193 entradas');
  await expect(page.locator('.catalogue-entry')).toHaveCount(18);
  await activate(page.locator('#catalogue-more'), isMobile);
  await expect(page.locator('.catalogue-entry')).toHaveCount(36);
  await page.locator('#catalogue-scope').selectOption('root');
  await expect(page.locator('#catalogue-count')).toContainText('184 entradas');
  await page.locator('#catalogue-scope').selectOption('related');
  await expect(page.locator('#catalogue-count')).toContainText('9 entradas');
  await expect(page.locator('.catalogue-entry')).toHaveCount(9);
  const entry = data.lineas.find((entry) => entry.ambito === 'orden_alternativo');
  await activate(page.locator(`[data-entry-id="${entry.id}"]`), isMobile);
  await expect(page.locator('#opened-route-title')).toHaveText(`${entry.eco} · ${entry.nombreFuente}`);
  await expect(page.locator('#move-history tr').nth(2)).toContainText('d4');
  await expect(page.locator('#move-history tr').nth(2)).not.toContainText('Ac4');
  await undo(page, isMobile);
  await expect(page.locator('#move-history')).not.toContainText('Cc3');
  await reset(page, isMobile);
  await expect(page.locator('#opened-route')).toBeHidden();
  await page.locator('#catalogue-scope').selectOption('all');
  await page.locator('#catalogue-search').fill('C57');
  const labels = await page.locator('.catalogue-entry .eco-label').allTextContents();
  expect(labels.length).toBeGreaterThan(0);
  expect(labels.every((label) => label === 'C57')).toBe(true);
  await page.locator('#catalogue-search').fill('Fried Liver Attack');
  await expect(page.locator('.catalogue-entry')).toHaveCount(1);
  await activate(page.locator('.catalogue-entry'), isMobile);
  await expect(page.locator('#position-names')).toContainText('Fegatello');
  await page.locator('#catalogue-search').fill('xxxxxxxx');
  await expect(page.locator('#catalogue-empty')).toBeVisible();
});

test('Entrenar y Explorar conservan su propia sesión', async ({ page, isMobile }) => {
  await page.goto('/');
  await move(page, 'e7', 'e5', isMobile);
  await expect(page.locator('#white-move')).toHaveText('2. Cf3');
  await activate(page.locator('#mode-explore'), isMobile);
  await expect(page.locator('#mode-explore')).toHaveAttribute('aria-pressed', 'true');
  await choose(page, 'f8c5', isMobile);
  await activate(page.locator('#mode-train'), isMobile);
  await expect(page.locator('#white-move')).toHaveText('2. Cf3');
  await expect(square(page, 'b8')).toHaveAttribute('aria-label', /caballo de negras/);
  await undo(page, isMobile);
  await expect(page.locator('#white-move')).toHaveText('1. e4');
  await activate(page.locator('#mode-explore'), isMobile);
  await expect(page.locator('#turn-badge')).toHaveText('Blancas al turno');
  await expect(square(page, 'c5')).toHaveAttribute('aria-label', /alfil de negras/);
});

test('fallar la carga local deja disponible Entrenar y permite reintentar', async ({ page, isMobile }) => {
  await page.route('**/data/catalogo-italiana.json', (route) => route.abort());
  await page.goto('/');
  await activate(page.locator('#mode-explore'), isMobile);
  await expect(page.locator('#mode-error')).toBeVisible();
  await move(page, 'e7', 'e5', isMobile);
  await expect(page.locator('#white-move')).toHaveText('2. Cf3');
  await page.unroute('**/data/catalogo-italiana.json');
  await activate(page.locator('#mode-explore'), isMobile);
  await expect(page.locator('#mode-explore')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#mode-error')).toBeHidden();
});

test('móvil, recursos locales y ausencia de errores al explorar', async ({ page, isMobile }) => {
  const errors = [];
  const external = [];
  const failed = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => failed.push(request.url()));
  page.on('request', (request) => { if (!request.url().startsWith('http://127.0.0.1:5500/')) external.push(request.url()); });
  await enter(page, isMobile);
  await choose(page, 'f8c5', isMobile);
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `ancho ${width}`).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  expect(failed).toEqual([]);
});

test('coronación por toque o clic, cancelación y deshacer', async ({ page, isMobile }) => {
  await enter(page, isMobile);
  for (const uci of 'a7a5 b2b4 a5b4 a2a4 b4b3 a4a5 b3b2 a5a6'.split(' ')) await move(page, uci.slice(0, 2), uci.slice(2, 4), isMobile);
  await move(page, 'b2', 'a1', isMobile);
  await expect(page.locator('#promotion-dialog')).toBeVisible();
  await activate(page.getByRole('button', { name: 'Cancelar', exact: true }), isMobile);
  await expect(square(page, 'b2')).toHaveAttribute('aria-label', /peón de negras/);
  // Cancelar mantiene seleccionada la pieza; elegirla de nuevo cancela esa selección.
  await activate(square(page, 'a1'), isMobile);
  await expect(page.locator('#promotion-dialog')).toBeVisible();
  await activate(page.locator('[data-promotion="n"]'), isMobile);
  await expect(square(page, 'a1')).toHaveAttribute('aria-label', /caballo de negras/);
  await undo(page, isMobile);
  await expect(square(page, 'b2')).toHaveAttribute('aria-label', /peón de negras/);
  await expect(square(page, 'a1')).toHaveAttribute('aria-label', /torre de blancas/);
});
