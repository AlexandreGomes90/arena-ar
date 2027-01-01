# Técnicas visuais: o que usar em jogo de celular

Lista de 12 técnicas de um vídeo (28/12/2026), conferidas no código do Arena AR. Vale para qualquer jogo 3D do estúdio no navegador.

| Técnica | Para que serve | Aqui | Jeito leve |
| --- | --- | --- | --- |
| Displacement mapping | Relevo de verdade na parede | Não usar | Precisa de muitos triângulos. O mapa de normais (`locais/t/*-n.jpg`) dá quase o mesmo |
| Decals | Cartaz, pintura e marca de tiro | Já tem | `sinais.png` e `furo()`, em `jogo/lugares.js`; 28 marcas que se repetem |
| Metalness | Separa aço de madeira | Já tem | Valor por material, em `M`, no `cenario.js` |
| Global illumination | Luz que rebate até o canto escuro | Já tem | Calculada antes, por `ferramentas/locais/bake.c`. Nunca em tempo real no celular |
| Contact shadows | Prende o objeto ao chão | Já tem | Mancha escura sob o inimigo, em `fp/soldado.js`; nas caixas, vem na luz pronta |
| God rays | Raio de sol | Já tem | Três planos cruzados, em `cenario.js` |
| Inverse kinematics | Mão que segura a arma | Já tem | `pose()`, em `fp/fp.js` |
| Procedural recoil | Coice diferente a cada tiro | Já tem | Mola em `fp/fp.js` |
| Muzzle flash | Tiro que acende a parede | Versão 24 | `clarao()`, em `cenario.js`: conta no desenho da parede, sem luz nova na cena |
| Particle system | Poeira e lasca | Versão 24 | `furo()`; até 220 peças no total (`part`, em `jogo/efeitos.js`) |
| Volumetric smoke | Fumaça com corpo | Versão 24, imitação | Folhas com luz em cima e sombra embaixo, na cor do lugar. Volume de verdade custa caro no celular |
| Color grading | Clima da imagem | Só no portal | `CORES`, em `portal/imagem.js`: a cor sai pronta do desenho de cada peça, sem passo na tela inteira. Sombra e luz puxam para tons diferentes, e o preto continua preto |
| Bloom | Neon e clarão que brilham | Só no portal | `brilho`, em `portal/imagem.js`: desenha pequeno só o que emite luz (camada `BRILHA`), com paredes e corpos em preto na frente, borra e soma. Na garagem e no galpão, só roda no instante do tiro |
| Antisserrilhado | Borda lisa | Só no portal | Além do que já vinha ligado, em tela comum de computador desenha 1,4 vez maior. Sai sozinho abaixo de 51 quadros por segundo |
| Hand IK | Dedos fechados na arma | Já tem | `VIEW.*.L`, em `portal/fp.js`: pega medida por contato, arma por arma |
| Inertialization | Um gesto derrete no outro | Já tem | `derrete()`, em `portal/fp.js`: guarda a diferença no corte e a apaga em menos de meio segundo |
| Foot locking | Pé que não patina | Já tem | `prende()` e `perna()`, em `portal/soldado.js`; só a menos de 14 m |
| Reação ao tiro | Corpo que sente o lugar atingido | Já tem | Molas em `g.flinch()` e `g.cai()`, em `portal/soldado.js` |
| Paredes em camadas | Reboco que descasca e mostra o tijolo, trinca, escorrido, sujeira no pé | Só no portal | `portal/parede.js`: uma textura só (`gasto.jpg`) misturada no desenho da parede. Nenhum triângulo a mais |
| Quina gasta | Metal e madeira usados, não recém-saídos da loja | Só no portal | Nas peças, a distância até a quina vem gravada por `scenes.py`. Nas armas, `quina()`, em `portal/pele.js`, calcula ao carregar |
| Trama e costura | Pano que parece pano | Só no portal | `veste()` e `manga()`, em `portal/pele.js`. A trama some de longe, para não tremer |
| Luz de contorno | Inimigo que não some no escuro | Só no portal | `contorno`, em `portal/pele.js`: mais forte de longe e no celular |
| Poeira na luz | Ar com corpo | Só no portal | `portal/vida.js`: 110 pontos no computador e 60 no celular, só onde bate luz |

## Regras
- Nome de técnica no pedido não basta: diga onde, quanto pode custar e como conferir.
- Meça antes e depois. A fumaça só vale se ninguém enxergar através dela: `testes/efeitos.spec.js` confere.
- Nada pisca forte na tela inteira. Quem pede menos movimento no aparelho não recebe o clarão.
- Ordem de desenho: pintura, marca e sombra com número negativo; efeito solto no ar com zero.
- Material trocado para a cena toda (`overrideMaterial`): um para paredes e outro para corpos. Com um só, a biblioteca compilava um programa novo no meio da partida.
- Mexeu na cor: confira se o inimigo não ficou mais parecido com o fundo. `ferramentas/medida/fotos.mjs` tira a foto com e sem ele.
