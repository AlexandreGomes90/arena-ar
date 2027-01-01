// Liga os botões da versão do portal e inicia o jogo: carreira e treino livre, sem câmera
import {$} from '../jogo/base.js?v=24';
import {E, P, things, bots, smokes, liga} from '../jogo/estado.js?v=24';
import {C, G, ARM, S, mags, paiol, TIPO} from '../jogo/ajustes.js?v=24';
import {R, cam, scene, L, B} from '../jogo/cena.js?v=24';
import {fp} from '../jogo/carga.js?v=24';
import {ac, sound, gravados, toca, silencia, resposta, espaco} from '../jogo/som.js?v=24';
import {say, paused} from '../jogo/interface.js?v=24';
import {locais, vai, traz, ambiente} from '../jogo/lugares.js?v=24';
import {hurtMe, hurtBot} from '../jogo/dano.js?v=24';
import {pick, shoot, reload} from '../jogo/armas.js?v=24';
import {use, stepThings} from '../jogo/granadas.js?v=24';
import {ai, call, stepBots, zeraAbrigo} from '../jogo/inimigos.js?v=24';
import {TX, idioma} from './textos.js?v=24';
import {abriu, partida, aoMudarSom} from './sdk.js?v=24';
import {size, ritmo} from '../jogo/tela.js?v=24';
import {area, cheia} from './janela.js?v=24';
import {gshow, drop} from '../jogo/controles.js?v=24';
import {manterAcesa, outroLocal, place, alvoLocal, menuLoc, previa, setMode} from '../jogo/fluxo.js?v=24';
import {aquece, adianta, pronto, falta} from '../jogo/aquece.js?v=24';
import {MELHORIAS} from '../sobrevive.js?v=24';
import {oferece, larga, escolhe} from './melhorias.js?v=24';
import {aperta, APERTO, TOQUE} from './dificuldade.js?v=24';
import {mouse, prende, preso, pausa, ensina, gira} from './mouse.js?v=24';
import {arsenal} from '../jogo/arsenal.js?v=24';
import {poe, campoItens, stepItens} from '../jogo/itens.js?v=24';
import {ponto} from '../jogo/ponto.js?v=24';
import '../jogo/turma.js?v=24';
import './teste.js?v=24';
import {toque, ajusta, ganho, ajuda} from './toque.js?v=24';
import {corpo, quer, agacha, pula, zera, firmeza} from './corpo.js?v=24';
import {entrega} from './arma.js?v=24';
import {TITA} from './tita.js?v=24';
import {brilho, extra, CORES} from './imagem.js?v=24';
import {detalhe} from './parede.js?v=24';
import {contorno} from './pele.js?v=24';
import {step, hud, draw, frame} from '../jogo/quadro.js?v=24';

arsenal().catch(e => console.warn(e));
size();
gshow();
pick(E.cur);

// Três modos: carreira (vc), sobrevivência (vs) e treino (vb)
let qual = 'vc';
function modo(q = qual) {
  qual = q;
  E.car.want = q !== 'vb';
  E.car.sobrevive = q === 'vs';
  for (const i of ['vc', 'vs', 'vb']) $(i).setAttribute('aria-pressed', i === q);
  $('car').hidden = q !== 'vc';
  $('loc').hidden = q === 'vc';
  $('sob').hidden = q !== 'vs';
  if (q === 'vc') E.car.menu();
  if (q === 'vs') sob();
  $('go').disabled = !window.arenaOk || (q === 'vs' && !E.car.sobreviveAberta());
  previa();
}
function sob() {
  const r = E.car.recorde(C.local),
    s = TX.sobrevive;
  $('sob').innerHTML = `<b>${s.meta}</b><p>${s.conta}</p><p class="rec">${E.car.sobreviveAberta() ? (r.pontos ? s.recorde(r.pontos, r.onda) : s.semRecorde) : s.fechada}</p>`;
}
for (const i of ['vc', 'vs', 'vb']) $(i).onclick = () => modo(i);
$('loc').addEventListener('click', () => qual === 'vs' && sob());
// De volta ao menu: o recorde e o que foi liberado aparecem na hora
new MutationObserver(() => $('start').hidden || modo()).observe($('start'), {attributes: true, attributeFilter: ['hidden']});
E.car.oferece = oferece;
E.car.larga = larga;
E.car.muda = previa;
E.car.aperta = aperta;
menuLoc();
modo();

