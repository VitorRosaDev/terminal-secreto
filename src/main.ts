import '@fontsource/vt323/latin-400.css';
import './core/base.css';
import './style.css';
import { site } from '../site.config.ts';
import { createI18n } from './core/i18n.ts';
import { createStorage } from './core/storage.ts';
import { RANGE } from './game/config.ts';
import { randomInt } from './game/random.ts';
import { dictionaries } from './i18n/index.ts';
import { mountApp } from './ui/app.ts';
import { createSound } from './ui/sound.ts';

// Raiz de composição: o único lugar que conhece `window`. O resto recebe dependências.
const storage = createStorage();

mountApp({
  doc: document,
  i18n: createI18n(dictionaries, storage, navigator.languages),
  storage,
  sound: createSound(),
  range: RANGE,
  pickSecret: () => randomInt(RANGE),
  storagePrefix: site.slug,
});
