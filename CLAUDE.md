# Arena AR

Jogo de tiro no navegador do celular, em JavaScript puro com three.js 0.160. Quatro modos: carreira, treino livre, um contra um e em grupo (2 a 8 celulares). Todos menos o um contra um rodam com a câmera (inimigos no lugar real) ou sem câmera (locais de combate prontos).

No ar em https://alexandregomes90.github.io/arena-ar/. O GitHub Pages publica o que estiver no `main`.

## Situação do Visor Down (versão do portal), 01/01/2027

Visor Down é a versão sem câmera, para o CrazyGames. Trabalhe no ramo `visual`. O `portal` é a versão oficial para envio e só recebe o `visual` com o OK do dono. `main` e `proxima` são do jogo com câmera: não mexer.

- Prontas: etapas 1 a 4 (sem câmera, PEGI 12, computador e celular, inglês e português com SDK), correções do teste no iPhone, troca rápida de arma e segunda versão do Titã (`portal/tita.js`).
- No ar na página de teste (https://alexandrebg-visor-down.static.hf.space): `8eeb8a7`.
- Para atualizar a página de teste (liberado pelo dono): commit, `git push origin visual`, `node ferramentas/teste/publica.mjs` e copiar `index.html` e `manifest.json` de `dist/teste/` para o Space `AlexandreBG/visor-down`, no Hugging Face (conector da conta dele).

Próximos passos, nesta ordem:
1. O dono joga a missão do Titã no iPhone e diz se ele fica.
2. Teste das 10 pessoas. A dificuldade geral só se acerta com esse teste, nunca pelo teste do dono.
3. O dono joga no computador. Sem esse teste, não envia.
4. OK do dono para juntar `visual` ao `portal`.
5. Etapa 5: testes finais, pacote, conferência das regras lidas no site do CrazyGames (docs.crazygames.com), textos em inglês, 3 capas (1920x1080, 800x1200, 800x800, só com o título) e 2 vídeos (15 a 20 s, 16:9 e 2:3, sem som, até 50 MB, começando pela capa).
6. O dono cria a conta e envia. Nada vai ao CrazyGames sem o sim dele.

Decisões do dono:
- Nada de modo novo, fase nova ou melhoria visual que ele não pedir.
- Titã: nunca some; se esconde atrás de peça e nunca apanha sem responder. Mais vida, não.
- Se a revisão reprovar algo, parar e avisar.
- Vídeo dele: analisar e apagar a cópia.

Proposta ainda sem resposta: o rifle inicial é o melhor do jogo (dano por segundo no peito, calculado: rifle 225, submetralhadora 185, pistola 148, escopeta 140, precisão 88), e por isso liberar arma vale pouco.

Medidas do Titã: `ferramentas/medida/titan.mjs` (a luta) e `PAGINA=/dist/portal/index.html node ferramentas/equilibrio/simula.mjs 200 2 0` (vitórias; com `MOUSE=1`, computador). Metas de vitória: Recruta 80% ou mais, Soldado perto de 55%, Veterano perto de 37%.

Porta 8765 presa: sobrou um `node testes/servidor.js` de teste interrompido. Encerre só esse e rode um teste por vez.

## Mapa

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Só a página: telas, estilos e a chamada de `jogo/entrada.js` |
| `jogo/` | O jogo, um assunto por arquivo. Ver a seção Módulos |
| `carreira.js` | Missões, níveis de combate, experiência, patentes, armas liberadas |
| `sobrevive.js` | Modo sobrevivência, só na versão do portal: ondas, melhorias, pontos e recorde |
| `campo.js` | Modo câmera: espaço livre em cada direção e perfil do ambiente (tipo, distância e quantidade de inimigos) |
| `medida.js` | Modo câmera: escala em metros, comparando o sensor de movimento com o rastreio |
| `nuvem.js` | Modo câmera: memória dos pontos lidos. Esquece erro de leitura e gente que passou; acha o chão |
| `cenario.js` | Modo sem câmera: carrega os locais, luz, reflexo, chuva e o clarão do tiro nas paredes |
| `locais/` | `galpao`, `rua`, `garagem`: geometria (`.bin`), luz pronta (`-luz.jpg`, `-dir.jpg`), texturas em `t/` |
| `ferramentas/locais/` | Gera os locais: `scenes.py` descreve as peças, `bake.c` calcula a luz, `tex.py` prepara texturas |
| `ferramentas/equilibrio/` | Mede a dificuldade: joga cada missão centenas de vezes com um jogador mediano simulado. `afina.mjs` acha os números do portal |
| `ferramentas/medida/` | Fotos do mesmo ângulo, telas de celular, custo por quadro e mapa das chegadas dos inimigos |
| `ferramentas/teste/` | Página de teste do dono: `publica.mjs` monta o portal e envia ao ramo `pagina-teste` |
| `fp/fp.js` | Arma em primeira pessoa: mãos, coice, recarga, mira |
| `fp/soldado.js` | Inimigos: corpo, animação, arma, luz |
| `sons/` | Gravações em um arquivo só. `jogo/sons.js` diz onde está cada uma; os dois saem de `ferramentas/sons/monta.py` |
| `m2/` | Modelos do soldado, das armas dos inimigos e ícones, da granada, e as armaduras do Titã, do granadeiro e da dupla de elite |
| `ferramentas/pecas/` | Modela as armaduras por código, no Blender (`pip install bpy`) |
| `sala.js` | Conexão entre dois celulares por código de sala |
| `conexao.html` | Página solta para testar a conexão |
| `olho/` | Um contra um: acha a pessoa e o celular na imagem (`olho.js`, modelos e motor) |
| `portal/` | Versão para portal de jogos, sem câmera: só o que muda. Sai pronta em `dist/portal/`, com `npm run portal`. Ver `portal/LEIA.md` |
| `testes/` | Testes automáticos: missões, câmera falsa, um contra um, reconhecimento, em grupo, progresso e telas |
| `.claude/agents/` | Equipe: pesquisador, construtor e juiz |
| `docs/` | Passos por fase, ideias guardadas e `tecnicas-visuais.md` (ler antes de mexer no visual) |

`window.arena` expõe o jogo para teste. Use `arena.step(1/40)` em laço para simular sem depender da velocidade da máquina.

## Módulos

Em `jogo/`, da base para o topo. Cada arquivo só importa os que vêm antes.

- Base: `base`, `estado`, `aparencia` (modelo, cores, armadura e reação dos inimigos ao tiro), `textos` (os que mudam no portal), `ajustes`, `cena`, `carga` (modelos), `sons`, `som`, `colisao`, `interface`, `efeitos`, `rede`.
- Combate e lugar: `dano`, `modelos` (arma na mão), `lugares` (sem câmera), `reconhecimento` (rival na imagem), `armas`, `granadas`, `ambiente` (espaço e luz), `itens` (kit, colete, munição), `ponto` (antena a proteger, no capítulo 2), `inimigos`, `tela` (tamanho, lente e corte de qualidade), `camera` (rastreio), `pessoas` (gente de verdade cobre o inimigo).
- Telas e laço: `controles`, `painel`, `duelo`, `aquece` (prepara a placa de vídeo e mede), `arsenal` (armas que faltam e miniaturas), `fluxo`, `canal` (mensagens do grupo), `turma` (em grupo), `calibracao`, `quadro`, `inicio`, `entrada`.

Regras:

- O que muda na partida e é escrito por mais de um arquivo fica em `E`, no `estado.js`.
- Se um arquivo da base precisa chamar outro do topo, use `liga`, no `estado.js`. Nunca importe em círculo.
- Efeito ou objeto novo que nasce no meio da partida entra em `amostras()`, no `aquece.js`. Sem isso, o iPhone trava na primeira vez que ele aparece.
- Só `entrada.js` pode ter `await` no topo: o Safari pode errar a ordem quando vários arquivos têm.
- Som novo: use `toca(nome)` e deixe um `tone` de reserva para quando a gravação falhar.
- Aparência de inimigo só muda em `aparencia.js`; regra (vida, dano, tamanho), só em `TIPO`. O portal troca `aparencia.js` e `textos.js` por `portal/aparencia.js` e `portal/textos.js`: rosto coberto, nada vermelho no acerto, corpo some em até 2 s (`testes/portal.spec.js`).
- Texto de tela novo entra em `jogo/textos.js` e nas duas línguas de `portal/textos.js`, com a mesma chave. Nunca escreva o texto direto no código usado pelos dois (`testes/portal-idioma.spec.js` confere).
- O que só o portal tem entra por `liga` (`liga.brilho`, `liga.cor`, `liga.folga`) ou por `E.semCamera`: recarga e cerco dos inimigos, eco, tremor maior e imagem. `portal/fp.js` (mãos e arma) e `portal/soldado.js` (corpo dos inimigos) entram no lugar dos de `fp/`. O movimento (`portal/corpo.js`), o toque (`portal/toque.js`) e o acabamento (`portal/pele.js`, `portal/parede.js`) entram do mesmo jeito. Os locais do portal ficam em `portal/locais/`. O jogo com câmera não muda: para levar algo de lá para cá, só com o OK do dono.
- Arquivo de câmera ou rede tem um vazio em `portal/vazios/`. Função nova usada por outro arquivo entra lá também.
- Todo import leva `?v=`. Para trocar a versão: `node ferramentas/versao.js 24`.

## Regras

- Funciona no Safari do iPhone e no Chrome do Android. Toda mudança precisa servir aos dois.
- A imagem da câmera nunca sai do aparelho. Nenhum código envia imagem, vídeo ou áudio.
- Vídeo e foto de teste nunca entram na pasta nem no Git: o repositório é público.
- Inimigo só aparece em espaço livre, nunca atrás de parede, vidro ou móvel, e nunca em cima da mesa. Exceção: com uma mesa reconhecida na frente da pessoa (`mesaPerto`, em `nuvem.js`), pode ter inimigo do outro lado dela, com o corpo coberto por `moveis` e `cartoes`.
- O jogo entende o lugar sozinho e nunca pergunta (pedido do dono, 24/12/2026): `entende()`, em `jogo/ambiente.js`, separa chão, mesa e beira. Sem certeza, ninguém aparece; na dúvida que dura, piso mais baixo é beira. Limite conhecido: degrau de menos de 50 cm pode passar por chão.
- Fora de área aberta, o inimigo fica na metade mais funda do espaço, e só cola (1,35 m) onde não cabe de outro jeito: com o celular deitado, de perto ele não cabe na tela (pedido do dono, 24/12/2026).
- Sem mesa reconhecida, todo móvel baixo é parede: guarda-corpo de varanda também é baixo, e inimigo do lado de fora atrai a pessoa para a borda. Atrás da mesa, ele só pisa onde a câmera viu chão naquele ponto (`pisa`, em `campo.js`), nunca por dedução. Desnível visto vale na hora. `testes/lugar.spec.js`, `testes/codex.spec.js`, `testes/beira.spec.js` e `testes/mesa.spec.js` conferem; não afrouxe para ganhar espaço, e repita com vários sorteios (`SEMENTE=3`): com um só, uma falha grave passou.
- O que cobre o inimigo na tela, móvel ou pessoa, também segura o tiro. Se os dois se separarem, ele volta a parecer imortal.
- Tiro vale pela parte do corpo (`PARTE`, em `ajustes.js`; `corpo()`, em `fp/soldado.js`). Armadura vale como tronco (`placa()`), e só conta se o tiro não pegou o corpo (pedido do dono, 25/12/2026). Dificuldade se ajusta com esperteza, pontaria e dano dos inimigos, nunca com mais vida.
- No um contra um, `olho.js` acompanha todas as pessoas e escolhe uma. A roupa do rival fica só na memória, em quatro números, e some ao fechar. Com mais gente por perto, só vale quem mostrou o celular nos últimos segundos: na dúvida, não marca ninguém.
- O capítulo 2 abre com o 1 concluído em qualquer nível. Os níveis Soldado e Veterano dependem só do capítulo 1: quem já jogava não pode perder nada. `testes/capitulo2.spec.js` confere.
- A dupla de elite usa os corpos de assalto e invasor (`base`, em `TIPO`): enquanto ela está em campo, os reforços são atirador e granadeiro. Quem se protege leva dano normal.
- Mudança na carreira não pode quebrar o um contra um, nem o contrário. Teste os dois.
- Nunca exija que a pessoa corra, pule ou ande de costas no modo câmera. Nunca mande procurar outro lugar no meio da partida: em 23/12/2026 isso levou o dono para a rua. O aviso é sempre voltar para onde começou.
- A leitura do lugar é contínua e a partida começa sozinha. Não crie etapa em que a pessoa precise parar para ler o lugar.
- Falha de leitura não pode esconder inimigo por mais de 3 segundos, e nenhum inimigo tem escudo: em 23/12/2026 isso fez o Titã parecer imortal. `testes/lugares.spec.js` confere.
- Textos em português do Brasil, simples e curtos.
- Recurso de terceiros só com licença que permita uso comercial, registrado em `fp/CREDITOS.md`.
- O modo câmera contra inimigos usa o XR Engine da 8th Wall, com licença que restringe produto pago. Não crie cobrança que dependa dele.
- `git push` no `main` coloca o jogo no ar: só quando o dono pedir para publicar.
- Cada versão nova troca o número em todos os `?v=`, com `node ferramentas/versao.js N`.

## Rodar

`python3 -m http.server 8000` na raiz e abrir `http://localhost:8000`. A câmera só abre em `localhost` ou `https`.

## Testar

Na primeira vez: `npm install` e `npx playwright install chromium`. Depois, `npm test`. Rode antes de cada entrega. Os testes não provam a câmera real: isso só no celular.

## Equipe

A conversa principal coordena: planeja, divide e decide. Os agentes gastam o mesmo limite de uso, então só entram quando compensam.

1. `pesquisador`: antes de escolher biblioteca, som, modelo ou licença.
2. `construtor`: só para passo grande, com plano aprovado. Dois ao mesmo tempo só se mexerem em arquivos diferentes, cada um em sua worktree. Arquivos da base (`estado`, `ajustes`, `cena`) contam como de todos: um por vez.
3. `juiz`: uma vez no fim de cada passo que muda o jogo, depois de `npm test` passar. Se reprovar, corrija e repita a reprodução que ele deu; chame de novo só se o conserto mudou a abordagem. Reprovou duas vezes, pare e mostre o problema ao dono.

O juiz não substitui o teste no celular. Só o dono publica.

## Ritmo e versões

- Quem desenvolve testa cada passo com `npm test`. O dono testa no celular a cada três passos, tudo junto. Não pare para pedir teste no meio.
- O trabalho se acumula no ramo `proxima`. O `main` fica na última versão publicada.
- Cada passo pronto sobe o número da versão e é guardado em um ramo próprio (`versao/v14`, `versao/v15`). Nenhum é apagado, para sempre dar para voltar.
- `docs/passos/teste.md` diz o que o dono precisa conferir no próximo teste. Cada passo acrescenta suas linhas.
- Reprovou no celular: corrija em `proxima`, com versão nova. Só publique quando o dono pedir.
