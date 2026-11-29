import type { Heat, Trend } from '../game/heat.ts';
import type { InputError } from '../game/input.ts';

/**
 * Fonte de verdade das chaves: `Dictionary` é derivado daqui,
 * então esquecer ou inventar uma chave em outro idioma não compila.
 */
export const ptBR = {
  meta: {
    title: 'Terminal Secreto · jogo de adivinhação',
    description:
      'Descubra o número secreto entre 1 e 5000 num terminal CRT de fósforo, com pistas de quente e frio.',
    ogImageAlt: 'Terminal Secreto: tela de fósforo verde com um prompt de comando',
    ogLocale: 'pt_BR',
  },
  nav: {
    skip: 'Pular para o jogo',
    portfolio: 'Portfólio',
    language: 'Idioma',
    settings: 'Navegação e preferências',
  },
  sound: { on: 'Som: ligado', off: 'Som: desligado' },
  page: {
    heading: 'TERMINAL SECRETO',
    boot: 'SISTEMA PRONTO. UM NÚMERO FOI CIFRADO.',
    credit: 'Versão 2 de um exercício de lógica de programação, refeita do zero.',
  },
  form: { label: 'Seu palpite', submit: 'Enviar', quit: 'Desistir' },
  history: { title: 'Histórico', empty: 'Nenhum palpite ainda.' },
  actions: { start: 'Iniciar jogo', restart: 'Novo jogo' },
  rules: (min: number, max: number) =>
    `Descubra o número secreto entre ${min} e ${max}. Cada palpite diz a direção e a temperatura.`,
  idle: 'Aguardando comando.',
  ready: (min: number, max: number) => `Número cifrado. Digite um palpite de ${min} a ${max}.`,
  errors: {
    empty: () => 'Digite um número antes de enviar.',
    'not-integer': () => 'Use apenas algarismos, sem sinais, pontos ou espaços.',
    'out-of-range': (min: number, max: number) => `O número precisa estar entre ${min} e ${max}.`,
    repeated: () => 'Você já tentou esse número.',
  } satisfies Record<InputError, (min: number, max: number) => string>,
  heat: {
    frozen: 'CONGELANDO',
    cold: 'FRIO',
    warm: 'MORNO',
    hot: 'QUENTE',
    burning: 'PEGANDO FOGO',
    hit: 'ACESSO LIBERADO',
  } satisfies Record<Heat, string>,
  trend: {
    warmer: 'Esquentou.',
    colder: 'Esfriou.',
    same: 'Mesma distância.',
  } satisfies Record<Trend, string>,
  direction: { higher: 'O número secreto é maior.', lower: 'O número secreto é menor.' },
  directionShort: { higher: '▲ maior', lower: '▼ menor', hit: '■ certo' },
  attempts: (count: number) => (count === 1 ? '1 tentativa' : `${count} tentativas`),
  won: (secret: number, attempts: string) => `O número era ${secret}. Resolvido em ${attempts}.`,
  quit: (secret: number) => `Jogo encerrado. O número era ${secret}.`,
  best: (attempts: string) => `Seu recorde: ${attempts}.`,
  newBest: 'Novo recorde!',
};

export type Dictionary = typeof ptBR;
