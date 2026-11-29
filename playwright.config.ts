import { defineConfig } from '@playwright/test';
import { site } from './site.config.ts';

// Com BASE_URL, os mesmos testes rodam contra o site publicado, sem subir a prévia local.
const published = process.env.BASE_URL;
const url = published ?? `http://localhost:4173/${site.slug}/`;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  // Usa o Chrome instalado (presente nos runners do GitHub): nada de baixar navegador.
  use: { baseURL: url, channel: 'chrome', locale: 'pt-BR' },
  projects: [
    { name: 'mobile-360', use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: 'desktop-1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  // Testa o build de produção; rode `npm run test:e2e` para gerar o dist antes.
  webServer: published
    ? undefined
    : { command: 'npm run preview -- --port 4173 --strictPort', url, reuseExistingServer: false },
});
