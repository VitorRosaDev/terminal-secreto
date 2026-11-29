# Terminal Secreto

Jogo de adivinhação de um número entre 1 e 5000, num terminal CRT de fósforo, com pistas de quente e frio. Interface em português e inglês.

Vite, TypeScript e Vitest, sem framework.

> **English:** a number guessing game on a retro phosphor terminal. Typed state machine, hot/cold feedback, PT/EN interface, full keyboard support. Built with Vite and TypeScript, no framework. Run with `npm install && npm run dev`.

**Jogar:** <https://vitorrosadev.github.io/terminal-secreto/>

## Antes e depois

**Antes** ([tag `v1-original`](../../tree/v1-original)): o jogo acontecia em caixas de `alert` e `prompt`. A página atrás delas já mostrava "Você acertou!" desde o começo. A captura foi feita com o JavaScript desligado.

![Versão original: cartão azul com um robô e a mensagem "Você acertou!"](docs/antes-desktop.png)

**Depois**, em 1280 px e em 360 px:

![Versão 2 no desktop: terminal verde com palpite, medidor de temperatura e histórico](docs/depois-desktop.png)

<img src="docs/depois-mobile.png" alt="Versão 2 no celular, com o mesmo conteúdo em uma coluna" width="360">

| Antes | Depois |
|---|---|
| Cancelar o `prompt` não saía do laço: a pessoa ficava presa | Botão "Desistir" a qualquer momento; não há diálogos |
| Número secreto impresso no console | Nada é escrito no console; o segredo não vai para o DOM antes do fim |
| Sem validação (`abc` contava como tentativa) | Entrada validada, com mensagem própria; erro não conta |
| `lang="pt BR"` (inválido) | `lang` válido, atualizado ao trocar de idioma |
| Só "maior" ou "menor" | Direção, faixa de temperatura, tendência, medidor e som opcional |
| Sem descrição, Open Graph ou favicon | Metadados completos e imagem 1200×630 |

## Decisões

- **Sem framework.** Uma tela e um formulário não justificam um runtime de interface. O JavaScript publicado tem cerca de 11 kB (4,6 kB com gzip).
- **Máquina de estados pura** ([machine.ts](src/game/machine.ts)). Os estados `idle`, `playing`, `won` e `quit` formam uma união discriminada. Transição inválida devolve o mesmo objeto, e o jogo é testável sem navegador.
- **Dependências injetadas** ([app.ts](src/ui/app.ts)). Sorteio, armazenamento e som entram por parâmetro; os testes usam um segredo fixo sem criar atalho no código publicado.
- **Sorteio com `crypto.getRandomValues`** e amostragem por rejeição, para não favorecer os primeiros números.
- **Temperatura relativa ao intervalo**, com medidor em escala logarítmica para continuar sensível perto do acerto.
- **Cor nunca é o único sinal:** a faixa também aparece em texto e o medidor muda de tamanho.
- **Som desligado por padrão**, sintetizado com Web Audio (sem arquivos de áudio).
- **Dicionário TypeScript tipado** em vez de biblioteca de i18n: chave faltando não compila. A preferência fica em `localStorage` na chave `vr:lang`, compartilhável entre os minisites do mesmo domínio. As demais chaves usam o prefixo `terminal-secreto:`.
- **Fonte hospedada no próprio site**, sem requisições a terceiros.

## Como rodar

Requer Node.js 22.19 ou mais recente. Os testes de navegador, o Lighthouse e os scripts de imagem usam o Google Chrome instalado.

```bash
npm install
npm run dev          # http://localhost:5173/terminal-secreto/
```

| Comando | O que faz |
|---|---|
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes unitários e de interface (Vitest) |
| `npm run test:e2e` | Build e testes no Chrome em 360 px e 1280 px (Playwright e axe) |
| `npm run check` | Os três acima |
| `npm run lighthouse` | Build e Lighthouse mobile (mediana de 3 execuções); falha fora do orçamento |
| `npm run build` / `npm run preview` | Build de produção e prévia local |
| `npm run assets` | Regenera a imagem Open Graph e o ícone de toque |
| `npm run screenshots` | Regenera as capturas "depois" |

## Estrutura

