import { describe, expect, it } from 'vitest';
import { site } from '../../site.config.ts';
import { ptBR } from '../i18n/pt-BR.ts';
import { fillTemplate, htmlVariables } from './html-template.ts';
import { createI18n, detectLocale, LANGUAGE_KEY, lookup } from './i18n.ts';
import { createStorage } from './storage.ts';

describe('idioma', () => {
  it.each([
    ['en', ['pt-BR'], 'en'],
    [null, ['en-US', 'pt-BR'], 'en'],
    [null, ['pt-PT'], 'pt-BR'],
    [null, ['fr-FR', 'en'], 'en'],
    [null, ['fr-FR'], 'pt-BR'],
    ['xx', [], 'pt-BR'],
  ])('salvo %j e navegador %j resultam em %s', (stored, preferred, expected) => {
    expect(detectLocale(stored, preferred)).toBe(expected);
  });

  it('persiste a escolha na chave compartilhada vr:lang', () => {
    const data = new Map<string, string>();
    const i18n = createI18n(
      { 'pt-BR': 'oi', en: 'hi' },
      { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) },
      ['pt-BR'],
    );
    expect(data.size).toBe(0); // só detectar o idioma não grava nada
    i18n.set('en');
    expect(i18n.t).toBe('hi');
    expect(LANGUAGE_KEY).toBe('vr:lang');
    expect(data.get('vr:lang')).toBe('en');
  });

  it('acusa chave inexistente ou que não é texto', () => {
    expect(() => lookup(ptBR, 'nav.nada')).toThrow();
    expect(() => lookup(ptBR, 'nav')).toThrow();
  });
});

describe('storage', () => {
  it('não quebra quando o navegador bloqueia o localStorage', () => {
    const storage = createStorage(() => {
      throw new Error('SecurityError');
    });
    expect(storage.get('a')).toBeNull();
    expect(() => storage.set('a', 'b')).not.toThrow();
  });
});

describe('metadados do HTML', () => {
  it('escapa os valores e falha com marcador desconhecido', () => {
    expect(fillTemplate('<p title="%A%">', { A: '"<&' })).toBe('<p title="&quot;&lt;&amp;">');
    expect(() => fillTemplate('%NADA%', {})).toThrow(/NADA/);
  });

  it('monta URLs absolutas a partir do slug', () => {
    expect(htmlVariables(site).OG_IMAGE).toBe(
      'https://vitorrosadev.github.io/terminal-secreto/og.png',
    );
  });

  it('site.config e dicionário pt-BR não divergem', () => {
    expect(site.title).toBe(ptBR.meta.title);
    expect(site.description).toBe(ptBR.meta.description);
    expect(site.ogImageAlt).toBe(ptBR.meta.ogImageAlt);
  });
});
