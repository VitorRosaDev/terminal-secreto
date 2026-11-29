// Capturas de marco para o README, em duas larguras. Rode depois de `npm run build`.
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const server = await preview({ preview: { port: 4175, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome' });

try {
  for (const [name, width, height] of [
    ['mobile', 360, 740],
    ['desktop', 1280, 800],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      locale: 'pt-BR',
      reducedMotion: 'reduce',
    });
    // Segredo fixo só dentro desta captura, trocando a fonte de aleatoriedade do navegador.
    await page.addInitScript(() => {
      crypto.getRandomValues = (buffer) => {
        buffer[0] = 1233;
        return buffer;
      };
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('#start').click();
    for (const value of ['2500', '600', '1100', '1260']) {
      await page.locator('#guess').fill(value);
      await page.locator('#guess').press('Enter');
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${docs}depois-${name}.png`, fullPage: true });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
