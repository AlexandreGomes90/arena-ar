// Locais de combate do modo sem câmera, som de ambiente e marcas de tiro
import * as T from 'three';
import {createPlaces} from '../cenario.js?v=24';
import {$, V, rnd} from './base.js?v=24';
import {E} from './estado.js?v=24';
import {R, scene, sun, L, B} from './cena.js?v=24';
import {ac} from './som.js?v=24';
import {part, puff} from './efeitos.js?v=24';

// Locais de combate do modo sem câmera
export const LUG = {galpao: 'Galpão', rua: 'Rua de néon', garagem: 'Garagem'},
  locais = createPlaces(R, 1);
export function mostra(p) {
  for (const k in locais.vivos) locais.vivos[k].g.visible = false;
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
export async function vai(n) {
  if (E.lugar && E.lugar.nome === n) return;
  $('espera').textContent = 'Carregando: ' + LUG[n];
  $('espera').hidden = false;
  try {
    E.lugar = await locais.get(n);
  } catch (e) {
    console.warn(e);
    E.lugar = null;
  }
  $('espera').hidden = true;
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
  g.connect(ac.destination);
  s.start();
  amb = {s};
  if (n === 'garagem') {
    const o = ac.createOscillator(),
      q = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 100;
    q.gain.value = 0.0035;
    o.connect(q);
    q.connect(ac.destination);
    o.start();
    amb.o = o;
  }
}
// Marcas de tiro nas paredes e nas peças
export const furoT = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      q = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    q.addColorStop(0, 'rgba(5,5,5,1)');
    q.addColorStop(0.22, 'rgba(12,11,10,.95)');
    q.addColorStop(0.3, 'rgba(120,115,108,.75)');
    q.addColorStop(0.55, 'rgba(60,57,52,.35)');
    q.addColorStop(1, 'rgba(40,38,35,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })(),
  furos = [];
let fk = 0;
for (let i = 0; i < 28; i++) {
  const m = new T.Mesh(
    new T.PlaneGeometry(0.11, 0.11),
    new T.MeshBasicMaterial({
      map: furoT,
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
  const m = furos[fk++ % furos.length];
  m.position.copy(p).addScaledVector(n, 0.006);
  m.lookAt(p.clone().add(n));
  m.rotateZ(Math.random() * 6);
  m.scale.setScalar(0.8 + Math.random() * 0.5);
  const c = real ? null : E.lugar.light(p.x, p.z),
    k = real ? real.k : Math.min(1, ((c[0] + c[1] + c[2]) / 3) * 1.6 + 0.08);
  m.material.color.setScalar(k);
  m.visible = true;
  m.t = 6;
  for (let i = 0; i < 3; i++)
    part(
      p.clone().addScaledVector(n, 0.05),
      n
        .clone()
        .multiplyScalar(0.5 + Math.random() * 0.6)
        .add(rnd(0.7)),
      new T.Color(0.62 * k, 0.6 * k, 0.56 * k),
      0.1,
      0.4 + Math.random() * 0.35,
      {sprite: 1, map: puff, g: 0.4, grow: 2.4, op: 0.45},
    );
  // Lascas que saltam da parede e caem
  for (let i = 0; i < lascas; i++)
    part(
      p.clone().addScaledVector(n, 0.03),
      n
        .clone()
        .multiplyScalar(0.8 + Math.random() * 1.4)
        .add(rnd(1.6))
        .add(V(0, 0.7, 0)),
      new T.Color(0.3 * k, 0.27 * k, 0.23 * k),
      0.007 + Math.random() * 0.012,
      0.4 + Math.random() * 0.3,
    );
}
