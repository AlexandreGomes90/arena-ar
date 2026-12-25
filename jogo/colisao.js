// Paredes, móveis, fumaça e trajetória
import {clamp} from './base.js?v=23';
import {E, smokes} from './estado.js?v=23';
import {L, B} from './cena.js?v=23';

export function rayBox(o, d, b, max) {
  let t0 = 0,
    t1 = max;
  const O = [o.x, o.y, o.z],
    D = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-7) {
      if (O[i] < b[i] || O[i] > b[i + 3]) return Infinity;
      continue;
    }
    let a = (b[i] - O[i]) / D[i],
      c = (b[i + 3] - O[i]) / D[i];
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
}
// Raio contra um segmento com espessura (braço, perna, tronco). Devolve a distância até ele, ou infinito
export function raioParte(o, d, a, b, r, max) {
  const u = b.clone().sub(a),
    w = o.clone().sub(a),
    B1 = d.dot(u),
    C1 = u.lengthSq() || 1e-9,
    D1 = d.dot(w),
    E1 = u.dot(w),
    m = C1 - B1 * B1;
  let s = m > 1e-9 ? clamp((E1 - B1 * D1) / m, 0, 1) : 0;
  const t = Math.max(0, B1 * s - D1);
  s = clamp((E1 + B1 * t) / C1, 0, 1);
  const p = o.clone().addScaledVector(d, t),
    q = a.clone().addScaledVector(u, s),
    e = p.distanceTo(q);
  return e < r && t < max + r ? Math.max(0, t - Math.sqrt(r * r - e * e)) : Infinity;
}
export const wallDist = (o, d, max) => B.reduce((m, b) => Math.min(m, rayBox(o, d, b, max)), Infinity);
export const clear = (a, b) => {
  const d = b.clone().sub(a),
    l = d.length();
  return wallDist(a, d.divideScalar(l || 1), l) >= l;
};
export const inSmoke = (a, b) =>
  smokes.some(s => {
    const d = b.clone().sub(a),
      t = clamp(s.p.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1);
    return a.clone().addScaledVector(d, t).distanceTo(s.p) < s.r * 0.9;
  });
export const sees = (a, b) => clear(a, b) && !inSmoke(a, b);
export function push(p, r, free) {
  for (const b of B) {
    if (b[1] > 1.6) continue;
    const nx = clamp(p.x, b[0], b[3]),
      nz = clamp(p.z, b[2], b[5]);
    let dx = p.x - nx,
      dz = p.z - nz,
      l = Math.hypot(dx, dz);
    if (l >= r) continue;
    if (l < 1e-5) {
      const e = [
        [p.x - b[0], -1, 0],
        [b[3] - p.x, 1, 0],
        [p.z - b[2], 0, -1],
        [b[5] - p.z, 0, 1],
      ].sort((a, c) => a[0] - c[0])[0];
      p.x += e[1] * (e[0] + r);
      p.z += e[2] * (e[0] + r);
    } else {
      p.x = nx + (dx / l) * r;
      p.z = nz + (dz / l) * r;
    }
  }
  if (free && E.mode === 'ar') return;
  p.x = clamp(p.x, L.x0 + 0.4, L.x1 - 0.4);
  p.z = clamp(p.z, L.z0 + 0.4, L.z1 - 0.4);
}
export const RAD = 0.06;
// Na câmera, a área lida só vale para os bots: granada não bate em parede invisível, só em móvel lido com segurança
export const FAR = {x0: -30, x1: 30, z0: -30, z1: 30, top: 9},
  firm = b => b.n === undefined || b.n >= 8;
const inBox = (p, b) =>
  p.x > b[0] - RAD &&
  p.x < b[3] + RAD &&
  p.y > b[1] - RAD &&
  p.y < b[4] + RAD &&
  p.z > b[2] - RAD &&
  p.z < b[5] + RAD;
export function fly(p, v, dt) {
  let any = false;
  const A = E.mode === 'ar' ? FAR : L,
    near = B.filter(b => firm(b) && !inBox(p, b));
  v.y -= 9.8 * dt;
  for (const k of ['x', 'y', 'z']) {
    const old = p[k];
    p[k] += v[k] * dt;
    const lo = k === 'x' ? A.x0 + RAD : k === 'z' ? A.z0 + RAD : RAD,
      hi = k === 'x' ? A.x1 - RAD : k === 'z' ? A.z1 - RAD : A.top - RAD;
    if (p[k] < lo || p[k] > hi || near.some(b => inBox(p, b))) {
      any = true;
      p[k] = clamp(old, lo, hi);
      v[k] *= -0.36;
      if (k === 'y') {
        v.x *= 0.25;
        v.z *= 0.25;
        if (Math.abs(v.y) < 0.5) v.y = 0;
      }
    }
  }
  return any;
}
