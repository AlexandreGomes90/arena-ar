# Versão para portal de jogos, sem câmera

O código do jogo é o mesmo de `jogo/`. Aqui fica só o que muda:

- `pagina.html`: a página do portal. O painel da partida e os estilos vêm do `index.html`, na montagem.
- `entrada.js`, `abre.js` e `inicio.js`: decidem o idioma, carregam e abrem direto nos locais prontos, com carreira, sobrevivência e treino.
- `sdk.js`: SDK do CrazyGames, só o básico: idioma, carregamento, início e fim de partida, e som desligado pelo portal. Sem anúncio. Se falhar ou demorar mais de 1,5 s, o jogo abre em inglês e segue.
- `textos.js`: todos os textos de tela, em inglês e português, com palavras para 12 anos. Para ver em cada língua fora do portal, abra com `?lang=pt` ou `?lang=en`.
- `melhorias.js`: na sobrevivência, o cartão com as duas melhorias entre as ondas. As ondas, os pontos e o recorde ficam em `sobrevive.js`, na raiz; quem conduz é `carreira.js`.
- `dificuldade.js`: números dos inimigos contra quem joga com mouse (`APERTO`) e no toque (`TOQUE`, só dano). No portal os inimigos recarregam abrigados e dão a volta: mudou o comportamento, meça os dois.
- `fp.js` e `soldado.js`: mãos, arma e corpo dos inimigos do portal, no lugar dos de `fp/`.
- `imagem.js`: cor por local (`CORES`), brilho no neon e no clarão do tiro, e bordas mais lisas no computador. As bordas e depois o brilho saem sozinhos em aparelho lento; a cor fica, porque quase não custa.
- `aparencia.js`: inimigos para 12 anos. Para trocar o modelo dos inimigos, mude `CORPO` em `aparencia.js`.
- `mouse.js`: mouse preso na tela, teclado pelo lugar da tecla, pausa no Esc e as teclas da primeira partida. Quem manda é o último usado, mouse ou toque (`E.entrada`).
- `licencas.txt` (vira `licenses.txt`): começo do arquivo de licenças que vai no pacote.
- `painel.js`: pausa simples, no lugar do painel de testes.
- `vazios/`: ficam no lugar de câmera, um contra um, em grupo e rede. Se um arquivo do jogo passar a usar outra função deles, a montagem para e diz qual falta.

As placas do cenário em inglês são `locais/sinais-en.png` e `locais/neon-en.jpg`. Saem de `ferramentas/locais/scenes.py placas-en`.

Montar: `npm run portal`. Sai em `dist/portal/`, que não entra no Git. Conferir: `npx playwright test -c testes/playwright.config.js portal`. Dificuldade: `PAGINA=/dist/portal/index.html node ferramentas/equilibrio/simula.mjs`, com `MOUSE=1` para quem joga no computador. Sobrevivência: `... simula.mjs 90 s 0` diz quanto dura cada partida. Fotos do mesmo ângulo e custo por quadro: `node ferramentas/medida/fotos.mjs pasta`.
