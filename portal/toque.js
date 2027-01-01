// Toque no portal: o polegar esquerdo só anda, o direito olha, e cada ação tem botão. O mouse está em portal/mouse.js
import {$, V, clamp, chest} from '../jogo/base.js?v=24';
import {E, P, bots, liga} from '../jogo/estado.js?v=24';
import {mags} from '../jogo/ajustes.js?v=24';
import {cam} from '../jogo/cena.js?v=24';
import {fp} from '../jogo/carga.js?v=24';
import {menus, paused} from '../jogo/interface.js?v=24';
import {shoot, reload, naFaixa, ativa} from '../jogo/armas.js?v=24';
import {clear, inSmoke, raioParte, wallDist} from '../jogo/colisao.js?v=24';
import {tone} from '../jogo/som.js?v=24';
import {agacha, pula, baixa} from './corpo.js?v=24';
import {area, tamanhoBotoes} from './janela.js?v=24';

// ---- Opções, guardadas no aparelho
const PADRAO = {sens: 1, mira: 1, botoes: 1, ajuda: true, auto: false};
export const toque = {...PADRAO};
try {
  const g = JSON.parse(localStorage.getItem('visor-toque') || '{}');
  for (const k in PADRAO) if (typeof g[k] === typeof PADRAO[k]) toque[k] = g[k];
} catch (e) {}
export function ajusta(k, v) {
  toque[k] = typeof PADRAO[k] === 'boolean' ? !!v : clamp(+v || 1, k === 'botoes' ? 0.8 : 0.3, k === 'botoes' ? 1.25 : 3);
  if (k === 'botoes') tamanhoBotoes(toque.botoes);
  try {
    localStorage.setItem('visor-toque', JSON.stringify(toque));
  } catch (e) {}
}
tamanhoBotoes(toque.botoes);

// ---- Giro: dedo devagar é preciso, dedo rápido vira muito
const LENTO = 0.0031, // radianos por ponto da tela
  RAPIDO = 0.0098;
const ritmo = new Map(); // velocidade de cada dedo, em pontos por segundo
let mexeu = -9;
export const ganho = v => {
  const k = clamp((v - 90) / 1300, 0, 1);
  return LENTO + (RAPIDO - LENTO) * k * k * (3 - 2 * k);
};
liga.gira = (dx, dy, e) => {
  if (e.pointerType === 'mouse') return false; // reserva do computador, quando o navegador não prende o mouse
  const d = Math.hypot(dx, dy),
    q = ritmo.get(e.pointerId) || {v: 0, t: e.timeStamp - 16},
    dt = clamp(e.timeStamp - q.t, 4, 60) / 1000;
  q.t = e.timeStamp;
  q.v += (d / dt - q.v) * Math.min(1, dt * 28);
  ritmo.set(e.pointerId, q);
  if (d) mexeu = E.time;
  // Mirando, a imagem chega mais perto: a mesma distância do dedo vira menos
  const A = fp.ads,
    k = ganho(q.v) * (toque.sens * (1 - A) + toque.mira * 0.8 * A) * (1 / (E.zoom || 1)) * freio;
  P.yaw -= dx * k;
  P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35);
  return true;
};
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => ritmo.delete(e.pointerId), true);

// ---- Ajuda de mira: freia perto do inimigo que se vê e acompanha um pouco, só com o dedo em movimento. Nunca puxa para ele
let freio = 1,
  alvo = null,
  atirouEm = 0;
const olho = V(),
  rumo = V();
