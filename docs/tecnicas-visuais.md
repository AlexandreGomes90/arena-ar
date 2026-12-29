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
| Color grading | Clima da imagem | Depois | Já há tom e névoa por local. Filtro na tela inteira custa um desenho a mais e, com câmera, separa o inimigo do lugar real |

## Regras
- Nome de técnica no pedido não basta: diga onde, quanto pode custar e como conferir.
- Meça antes e depois. A fumaça só vale se ninguém enxergar através dela: `testes/efeitos.spec.js` confere.
- Nada pisca forte na tela inteira. Quem pede menos movimento no aparelho não recebe o clarão.
- Ordem de desenho: pintura, marca e sombra com número negativo; efeito solto no ar com zero.
