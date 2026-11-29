import { describe, expect, it } from 'vitest';
import { RANGE } from './config.ts';
import { initialState, transition, type GameEvent, type GameState } from './machine.ts';

const start: GameEvent = { type: 'start', secret: 100, range: RANGE };
const guess = (raw: string): GameEvent => ({ type: 'guess', raw });
const run = (...events: GameEvent[]): GameState => events.reduce(transition, initialState);

describe('máquina de estados', () => {
  it('ignora palpite e desistência antes de começar', () => {
    expect(transition(initialState, guess('10'))).toBe(initialState);
    expect(transition(initialState, { type: 'quit' })).toBe(initialState);
  });

  it('começa uma rodada vazia', () => {
    expect(run(start)).toMatchObject({ status: 'playing', guesses: [], error: null });
  });

  it('recusa segredo fora do intervalo', () => {
    expect(() => run({ type: 'start', secret: 0, range: RANGE })).toThrow(RangeError);
    expect(() => run({ type: 'start', secret: 1.5, range: RANGE })).toThrow(RangeError);
  });

  it('não troca o segredo no meio da rodada', () => {
    const playing = run(start);
    expect(transition(playing, { ...start, secret: 7 })).toBe(playing);
  });

  it('palpite inválido não conta como tentativa e o erro some no próximo válido', () => {
    const invalid = run(start, guess('abc'));
    expect(invalid).toMatchObject({ error: 'not-integer', guesses: [] });
    expect(transition(invalid, guess('50'))).toMatchObject({ error: null, guesses: [{}] });
  });

  it('informa direção e tendência', () => {
    const state = run(start, guess('500'), guess('120'), guess('10'));
    expect(state).toMatchObject({
      guesses: [
        { direction: 'lower', trend: null },
        { direction: 'lower', trend: 'warmer' },
        { direction: 'higher', trend: 'colder' },
      ],
    });
  });

  it('vence ao acertar e não aceita mais palpites', () => {
    const won = run(start, guess('50'), guess('100'));
    expect(won).toMatchObject({ status: 'won', guesses: [{}, { heat: 'hit' }] });
    expect(transition(won, guess('1'))).toBe(won);
  });

  it('permite desistir a qualquer momento e recomeçar (o original prendia o jogador)', () => {
    const quit = run(start, guess(''), { type: 'quit' });
    expect(quit.status).toBe('quit');
    expect(transition(quit, start)).toMatchObject({ status: 'playing', guesses: [] });
  });

  it('não altera o estado anterior', () => {
    const playing = run(start);
    transition(playing, guess('50'));
    expect(playing).toMatchObject({ guesses: [] });
  });
});
