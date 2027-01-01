// Locais de combate do modo sem câmera, som de ambiente e marcas de tiro
import * as T from 'three';
import {createPlaces} from '../cenario.js?v=24';
import {$, V, rnd} from './base.js?v=24';
import {E, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {R, scene, sun, L, B} from './cena.js?v=24';
import {ac, direto, eco} from './som.js?v=24';
import {carga} from './interface.js?v=24';
import {part, parts, puff, glowT} from './efeitos.js?v=24';

// Locais de combate do modo sem câmera
export const LUG = TX.locais,
  locais = createPlaces(R, 1);
export function mostra(p) {
  for (const k in locais.vivos) locais.vivos[k].g.visible = false;
  if (liga.cor) liga.cor(p ? p.nome : 'neutro');
  if (!p) {
    scene.fog = null;
    return;
  }
  locais.vivos[p.nome] = p;
  if (!p.g.parent) scene.add(p.g);
  p.g.visible = true;
  const f = p.h.nevoa;
  scene.fog = new T.FogExp2(new T.Color(f[0], f[1], f[2]), f[3]);
  scene.background = new T.Color(...(p.h.ceu || f.slice(0, 3)));
  R.toneMappingExposure = p.h.exp;
  sun.position.set(...p.h.sol.slice(0, 3)).multiplyScalar(6);
}
locais.vivos = {};
// Carrega um local e, no portal, aplica o acabamento. Todo caminho passa por aqui: menu, partida e troca
export async function traz(n) {
  const p = await locais.get(n);
  if (liga.parede) await liga.parede(p);
  if (liga.vida) liga.vida(p);
  return p;
}
export const BAIXAR = 0.7; // no portal, a parte da barra que é baixar; o resto é preparar a placa de vídeo
export async function vai(n) {
  if (E.lugar && E.lugar.nome === n) return;
  const mostra = () => carga(TX.carregando(LUG[n]), locais.quanto(n) * BAIXAR);
  mostra();
  $('espera').hidden = false;
  const t = E.semCamera && setInterval(mostra, 100);
  try {
    E.lugar = await traz(n);
  } catch (e) {
    console.warn(e);
    E.lugar = null;
  }
  clearInterval(t);
  if (!E.abrindo) $('espera').hidden = true;
}
// Som do lugar, gerado na hora: chuva na rua, zumbido na garagem, vento no galpão
let amb = null;
export function ambiente(on) {
  if (amb) {
    try {
      amb.s.stop();
      amb.o && amb.o.stop();
    } catch (e) {}
    amb = null;
  }
  eco(on && E.semCamera && E.lugar ? E.lugar.nome : '');
  if (!on || !ac || !E.lugar) return;
  const n = E.lugar.nome,
    b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate),
    a = b.getChannelData(0);
  let l = 0;
  for (let i = 0; i < a.length; i++) {
    const w = Math.random() * 2 - 1;
    l += (w - l) * (n === 'rua' ? 0.45 : 0.03);
    a[i] = l;
    if (n === 'rua' && Math.random() < 0.0009) a[i] += (Math.random() - 0.5) * 1.6;
  }
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = b;
  s.loop = true;
  g.gain.value = n === 'rua' ? 0.055 : 0.09;
  s.connect(g);
  g.connect(direto());
  s.start();
  amb = {s};
  if (n === 'garagem') {
    const o = ac.createOscillator(),
      q = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 100;
    q.gain.value = 0.0035;
    o.connect(q);
    q.connect(direto());
    o.start();
    amb.o = o;
  }
}
// Marcas de tiro nas paredes e nas peças
// Uma por material: buraco escuro no concreto, amassado claro no metal, lasca clara na madeira
const marca = (centro, aro, fora) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    q = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  q.addColorStop(0, 'rgba(5,5,5,1)');
  q.addColorStop(centro, 'rgba(12,11,10,.95)');
  q.addColorStop(centro + 0.08, aro);
  q.addColorStop(0.55, fora);
  q.addColorStop(1, 'rgba(40,38,35,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
export const furoT = {
    concreto: marca(0.22, 'rgba(120,115,108,.75)', 'rgba(60,57,52,.35)'),
    metal: marca(0.14, 'rgba(225,225,220,.95)', 'rgba(30,30,32,.3)'),
    madeira: marca(0.18, 'rgba(205,165,110,.9)', 'rgba(120,85,50,.35)'),
  },
  furos = [];
let fk = 0;
for (let i = 0; i < 28; i++) {
  const m = new T.Mesh(
    new T.PlaneGeometry(0.11, 0.11),
    new T.MeshBasicMaterial({
      map: E.semCamera ? Object.values(furoT)[i % 3] : furoT.concreto,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
  );
  m.visible = false;
  m.renderOrder = -0.4;
  scene.add(m);
  furos.push(m);
}
// Distância até a parede, o piso ou o teto do local
export const casca = (o, q) => {
  if (!E.lugar || E.mode !== 'sala') return Infinity;
  let t = 1e9;
  for (const [k, a, b] of [
    ['x', L.x0 - 0.1, L.x1 + 0.1],
    ['z', L.z0 - 0.1, L.z1 + 0.1],
    ['y', 0, L.top],
  ])
    if (Math.abs(q[k]) > 1e-5) t = Math.min(t, ((q[k] > 0 ? b : a) - o[k]) / q[k]);
  return t;
};
// real: na câmera, a superfície já vem medida, com o lado e a claridade dela
export function furo(p, q, real, lascas = 4) {
  const e = 0.012,
    n = V();
  if (real) n.copy(real.n);
  else if (p.y < e * 2) n.y = 1;
  else if (p.y > L.top - e * 2) n.y = -1;
  else if (p.x < L.x0 - 0.1 + e * 2) n.x = 1;
  else if (p.x > L.x1 + 0.1 - e * 2) n.x = -1;
  else if (p.z < L.z0 - 0.1 + e * 2) n.z = 1;
  else if (p.z > L.z1 + 0.1 - e * 2) n.z = -1;
  else {
    const b = B.find(
      b =>
        p.x > b[0] - e &&
        p.x < b[3] + e &&
        p.y > b[1] - e &&
        p.y < b[4] + e &&
        p.z > b[2] - e &&
        p.z < b[5] + e,
    );
    if (!b) return;
    const d = [
      [p.x - b[0], -1, 0, 0],
      [b[3] - p.x, 1, 0, 0],
      [p.y - b[1], 0, -1, 0],
      [b[4] - p.y, 0, 1, 0],
      [p.z - b[2], 0, 0, -1],
      [b[5] - p.z, 0, 0, 1],
    ].sort((x, y) => Math.abs(x[0]) - Math.abs(y[0]))[0];
    n.set(d[1], d[2], d[3]);
  }
  // No jogo com câmera, a marca é uma só
  const um = real || !E.semCamera,
    feito = um ? 'concreto' : E.lugar.feito(p, n),
    c = real ? null : E.lugar.light(p.x, p.z),
    k = real ? real.k : Math.min(1, ((c[0] + c[1] + c[2]) / 3) * 1.6 + 0.08);
  if (feito !== 'agua') {
    const m = furos[fk++ % furos.length];
    m.material.map = furoT[feito] || furoT.concreto;
    m.position.copy(p).addScaledVector(n, 0.006);
    m.lookAt(p.clone().add(n));
    m.rotateZ(Math.random() * 6);
    m.scale.setScalar(0.8 + Math.random() * 0.5);
    m.material.color.setScalar(k);
    m.visible = true;
    m.t = 6;
  }
  if (!um && parts.length > 150) return feito; // sobra lugar para a faísca de quem foi atingido, que avisa o acerto
  const [po, tam, quanto, la] = um ? [SOLTA.concreto[0], 0.1, 3, SOLTA.concreto[3]] : SOLTA[feito],
    sai = (a, b, lado) =>
      n
        .clone()
        .multiplyScalar(a + Math.random() * b)
        .add(rnd(lado));
  // Poeira (ou respingo) da cor do material
  for (let i = 0; i < quanto; i++)
    part(p.clone().addScaledVector(n, 0.05), sai(0.5, 0.6, 0.7), new T.Color(...po).multiplyScalar(k), tam, 0.4 + Math.random() * 0.35, {
      sprite: 1,
      map: puff,
      g: 0.4,
      grow: 2.4,
      op: um ? 0.45 : 0.6,
    });
  // Metal: fagulhas que saltam e caem. Só a primeira marca do tiro, para a escopeta não encher a tela
  if (feito === 'metal')
    for (let i = 0; i < lascas * 2; i++)
      part(p.clone().addScaledVector(n, 0.02), sai(1.2, 2.6, 3.4).add(V(0, 0.8, 0)), [0xffe6b0, 0xffb050][i % 2], 0.016 + Math.random() * 0.02, 0.18 + Math.random() * 0.28, {
        sprite: 1,
        add: 1,
        map: glowT,
        g: 8,
      });
  // Lascas que saltam e caem: grão no concreto, farpa comprida na madeira, gota na água
  else
    for (let i = 0; i < lascas; i++)
      part(p.clone().addScaledVector(n, 0.03), sai(0.8, 1.4, 1.6).add(V(0, feito === 'agua' ? 1.4 : 0.7, 0)), new T.Color(...la).multiplyScalar(k), 0.007 + Math.random() * 0.012, 0.4 + Math.random() * 0.3, {
        farpa: feito === 'madeira' ? 4.5 : 0,
      });
  return feito;
}
// Por material: cor da poeira, tamanho, quantidade e cor da lasca
const SOLTA = {
  concreto: [[0.62, 0.6, 0.56], 0.11, 4, [0.3, 0.27, 0.23]],
  tijolo: [[0.68, 0.4, 0.28], 0.13, 5, [0.42, 0.17, 0.1]],
  madeira: [[0.62, 0.5, 0.34], 0.07, 2, [0.42, 0.27, 0.13]],
  metal: [[0.4, 0.4, 0.42], 0.05, 1, [0, 0, 0]],
  agua: [[0.7, 0.78, 0.9], 0.06, 3, [0.75, 0.82, 0.95]],
};
