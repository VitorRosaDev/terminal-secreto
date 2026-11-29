// Gera public/og.png (1200×630) e public/apple-touch-icon.png a partir de código.
// Rode com `npm run assets` e faça commit do resultado. Usa o Chrome já instalado.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const path = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const font = readFileSync(
  path('node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2'),
).toString('base64');
const favicon = readFileSync(path('public/favicon.svg'), 'utf8');

const card = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: VT323; src: url(data:font/woff2;base64,${font}) format('woff2'); }
body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 40px;
  background: #010603; color: #7dff9e; font: 40px VT323; text-shadow: 0 0 10px #7dff9e88; }
main { box-sizing: border-box; height: 100%; padding: 56px 64px; border: 3px solid #1f6b3a;
  border-radius: 32px; background: radial-gradient(ellipse, #0a331b, #031008 60%, #020b05); }
h1 { margin: 24px 0; font-weight: 400; font-size: 134px; line-height: 1; }
p { margin: 12px 0; }
.meter { display: flex; gap: 8px; margin-top: 48px; }
.meter i { flex: 1; height: 34px; border: 2px solid #1f6b3a; }
.meter i:nth-child(-n+15) { background: #ffc247; border-color: #ffc247; box-shadow: 0 0 14px #ffc247; }
body::after { content: ''; position: fixed; inset: 0;
  background: repeating-linear-gradient(transparent 0 3px, #0003 3px 5px); }
</style><main>
<p>&gt; vitorrosadev.github.io</p>
<h1>TERMINAL SECRETO█</h1>
<p>Um número entre 1 e 5000. Quente ou frio?</p>
<p>A number from 1 to 5000. Hot or cold?</p>
<div class="meter">${'<i></i>'.repeat(20)}</div>
</main>`;

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(card);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path('public/og.png') });

  await page.setViewportSize({ width: 180, height: 180 });
  // O iOS aplica a própria máscara: o fundo precisa ir até as bordas.
  await page.setContent(
    `<style>body{margin:0;background:#031008}svg{display:block;width:180px;height:180px}</style>${favicon}`,
  );
  await page.screenshot({ path: path('public/apple-touch-icon.png') });
} finally {
  await browser.close();
}
console.log('Gerados: public/og.png e public/apple-touch-icon.png');
