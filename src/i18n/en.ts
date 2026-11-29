import type { Dictionary } from './pt-BR.ts';

export const en: Dictionary = {
  meta: {
    title: 'Secret Terminal · number guessing game',
    description:
      'Find the secret number between 1 and 5000 on a phosphor CRT terminal, with hot and cold hints.',
    ogImageAlt: 'Secret Terminal: green phosphor screen with a command prompt',
    ogLocale: 'en_US',
  },
  nav: {
    skip: 'Skip to the game',
    portfolio: 'Portfolio',
    language: 'Language',
    settings: 'Navigation and preferences',
  },
  sound: { on: 'Sound: on', off: 'Sound: off' },
  page: {
    heading: 'SECRET TERMINAL',
    boot: 'SYSTEM READY. A NUMBER HAS BEEN ENCRYPTED.',
    credit: 'Version 2 of a programming logic exercise, rebuilt from scratch.',
  },
  form: { label: 'Your guess', submit: 'Send', quit: 'Give up' },
  history: { title: 'History', empty: 'No guesses yet.' },
  actions: { start: 'Start game', restart: 'New game' },
  rules: (min, max) =>
    `Find the secret number between ${min} and ${max}. Each guess tells you the direction and the temperature.`,
  idle: 'Waiting for a command.',
  ready: (min, max) => `Number encrypted. Type a guess from ${min} to ${max}.`,
  errors: {
    empty: () => 'Type a number before sending.',
    'not-integer': () => 'Use digits only, without signs, dots or spaces.',
    'out-of-range': (min, max) => `The number must be between ${min} and ${max}.`,
    repeated: () => 'You already tried that number.',
  },
  heat: {
    frozen: 'FREEZING',
    cold: 'COLD',
    warm: 'WARM',
    hot: 'HOT',
    burning: 'ON FIRE',
    hit: 'ACCESS GRANTED',
  },
  trend: { warmer: 'Getting warmer.', colder: 'Getting colder.', same: 'Same distance.' },
  direction: { higher: 'The secret number is higher.', lower: 'The secret number is lower.' },
  directionShort: { higher: '▲ higher', lower: '▼ lower', hit: '■ correct' },
  attempts: (count) => (count === 1 ? '1 attempt' : `${count} attempts`),
  won: (secret, attempts) => `The number was ${secret}. Solved in ${attempts}.`,
  quit: (secret) => `Game over. The number was ${secret}.`,
  best: (attempts) => `Your record: ${attempts}.`,
  newBest: 'New record!',
};
