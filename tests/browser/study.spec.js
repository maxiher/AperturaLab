import { test, expect } from '@playwright/test';

const square = (page, name) => page.locator(`[data-square="${name}"]`);

async function activate(locator, isMobile) {
  if (isMobile) await locator.tap();
  else await locator.click();
}

async function move(page, from, to, isMobile) {
  await activate(square(page, from), isMobile);
  await activate(square(page, to), isMobile);
}

async function reachItalian(page, isMobile) {
  await move(page, 'e7', 'e5', isMobile);
  await move(page, 'b8', 'c6', isMobile);
  await expect(page.locator('#white-move')).toHaveText('3. Ac4');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#board .square')).toHaveCount(64);
});

test('inicio, piezas negras, destinos legales, jugada ilegal y teclado', async ({ page, isMobile }) => {
  await expect(page.locator('#white-move')).toHaveText('1. e4');
  await expect(page.locator('#undo')).toBeDisabled();
  await expect(square(page, 'a8')).toHaveClass(/square--light/);
  await expect(square(page, 'a1')).toHaveClass(/square--dark/);
  await activate(square(page, 'e4'), isMobile);
  await expect(page.locator('#board-hint')).toContainText('Elegí una pieza negra');
  await activate(square(page, 'e7'), isMobile);
  await expect(page.locator('#board .is-legal')).toHaveCount(2);
  await expect(square(page, 'e5')).toHaveAttribute('aria-label', /destino legal/);
  await activate(square(page, 'e4'), isMobile);
  await expect(page.locator('#board-hint')).toContainText('Esa jugada no es legal');
  await expect(square(page, 'e7')).toHaveAttribute('aria-label', /peón de negras/);
  await expect(page.locator('#move-history tr')).toHaveCount(1);
  await expect(page.locator('#undo')).toBeDisabled();
  await square(page, 'e7').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#board .is-selected')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(square(page, 'e6')).toBeFocused();
});

for (const branch of [
  { from: 'f8', to: 'c5', response: 'c3', text: 'preparan d4' },
  { from: 'g8', to: 'f6', response: 'd3', text: 'refuerza e4' },
  { from: 'h7', to: 'h6', response: 'd4', text: 'disputar el centro' },
]) {
  test(`rama ${branch.to}: respuesta, explicación, continuación, deshacer y reiniciar`, async ({ page, isMobile }) => {
    await reachItalian(page, isMobile);
    await move(page, branch.from, branch.to, isMobile);
    await expect(page.locator('#white-move')).toHaveText(`4. ${branch.response}`);
    await expect(page.locator('#explanation')).toContainText(branch.text);
    await expect(page.locator('#status-title')).toHaveText('Te toca explorar');
    await expect(page.locator('#status-message')).toContainText('Seguí jugando');
    await expect(page.locator('#response-origin')).toHaveText('Respuesta de repertorio');
    await expect(page.locator('#move-history')).toContainText('Cf3');
    await expect(page.locator('#move-history')).toContainText('Cc6');
    await expect(page.locator('#progress-count')).toHaveText('4 de 4');
    await expect(square(page, 'a7')).toBeEnabled();
    await expect(square(page, 'a7')).toHaveAttribute('aria-label', /peón de negras/);
    await activate(page.locator('#undo'), isMobile);
    await expect(page.locator('#white-move')).toHaveText('3. Ac4');
    await expect(square(page, branch.from)).not.toHaveAttribute('aria-label', /vacía/);
    await expect(square(page, branch.to)).toHaveAttribute('aria-label', /vacía/);
    await expect(page.locator('#status-title')).toHaveText('Te toca explorar');
    await expect(page.locator('#move-history tr')).toHaveCount(3);
    await move(page, 'g8', 'f6', isMobile);
    await expect(page.locator('#white-move')).toHaveText('4. d3');
    await activate(page.locator('#reset'), isMobile);
    await expect(page.locator('#white-move')).toHaveText('1. e4');
    await expect(page.locator('#move-history tr')).toHaveCount(1);
    await expect(page.locator('#undo')).toBeDisabled();
    await expect(square(page, 'e7')).toHaveAttribute('aria-label', /peón de negras/);
    await expect(square(page, 'e4')).toHaveAttribute('aria-label', /peón de blancas/);
  });
}

test('jugada legal fuera del repertorio, deshacer y reiniciar', async ({ page, isMobile }) => {
  await move(page, 'c7', 'c5', isMobile);
  await expect(page.locator('#response-origin')).toHaveText('Sugerencia del motor', { timeout: 15000 });
  await expect(square(page, 'c5')).toHaveAttribute('aria-label', /peón de negras/);
  await expect(page.locator('#move-history')).toContainText('c5');
  await expect(page.locator('#white-move')).not.toHaveText('1. e4');
  await expect(square(page, 'e7')).toBeEnabled();
  await expect(square(page, 'e7')).toHaveAttribute('aria-label', /peón de negras/);
  await activate(page.locator('#undo'), isMobile);
  await expect(square(page, 'c7')).toHaveAttribute('aria-label', /peón de negras/);
  await expect(square(page, 'c5')).toHaveAttribute('aria-label', /vacía/);
  await expect(page.locator('#undo')).toBeDisabled();
  await move(page, 'c7', 'c5', isMobile);
  await activate(page.locator('#reset'), isMobile);
  await expect(page.locator('#status-title')).toHaveText('Te toca explorar');
  await expect(page.locator('#move-history')).not.toContainText('c5');
});

test('sin errores de navegador, sin dependencias remotas y sin desborde', async ({ page }) => {
  const errors = [];
  const failedRequests = [];
  const externalRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => failedRequests.push(request.url()));
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:5500/')) externalRequests.push(request.url());
  });
  await page.reload();
  await expect(page.locator('#board .piece')).toHaveCount(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const size = await page.locator('#board').boundingBox();
  expect(Math.abs(size.width - size.height)).toBeLessThan(1);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `ancho ${width}`).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
  expect(externalRequests).toEqual([]);
});
