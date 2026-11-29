import type { Locale } from '../core/i18n.ts';
import { en } from './en.ts';
import { ptBR, type Dictionary } from './pt-BR.ts';

export type { Dictionary };
export const dictionaries: Record<Locale, Dictionary> = { 'pt-BR': ptBR, en };
