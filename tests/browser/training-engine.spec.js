import { test, expect } from '@playwright/test';

const square = (page, name) => page.locator(`[data-square="${name}"]`);
async function activate(locator, mobile) { if (mobile) await locator.tap(); else await locator.click(); }
async function move(page, from, to, mobile) {
  await activate(square(page, from), mobile);
  await activate(square(page, to), mobile);
}

// Proveedor controlado para que las carreras y las transposiciones sean repetibles.
// La prueba de motor real de este archivo NO reemplaza el Worker.
async function controlledWorker(page) {
  await page.addInitScript(() => {
    window.engineWorkers = [];
    window.engineTicks = 0;
    setInterval(() => window.engineTicks++, 20);
    window.Worker = class {
      constructor(url) {
        this.url = String(url);
        this.commands = [];
        this.terminated = false;
        window.engineWorkers.push(this);
      }
      postMessage(command) {
        this.commands.push(command);
        if (command === 'uci') queueMicrotask(() => this.onmessage?.({ data: 'uciok' }));
        if (command === 'isready') queueMicrotask(() => this.onmessage?.({ data: 'readyok' }));
      }
      terminate() { this.terminated = true; }
      bestmove(uci) { this.onmessage?.({ data: `bestmove ${uci}` }); }
    };
  });
}

test('Stockfish real responde a 1...a6 en un Worker local y permite continuar', async ({ page, isMobile }) => {
  const workers = [];
  const errors = [];
  const remote = [];
  page.on('worker', (worker) => workers.push(worker.url()));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => { if (!request.url().startsWith('http://127.0.0.1:5500/')) remote.push(request.url()); });
  await page.goto('/');
  await move(page, 'a7', 'a6', isMobile);
  await expect(page.locator('#response-origin')).toHaveText('Sugerencia del motor', { timeout: 15000 });
  await expect(page.locator('#status-title')).toHaveText('Sugerencia del motor');
  await expect(page.locator('#explanation')).toContainText('Stockfish calculó esta jugada');
  await expect(page.locator('#move-history tr')).toHaveCount(2);
  await expect(square(page, 'e7')).toBeEnabled();
  expect(workers).toHaveLength(1);
  expect(workers[0]).toContain('/vendor/stockfish/stockfish-18-lite-single.js');
  await move(page, 'h7', 'h6', isMobile);
  await expect(page.locator('#move-history tr')).toHaveCount(3, { timeout: 15000 });
  await expect(page.locator('#board')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
  expect(workers).toHaveLength(1); // Reutiliza el Worker listo para otro turno.
  await activate(page.locator('#undo'), isMobile);
  await expect(square(page, 'h7')).toHaveAttribute('aria-label', /peón de negras/);
  await activate(page.locator('#reset'), isMobile);
  await expect(page.locator('#white-move')).toHaveText('1. e4');
  await expect(page.locator('#response-origin')).toHaveText('Respuesta de repertorio');
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});

test('una transposición desde el motor vuelve al repertorio y restaura el origen al deshacer', async ({ page, isMobile }) => {
  await controlledWorker(page);
  await page.goto('/');
  await move(page, 'b8', 'c6', isMobile);
  await expect(page.locator('#status-title')).toHaveText('Stockfish está calculando');
  await expect.poll(() => page.evaluate(() => window.engineWorkers.length)).toBe(1);
  await page.evaluate(() => window.engineWorkers[0].bestmove('g1f3'));
  await expect(page.locator('#white-move')).toHaveText('2. Cf3');
  await expect(page.locator('#response-origin')).toHaveText('Sugerencia del motor');
  await move(page, 'e7', 'e5', isMobile);
  await expect(page.locator('#white-move')).toHaveText('3. Ac4');
  await expect(page.locator('#response-origin')).toHaveText('Respuesta de repertorio');
  await expect(page.locator('#explanation')).toContainText('apunta a f7');
  await expect(page.locator('#move-history tr').nth(0)).toContainText('Cc6');
  await expect(page.locator('#move-history tr').nth(1)).toContainText('e5');
  expect(await page.evaluate(() => window.engineWorkers[0].commands.filter((command) => command.startsWith('go ')).length)).toBe(1);
  await activate(page.locator('#undo'), isMobile);
  await expect(page.locator('#response-origin')).toHaveText('Sugerencia del motor');
  await expect(page.locator('#white-move')).toHaveText('2. Cf3');
});

for (const action of ['undo', 'reset', 'mode']) {
  test(`${action} durante el cálculo termina el Worker y descarta sus mensajes tardíos`, async ({ page, isMobile }) => {
    await controlledWorker(page);
    await page.goto('/');
    await move(page, 'b8', 'c6', isMobile);
    await expect(page.locator('#status-title')).toHaveText('Stockfish está calculando');
    const ticks = await page.evaluate(() => window.engineTicks);
    await square(page, 'e7').focus();
    await page.keyboard.press('ArrowDown');
    await expect(square(page, 'e6')).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.engineTicks)).toBeGreaterThan(ticks);
    const button = action === 'mode' ? '#mode-explore' : `#${action}`;
    await activate(page.locator(button), isMobile);
    if (action === 'mode') await expect(page.locator('#mode-explore')).toHaveAttribute('aria-pressed', 'true');
    const history = await page.locator('#move-history').textContent();
    expect(await page.evaluate(() => window.engineWorkers[0].terminated)).toBe(true);
    await page.evaluate(() => window.engineWorkers[0].bestmove('g1f3'));
    await expect(page.locator('#move-history')).toHaveText(history);
    if (action === 'mode') {
      await activate(page.locator('#mode-train'), isMobile);
      await expect(page.locator('#status-title')).toHaveText('Stockfish está calculando');
      await expect.poll(() => page.evaluate(() => window.engineWorkers.length)).toBe(2);
      await page.evaluate(() => window.engineWorkers[0].bestmove('d2d4'));
      await expect(page.locator('#white-move')).toHaveText('1. e4');
      await page.evaluate(() => window.engineWorkers[1].bestmove('g1f3'));
      await expect(page.locator('#white-move')).toHaveText('2. Cf3');
    } else {
      await expect(page.locator('#white-move')).toHaveText('1. e4');
      await expect(page.locator('#undo')).toBeDisabled();
    }
  });
}

test('el fallo del Worker permite reintentar o deshacer sin inventar una respuesta', async ({ page, isMobile }) => {
  await controlledWorker(page);
  await page.goto('/');
  await move(page, 'b8', 'c6', isMobile);
  await expect.poll(() => page.evaluate(() => window.engineWorkers.length)).toBe(1);
  await page.evaluate(() => window.engineWorkers[0].onerror({ preventDefault() {} }));
  await expect(page.locator('#retry-engine')).toBeVisible();
  await expect(page.locator('#white-move')).toHaveText('1. e4');
  await activate(page.locator('#retry-engine'), isMobile);
  await expect.poll(() => page.evaluate(() => window.engineWorkers.length)).toBe(2);
  await page.evaluate(() => window.engineWorkers[1].bestmove('g1f3'));
  await expect(page.locator('#response-origin')).toHaveText('Sugerencia del motor');
  await activate(page.locator('#undo'), isMobile);
  await expect(square(page, 'b8')).toHaveAttribute('aria-label', /caballo de negras/);
});
