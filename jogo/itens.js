// Itens de campo da carreira: kit de vida, colete e munição. Pega apontando a câmera por 1 segundo, sem andar
import * as T from 'three';
import {$, V, clamp} from './base.js?v=24';
import {E, P, xr, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {G, ARM, mags, paiol, enche} from './ajustes.js?v=24';
import {scene, B, L} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {tone, toca, panTo} from './som.js?v=24';
import {clear} from './colisao.js?v=24';
import {say} from './interface.js?v=24';
import {campo} from './ambiente.js?v=24';

export const ITEM = {
  kit: {n: TX.itens.kit[0], cor: 0x4fd07a, d: TX.itens.kit[1], i: '<path d="M32 16v32M16 32h32" stroke-width="11"/>'},
  colete: {
    n: TX.itens.colete[0],
    cor: 0x58a8ff,
    d: TX.itens.colete[1],
    i: '<path d="M32 11l18 7v13c0 12-8 19-18 23-10-4-18-11-18-23V18z" stroke-width="6"/>',
  },
  municao: {
    n: TX.itens.municao[0],
    cor: 0xffb02e,
    d: TX.itens.municao[1],
    i: '<path d="M20 50V26c0-6 3-9 5-12 2 3 5 6 5 12v24zM35 50V26c0-6 3-9 5-12 2 3 5 6 5 12v24z" stroke-width="4.5"/>',
  },
};
export const ALTO = 0.8,
  SEGURA = 1,
  VIDA = 12;
const ZERO = {item: null, prox: 15};
export const campoItens = {...ZERO};
const figura = {};
for (const k in ITEM) {
  const q = ITEM[k],
    c = '#' + q.cor.toString(16).padStart(6, '0'),
    im = new Image(),
    cv = document.createElement('canvas'),
    t = new T.CanvasTexture(cv);
  cv.width = cv.height = 128;
  t.colorSpace = T.SRGBColorSpace;
  im.onload = () => {
    cv.getContext('2d').drawImage(im, 0, 0, 128, 128);
    t.needsUpdate = true;
  };
  im.src =
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" rx="14" fill="${c}"/><g fill="none" stroke="#fff" stroke-linejoin="round" stroke-linecap="round">${q.i}</g></svg>`,
    );
  figura[k] = t;
}
const caixaG = new T.BoxGeometry(0.34, 0.34, 0.34),
  anelG = new T.RingGeometry(0.24, 0.29, 36);
