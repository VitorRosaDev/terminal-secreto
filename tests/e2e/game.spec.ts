import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const noHorizontalScroll = async (page: Page) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'rolagem horizontal').toBeLessThanOrEqual(0);
};

const noAxeViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
};

/** Aperta Tab até o elemento com o id pedido receber foco, exigindo contorno visível. */
async function tabTo(page: Page, id: string) {
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => ({
      id: document.activeElement?.id,
      outline: getComputedStyle(document.activeElement as Element).outlineStyle,
    }));
    expect(focused.outline, `foco visível em ${focused.id}`).not.toBe('none');
    if (focused.id === id) return;
  }
  throw new Error(`#${id} não é alcançável por teclado`);
}

/** Busca binária pela própria interface, sem atalho de teste no código do jogo. */
async function solve(page: Page) {
  let low = 1;
  let high = 5000;
  for (let attempt = 1; attempt <= 13; attempt++) {
    const value = Math.floor((low + high) / 2);
    await page.keyboard.type(String(value));
    await page.keyboard.press('Enter');
    const first = page.locator('#history li').first();
    await expect(first).toContainText(String(value));
    const result = await first.innerText();
    if (result.includes('certo')) return { secret: value, attempt };
    if (result.includes('maior')) low = value + 1;
    else high = value - 1;
  }
  throw new Error('busca binária não encontrou o número em 13 palpites');
}

test('partida completa só pelo teclado, sem diálogos e sem nada no console', async ({ page }) => {
  const noise: string[] = [];
  page.on('console', (message) => noise.push(message.text()));
  page.on('pageerror', (error) => noise.push(error.message));
  page.on('dialog', (dialog) => {
    noise.push(`diálogo: ${dialog.message()}`);
    void dialog.dismiss();
  });

  await page.goto('./');
  await tabTo(page, 'start');
  await page.keyboard.press('Enter');
  await expect(page.locator('#guess')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('#detail')).toHaveText('Digite um número antes de enviar.');

  const { attempt } = await solve(page);
  await expect(page.locator('#headline')).toHaveText('ACESSO LIBERADO');
  await expect(page.locator('#start')).toBeFocused();
  await noHorizontalScroll(page);
  await noAxeViolations(page);
  expect(await page.evaluate(() => localStorage.getItem('terminal-secreto:best'))).toBe(
    String(attempt),
  );

  // Recomeçar e desistir, ainda pelo teclado.
  await page.keyboard.press('Enter');
  await tabTo(page, 'quit');
  await page.keyboard.press('Space');
  await expect(page.locator('#detail')).toContainText('Jogo encerrado');
  await expect(page.locator('#start')).toBeFocused();
  expect(noise).toEqual([]);
});

test('PT e EN: lang, persistência, layout e acessibilidade', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await noHorizontalScroll(page);
  await noAxeViolations(page);

  await page.getByRole('button', { name: 'EN, English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('SECRET TERMINAL');
  expect(await page.evaluate(() => localStorage.getItem('vr:lang'))).toBe('en');

  await page.locator('#start').click();
  // Textos e entradas longos são o pior caso de largura.
  for (const value of ['9'.repeat(60), '1', '5000', '2500']) {
    await page.locator('#guess').fill(value);
    await page.locator('#guess').press('Enter');
  }
  await noHorizontalScroll(page);
  await noAxeViolations(page);
});

test('navegador em inglês abre em inglês', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ locale: 'en-US', baseURL });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await context.close();
});

test('som desligado não cria AudioContext; ligado, cria', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    const counter = window as unknown as { audioContexts: number };
    counter.audioContexts = 0;
    window.AudioContext = class extends Original {
      constructor() {
        super();
        counter.audioContexts++;
      }
    };
  });
  const count = () => page.evaluate(() => (window as unknown as { audioContexts: number }).audioContexts);

  await page.goto('./');
  await page.locator('#start').click();
  await page.locator('#guess').fill('100');
  await page.locator('#guess').press('Enter');
  expect(await count()).toBe(0);
  await page.getByRole('button', { name: 'Som: desligado' }).click();
  expect(await count()).toBe(1);
});

test('movimento reduzido: nenhuma animação em execução', async ({ page }) => {
  const running = () => page.evaluate(() => document.getAnimations().length);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  expect(await running(), 'controle: sem a preferência o cursor pisca').toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#start').click();
  await page.locator('#guess').fill('100');
  await page.locator('#guess').press('Enter');
  expect(await running()).toBe(0);
});

test('metadados, arquivos públicos, link do portfólio e peso inicial', async ({
  page,
  request,
  baseURL,
}) => {
  const sizes: Promise<number>[] = [];
  const hosts = new Set<string>();
  page.on('requestfinished', (finished) => {
    hosts.add(new URL(finished.url()).host);
    sizes.push(finished.sizes().then((s) => s.responseBodySize + s.responseHeadersSize));
  });
  await page.goto('./', { waitUntil: 'networkidle' });

  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  test.info().annotations.push({ type: 'transferência inicial', description: `${total} bytes` });
  console.log(`transferência inicial: ${(total / 1024).toFixed(1)} KiB em ${sizes.length} respostas`);
  expect(total).toBeLessThanOrEqual(1_500_000);
  // Nenhuma requisição a terceiros.
  expect([...hosts]).toEqual([new URL(baseURL as string).host]);

  const content = (selector: string) => page.locator(selector).getAttribute('content');
  expect(await content('meta[name="description"]')).toBeTruthy();
  expect(await content('meta[property="og:image"]')).toBe(
    'https://vitorrosadev.github.io/terminal-secreto/og.png',
  );
  await expect(page.getByRole('link', { name: 'Portfólio' })).toHaveAttribute(
    'href',
    'https://vitorrosadev.github.io/',
  );

  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon).toBe('/terminal-secreto/favicon.svg');
  for (const file of ['favicon.svg', 'apple-touch-icon.png', 'og.png']) {
    expect((await request.get(file)).ok(), file).toBe(true);
  }
  const png = await (await request.get('og.png')).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('sem JavaScript o conteúdo principal aparece e não há botão ativo sem função', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // `getByText` ignora o conteúdo de <noscript>; o texto renderizado do <main> não.
  await expect(page.locator('main')).toContainText('Este jogo precisa de JavaScript', {
    useInnerText: true,
  });
  await expect(page.locator('#start')).toBeDisabled();
  await context.close();
});
