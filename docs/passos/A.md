# Fase A: base do projeto

Meta: testes automáticos passando.

## Feito
- `CLAUDE.md` com regras e mapa.
- A0: pasta `docs/`, passos por fase e mapa conferido com o código.
- A1: `npm test` joga as três missões nos três níveis, simula a câmera com parede lisa e porta de vidro, joga o um contra um em duas páginas, estraga o progresso salvo e passa por todas as telas.
- Defeitos que os testes acharam, corrigidos na versão 13: inimigo atrás de porta de vidro larga; progresso salvo corrompido impedia o jogo de abrir.

- A2 (versão 15): `index.html` dividido em `jogo/`, sem mudar o jogo. 91 resultados de partidas simuladas saíram idênticos antes e depois, com a fase inicial da animação fixada nos dois lados. Em rede simulada de 4G (60 ms), a abertura ficou cerca de 14% mais rápida que a da versão 14. Sem o adiantamento no `index.html`, ficaria 20% mais lenta.
- `testes/estrutura.spec.js` barra versão misturada, importação em círculo e `await` no topo.

## Falta
- `fp/CREDITOS.md` não registra tudo o que o `CLAUDE.md` exige: os modelos de `m2/` além do soldado, os modelos de `olho/`, o ONNX Runtime, o three.js, o MQTT.js e o XR Engine. Parte aparece só na tela de créditos e em `olho/LICENCAS.txt`. Confirmar a origem de cada arma de `m2/`.

## Decisões
- JavaScript puro, sem ferramenta de build. `package.json` serve só para os testes.
- Vão de até 3 m entre duas molduras conta como fechado, porque a câmera não distingue vidro de passagem. Porta de vidro mais larga ainda deixa passar.
- Equipe em `.claude/agents/`: pesquisador, construtor e juiz. O juiz reprovou a primeira correção do vidro, que deixava salas comuns sem inimigos.
- Publicação pelo GitHub Pages a partir do `main`.
