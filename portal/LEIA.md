# Versão para portal de jogos, sem câmera

O código do jogo é o mesmo de `jogo/`. Aqui fica só o que muda:

- `pagina.html`: a página do portal. O painel da partida e os estilos vêm do `index.html`, na montagem.
- `entrada.js` e `inicio.js`: abrem direto nos locais prontos, só com carreira e treino livre.
- `painel.js`: pausa simples, no lugar do painel de testes.
- `vazios/`: ficam no lugar de câmera, um contra um, em grupo e rede. Se um arquivo do jogo passar a usar outra função deles, a montagem para e diz qual falta.

Montar: `npm run portal`. Sai em `dist/portal/`, que não entra no Git. Conferir: `npx playwright test -c testes/playwright.config.js portal`.
