import type { Range } from './config.ts';

type Fill = (buffer: Uint32Array<ArrayBuffer>) => void;

const cryptoFill: Fill = (buffer) => {
  crypto.getRandomValues(buffer);
};

/**
 * Inteiro uniforme em [min, max]. A amostragem por rejeição descarta a sobra do
 * espaço de 32 bits; só `valor % tamanho` favoreceria os primeiros números.
 */
export function randomInt({ min, max }: Range, fill: Fill = cryptoFill): number {
  const size = max - min + 1;
  const limit = Math.floor(0x1_0000_0000 / size) * size;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    fill(buffer);
    value = buffer[0] as number;
  } while (value >= limit);
  return min + (value % size);
}
