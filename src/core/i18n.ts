import type { SafeStorage } from './storage.ts';

export const LOCALES = ['pt-BR', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Compartilhada pelos minisites de vitorrosadev.github.io: de propósito sem prefixo de projeto. */
export const LANGUAGE_KEY = 'vr:lang';

/** Todo dicionário precisa destas chaves para o documento ser traduzido. */
export interface BaseDictionary {
  meta: { title: string; description: string; ogImageAlt: string; ogLocale: string };
}

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/** Escolha salva > primeiro idioma suportado do navegador > pt-BR. */
export function detectLocale(stored: string | null, preferred: readonly string[]): Locale {
  if (isLocale(stored)) return stored;
  for (const language of preferred) {
    const code = language.toLowerCase().split('-')[0];
    if (code === 'pt') return 'pt-BR';
    if (code === 'en') return 'en';
  }
  return 'pt-BR';
}

export interface I18n<D> {
  readonly locale: Locale;
  readonly t: D;
  /** Troca o idioma por escolha da pessoa e persiste. */
  set(locale: Locale): void;
}

export function createI18n<D>(
  dictionaries: Record<Locale, D>,
  storage: SafeStorage,
  preferred: readonly string[],
): I18n<D> {
  let locale = detectLocale(storage.get(LANGUAGE_KEY), preferred);
  return {
    get locale() {
      return locale;
    },
    get t() {
      return dictionaries[locale];
    },
    set(next) {
      locale = next;
      storage.set(LANGUAGE_KEY, next);
    },
  };
}

/** Resolve `"a.b.c"` no dicionário. Chave inexistente é bug e deve aparecer nos testes. */
export function lookup(dictionary: unknown, path: string): string {
  let node: unknown = dictionary;
  for (const part of path.split('.')) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  if (typeof node !== 'string') throw new Error(`Chave de tradução inválida: ${path}`);
  return node;
}

/**
 * Aplica o dicionário ao documento:
 * `data-i18n="chave"` troca o texto; `data-i18n-attr="atributo|chave;..."` troca atributos.
 * O separador é `|` porque nomes de atributo e de meta tag podem conter `:`.
 */
export function translateDocument(doc: Document, locale: Locale, dictionary: BaseDictionary): void {
  doc.documentElement.lang = locale;
  doc.title = dictionary.meta.title;

  for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = lookup(dictionary, element.dataset.i18n ?? '');
  }
  for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of (element.dataset.i18nAttr ?? '').split(';')) {
      const [attribute = '', path = ''] = pair.split('|');
      element.setAttribute(attribute, lookup(dictionary, path));
    }
  }
}
