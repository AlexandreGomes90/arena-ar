# Fase A: base do projeto

Meta: testes automáticos passando.

## Feito
- `CLAUDE.md` com regras e mapa.
- A0: pasta `docs/`, passos por fase e mapa conferido com o código.

## Falta
- A1: testes que jogam sozinhos (`npm test`). Não existe nenhum teste no repositório.
- A2: dividir o `index.html` em módulos.
- `fp/CREDITOS.md` não registra tudo o que o `CLAUDE.md` exige: os modelos de `m2/` além do soldado, os modelos de `olho/`, o ONNX Runtime, o three.js, o MQTT.js e o XR Engine. Parte aparece só na tela de créditos e em `olho/LICENCAS.txt`. Confirmar a origem de cada arma de `m2/`.
- Nem todo arquivo do jogo leva `?v=`: `fp/fp.js`, os `.glb` e as texturas ficam sem número. `conexao.html` usa `?v=3`.

## Decisões
- JavaScript puro, sem ferramenta de build.
- Publicação pelo GitHub Pages a partir do `main`.
