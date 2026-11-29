// Lighthouse mobile (padrão da ferramenta: rede e CPU simuladas) contra o build de produção.
// Sem argumento, mede a prévia local; com uma URL, mede o site publicado.
// Falha se algum critério de pronto não for atendido pela mediana das execuções.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { preview } from 'vite';

const RUNS = 3;
const target = process.argv[2];
const server = target ? null : await preview({ preview: { port: 4174, strictPort: true } });
const url = target ?? server.resolvedUrls.local[0];
// O Playwright abre o Chrome instalado e expõe a porta de depuração que o Lighthouse usa.
const PORT = 9333;
const chrome = await chromium.launch({
  channel: 'chrome',
  args: [`--remote-debugging-port=${PORT}`],
});
const results = [];

try {
  for (let run = 0; run < RUNS; run++) {
    const { lhr } = await lighthouse(url, { port: PORT, output: 'json', logLevel: 'error' });
    if (lhr.runtimeError) throw new Error(lhr.runtimeError.message);
    const value = (id) => lhr.audits[id].numericValue;
    const score = (id) => Math.round(lhr.categories[id].score * 100);
    results.push({
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
      lcpMs: Math.round(value('largest-contentful-paint')),
      cls: Number(value('cumulative-layout-shift').toFixed(3)),
      tbtMs: Math.round(value('total-blocking-time')),
      bytes: value('total-byte-weight'),
    });
    // Um relatório por execução, para investigar a que destoar.
    mkdirSync('.lighthouse', { recursive: true });
    writeFileSync(`.lighthouse/report-${run}.json`, JSON.stringify(lhr));
  }
} finally {
  await chrome.close();
  await server?.close();
}

const median = (key) => results.map((r) => r[key]).sort((a, b) => a - b)[Math.floor(RUNS / 2)];
const limits = [
  ['performance', '>=', 90],
  ['accessibility', '>=', 95],
  ['lcpMs', '<=', 2500],
  ['cls', '<=', 0.1],
  ['bytes', '<=', 1_500_000],
];

console.table(results);
let failed = false;
for (const [key, operator, limit] of limits) {
  const measured = median(key);
  const ok = operator === '>=' ? measured >= limit : measured <= limit;
  failed ||= !ok;
  console.log(`${ok ? 'OK   ' : 'FALHA'} ${key}: ${measured} (limite ${operator} ${limit})`);
}
process.exitCode = failed ? 1 : 0;