// No silencioso, o iPhone cala o som de jogo em página, mas não o de vídeo e música. Dois caminhos, só ao tocar em Jogar:
// 1. Dizer que é som principal (Safari 16.4 em diante). Dentro de outra página, como no portal, ele pode ignorar o pedido sem avisar.
// 2. Aí, um áudio vazio tocando sem parar: com um elemento de áudio ativo, o resto do som da página também sai. ?som=2 força este, para teste.
// Nos dois casos, para a música de outro aplicativo
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let vazio = null;
function tocaSempre() {
  const forca = new URLSearchParams(location.search).get('som') === '2';
  try {
    if (!forca && navigator.audioSession) {
      if (navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
      if (navigator.audioSession.type === 'playback' && self === top) return;
    }
  } catch (e) {}
  if (!IOS && !forca) return;
  if (!vazio) {
    // Meio segundo de silêncio, em WAV de 8 bits
    const n = 4000,
      b = new Uint8Array(44 + n).fill(128),
      v = new DataView(b.buffer),
      t = (i, q) => [...q].forEach((c, k) => (b[i + k] = c.charCodeAt(0)));
    t(0, 'RIFF'), t(8, 'WAVEfmt '), t(36, 'data');
    for (const [i, q] of [[4, 36 + n], [16, 16], [24, 8000], [28, 8000], [40, n]]) v.setUint32(i, q, true);
    for (const [i, q] of [[20, 1], [22, 1], [32, 1], [34, 8]]) v.setUint16(i, q, true);
    vazio = new Audio(URL.createObjectURL(new Blob([b], {type: 'audio/wav'})));
    vazio.loop = true;
    vazio.setAttribute('playsinline', '');
  }
  vazio.play().catch(() => {});
}
// A missão seguinte costuma ser em outro local. Os arquivos dele baixam durante a partida; montar e preparar, só com o resultado na tela
let baixando = 0;
const seguinte = () => {
  const n = E.car.proximo();
  return n && n !== E.lugar?.nome ? n : null;
};
liga.comecou = () => {
  entrega();
  clearTimeout(baixando);
  baixando = setTimeout(() => seguinte() && locais.baixa(seguinte()).catch(() => {}), 5000);
};
liga.abriu = () => E.entrada === 'mouse' && E.mouse && !preso() && pausa(); // Esc durante o carregamento: começa pausado
new MutationObserver(() => {
  if ($('fim').hidden || !seguinte()) return;
  const n = seguinte();
  setTimeout(() => {
    if ($('fim').hidden || E.abrindo) return;
    traz(n).then(p => $('fim').hidden || E.abrindo || adianta(p), () => {});
  }, 500);
}).observe($('fim'), {attributes: true, attributeFilter: ['hidden']});

let abrindo = false; // dois toques seguidos não podem começar a partida duas vezes
$('open').innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
$('open').setAttribute('aria-label', TX.pagina.pausar);
$('go').onclick = async () => {
  if (abrindo) return;
  abrindo = true;
  try {
    cheia(); // idem: tela cheia só sai do toque
    tocaSempre();
    sound(); // direto no toque: o iPhone só libera o som assim
    const travou = prende(); // o navegador só prende o mouse se o pedido sair do clique
    manterAcesa();
    E.abrindo = true; // uma barra só, do download ao fim do preparo
    try {
      await vai(alvoLocal());
      setMode('sala');
      await pronto();
    } finally {
      E.abrindo = false;
    }
    ambiente(true);
    $('start').hidden = true;
    $('hud').hidden = false;
    E.run = true;
    zera();
    place();
    $('espera').hidden = true;
    conta();
    if (E.entrada === 'mouse') {
      ensina();
      // Esc durante o carregamento: começa pausado, com o mouse livre. Sem esperar aqui, para não travar o próximo clique em Jogar
      travou.then(v => v && E.run && !preso() && pausa());
    } else if (!E.car.on) say(TX.toque, 2.4);
  } finally {
    abrindo = false;
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) drop();
  // Som principal continuaria tocando com o jogo fora da tela
  if (ac) document.hidden ? ac.suspend() : ac.resume();
  if (vazio) document.hidden ? vazio.pause() : vazio.play().catch(() => {});
});

// O portal quer saber quando há jogo de verdade: menu, pausa, carregamento e fim de missão não contam
const conta = () => partida(E.run && !paused() && $('start').hidden && $('espera').hidden);
for (const i of ['start', 'panel', 'fim', 'espera']) new MutationObserver(conta).observe($(i), {attributes: true, attributeFilter: ['hidden']});
document.addEventListener('visibilitychange', conta);
matchMedia('(orientation:portrait) and (pointer:coarse)').addEventListener('change', conta); // celular em pé: o jogo para
aoMudarSom(silencia);

// Para os testes
window.arena = {
  area,
  corpo,
  quer,
  agacha,
  pula,
  firmeza,
  zeraAbrigo,
  toque,
  ajusta,
  ganho,
  ajuda,
  brilho,
  extra,
  CORES,
  detalhe,
  contorno,
  E, R, cam, scene, L, B, P, C, G, S, ARM, TIPO, mags, paiol, bots, ai, things, smokes, fp, locais, ritmo,
  som: {gravados, toca, resposta, espaco},
  car: E.car,
  itens: campoItens,
  stepItensTeste: dt => stepItens(dt, cam.getWorldDirection(P.p.clone())),
  ponto,
  mover(x, y) {
    E.mv = {x, y};
  },
  get lugar() {
    return E.lugar;
  },
  get cur() {
    return E.cur;
  },
  TITA, escolhe, melhorias: MELHORIAS, idioma, silencia, APERTO, TOQUE, mouse, gira, vai, setMode, call, falta, aquece, stepThings, stepBots, pick, reload, shoot, use, poe, hurtMe, hurtBot, step, hud, draw,
};
window.arenaOk = 1;
abriu();
$('ar').hidden = true;
modo();
requestAnimationFrame(frame);
