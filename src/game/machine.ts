import type { Range } from './config.ts';
import { heatFor, intensityFor, trendFor, type Heat, type Trend } from './heat.ts';
import { parseGuess, type InputError } from './input.ts';

export interface Guess {
  readonly value: number;
  readonly distance: number;
  readonly direction: 'higher' | 'lower' | 'hit';
  readonly heat: Heat;
  readonly intensity: number;
  /** `null` no primeiro palpite: não há com o que comparar. */
  readonly trend: Trend | null;
}

interface Round {
  readonly range: Range;
  readonly secret: number;
  readonly guesses: readonly Guess[];
}

/**
 * União discriminada: só existem campos que fazem sentido em cada estado.
 * Não há como ler um segredo em `idle` ou um erro de digitação em `won`.
 */
export type GameState =
  | { readonly status: 'idle' }
  | (Round & { readonly status: 'playing'; readonly error: InputError | null })
  | (Round & { readonly status: 'won' })
  | (Round & { readonly status: 'quit' });

export type GameEvent =
  | { readonly type: 'start'; readonly secret: number; readonly range: Range }
  | { readonly type: 'guess'; readonly raw: string }
  | { readonly type: 'quit' };

export const initialState: GameState = { status: 'idle' };

function evaluate(value: number, round: Round): Guess {
  const distance = Math.abs(round.secret - value);
  const previous = round.guesses.at(-1);
  return {
    value,
    distance,
    direction: distance === 0 ? 'hit' : round.secret > value ? 'higher' : 'lower',
    heat: heatFor(distance, round.range),
    intensity: intensityFor(distance, round.range),
    trend: previous ? trendFor(distance, previous.distance) : null,
  };
}

/** Função pura. Evento que não vale no estado atual devolve o mesmo objeto. */
export function transition(state: GameState, event: GameEvent): GameState {
  switch (event.type) {
    case 'start': {
      if (state.status === 'playing') return state;
      const { secret, range } = event;
      if (!Number.isInteger(secret) || secret < range.min || secret > range.max) {
        throw new RangeError('Número secreto fora do intervalo.');
      }
      return { status: 'playing', range, secret, guesses: [], error: null };
    }
    case 'guess': {
      if (state.status !== 'playing') return state;
      const previous = state.guesses.map((guess) => guess.value);
      const parsed = parseGuess(event.raw, state.range, previous);
      // Palpite inválido não conta como tentativa.
      if (!parsed.ok) return { ...state, error: parsed.error };
      const guess = evaluate(parsed.value, state);
      const guesses = [...state.guesses, guess];
      const { range, secret } = state;
      return guess.direction === 'hit'
        ? { status: 'won', range, secret, guesses }
        : { status: 'playing', range, secret, guesses, error: null };
    }
    case 'quit': {
      if (state.status !== 'playing') return state;
      const { range, secret, guesses } = state;
      return { status: 'quit', range, secret, guesses };
    }
  }
}
