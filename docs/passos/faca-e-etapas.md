# Faca e sobrevivência por etapas

Situação em 02/01/2027: **plano aprovado pelo dono, com os ajustes abaixo.** Vale só para o portal, no ramo `visual`. Base: `b044fee`.

## Ajustes do dono (valem no lugar de qualquer resposta anterior)

1. Faca em todos os modos do portal: carreira, sobrevivência e treino. O jogo com câmera não muda.
2. Medir as seis missões antes e depois da faca, nos três níveis, no toque e no mouse, com o simulador usando a faca quando o inimigo estiver ao alcance. Se a vitória em alguma mudar mais de 5 pontos, compensar com pontaria, reação ou dano dos inimigos, nunca com vida. Em Munição contada, a faca ajuda, mas não pode dispensar a munição.
3. No toque, dois botões de faca iguais: à esquerda, acima do direcional; à direita, no lugar do botão de recarregar. Só aparecem com inimigo ao alcance, e qualquer um dá o golpe. Nada no meio da tela. Conferir nos tamanhos de celular dos testes.
4. No máximo dois locais na memória: o atual e o próximo. Depois da passagem, liberar o anterior, inclusive na placa de vídeo. Um teste passa por 5 trocas e confere que a memória não cresce.
5. Se a medição mostrar um pico de quedas na onda 9, tirar o Titã dela sem perguntar e anotar.
6. Na sobrevivência, o Titã também atira quando vê o jogador enquanto recua, sem a luta completa da missão. O dano é ajustado para não ficar mais difícil.

## Parte 1: faca

1. Tecla F no computador. No toque, dois botões iguais: acima do direcional e no lugar do botão de recarregar.
2. Só aparece com inimigo vivo a até 2,5 m, na frente e sem parede no meio.
3. O golpe dá um passo à frente, sem atravessar parede nem móvel. Funciona sem munição e durante a recarga. Intervalo de 1,2 s.
4. Mata soldado comum. No Titã, no Martelo e no Raio, tira o mesmo que uns 3 tiros de rifle no peito (perto de 80).
5. Sem sangue. Som e movimento de mão próprios, preparados antes da partida (`amostras()`, em `jogo/aquece.js`).

## Parte 2: sobrevivência por etapas

| Ondas | Local | Chefes |
| --- | --- | --- |
| 1 a 3 | Galpão | Nenhum, só soldados |
| 4 a 7 | Rua | Titã na 5 e na 7 |
| 8 a 10 | Garagem | Titã na 8 e na 9, Martelo e Raio na 10 |
| 11 em diante | Galpão, rua, garagem, trocando a cada 3 ondas | Tudo misturado, cada vez mais difícil |

1. Depois da última onda da etapa, uma porta abre. Um aviso e uma seta mostram para onde ir.
2. Ao chegar na porta, uma tela escura curta cobre a troca de local.
3. Os arquivos do próximo local baixam durante a etapa. Ele é montado depois que o último inimigo cai, para não travar a luta.
4. Vida, munição, melhorias e pontos continuam de um local para o outro.
5. O recorde vira um só e começa do zero, porque o jogo muda. Os antigos ficam guardados no aparelho, e o melhor deles aparece no menu como "Antes das etapas".
6. A escolha de local sai do menu da sobrevivência. No treino, continua.
7. Sem drone.

## O que pode dar errado

- **A faca pode aparecer pouco.** Em teste com o jogador parado, só 32 de 252 inimigos chegaram a 2,5 m (galpão 15, rua 11, garagem 6, de 84 em cada). Quem anda até eles vai usar mais. Fazer os inimigos chegarem mais perto não está no plano.
- **Classificação 12 anos.** O PEGI 12 aceita violência não realista contra personagens com forma humana. O golpe precisa ser simples, sem sangue e sem cena de execução.
- **A passagem pode demorar** em internet lenta ou iPhone antigo. Se o próximo local não estiver pronto, aparece a barra de carregamento.
- **Memória do iPhone.** Ficam no máximo dois locais. O teste automático confere que nada se acumula, mas só o aparelho prova que ele aguenta.
- **Dois Titãs em ondas seguidas** (8 e 9) podem criar um pico de dificuldade. A medição mostra se muita gente cai ali. Se cair, o Titã sai da 9.

## Medida de antes

`simula.mjs 90 s 0` no portal: 90 partidas em cada, 30 por local. Valores medianos.

| | Duração | Onda | Duração de 10% a 90% |
| --- | --- | --- | --- |
| Toque | 6,5 min | 11 | 3,8 a 11,1 min |
| Mouse | 6,2 min | 13 | 3,8 a 9,2 min |

Meta: mediana perto de 10 min nos dois. O ajuste é na pontaria, no dano e no ritmo dos inimigos, nunca na vida. O simulador precisa aprender a ir até a porta, e esse tempo entra na conta. Ele joga como um jogador suposto, não como gente: o teste das 10 pessoas é que confirma.

## Ordem, depois do sim

1. Parte 1: fazer, rodar os testes, chamar o juiz uma vez, enviar ao GitHub e atualizar a "Situação" no `CLAUDE.md`.
2. Parte 2: o mesmo, com a medida de antes e depois.
3. Se o juiz reprovar, parar e avisar o dono.
4. A página de teste só muda com outro sim do dono. Nada vai ao CrazyGames sem o sim dele.
