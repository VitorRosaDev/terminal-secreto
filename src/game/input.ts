import type { Range } from './config.ts';

export type InputError = 'empty' | 'not-integer' | 'out-of-range' | 'repeated';

export type ParsedGuess = { ok: true; value: number } | { ok: false; error: InputError };

/**
 * Valida o texto digitado. A regex vem antes de `Number()` de propósito:
 * `Number('')` é 0 e `Number('1e3')` é 1000, e nenhum dos dois é um palpite digitado.
 */
export function parseGuess(raw: string, range: Range, previous: readonly number[]): ParsedGuess {
  const text = raw.trim();
  if (text === '') return { ok: false, error: 'empty' };
  if (!/^\d+$/.test(text)) return { ok: false, error: 'not-integer' };
  const value = Number(text);
  if (value < range.min || value > range.max) return { ok: false, error: 'out-of-range' };
  if (previous.includes(value)) return { ok: false, error: 'repeated' };
  return { ok: true, value };
}
