/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { site } from './site.config.ts';
import { fillTemplate, htmlVariables } from './src/core/html-template.ts';

/** Preenche os `%CHAVE%` do index.html no build, para os robôs lerem as meta tags sem JS. */
function siteMetadata(): Plugin {
  return {
    name: 'site-metadata',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => fillTemplate(html, htmlVariables(site)),
    },
  };
}

export default defineConfig({
  base: `/${site.slug}/`,
  plugins: [siteMetadata()],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
