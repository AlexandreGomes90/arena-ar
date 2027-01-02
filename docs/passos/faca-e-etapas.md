# Faca e sobrevivência por etapas

Situação em 02/01/2027: **plano aprovado pelo dono. Parte 1 feita, mas reprovada pelo juiz.** Vale só para o portal, no ramo `visual`. Base: `b044fee`.

## Parte 1 reprovada pelo juiz, em 02/01/2027: esperando a decisão do dono

O código da faca **não foi enviado**. Neste ramo só mudou este documento.

**O problema:** em Munição contada, no toque, dá para vencer sem dar um tiro. Basta correr até cada inimigo e usar a faca. Isso quebra o ajuste 2.

Vitória de quem corre e só usa a faca, sem atirar, no nível Soldado. De 40 a 100 partidas em cada número: erro de até 8 pontos para mais ou para menos no toque.

| Missão | Toque: só faca | Toque: jogador comum | Mouse: só faca |
| --- | --- | --- | --- |
| Primeiro contato | 45% | 62% | 3% |
| Cerco | 43% | 47% | 3% |
| Titã | 85% | 53% | 45% |
| Munição contada | 100% | 58% | 15% |
| Proteja o ponto | 23% | 58% | 10% |
| Dupla de elite | 56% | 54% | 28% |

No Titã, no toque, correr com a faca também ganha de atirar.

**Por que a medição de antes não mostrou:** o jogador simulado só andava de lado e esperava o inimigo chegar. Ninguém corria para cima. O erro foi da medição, e a conclusão "a munição continua necessária" estava errada.

**Opções**

| | O que muda | Só com faca, no toque, Soldado |
| --- | --- | --- |
| 1. Recomendada | Intervalo de 3 s entre golpes, em vez de 1,2 s. Em Munição contada, 2 golpes para derrubar | Munição 26%, Titã 14%, Dupla 0%, Cerco 11%, Primeiro contato 28% |
| 2. Só em Munição contada | Lá, 3 s e 2 golpes. No resto, fica como está | Munição 26%. Titã continua em 85% |
| 3. Deixar assim | Nada | Munição 100% |

Limite da opção 1: no Recruta, Munição contada ainda se vence só com a faca (98%). Nesse nível a missão já é vencida em 96% das vezes atirando. Com a opção 1 ou 2, a tabela de vitórias abaixo precisa ser medida de novo.

**Defeitos pequenos, para corrigir junto:** quem golpeia e cai vê o resto do gesto depois; com a luneta da arma de precisão, a mão da faca não aparece.

**Testes:** dos 303, 301 passam. Dois do modo em grupo ("Um fica bloqueado...") falham, e falham igual no código de antes da faca.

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

## Parte 1: a faca nas missões, medida antes e depois (código ainda não enviado)

Vitória do jogador simulado, que golpeia sempre que o botão aparece. De 400 a 1.400 partidas em cada número. Diferença de até 3 pontos pode ser só sorteio.

| Missão e nível | Toque: antes | Com a faca | Ajustado | Mouse: antes | Com a faca | Ajustado |
| --- | --- | --- | --- | --- | --- | --- |
| Primeiro contato, Recruta | 100% | 100% | não precisou | 100% | 100% | não precisou |
| Primeiro contato, Soldado | 62% | 66% | 63% | 60% | 67% | 60% |
| Primeiro contato, Veterano | 32% | 34% | não precisou | 36% | 43% | 36% |
| Cerco, Recruta | 95% | 96% | não precisou | 96% | 98% | não precisou |
| Cerco, Soldado | 47% | 56% | 49% | 54% | 60% | 52% |
| Cerco, Veterano | 29% | 28% | não precisou | 34% | 41% | 34% |
| Titã, Recruta | 89% | 94% | 85% | 96% | 96% | não precisou |
| Titã, Soldado | 53% | 60% | 52% | 59% | 58% | não precisou |
| Titã, Veterano | 37% | 38% | não precisou | 39% | 36% | não precisou |
| Munição contada, Recruta | 96% | 100% | não precisou | 100% | 100% | não precisou |
| Munição contada, Soldado | 58% | 62% | não precisou | 66% | 67% | não precisou |
| Munição contada, Veterano | 28% | 32% | não precisou | 38% | 40% | não precisou |
| Proteja o ponto, Recruta | 90% | 91% | não precisou | 92% | 91% | não precisou |
| Proteja o ponto, Soldado | 58% | 58% | não precisou | 58% | 60% | não precisou |
| Proteja o ponto, Veterano | 32% | 30% | não precisou | 38% | 41% | não precisou |
| Dupla de elite, Recruta | 98% | 98% | não precisou | 96% | 96% | não precisou |
| Dupla de elite, Soldado | 54% | 63% | 54% | 59% | 65% | 57% |
| Dupla de elite, Veterano | 30% | 43% | 27% | 37% | 48% | 36% |

- A faca facilitou 12 dos 36 casos em perto de 5 pontos ou mais, até 13 (Dupla de elite no Veterano, no toque).
- Nesses 12, os inimigos ganharam um pouco de reação, pontaria e dano, em `portal/dificuldade.js`. Nenhuma vida mudou. No fim, todos ficaram a menos de 4 pontos do que eram.
- Munição contada: este jogador simulado não corre até o inimigo, então esta tabela não prova que a munição continua necessária. Ver o topo do documento.
- Quem joga sem usar a faca encontra esses 12 casos um pouco mais difíceis do que antes.

## Ordem, depois do sim

1. Parte 1: fazer, rodar os testes, chamar o juiz uma vez, enviar ao GitHub e atualizar a "Situação" no `CLAUDE.md`.
2. Parte 2: o mesmo, com a medida de antes e depois.
3. Se o juiz reprovar, parar e avisar o dono.
4. A página de teste só muda com outro sim do dono. Nada vai ao CrazyGames sem o sim dele.
