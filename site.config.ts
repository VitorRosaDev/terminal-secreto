/**
 * Identidade do minisite. Ao usar este repositório como modelo, comece por aqui:
 * o `base` do Vite, as meta tags do HTML e o prefixo do localStorage derivam deste arquivo.
 */
export const site = {
  /** Nome do repositório. A URL do GitHub Pages é `<origin>/<slug>/`. */
  slug: 'terminal-secreto',
  origin: 'https://vitorrosadev.github.io',
  portfolioUrl: 'https://vitorrosadev.github.io/',
  /** Valores iniciais (pt-BR) das meta tags. Um teste garante que batem com o dicionário. */
  title: 'Terminal Secreto · jogo de adivinhação',
  description:
    'Descubra o número secreto entre 1 e 5000 num terminal CRT de fósforo, com pistas de quente e frio.',
  ogImageAlt: 'Terminal Secreto: tela de fósforo verde com um prompt de comando',
  themeColor: '#031008',
} as const;
