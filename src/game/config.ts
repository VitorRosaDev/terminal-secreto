export interface Range {
  readonly min: number;
  readonly max: number;
}

/** Mesmo intervalo do exercício original. Busca binária resolve em até 13 palpites. */
export const RANGE: Range = { min: 1, max: 5000 };
