// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '../../site.config.ts';
import { fillTemplate, htmlVariables } from '../core/html-template.ts';
import { createI18n, lookup } from '../core/i18n.ts';
import type { SafeStorage } from '../core/storage.ts';
import { RANGE } from '../game/config.ts';
import { dictionaries } from '../i18n/index.ts';
import { ptBR } from '../i18n/pt-BR.ts';
import { mountApp } from './app.ts';
import type { Sound } from './sound.ts';

const html = fillTemplate(
  readFileSync(resolve(process.cwd(), 'index.html'), 'utf8'),
  htmlVariables(site),
).replace(/<script[\s\S]*?<\/script>/g, '');

const parse = () => new DOMParser().parseFromString(html, 'text/html');
const byId = (id: string) => document.getElementById(id) as HTMLElement;
const text = (id: string) => byId(id).textContent;

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: SafeStorage = {
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
  };
  return { data, storage };
}

function mount(initial?: Record<string, string>) {
  const source = parse();
  document.head.innerHTML = source.head.innerHTML;
  document.body.innerHTML = source.body.innerHTML;
  const { data, storage } = memoryStorage(initial);
  const sound = { hint: vi.fn(), win: vi.fn() } satisfies Sound;
  mountApp({
    doc: document,
    i18n: createI18n(dictionaries, storage, ['pt-BR']),
    storage,
    sound,
    range: RANGE,
    pickSecret: () => 1234,
    storagePrefix: site.slug,
  });
  return { data, sound };
}

const click = (selector: string) => (document.querySelector(selector) as HTMLElement).click();

function guess(value: string) {
  (byId('guess') as HTMLInputElement).value = value;
  byId('form').dispatchEvent(new Event('submit', { cancelable: true }));
}

describe('HTML estático', () => {
  it('usa pt-BR válido', () => {
    expect(parse().documentElement.lang).toBe('pt-BR');
  });

  it('mostra, sem JS, os mesmos textos do dicionário', () => {
    const doc = parse();
    const elements = [...doc.querySelectorAll('[data-i18n]')];
    expect(elements.length).toBeGreaterThan(5);
    for (const element of elements) {
      const key = element.getAttribute('data-i18n') as string;
      expect(element.textContent, key).toBe(lookup(ptBR, key));
    }
    for (const element of doc.querySelectorAll('[data-i18n-attr]')) {
      for (const pair of (element.getAttribute('data-i18n-attr') as string).split(';')) {
        const [attribute = '', key = ''] = pair.split('|');
        expect(element.getAttribute(attribute), key).toBe(lookup(ptBR, key));
      }
    }
    expect(doc.getElementById('rules')?.textContent).toBe(ptBR.rules(RANGE.min, RANGE.max));
    expect(doc.getElementById('detail')?.textContent).toBe(ptBR.idle);
    expect(doc.getElementById('start')?.textContent).toBe(ptBR.actions.start);
    expect(doc.getElementById('sound')?.textContent).toBe(ptBR.sound.off);
  });
});

describe('interface', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('joga dentro da página, sem diálogos nem console', () => {
    const dialogs = (['alert', 'prompt', 'confirm'] as const).map((name) => {
      const spy = vi.fn();
      vi.stubGlobal(name, spy);
      return spy;
    });
    const logs = (['log', 'info', 'debug', 'warn', 'error'] as const).map((name) =>
      vi.spyOn(console, name),
    );
    mount();
    click('#start');
    guess('2000');
    guess('1234');
    for (const spy of [...dialogs, ...logs]) expect(spy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('mostra erro de validação sem contar a tentativa', () => {
    mount();
    click('#start');
    guess('abc');
    expect(text('detail')).toBe(ptBR.errors['not-integer']());
    expect(byId('guess').getAttribute('aria-invalid')).toBe('true');
    expect(byId('history').children).toHaveLength(0);
  });

  it('dá o retorno de temperatura em texto, cor e medidor', () => {
    mount();
    click('#start');
    guess('2000');
    expect(text('headline')).toBe('2000: FRIO');
    expect(text('detail')).toBe(ptBR.direction.lower);
    expect(byId('screen').dataset.heat).toBe('cold');
    const cold = document.querySelectorAll('#meter [data-on]').length;
    guess('1230');
    expect(text('detail')).toBe(`${ptBR.direction.higher} ${ptBR.trend.warmer}`);
    expect(document.querySelectorAll('#meter [data-on]').length).toBeGreaterThan(cold);
    expect(byId('history').children[0]?.textContent).toContain('1230');
  });

  it('vence, guarda o recorde com prefixo do projeto e devolve o foco', () => {
    const { data } = mount();
    click('#start');
    guess('1234');
    expect(text('headline')).toBe(ptBR.heat.hit);
    expect(text('detail')).toContain(ptBR.newBest);
    expect(data.get('terminal-secreto:best')).toBe('1');
    expect(byId('form').hidden).toBe(true);
    expect(document.activeElement).toBe(byId('start'));
  });

  it('desistir encerra a rodada e permite outra', () => {
    mount();
    click('#start');
    click('#quit');
    expect(text('detail')).toBe(ptBR.quit(1234));
    expect(byId('start').textContent).toBe(ptBR.actions.restart);
    click('#start');
    expect(byId('form').hidden).toBe(false);
    expect(byId('history').children).toHaveLength(0);
  });

  it('não expõe o segredo no DOM durante a rodada', () => {
    mount();
    click('#start');
    guess('2000');
    expect(document.documentElement.outerHTML).not.toContain('1234');
  });

  it('som começa desligado, liga por escolha e persiste', () => {
    const off = mount();
    click('#start');
    guess('2000');
    expect(off.sound.hint).not.toHaveBeenCalled();
    click('#sound');
    expect(off.data.get('terminal-secreto:sound')).toBe('on');
    guess('1000');
    expect(off.sound.hint).toHaveBeenCalledTimes(2); // amostra ao ligar + palpite
    guess('abc');
    expect(off.sound.hint).toHaveBeenCalledTimes(2);
    guess('1234');
    expect(off.sound.win).toHaveBeenCalledOnce();
  });

  it('troca o idioma no meio da rodada sem perder o jogo', () => {
    const { data } = mount();
    click('#start');
    guess('2000');
    click('button[data-lang="en"]');
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe(dictionaries.en.meta.title);
    expect(text('headline')).toBe('2000: COLD');
    expect(byId('history').children).toHaveLength(1);
    expect(data.get('vr:lang')).toBe('en');
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute('content'),
    ).toBe(dictionaries.en.meta.description);
  });

  it('respeita o idioma salvo', () => {
    mount({ 'vr:lang': 'en' });
    expect(document.documentElement.lang).toBe('en');
    expect(byId('start').textContent).toBe(dictionaries.en.actions.start);
  });
});