function perto() {
  let m = null,
    md = 9;
  cam.getWorldDirection(rumo);
  for (const b of bots) {
    if (b.off || b.dead || b.fora || b.born > 0) continue;
    const x = b.p.x - P.p.x,
      z = b.p.z - P.p.z,
      d = Math.hypot(x, z);
    if (d < 0.5 || d > 30) continue;
    const yaw = Math.atan2(-x, -z),
      dy = Math.atan2(Math.sin(yaw - P.yaw), Math.cos(yaw - P.yaw)),
      // Na altura, vale o corpo inteiro: dos joelhos à cabeça
      alto = Math.atan2(1.75 * (b.hk || 1) - P.p.y, d),
      baixo = Math.atan2(0.45 - P.p.y, d),
      dp = P.pitch > alto ? P.pitch - alto : P.pitch < baixo ? baixo - P.pitch : 0,
      raio = Math.atan(0.36 / d),
      k = Math.hypot(dy, dp) / (raio * 2 + 0.018);
    if (k < md) {
      md = k;
      m = {b, yaw, k, d, raio, dy, dp};
    }
  }
  if (!m || m.k > 1) return null;
  const peito = chest(m.b);
  olho.copy(P.p);
  if (!clear(olho, peito) && !clear(olho, V(m.b.p.x, 1.62 * (m.b.hk || 1), m.b.p.z))) return null;
  return inSmoke(olho, peito) ? null : m;
}
export const ajuda = () => ({freio, alvo: alvo && alvo.b}); // para os testes
// A mira está mesmo em cima dele? Conta pelas partes do corpo, e a parede na frente não deixa
function emCima(b) {
  const d = cam.getWorldDirection(V()),
    far = wallDist(P.p, d, 32);
  return b.g.corpo().some(([, de, ate, r]) => raioParte(P.p, d, de, ate, r, far) < far);
}
liga.toque = dt => {
  freio = 1;
  if (pedido > 0) {
    pedido -= dt;
    if (P.cool <= 0 && !E.firing) {
      pedido = 0;
      P.trig = true;
      shoot();
    }
  }
  if (E.entrada !== 'toque' || P.dead || (!toque.ajuda && !toque.auto)) return void (alvo = null);
  const m = perto();
  if (m && toque.ajuda) {
    const k = clamp(1 - m.k, 0, 1);
    freio = 1 - 0.5 * k * k * (3 - 2 * k) - 0.06;
    // Acompanha uma parte do que ele andou de lado, e só enquanto o dedo também se move
    if (alvo && alvo.b === m.b && E.time - mexeu < 0.12) {
      const a = Math.atan2(Math.sin(m.yaw - alvo.yaw), Math.cos(m.yaw - alvo.yaw));
      P.yaw += clamp(a, -1.2 * dt, 1.2 * dt) * 0.4 * k;
    }
  }
  // Tiro automático, se a pessoa ligou: espera um instante com a mira nele, como quem reage
  if (toque.auto && m && !E.firing && !P.rel && !E.aim && !E.nade && !E.escolha && emCima(m.b)) {
    atirouEm += dt;
    if (atirouEm > 0.14) {
      P.trig = true;
      shoot();
    }
  } else atirouEm = 0;
  alvo = m;
};