```text
site.config.ts      identidade do site (slug, URLs, metadados)
index.html          conteúdo estático, visível sem JavaScript
src/core/           reaproveitável: i18n, storage, metadados, CSS base
src/game/           regras puras: estados, validação, temperatura, sorteio
src/ui/             DOM e som
src/i18n/           dicionários pt-BR e en
tests/e2e/          testes no navegador
scripts/            imagens, capturas e Lighthouse
```

## Usar como modelo para outro minisite

1. Edite `site.config.ts` (o `base` do Vite e as meta tags saem dele).
2. Mantenha `src/core/`; substitua `src/game/`, `src/ui/`, `src/style.css`, o `src/main.ts` e o conteúdo do `<body>`.
3. Reescreva os dicionários, mantendo o bloco `meta`.
4. Troque o favicon, ajuste o cartão em `scripts/generate-assets.mjs` e rode `npm run assets`.
5. Ajuste o nome em `package.json` e os testes. Os de layout, idioma, metadados e peso servem de ponto de partida. O `core.test.ts` confere o slug deste projeto.

## Qualidade medida

Medição em 29/11/2026, no site publicado e antes disso na prévia local (`vite preview`):

| Critério | Meta | Publicado (3 execuções) | Local |
|---|---|---|---|
| Lighthouse mobile, performance | ≥ 90 | 100 | 100 em 7 de 9 execuções; 72 em 2 |
| Lighthouse mobile, acessibilidade | ≥ 95 | 100 | 100 |
| LCP (simulado) | ≤ 2,5 s | cerca de 0,77 s | cerca de 0,76 s |
| CLS | ≤ 0,1 | 0,048 | até 0,048 |
| Transferência inicial | ≤ 1,5 MB | cerca de 27 kB | cerca de 28 kB |

As duas execuções locais com 72 ocorreram num mesmo lote, com cerca de 1,9 s de bloqueio da thread principal. Não se repetiram depois e a causa não foi identificada.

Os testes automatizados cobrem teclado, foco visível, ausência de rolagem horizontal em 360 px e 1280 px, `prefers-reduced-motion`, funcionamento sem JavaScript e as regras automáticas do axe.

**Não verificado:** INP (depende de interação real), Firefox e Safari, aparelho físico, leitor de tela e o som ao ouvido.

**Limites conhecidos:** o jogo roda inteiro no navegador, então quem abrir as ferramentas de desenvolvimento consegue descobrir o número. A troca de idioma é feita no cliente: não há página em inglês indexável, e a prévia de link compartilhado sai em português.

## Publicação

O [workflow](.github/workflows/deploy.yml) testa a cada push e publica no GitHub Pages a partir da `main`.

Em um repositório novo (ou copiado deste), escolha **GitHub Actions** em **Settings → Pages** antes do primeiro push na `main`. Com a origem apontando para a branch, o Pages publicaria o código-fonte sem build.

Para conferir o site publicado (PowerShell):

```powershell
$env:BASE_URL = 'https://vitorrosadev.github.io/terminal-secreto/'; npx playwright test
```

```powershell
node scripts/lighthouse.mjs https://vitorrosadev.github.io/terminal-secreto/
```

## Origem e créditos

- A primeira versão é um exercício de **jogo do número secreto**, do estudo de lógica de programação com JavaScript da **Alura**.
- As cinco imagens da versão original (`bg.png`, `code.png`, `Ruido.png`, `robot.png`, `trophy.png`) têm conteúdo idêntico, byte a byte, ao de arquivos em repositórios públicos desse exercício, como [EKVBrasil/numeroSecretoAlura](https://github.com/EKVBrasil/numeroSecretoAlura) e [LucasMB21/logica-jogo-numero-secreto-js](https://github.com/LucasMB21/logica-jogo-numero-secreto-js). Isso indica material do curso. Não localizei licença que permita reutilizá-las, então **a versão 2 não usa nenhuma delas**. Elas continuam no histórico do Git e aparecem na captura "antes", apenas como registro; os direitos são dos respectivos titulares.
- Fonte [VT323](https://fonts.google.com/specimen/VT323), de Peter Hull, sob [SIL Open Font License 1.1](public/licenses/VT323-OFL.txt), distribuída pelo Fontsource.
- Favicon e imagem Open Graph são desenhados por código neste repositório. Nenhuma imagem foi gerada por IA.
- A versão 2 foi escrita com assistência de IA (Claude Code).

## Licença

[MIT](LICENSE) para o código deste repositório. A licença não cobre material de terceiros.
