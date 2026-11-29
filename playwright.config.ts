import { defineConfig } from '@playwright/test';
import { site } from './site.config.ts';

const url = `http://localhost:4173/${site.slug}/`;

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
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url, reuseExistingServer: false },
});
