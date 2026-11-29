import { isLocale, translateDocument, type I18n } from '../core/i18n.ts';
import type { SafeStorage } from '../core/storage.ts';
import type { Range } from '../game/config.ts';
import { initialState, transition, type GameEvent, type GameState } from '../game/machine.ts';
import type { Dictionary } from '../i18n/index.ts';
import type { Sound } from './sound.ts';

export interface AppDependencies {
  doc: Document;
  i18n: I18n<Dictionary>;
  storage: SafeStorage;
  sound: Sound;
  range: Range;
  pickSecret: () => number;
  /** Prefixo das chaves deste projeto no localStorage. */
  storagePrefix: string;
}

const METER_SEGMENTS = 20;

export function mountApp(deps: AppDependencies): void {
  const { doc, i18n, storage, sound, range, pickSecret } = deps;
  const soundKey = `${deps.storagePrefix}:sound`;
  const bestKey = `${deps.storagePrefix}:best`;

  function $<E extends HTMLElement = HTMLElement>(id: string): E {
    const element = doc.getElementById(id);
    if (!element) throw new Error(`Elemento #${id} não encontrado.`);
    return element as E;
  }

  const form = $<HTMLFormElement>('form');
  const input = $<HTMLInputElement>('guess');
  const start = $<HTMLButtonElement>('start');
  const quit = $<HTMLButtonElement>('quit');
  const soundToggle = $<HTMLButtonElement>('sound');
  const meter = $('meter');
  const languageButtons = [...doc.querySelectorAll<HTMLButtonElement>('button[data-lang]')];

  let state: GameState = initialState;
  let soundOn = storage.get(soundKey) === 'on';
  let isNewBest = false;

  meter.replaceChildren(...Array.from({ length: METER_SEGMENTS }, () => doc.createElement('span')));

  function readBest(): number | null {
    const value = Number(storage.get(bestKey));
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  /** As duas linhas da região anunciada pelo leitor de tela. */
  function statusLines(t: Dictionary): [headline: string, detail: string] {
    switch (state.status) {
      case 'idle':
        return ['', t.idle];
      case 'quit':
        return ['', t.quit(state.secret)];
      case 'won': {
        const best = readBest();
        const record = isNewBest ? t.newBest : best ? t.best(t.attempts(best)) : '';
        const result = t.won(state.secret, t.attempts(state.guesses.length));
        return [t.heat.hit, `${result} ${record}`.trim()];
      }
      case 'playing': {
        const { min, max } = state.range;
        if (state.error) return ['', t.errors[state.error](min, max)];
        const last = state.guesses.at(-1);
        if (!last || last.direction === 'hit') return ['', t.ready(min, max)];
        const trend = last.trend ? ` ${t.trend[last.trend]}` : '';
        return [`${last.value}: ${t.heat[last.heat]}`, `${t.direction[last.direction]}${trend}`];
      }
    }
  }

  function render(): void {
    const { t, locale } = i18n;
    const playing = state.status === 'playing';
    const guesses = state.status === 'idle' ? [] : state.guesses;
    const last = guesses.at(-1);

    $('rules').textContent = t.rules(range.min, range.max);
    soundToggle.textContent = soundOn ? t.sound.on : t.sound.off;
    soundToggle.toggleAttribute('data-on', soundOn);
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === locale));
    }

    form.hidden = !playing;
    start.hidden = playing;
    start.textContent = state.status === 'idle' ? t.actions.start : t.actions.restart;
    input.setAttribute('aria-invalid', String(state.status === 'playing' && state.error !== null));

    const [headline, detail] = statusLines(t);
    $('headline').textContent = headline;
    $('detail').textContent = detail;

    // O estado visual vem de um atributo; as cores ficam todas no CSS.
    $('screen').dataset.heat = last?.heat ?? 'none';
    const filled = last ? Math.max(1, Math.round(last.intensity * METER_SEGMENTS)) : 0;
    [...meter.children].forEach((segment, index) => {
      segment.toggleAttribute('data-on', index < filled);
    });

    // textContent em vez de innerHTML: nada digitado vira marcação.
    $('history-empty').hidden = guesses.length > 0;
    const items = guesses.map((guess, index) => {
      const item = doc.createElement('li');
      item.dataset.heat = guess.heat;
      const cells = [
        `#${String(index + 1).padStart(2, '0')}`,
        String(guess.value),
        t.directionShort[guess.direction],
        t.heat[guess.heat],
      ];
      item.append(
        ...cells.map((text) => {
          const cell = doc.createElement('span');
          cell.textContent = text;
          return cell;
        }),
      );
      return item;
    });
    $('history').replaceChildren(...items.reverse());
  }

  function dispatch(event: GameEvent): void {
    const previous = state;
    state = transition(state, event);
    if (state === previous) return;

    if (state.status === 'won') {
      const best = readBest();
      isNewBest = best === null || state.guesses.length < best;
      if (isNewBest) storage.set(bestKey, String(state.guesses.length));
    }
    render();

    if (soundOn && event.type === 'guess') {
      if (state.status === 'won') sound.win();
      else if (state.status === 'playing' && !state.error) {
        sound.hint(state.guesses.at(-1)?.intensity ?? 0);
      }
    }
  }

  start.addEventListener('click', () => {
    dispatch({ type: 'start', secret: pickSecret(), range });
    input.value = '';
    input.focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    dispatch({ type: 'guess', raw: input.value });
    if (state.status === 'playing') {
      input.focus();
      // Erro: mantém o texto selecionado para corrigir. Palpite aceito: campo limpo.
      if (state.error) input.select();
      else input.value = '';
    } else {
      // O formulário sumiu; sem isto o foco cairia no <body>.
      start.focus();
    }
  });

  quit.addEventListener('click', () => {
    dispatch({ type: 'quit' });
    start.focus();
  });

  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    storage.set(soundKey, soundOn ? 'on' : 'off');
    render();
    if (soundOn) sound.hint(0.5);
  });

  function applyLanguage(): void {
    translateDocument(doc, i18n.locale, i18n.t);
    render();
  }

  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      const next = button.dataset.lang;
      if (!isLocale(next)) return;
      i18n.set(next);
      applyLanguage();
    });
  }

  applyLanguage();
  // Os controles saem do HTML desabilitados: sem JS (ou antes dele) não há botão morto.
  for (const control of doc.querySelectorAll<HTMLButtonElement>('[data-needs-js]')) {
    control.disabled = false;
  }
}