// ---- Dedos
const quem = {}; // o que cada dedo está fazendo
const pode = e => E.run && !paused() && e.pointerType !== 'mouse' && E.entrada === 'toque';
const prende = (el, e) => {
  e.preventDefault();
  try {
    el.setPointerCapture(e.pointerId);
  } catch (x) {}
};
function segura(el, desce, sobe, gira = true) {
  el.addEventListener('pointerdown', e => {
    if (!pode(e)) return;
    prende(el, e);
    quem[e.pointerId] = {el, x: e.clientX, y: e.clientY};
    el.classList.add('apertado');
    desce(e);
  });
  el.addEventListener('pointermove', e => {
    const q = quem[e.pointerId];
    if (!q || q.el !== el) return;
    if (gira && !P.dead) liga.gira(e.clientX - q.x, e.clientY - q.y, e);
    q.x = e.clientX;
    q.y = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(n, e => {
      const q = quem[e.pointerId];
      if (!q || q.el !== el) return;
      delete quem[e.pointerId];
      if (!Object.values(quem).some(o => o.el === el)) el.classList.remove('apertado');
      if (sobe) sobe(e);
    });
}
// Toque curto enquanto a arma ainda está entre dois tiros: o tiro sai assim que ela puder
let pedido = 0;
// Atirar: sai na hora em que o dedo encosta, e arrastar dali continua girando
segura(
  $('tiro'),
  () => {
    if (P.dead || E.escolha) return;
    menus();
    E.nade = E.aim = null;
    E.firing = P.trig = true;
    const n = mags[E.cur];
    shoot();
    pedido = mags[E.cur] < n ? 0 : 0.3;
  },
  () => (E.firing = false),
);
// Mirar: no iPhone, o clique não sai enquanto o outro polegar está na tela. Por isso vale o encostar
$('aim').onclick = null;
segura($('aim'), () => {
  menus();
  E.aimOn = !E.aimOn;
  $('aim').setAttribute('aria-pressed', E.aimOn);
  tone(700, 900, 0.05, 'sine', 0.05);
});
segura($('recarrega'), () => (P.rel ? ativa() : reload()));
segura($('agacha'), () => agacha());
segura($('pula'), () => pula());
// Pausa, pelo mesmo motivo
$('open').addEventListener('pointerdown', e => {
  if (!pode(e)) return;
  e.preventDefault();
  $('open').click();
});

// Controle que vale no encostar não pode soltar clique depois: quando o dedo sai, o navegador manda o clique para o que
// estiver embaixo, e ele fechava a pausa recém-aberta. Valeria também para a tela de fim e para as cartas de melhoria
const CONTROLES = '#view,#stick,#tiro,#aim,#recarrega,#agacha,#pula,#open,#gren,#wep,#wheel,#arms';
document.addEventListener(
  'touchstart',
  e => {
    if (E.run && E.entrada === 'toque' && e.cancelable && e.target.closest?.(CONTROLES)) e.preventDefault();
  },
  {capture: true, passive: false},
);

// ---- Andar: o direcional nasce onde o polegar esquerdo encostar
const dir = $('stick'),
  nó = $('knob'),
  ZONA = 0.4;
let anda = null;
function solta() {
  anda = null;
  E.mv = {x: 0, y: 0};
  dir.style.transform = nó.style.transform = '';
  dir.classList.remove('apertado');
}
function move(e) {
  const r = anda.raio;
  let x = (e.clientX - anda.x) / r,
    y = (e.clientY - anda.y) / r;
  const l = Math.hypot(x, y);
  // O dedo foi além do limite: o centro vai junto, para a volta responder na hora
  if (l > 1.35) {
    anda.x += (x - (x / l) * 1.35) * r;
    anda.y += (y - (y / l) * 1.35) * r;
  }
  if (l > 1) {
    x /= l;
    y /= l;
  }
  E.mv = l < 0.14 ? {x: 0, y: 0} : {x, y};
  nó.style.transform = `translate(${x * r * 0.87}px,${y * r * 0.87}px)`;
}
function pegaEsquerda(e) {
  if (!pode(e) || anda || E.nade || e.clientX - area.x > area.w * ZONA) return;
  if (menus()) return e.stopImmediatePropagation();
  e.stopImmediatePropagation();
  prende($('view'), e);
  dir.style.transform = '';
  const r = dir.getBoundingClientRect(),
    cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    raio = r.width * 0.43,
    // Perto do lugar de sempre, fica parado: só vai até o dedo quando ele encosta longe
    longe = Math.hypot(e.clientX - cx, e.clientY - cy) > raio * 1.25;
  anda = {id: e.pointerId, x: longe ? e.clientX : cx, y: longe ? e.clientY : cy, raio};
  if (longe) {
    // O desenho para antes do quadro da arma. O comando continua contando de onde o dedo encostou
    const q = $('wep').getBoundingClientRect(),
      baixo = e.clientY + r.height / 2 > q.top - 4;
    dir.style.transform = `translate(${Math.min(e.clientX, baixo ? q.left - 6 - r.width / 2 : 1e4) - cx}px,${e.clientY - cy}px)`;
  }
  dir.classList.add('apertado');
  move(e);
}
for (const el of [$('view'), dir]) el.addEventListener('pointerdown', pegaEsquerda, true);
addEventListener('pointermove', e => anda && e.pointerId === anda.id && move(e), true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => anda && e.pointerId === anda.id && solta(), true);
// Saiu da aba, abriu a pausa ou caiu: nenhum dedo fica preso
liga.soltaToque = () => {
  for (const k in quem) {
    quem[k].el.classList.remove('apertado');
    delete quem[k];
  }
  if (anda) solta();
  baixa(false);
};
// Botão de recarregar: acende quando a recarga ativa está na faixa
let era = '';
liga.hudToque = () => {
  const s = P.rel ? (naFaixa() ? 'agora' : 'anda') : '';
  if (s !== era) $('recarrega').className = era = s;
  fp.pequena(E.entrada === 'toque' && area.h < 520);
};
