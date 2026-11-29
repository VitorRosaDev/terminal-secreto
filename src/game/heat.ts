import type { Range } from './config.ts';

export type Heat = 'frozen' | 'cold' | 'warm' | 'hot' | 'burning' | 'hit';
export type Trend = 'warmer' | 'colder' | 'same';

/** Distância máxima de cada faixa, como fração do intervalo (em 1–5000: 9, 49, 249 e 999). */
const BANDS: ReadonlyArray<readonly [Heat, number]> = [
  ['burning', 0.002],
  ['hot', 0.01],
  ['warm', 0.05],
  ['cold', 0.2],
];

export function heatFor(distance: number, range: Range): Heat {
  if (distance === 0) return 'hit';
  const ratio = distance / (range.max - range.min);
  return BANDS.find(([, limit]) => ratio <= limit)?.[0] ?? 'frozen';
}

/**
 * 0 (o mais longe possível) a 1 (acerto), em escala logarítmica:
 * numa escala linear o medidor quase não se mexeria nos últimos 100 números.
 */
export function intensityFor(distance: number, range: Range): number {
  return 1 - Math.log1p(distance) / Math.log1p(range.max - range.min);
}

export function trendFor(distance: number, previousDistance: number): Trend {
  if (distance === previousDistance) return 'same';
  return distance < previousDistance ? 'warmer' : 'colder';
}