export function corpo(k) {
  const g = new T.Group(),
    m = new T.Mesh(caixaG, new T.MeshBasicMaterial({map: figura[k], transparent: true})),
    a = new T.Mesh(
      anelG,
      new T.MeshBasicMaterial({color: ITEM[k].cor, transparent: true, opacity: 0.8, depthWrite: false, side: 2}),
    );
  m.position.y = ALTO;
  a.rotation.x = -Math.PI / 2;
  a.position.y = 0.02;
  g.add(m, a);
  g.caixa = m;
  g.anel = a;
  return g;
}
// Ponto livre e à vista, de 1,2 a 3 m, à frente do jogador. Sem lugar, tenta de novo daqui a pouco
function lugar() {
  for (let i = 0; i < 60; i++) {
    const a = P.yaw + (Math.random() - 0.5) * (i < 40 ? 1.5 : 3.6),
      d = 1.2 + Math.random() * 1.8,
      x = P.p.x - Math.sin(a) * d,
      z = P.p.z - Math.cos(a) * d;
    if (xr.on) {
      if (campo.at(x, z, 0.5) < d + 0.2) continue;
    } else {
      if (x < L.x0 + 0.5 || x > L.x1 - 0.5 || z < L.z0 + 0.5 || z > L.z1 - 0.5) continue;
      if (B.some(b => b[1] < 1.2 && x > b[0] - 0.3 && x < b[3] + 0.3 && z > b[2] - 0.3 && z < b[5] + 0.3)) continue;
      if (!clear(P.p, V(x, ALTO, z))) continue;
    }
    return V(x, 0, z);
  }
  return null;
}
const some = () => {
  const o = campoItens.item;
  if (!o) return;
  scene.remove(o.g);
  o.g.caixa.material.dispose();
  o.g.anel.material.dispose();
  campoItens.item = null;
};
export function limpaItens() {
  some();
  Object.assign(campoItens, ZERO);
  P.colete = 0;
}
export function poe(k, p = lugar()) {
  if (!p) return null;
  some();
  const g = corpo(k);
  g.position.copy(p);
  scene.add(g);
  campoItens.item = {k, p, g, t: 0, mira: 0};
  tone(620, 930, 0.18, 'sine', 0.09, panTo(p));
  say(TX.porPerto(ITEM[k].n), 1.8);
  return campoItens.item;
}
// A escala do lugar mudou: o item acompanha, para continuar no mesmo ponto
liga.reescala = m => {
  const o = campoItens.item;
  if (o) o.g.position.copy(o.p.multiplyScalar(m));
};
function pega(k) {
  if (k === 'kit') P.hp = Math.min(100, P.hp + 40);
  else if (k === 'colete') P.colete = 50;
  else {
    if (paiol.n === null) ARM.forEach((a, i) => (mags[i] = a.m));
    else {
      paiol.n += E.car.nivel.caixa || 15;
      if (!mags[E.cur]) enche(E.cur);
    }
    if (P.rel) {
      P.rel = 0;
      fp.cancel();
    }
    G.forEach(g => (P.stock[g[0]] = Math.min(g[2], P.stock[g[0]] + 1)));
    toca('por', {vol: 0.7});
  }
  if (navigator.vibrate) navigator.vibrate(30);
  tone(660, 1320, 0.22, 'triangle', 0.12);
  say(ITEM[k].n + ': ' + (k === 'municao' && paiol.n !== null ? TX.balas(E.car.nivel.caixa || 15) : ITEM[k].d), 1.6);
}
// Vida baixa pede kit. Fora isso, sorteia entre o que faz falta
const escolhe = () => {
  if (paiol.n !== null) return P.hp < 45 ? 'kit' : 'municao';
  if (P.hp < 50) return 'kit';
  const l = ['municao'];
  if (!P.colete) l.push('colete');
  if (P.hp < 85) l.push('kit');
  return l[Math.floor(Math.random() * l.length)];
};
export function stepItens(dt, olhar) {
  const c = campoItens,
    vale = E.car.on && !E.car.fim && !E.duel;
  if (!vale) return c.item && some();
  c.prox -= dt;
  if (!c.item && c.prox <= 0 && !P.dead && !(xr.on && xr.st === 'LIMITED'))
    c.prox = poe(escolhe()) ? E.car.nivel.itens : 1.5;
  const o = c.item;
  if (!o) return;
  // Sem nenhuma bala, a caixa espera: perdê-la por demora ou por falha do rastreio encerraria a missão
  const espera = o.k === 'municao' && paiol.n === 0 && !mags[E.cur];
  if (espera) o.t = Math.min(o.t, VIDA - 3);
  o.t += dt;
  const alvo = V(o.p.x, ALTO, o.p.z).sub(P.p),
    d = alvo.length(),
    ao = alvo.dot(olhar),
    fora = Math.sqrt(Math.max(0, d * d - ao * ao));
  // Folga maior de perto, porque o celular treme. Apontar e atirar ao mesmo tempo é permitido
  const nele = !P.dead && ao > 0 && fora < 0.3 && (xr.on || clear(P.p, V(o.p.x, ALTO, o.p.z)));
  o.mira = clamp(o.mira + (nele ? dt : -dt * 1.5), 0, SEGURA);
  o.g.caixa.rotation.y += dt * 1.4;
  o.g.caixa.position.y = ALTO + Math.sin(o.t * 2.6) * 0.04;
  const f = o.t > VIDA - 3 ? 0.35 + 0.65 * Math.abs(Math.cos(o.t * 5)) : Math.min(1, o.t * 3);
  o.g.caixa.material.opacity = f;
  o.g.anel.material.opacity = 0.8 * f;
  // No portal, também basta passar perto
  const passou = E.semCamera && !P.dead && Math.hypot(alvo.x, alvo.z) < 1.15;
  if (o.mira >= SEGURA || passou) {
    pega(o.k);
    some();
  } else if (o.t > VIDA && !o.mira) some();
}
export function hudItens() {
  const o = campoItens.item,
    m = o ? o.mira / SEGURA : 0,
    e = $('pega');
  e.hidden = !m;
  if (m) e.style.setProperty('--p', m.toFixed(3));
  $('lifec').hidden = !P.colete;
  if (P.colete) $('lifec').firstElementChild.style.transform = `scaleX(${P.colete / 50})`;
}
