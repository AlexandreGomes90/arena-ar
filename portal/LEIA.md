# Versão para portal de jogos, sem câmera

O código do jogo é o mesmo de `jogo/`. Aqui fica só o que muda:

- `pagina.html`: a página do portal. O painel da partida e os estilos vêm do `index.html`, na montagem.
- `entrada.js`, `abre.js` e `inicio.js`: decidem o idioma, carregam e abrem direto nos locais prontos, com carreira, sobrevivência e treino.
- `sdk.js`: SDK do CrazyGames, só o básico: idioma, carregamento, início e fim de partida, e som desligado pelo portal. Sem anúncio. Se falhar ou demorar mais de 1,5 s, o jogo abre em inglês e segue.
- `textos.js`: todos os textos de tela, em inglês e português, com palavras para 12 anos. Para ver em cada língua fora do portal, abra com `?lang=pt` ou `?lang=en`.
- `melhorias.js`: na sobrevivência, o cartão com as duas melhorias entre as ondas. As ondas, os pontos e o recorde ficam em `sobrevive.js`, na raiz; quem conduz é `carreira.js`.
- `dificuldade.js`: números dos inimigos contra quem joga com mouse (`APERTO`) e no toque (`TOQUE`). `ferramentas/equilibrio/afina.mjs` acha os números sozinho. No portal os inimigos recarregam abrigados e dão a volta: mudou o comportamento, meça os dois.
- `janela.js`, `toque.js` e `teste.js`: tamanho da tela e barras do Safari; botões, sensibilidade e ajuda de mira no toque; quadros por segundo no canto, só na página de teste.
- `corpo.js`: correr, agachar, pular, deslizar, colisão pela altura, pontaria de cada postura e a aula do capítulo 1. Entra por `liga.anda`. A aula só fala sem inimigo à vista, sem outro aviso na tela e, para agachar e pular, ao lado de uma mureta. Só quem fez o movimento aprendeu (`visor-movimento`).
- `tita.js`: a luta com o Titã na missão dele. Vida igual, em quatro partes: a cada quarto perdido ele solta fumaça, corre para trás de uma peça alta e joga granada dali enquanto os reforços atacam. Nunca sai de campo, nem deixa de levar dano, nem apanha calado: se vê o jogador, atira, mesmo fugindo ou na investida; se leva tiro sem ver, larga o esconderijo e vai atrás (`cobra`). A bala dele vale menos (`fere`) porque ele atira muito mais. Todos os números estão em `TITA`; mudou, meça com `simula.mjs 200 2`. Na sobrevivência, ele é o de sempre.
- Quadro da arma, no toque: um toque volta à arma anterior; segurar abre a roda. Recarregar é só no botão de recarregar.
- `arma.js`: na tela de fim, o cartão que leva a arma recém-liberada para a próxima missão. Se ela só aceita rifle, a arma fica para a seguinte.
- `pele.js` e `parede.js`: acabamento de perto, com uma textura só (`locais/gasto.jpg`). Paredes em camadas, quina gasta, risco, veio, trama e costura, mangas, parafusos e contorno dos inimigos. `uDet` em 0 desliga tudo sem compilar nada.
- `vida.js`: poeira na luz e o aviso de quem caiu, no canto.
- `fp.js` e `soldado.js`: mãos, arma e corpo dos inimigos do portal, no lugar dos de `fp/`.
- `imagem.js`: cor por local (`CORES`), brilho no neon e no clarão do tiro, e bordas mais lisas no computador. Em aparelho lento saem sozinhos, um por vez: bordas, brilho e, por último, o acabamento de `pele.js`. A cor fica, porque quase não custa.
- `aparencia.js`: inimigos para 12 anos. Para trocar o modelo dos inimigos, mude `CORPO` em `aparencia.js`.
- `mouse.js`: mouse preso na tela, teclado pelo lugar da tecla, pausa no Esc e as teclas da primeira partida. Quem manda é o último usado, mouse ou toque (`E.entrada`).
- `licencas.txt` (vira `licenses.txt`): começo do arquivo de licenças que vai no pacote.
- `painel.js`: pausa simples, no lugar do painel de testes.
- `vazios/`: ficam no lugar de câmera, um contra um, em grupo e rede. Se um arquivo do jogo passar a usar outra função deles, a montagem para e diz qual falta.

Os locais do portal ficam em `portal/locais/` e entram por cima dos de `locais/`, que são do jogo com câmera e não mudam. Para refazer: `gcc -O3 -march=native -ffast-math -fopenmp bake.c -o bake -lm` em `ferramentas/locais/`, e lá `PORTAL=1 SAI=pasta python3 scenes.py galpao,rua,garagem 320`; `placas-en` no lugar dos nomes refaz as pinturas em inglês. Chegadas dos inimigos vistas de cima: `ferramentas/medida/chegadas.mjs` e `chegadas.py`.

Montar: `npm run portal`. Sai em `dist/portal/`, que não entra no Git. Conferir: `npx playwright test -c testes/playwright.config.js portal`. Dificuldade: `PAGINA=/dist/portal/index.html node ferramentas/equilibrio/simula.mjs`, com `MOUSE=1` para quem joga no computador. Sobrevivência: `... simula.mjs 90 s 0` diz quanto dura cada partida. Fotos do mesmo ângulo e custo por quadro: `node ferramentas/medida/fotos.mjs pasta`.

Som: ao tocar em Jogar, a página pede ao iPhone a sessão `playback`, que toca mesmo no silencioso (`tocaSempre`, em `inicio.js`). Dentro de outra página, como no portal, o iPhone pode ignorar o pedido: aí entra um áudio vazio em repetição (`?som=2` força esse caminho, para teste). Em troca, para a música de outro aplicativo. Fora da tela, o som é suspenso.

Carregamento entre missões: os arquivos do próximo local baixam 5 s depois de a partida começar (`locais.baixa`); montar e preparar, só com o resultado na tela (`adianta`). Se a pessoa for mais rápida, uma barra só mostra o que falta (`carga`, em `jogo/interface.js`). Um local novo precisa passar por `outroLocal`, em `jogo/fluxo.js`.
