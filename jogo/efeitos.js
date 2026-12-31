// Faíscas, fogo, fumaça, rastro de tiro e tremor
import * as T from 'three';
import {ADD} from '../fp/fp.js?v=24';
import {clarao, calmo} from '../cenario.js?v=24';
import {V, clamp, rnd} from './base.js?v=24';
import {P, fx, E} from './estado.js?v=24';
import {ARM} from './ajustes.js?v=24';
import {REACAO} from './aparencia.js?v=24';
import {scene} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {tone, toca} from './som.js?v=24';

export function line(a, b, c, life = 0.09, rad = 0.008) {
  const l = new T.Mesh(
    new T.CylinderGeometry(rad, rad, a.distanceTo(b), 6),
    new T.MeshBasicMaterial({color: c, transparent: true, depthWrite: false, ...ADD}),
  );
  l.position.copy(a).lerp(b, 0.5);
  l.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  scene.add(l);
  fx.push({o: l, t: life, max: life});
}
export function tracer(a, b, c = 0xffd9a0) {
  const d = b.clone().sub(a),
    l = d.length();
  if (l < 1.2) return;
  d.divideScalar(l);
  const n = Math.min(1.1, l * 0.3),
    m = new T.Mesh(
      new T.CylinderGeometry(0.006, 0.003, n, 5),
      new T.MeshBasicMaterial({color: c, transparent: true, depthWrite: false, toneMapped: false, ...ADD}),
    );
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d);
  m.position.copy(a).addScaledVector(d, n * 0.5 + 0.1);
  scene.add(m);
  const T0 = 0.075;
  fx.push({o: m, t: T0, max: T0, v: d.multiplyScalar(Math.max(0, l - n - 1) / T0)});
}
// Estampido: gravação de cada arma. De reserva, estalo, corpo grave e cauda sintéticos
const TIRO = ['pistola', 'smg', 'rifle', 'escopeta', 'precisao', 'lanca'];
export function bang(i, k, pan, dist = 0) {
  if (toca(TIRO[i], {vol: dist ? 0.85 : 0.9 * k, pan, dist, eco: dist ? 0.55 : 0.4})) return;
  const w = ARM[i],
    big = w.d > 50 || w.p > 1 || w.gl;
  tone(big ? 5200 : 4300, big ? 120 : 210, big ? 0.3 : 0.15, '', 0.42 * k, pan, true);
  tone(big ? 120 : 170, 38, big ? 0.3 : 0.13, 'sine', 0.5 * k, pan);
  tone(big ? 900 : 700, 70, big ? 0.9 : 0.4, '', 0.1 * k, pan, true);
}
// Passo conforme o piso: seco e com eco no galpão, na poça da rua, curto e mais agudo na garagem
const PISO = {galpao: 1, rua: 0.84, garagem: 1.16};
export function passo(vol, pan = 0, dist = 0) {
  if (!E.semCamera) return toca('passo', {vol, pan, dist, varia: 0.08});
  const n = E.lugar && E.mode === 'sala' ? E.lugar.nome : '',
    v = (vol * 0.4) / (1 + dist * 0.16);
  if (n === 'rua') tone(3400, 500, 0.13, '', v, pan, true); // água que espirra
  return toca('passo', {vol, pan, dist, varia: 0.08, tom: PISO[n] || 1, eco: 0.5});
}
// Batida do tiro conforme o material
export function batida(feito, dist, vol = 0.4) {
  if (!E.semCamera) return toca('parede', {vol, dist, atraso: 0.03});
  const o = {dist, atraso: 0.03, eco: 0.3};
  if (feito === 'metal') {
    toca('capsula', {...o, vol: vol * 0.8, tom: 0.62, varia: 0.12});
    toca('parede', {...o, vol: vol * 0.7, tom: 1.45});
  } else toca('parede', {...o, vol, tom: feito === 'madeira' ? 0.72 : feito === 'agua' ? 0.85 : 1});
  if (feito === 'agua') tone(2600, 400, 0.12, '', (vol * 0.3) / (1 + dist * 0.16), 0, true);
}
// Partículas simples: faíscas, fogo e fumaça escura
export const parts = [];
const psg = new T.SphereGeometry(1, 6, 5);
export function part(p, v, c, size, life, o = {}) {
  if (parts.length > 220) return;
  const m = o.sprite
    ? new T.Sprite(
        new T.SpriteMaterial({
          map: o.map || puff,
          color: c,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          rotation: Math.random() * 6.28,
          ...(o.add ? ADD : {}),
        }),
      )
    : new T.Mesh(psg, new T.MeshBasicMaterial({color: c}));
  m.position.copy(p);
  m.scale.setScalar(size);
  scene.add(m);
  parts.push({m, v, t: life, max: life, size, g: o.g ?? 9.8, grow: o.grow || 0, op: o.op ?? 1, s: o.sprite, farpa: o.farpa});
  if (o.farpa) m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
}
export const spark = (p, n, c, map = glowT) => {
  for (let i = 0; i < n; i++)
    part(p, rnd(3).add(V(0, 0.8, 0)), c, 0.03 + Math.random() * 0.03, 0.12 + Math.random() * 0.16, {
      sprite: 1,
      add: 1,
      map,
    });
};
// Onde o tiro pega no inimigo: faísca do equipamento e, se a aparência pedir, poeira
export function acerto(fim, dir) {
  const p = fim.clone().addScaledVector(dir, -REACAO.frente);
  spark(p, ...REACAO.faisca, REACAO.branca ? puff : glowT); // o brilho comum tem borda laranja
  if (REACAO.poeira !== null)
    for (let i = 0; i < 4; i++)
      part(p.clone().add(rnd(0.06)), rnd(0.9).add(V(0, 0.25, 0)), REACAO.poeira, 0.13 + Math.random() * 0.09, 0.3 + Math.random() * 0.2, {sprite: 1, g: 0.5, grow: 1.7, op: 0.5});
}
// Texturas de fogo e fumaça com turbulência, geradas uma vez
const blob = (n, k, f) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  for (let i = 0; i < k; i++) {
    const a = Math.random() * 6.283,
      d = Math.sqrt(Math.random()) * n * 0.3,
      q = 1 - d / (n * 0.3),
      R = n * (0.05 + Math.random() * 0.13) * (0.6 + q * 0.7),
      x = n / 2 + Math.cos(a) * d,
      y = n / 2 + Math.sin(a) * d,
      w = g.createRadialGradient(x, y, 0, x, y, R);
    f(w, q, y / n);
    g.fillStyle = w;
    g.fillRect(0, 0, n, n);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
export const glowT = blob(64, 1, w => {}),
  fireT = [0, 1, 2].map(() =>
    blob(192, 70, (w, q) => {
      const h = 18 + q * 26 + Math.random() * 8;
      w.addColorStop(0, `hsla(${h},100%,${48 + q * 30}%,.5)`);
      w.addColorStop(0.5, `hsla(${h - 8},100%,${38 + q * 14}%,.22)`);
      w.addColorStop(1, 'hsla(10,100%,30%,0)');
    }),
  ),
  // Névoa clara da granada de fumaça: volutas com luz em cima e sombra embaixo
  nevoaT = [0, 1, 2].map(() =>
    blob(192, 110, (w, q, y) => {
      const l = 150 + (1 - y) * 95 + Math.random() * 34 - 22;
      w.addColorStop(0, `rgba(${l | 0},${l | 0},${l | 0},.36)`);
      w.addColorStop(0.55, `rgba(${l | 0},${l | 0},${l | 0},.17)`);
      w.addColorStop(1, `rgba(${l | 0},${l | 0},${l | 0},0)`);
    }),
  ),
  smokeT = [0, 1].map(() =>
    blob(192, 60, (w, q) => {
      const l = 16 + Math.random() * 26 + q * 8;
      w.addColorStop(0, `rgba(${(l * 2.1) | 0},${(l * 2) | 0},${(l * 1.9) | 0},.34)`);
      w.addColorStop(1, 'rgba(40,38,36,0)');
    }),
  );
{
  const g = glowT.image.getContext('2d'),
    w = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  w.addColorStop(0, 'rgba(255,255,245,1)');
  w.addColorStop(0.25, 'rgba(255,225,160,.8)');
  w.addColorStop(1, 'rgba(255,150,50,0)');
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = w;
  g.fillRect(0, 0, 64, 64);
  glowT.needsUpdate = true;
}
export const jolt = v => {
  if (E.semCamera && calmo) return; // pediu menos movimento no aparelho
  E.shk = Math.min(1, Math.max(E.shk, v));
};
// Explosão: clarão, bola de fogo, fagulhas e fumaça escura que sobe
export function blast(p, R) {
  const near = clamp(1.6 - p.distanceTo(P.p) / 6, 0.15, 1);
  jolt(near);
  fp.flashLight(5 * near);
  clarao(1, V(p.x, p.y + 0.4, p.z), 26, 0.16);
  part(p, V(), 0xffffff, R * 2.6, 0.1, {sprite: 1, add: 1, map: glowT, g: 0});
  part(p, V(), 0xffb070, R * 1.5, 0.22, {sprite: 1, add: 1, map: glowT, g: 0, grow: 0.5});
  for (let i = 0; i < 9; i++)
    part(
      p.clone().add(rnd(R * 0.45)),
      rnd(R * 1.5).add(V(0, R * 0.55, 0)),
      0xff9a70,
      R * (0.45 + Math.random() * 0.5),
      0.32 + Math.random() * 0.35,
      {sprite: 1, add: 1, map: fireT[i % 3], g: -0.6, grow: 0.9},
    );
  for (let i = 0; i < 12; i++)
    part(
      p.clone().add(rnd(R * 0.6)),
      rnd(R * 0.8).add(V(0, R * 0.5, 0)),
      0xffffff,
      R * (0.5 + Math.random() * 0.55),
      1.3 + Math.random() * 1.1,
      {sprite: 1, map: smokeT[i % 2], g: -0.35, grow: 1.3, op: 0.8},
    );
  for (let i = 0; i < 30; i++)
    part(
      p,
      rnd(R * 7).add(V(0, R * 1.6, 0)),
      [0xffe0a0, 0xffa040][i % 2],
      0.025 + Math.random() * 0.04,
      0.35 + Math.random() * 0.5,
      {sprite: 1, add: 1, map: glowT, g: 7},
    );
}
export function stepParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    q.t -= dt;
    const k = 1 - q.t / q.max;
    q.v.y -= q.g * dt;
    q.m.position.addScaledVector(q.v, dt);
    q.m.scale.setScalar(Math.max(0.001, q.size * (1 + q.grow * k) * (q.s ? 1 : 1 - k)));
    if (q.farpa) {
      q.m.scale.y *= q.farpa;
      q.m.scale.x *= 0.45;
      q.m.rotation.x += dt * 14;
    }
    if (q.s) q.m.material.opacity = q.op * (1 - k) * Math.min(1, k * 8);
    if (q.t <= 0) {
      scene.remove(q.m);
      q.m.material.dispose();
      parts.splice(i, 1);
    }
  }
}
export const puff = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.95)');
  r.addColorStop(0.55, 'rgba(255,255,255,.6)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
})();
