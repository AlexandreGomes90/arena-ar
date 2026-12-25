# Fase B: carreira

Meta: 30% das pessoas voltam no dia seguinte.

## Feito
- Três missões (abates, tempo, chefe) em `carreira.js`.
- Três níveis: Recruta, Soldado, Veterano.
- Experiência, patentes, estrelas e armas liberadas, salvas só no aparelho.
- Modo câmera e três locais prontos (galpão, rua, garagem).
- Resumo local de partidas e dias jogados.

- B2 (versão 16): sons gravados de cada arma, recarga em duas partes, cápsula, passo do inimigo, impacto, explosão e zumbido. O som vem do lado certo e abafa com a distância. Tiro na cabeça tem som próprio. Marca de tiro some em 6 segundos, também na câmera, onde o lugar foi lido.
- B3 (versão 18): recarga ativa, itens de campo, granadeiro e dificuldade ajustada por missão e nível. Números em `B3.md`.
- B3-arte (versão 22): armadura própria do Titã e do granadeiro, para reconhecer cada um pela silhueta a 5 m. Feita por código, sem serviço pago. Titã: 2.708 triângulos, 136 KB. Granadeiro: 2.960 triângulos, 149 KB. Com 4 inimigos na tela, o quadro ficou de 3% a 8% mais lento em computador sem placa de vídeo; falta medir no iPhone. A área de acerto não mudou nesta versão; na 23, a armadura passou a valer como tronco.
- B4 (versão 23): capítulo 2, com três missões, abas na tela, história e estrelas próprias. Números em `B4.md`. O tiro na armadura passou a valer como tronco.

## Falta
- B1: em andamento. Teste de 22/12 no iPhone (varanda com parede branca lisa): inimigos dentro da parede e perto demais. Corrigido nas versões 12 e 13, e a chegada passou a depender do ambiente na 14; falta confirmar no celular, em lugar escuro e perto de vidro.
- B5: missão do dia e ajuda do primeiro jogo.
- B6: medição de uso anônima. Hoje nada sai do aparelho, então a meta não pode ser medida.
- B7: verificação da fase.

## Limites conhecidos
- Porta de vidro acima de 3 m, ou porta em parede lisa cujo batente a câmera não leu: o inimigo ainda pode aparecer do outro lado.

## Decisões
- Chão visto pela câmera conta como espaço livre até onde ele aparece.
- A carreira vem antes do um contra um.
- O inimigo aparece inteiro e só em espaço livre.
- Direção sem leitura da câmera conta como fechada: em parede lisa não aparece inimigo.
- O ambiente decide a chegada. Lugar pequeno: um inimigo por vez (o chefe pode ter um reforço), de 1,7 a 3,2 m, vindo do ponto mais fundo. Médio: até dois. Área aberta: até três, de 2,8 a 10 m, ora perto, ora longe. Cada tipo ocupa sua parte do espaço: invasor perto, assalto no meio, atirador no fundo.
