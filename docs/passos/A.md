# Fase A: base do projeto

Meta: testes automáticos passando.

## Feito
- `CLAUDE.md` com regras e mapa.
- A0: pasta `docs/`, passos por fase e mapa conferido com o código.
- A1: `npm test` joga as três missões nos três níveis, simula a câmera com parede lisa e porta de vidro, joga o um contra um em duas páginas, estraga o progresso salvo e passa por todas as telas.
- Defeitos que os testes acharam, corrigidos na versão 13: inimigo atrás de porta de vidro larga; progresso salvo corrompido impedia o jogo de abrir.

## Falta
- A2: dividir o `index.html` em módulos.
- `fp/CREDITOS.md` não registra tudo o que o `CLAUDE.md` exige: os modelos de `m2/` além do soldado, os modelos de `olho/`, o ONNX Runtime, o three.js, o MQTT.js e o XR Engine. Parte aparece só na tela de créditos e em `olho/LICENCAS.txt`. Confirmar a origem de cada arma de `m2/`.
- Nem todo arquivo do jogo leva `?v=`: `fp/fp.js`, os `.glb` e as texturas ficam sem número. `conexao.html` usa `?v=3`.

## Decisões
- JavaScript puro, sem ferramenta de build. `package.json` serve só para os testes.
- Vão de até 3 m entre duas molduras conta como fechado, porque a câmera não distingue vidro de passagem. Porta de vidro mais larga ainda deixa passar.
- Equipe em `.claude/agents/`: pesquisador, construtor e juiz. O juiz reprovou a primeira correção do vidro, que deixava salas comuns sem inimigos.
- Publicação pelo GitHub Pages a partir do `main`.
