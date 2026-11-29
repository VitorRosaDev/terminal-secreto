import { describe, expect, it } from 'vitest';
import { RANGE } from './config.ts';
import { heatFor, intensityFor, trendFor } from './heat.ts';
import { parseGuess } from './input.ts';
import { randomInt } from './random.ts';

describe('parseGuess', () => {
  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['abc', 'not-integer'],
    ['12.5', 'not-integer'],
    ['1.000', 'not-integer'],
    ['1e3', 'not-integer'],
    ['-4', 'not-integer'],
    ['0x10', 'not-integer'],
    ['0', 'out-of-range'],
    ['5001', 'out-of-range'],
    ['9'.repeat(400), 'out-of-range'],
    ['42', 'repeated'],
  ])('recusa %j como %s', (raw, error) => {
    expect(parseGuess(raw, RANGE, [42])).toEqual({ ok: false, error });
  });

  it.each([
    ['1', 1],
    ['5000', 5000],
    [' 007 ', 7],
  ])('aceita %j', (raw, value) => {
    expect(parseGuess(raw, RANGE, [])).toEqual({ ok: true, value });
  });
});

describe('temperatura', () => {
  it.each([
    [0, 'hit'],
    [1, 'burning'],
    [9, 'burning'],
    [10, 'hot'],
    [49, 'hot'],
    [50, 'warm'],
    [249, 'warm'],
    [250, 'cold'],
    [999, 'cold'],
    [1000, 'frozen'],
    [4999, 'frozen'],
  ])('distância %i é %s', (distance, heat) => {
    expect(heatFor(distance, RANGE)).toBe(heat);
  });

  it('intensidade vai de 1 (acerto) a 0 (o mais longe) sem subir no caminho', () => {
    const samples = [0, 1, 10, 100, 1000, 4999].map((d) => intensityFor(d, RANGE));
    expect(samples[0]).toBe(1);
    expect(samples.at(-1)).toBeCloseTo(0);
    expect(samples).toEqual([...samples].sort((a, b) => b - a));
  });

  it('compara com o palpite anterior', () => {
    expect(trendFor(5, 10)).toBe('warmer');
    expect(trendFor(10, 5)).toBe('colder');
    expect(trendFor(5, 5)).toBe('same');
  });
});

describe('randomInt', () => {
  const sequence = (...values: number[]) => (buffer: Uint32Array) => {
    buffer[0] = values.shift() as number;
  };

  it('cobre os dois extremos do intervalo', () => {
    expect(randomInt(RANGE, sequence(0))).toBe(1);
    expect(randomInt(RANGE, sequence(4999))).toBe(5000);
  });

  it('descarta a sobra que enviesaria o sorteio', () => {
    expect(randomInt(RANGE, sequence(0xffff_ffff, 1))).toBe(2);
  });

  it('com a fonte real fica dentro do intervalo', () => {
    for (let i = 0; i < 500; i++) {
      const value = randomInt({ min: 1, max: 3 });
      expect([1, 2, 3]).toContain(value);
    }
  });
});
